import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { PRESET_CITIES } from './src/data/presets';
import {
  calculateInversionRisk,
  computeUsAqiFromPm25,
  findBestVentilationWindow,
} from './src/utils/impactMath';
import {
  buildGeminiChatHistory,
  CHATBOT_ROLES,
  resolveChatModel,
} from './src/utils/chatHelpers';
import type {
  ChatbotRole,
  ChatSpeedMode,
  CityAirSnapshot,
  HouseholdProfile,
  HourlyAirPoint,
  TailoredPlan,
} from './src/types/air';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('PERMISSION_DENIED') || raw.includes('403') || raw.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message:
        'Gemini API access was denied or the key is invalid. Please check GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message:
        'Gemini API rate limit reached. Please wait a moment and try again.',
    };
  }
  return {
    status: 502,
    message: `Unable to reach the GenAI advisor service right now (${raw.slice(0, 140)}).`,
  };
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 4500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchLiveCityAir(cityQuery: string): Promise<CityAirSnapshot> {
  const trimmed = cityQuery.trim();
  // Check exact or partial preset match for fallback
  const presetKey = Object.keys(PRESET_CITIES).find(
    (k) =>
      k.toLowerCase() === trimmed.toLowerCase() ||
      PRESET_CITIES[k].cityName.toLowerCase() === trimmed.toLowerCase()
  );

  try {
    const searchTerm = trimmed.split(',')[0].trim();
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      searchTerm
    )}&count=3&language=en&format=json`;
    const geo = (await fetchJsonWithTimeout(geoUrl)) as {
      results?: Array<{
        name: string;
        admin1?: string;
        country?: string;
        latitude: number;
        longitude: number;
      }>;
    };

    const place = geo.results?.[0];
    if (!place) {
      if (presetKey) return PRESET_CITIES[presetKey];
      throw new Error(`No coordinates found for "${trimmed}"`);
    }

    const [aqData, wxData] = await Promise.all([
      fetchJsonWithTimeout(
        `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${place.latitude}&longitude=${place.longitude}&current=us_aqi,pm2_5,pm10,nitrogen_dioxide&hourly=pm2_5,us_aqi&timezone=auto&forecast_days=1`
      ) as Promise<{
        current?: {
          us_aqi?: number;
          pm2_5?: number;
          pm10?: number;
          nitrogen_dioxide?: number;
        };
        hourly?: {
          time?: string[];
          pm2_5?: number[];
          us_aqi?: number[];
        };
      }>,
      fetchJsonWithTimeout(
        `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m&hourly=wind_speed_10m&timezone=auto&forecast_days=1`
      ) as Promise<{
        current?: {
          temperature_2m?: number;
          relative_humidity_2m?: number;
          wind_speed_10m?: number;
        };
        hourly?: {
          wind_speed_10m?: number[];
        };
      }>,
    ]);

    const pm25 = Math.round((aqData.current?.pm2_5 ?? 18) * 10) / 10;
    const pm10 = Math.round((aqData.current?.pm10 ?? pm25 * 1.35) * 10) / 10;
    const no2 = Math.round((aqData.current?.nitrogen_dioxide ?? 22) * 10) / 10;
    const usAqi = Math.round(aqData.current?.us_aqi ?? computeUsAqiFromPm25(pm25));
    const tempC = Math.round((wxData.current?.temperature_2m ?? 2) * 10) / 10;
    const windSpeedKmh = Math.round((wxData.current?.wind_speed_10m ?? 7) * 10) / 10;
    const humidityPct = Math.round(wxData.current?.relative_humidity_2m ?? 70);

    const times = aqData.hourly?.time ?? [];
    const hourlyPm = aqData.hourly?.pm2_5 ?? [];
    const hourlyAqi = aqData.hourly?.us_aqi ?? [];
    const hourlyWind = wxData.hourly?.wind_speed_10m ?? [];

    const hourly: HourlyAirPoint[] = times.slice(0, 24).map((iso, idx) => {
      const hourPart = iso.split('T')[1]?.slice(0, 5) ?? `${String(idx).padStart(2, '0')}:00`;
      const pVal = Math.round((hourlyPm[idx] ?? pm25) * 10) / 10;
      const aVal = Math.round(hourlyAqi[idx] ?? computeUsAqiFromPm25(pVal));
      const wVal = Math.round((hourlyWind[idx] ?? windSpeedKmh) * 10) / 10;
      return {
        hourLabel: hourPart,
        hourIndex: idx,
        pm25: pVal,
        usAqi: aVal,
        windSpeedKmh: wVal,
      };
    });

    const inversion = calculateInversionRisk(windSpeedKmh, tempC, pm25);
    const drivers: string[] = [];
    if (no2 >= 35) drivers.push('Traffic & nitrogen dioxide exhaust');
    if (pm10 - pm25 >= 25) drivers.push('Coarse road dust & construction');
    if (tempC <= 5) drivers.push('Winter space heating emissions');
    if (windSpeedKmh <= 10) drivers.push('Low-wind atmospheric stagnation');
    if (drivers.length === 0) drivers.push('Urban background particulates');

    const regionParts = [place.admin1, place.country].filter(Boolean);

    return {
      cityName: place.name,
      regionLabel: regionParts.join(', ') || trimmed,
      latitude: place.latitude,
      longitude: place.longitude,
      usAqi,
      pm25,
      pm10,
      no2,
      tempC,
      windSpeedKmh,
      humidityPct,
      inversionRisk: inversion.level,
      inversionReason: inversion.reason,
      primaryPollutantDrivers: drivers,
      hourly: hourly.length > 0 ? hourly : PRESET_CITIES['Salt Lake City, US'].hourly,
      source: 'live',
      updatedAtIso: new Date().toISOString(),
    };
  } catch {
    if (presetKey) {
      return {
        ...PRESET_CITIES[presetKey],
        updatedAtIso: new Date().toISOString(),
      };
    }
    // Deterministic fallback for an unrecognised/offline city name
    const fallback = PRESET_CITIES['Salt Lake City, US'];
    return {
      ...fallback,
      cityName: trimmed.split(',')[0].trim() || fallback.cityName,
      regionLabel: `${trimmed} (Offline winter benchmark)`,
      source: 'benchmark',
      updatedAtIso: new Date().toISOString(),
    };
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/air-quality', async (req, res) => {
    const city = typeof req.query.city === 'string' ? req.query.city.trim() : '';
    if (!city) {
      return res.status(400).json({ error: 'Query parameter "city" is required.' });
    }
    try {
      const snapshot = await fetchLiveCityAir(city);
      return res.json(snapshot);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch air quality';
      return res.status(500).json({ error: msg });
    }
  });

  app.post('/api/plan', async (req, res) => {
    const { profile, air } = req.body as {
      profile?: HouseholdProfile;
      air?: CityAirSnapshot;
    };

    if (!profile || !air || !profile.city) {
      return res.status(400).json({
        error: 'Both household profile and current air snapshot are required.',
      });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured in Settings > Secrets. Add a Gemini API key to generate personalized AI plans.',
      });
    }

    const bestWindow = findBestVentilationWindow(air.hourly);

    const prompt = `Create a deeply practical, location-tailored winter smog and urban air pollution action plan for this household.

LOCATION & CURRENT AIR CONDITIONS:
- City: ${air.cityName} (${air.regionLabel})
- US AQI: ${air.usAqi} | PM2.5: ${air.pm25} µg/m³ | PM10: ${air.pm10} µg/m³ | NO2: ${air.no2} µg/m³
- Temperature: ${air.tempC}°C | Wind: ${air.windSpeedKmh} km/h | Humidity: ${air.humidityPct}%
- Thermal Inversion Risk: ${air.inversionRisk} (${air.inversionReason})
- Best 2-hour dispersion/ventilation window today: ${bestWindow.startLabel}–${bestWindow.endLabel} (avg ${bestWindow.avgPm25} µg/m³, US AQI ${bestWindow.avgUsAqi})
- Primary local drivers: ${air.primaryPollutantDrivers.join(', ')}

HOUSEHOLD & LIFESTYLE PROFILE:
- Household size: ${profile.householdSize} people
- Health sensitivity: ${profile.sensitivity}
- Home type: ${profile.homeType}
- Primary heating: ${profile.heating}
- Daily commute mode: ${profile.commute}
- Community role: ${profile.communityRole}

REQUIREMENTS:
1. Return exactly 6 high-impact, realistic actions covering:
   - 2 "routine" items (timed to Morning and Midday windows around the ${bestWindow.startLabel}–${bestWindow.endLabel} dispersion trough)
   - 2 "indoor_hack" items (specific to their ${profile.homeType} and ${profile.heating}, e.g. MERV-13 DIY cube, range hood/induction cooking, door-sweep positive sealing, HEPA bedroom placement)
   - 2 "sustainable_swap" items (addressing their ${profile.commute} and ${profile.heating} emissions)
2. Every single action MUST include a crystal-clear, science-grounded "whyItMatters" explanation describing the direct cause-and-effect impact of their choice on personal inhaled dose or neighborhood winter smog precursors.
3. Provide realistic numeric estimates for pm25AvoidedGramsPerDay (0 to 25), co2eSavedKgPerWeek (0 to 35), and exposureDropPct (5 to 60).
4. Include a concise "communityTip" tailored to their role (${profile.communityRole}).`;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are ClearWinter, an environmental health and urban air quality specialist. Give calm, evidence-based, practical advice tailored to winter temperature inversions, PM2.5, NO2, and residential heating/commute emissions. Avoid alarmism and vague platitudes; always connect actions to measurable physical mechanisms.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING },
              situationBrief: { type: Type.STRING },
              bestVentilationWindowNote: { type: Type.STRING },
              communityTip: { type: Type.STRING },
              actions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    kind: {
                      type: Type.STRING,
                      description: 'Must be one of: routine, indoor_hack, sustainable_swap',
                    },
                    window: {
                      type: Type.STRING,
                      description: 'Must be one of: Morning, Midday, Evening, Commute & Heating',
                    },
                    title: { type: Type.STRING },
                    actionSteps: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    directImpactSummary: { type: Type.STRING },
                    whyItMatters: { type: Type.STRING },
                    pm25AvoidedGramsPerDay: { type: Type.NUMBER },
                    co2eSavedKgPerWeek: { type: Type.NUMBER },
                    exposureDropPct: { type: Type.NUMBER },
                    costEstimate: { type: Type.STRING },
                  },
                  required: [
                    'id',
                    'kind',
                    'window',
                    'title',
                    'actionSteps',
                    'directImpactSummary',
                    'whyItMatters',
                    'pm25AvoidedGramsPerDay',
                    'co2eSavedKgPerWeek',
                    'exposureDropPct',
                    'costEstimate',
                  ],
                },
              },
            },
            required: [
              'headline',
              'situationBrief',
              'bestVentilationWindowNote',
              'communityTip',
              'actions',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as Omit<
        TailoredPlan,
        'generatedBy' | 'generatedAtIso'
      >;

      if (!Array.isArray(parsed.actions) || parsed.actions.length === 0) {
        throw new Error('Model returned an empty action plan.');
      }

      const validKinds = new Set(['routine', 'indoor_hack', 'sustainable_swap']);
      const validWindows = new Set(['Morning', 'Midday', 'Evening', 'Commute & Heating']);

      const normalizedPlan: TailoredPlan = {
        headline: parsed.headline,
        situationBrief: parsed.situationBrief,
        bestVentilationWindowNote: parsed.bestVentilationWindowNote,
        communityTip: parsed.communityTip,
        actions: parsed.actions.map((item, idx) => ({
          id: item.id || `ai-action-${idx + 1}`,
          kind: validKinds.has(item.kind) ? item.kind : 'routine',
          window: validWindows.has(item.window) ? item.window : 'Morning',
          title: item.title,
          actionSteps: Array.isArray(item.actionSteps) ? item.actionSteps.slice(0, 3) : [],
          directImpactSummary: item.directImpactSummary,
          whyItMatters: item.whyItMatters,
          pm25AvoidedGramsPerDay: Math.max(0, Math.min(40, Number(item.pm25AvoidedGramsPerDay) || 0)),
          co2eSavedKgPerWeek: Math.max(0, Math.min(60, Number(item.co2eSavedKgPerWeek) || 0)),
          exposureDropPct: Math.max(0, Math.min(65, Number(item.exposureDropPct) || 5)),
          costEstimate: item.costEstimate || '$0',
        })),
        generatedBy: 'gemini',
        generatedAtIso: new Date().toISOString(),
      };

      return res.json(normalizedPlan);
    } catch (err) {
      const { status, message } = extractGeminiError(err);
      return res.status(status).json({ error: message });
    }
  });

  app.post('/api/ask', async (req, res) => {
    const {
      question,
      profile,
      air,
      adoptedTitles,
      history,
      rolePersona,
      speedMode,
    } = req.body as {
      question?: string;
      profile?: HouseholdProfile;
      air?: CityAirSnapshot;
      adoptedTitles?: string[];
      history?: Array<{ role: 'user' | 'assistant'; content: string }>;
      rolePersona?: ChatbotRole;
      speedMode?: ChatSpeedMode;
    };

    if (!question || !question.trim()) {
      return res.status(400).json({ error: 'Please enter a question.' });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured in Settings > Secrets. Add a Gemini API key to chat with the advisor.',
      });
    }

    const activeRole =
      rolePersona && rolePersona in CHATBOT_ROLES
        ? CHATBOT_ROLES[rolePersona]
        : CHATBOT_ROLES.family_health;
    const model = resolveChatModel(speedMode === 'fast' ? 'fast' : 'balanced');

    const bestWindow = air ? findBestVentilationWindow(air.hourly) : null;
    const contextBlock =
      air && profile
        ? `Current Household & Air Context:
- City: ${air.cityName} (${air.regionLabel}), US AQI ${air.usAqi}, PM2.5 ${air.pm25} µg/m³, Temp ${air.tempC}°C, Wind ${air.windSpeedKmh} km/h, Inversion Risk: ${air.inversionRisk}
- Safest ventilation/outdoor window today: ${bestWindow?.startLabel}–${bestWindow?.endLabel} (avg ${bestWindow?.avgPm25} µg/m³)
- Household: ${profile.householdSize} people, sensitivity=${profile.sensitivity}, home=${profile.homeType}, heating=${profile.heating}, commute=${profile.commute}, role=${profile.communityRole}
- Adopted actions: ${adoptedTitles && adoptedTitles.length > 0 ? adoptedTitles.join('; ') : 'None selected yet'}`
        : 'No city context provided.';

    const systemInstruction = `${activeRole.systemInstruction}

${contextBlock}

Guidelines:
- Maintain natural multi-turn continuity with previous messages in this conversation.
- Give specific, actionable advice grounded in building science and urban winter air chemistry. Never fabricate telemetry.
- Keep responses concise (2–3 short paragraphs or crisp bullets) and always explain the Direct Impact of recommended choices.`;

    const geminiHistory = buildGeminiChatHistory(history ?? []);

    try {
      const chat = ai.chats.create({
        model,
        history: geminiHistory,
        config: {
          systemInstruction,
          ...(model === 'gemini-4-hydrogen'
            ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : {}),
        },
      });

      const response = await chat.sendMessage({
        message: question.trim(),
      });

      return res.json({
        answer: (response.text ?? '').trim() || 'No response generated.',
        answeredAtIso: new Date().toISOString(),
        modelUsed: model,
      });
    } catch (err) {
      const { status, message } = extractGeminiError(err);
      return res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ClearWinter server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
