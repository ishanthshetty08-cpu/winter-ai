import type {
  CityAirSnapshot,
  HouseholdProfile,
  TailoredPlan,
} from '../types/air';

export const DEFAULT_PROFILE: HouseholdProfile = {
  city: 'Salt Lake City, US',
  householdSize: 4,
  sensitivity: 'young_children',
  homeType: 'detached_house',
  heating: 'natural_gas_furnace',
  commute: 'solo_gas_car',
  communityRole: 'parent_school_group',
};

function buildHourlyCurve(basePm25: number, windBase: number) {
  // Typical winter inversion diurnal profile: sharp morning rush & evening stagnation, afternoon trough
  const multipliers = [
    1.15, 1.1, 1.05, 1.02, 1.05, 1.18,
    1.34, 1.48, 1.42, 1.24, 1.02, 0.84,
    0.72, 0.64, 0.61, 0.68, 0.85, 1.12,
    1.36, 1.52, 1.56, 1.46, 1.32, 1.22,
  ];
  return multipliers.map((m, idx) => {
    const pm25 = Math.round(basePm25 * m * 10) / 10;
    const windSpeedKmh = Math.max(
      2,
      Math.round((windBase + (idx >= 12 && idx <= 15 ? 5 : 0)) * 10) / 10
    );
    const usAqi = Math.min(
      500,
      Math.round(
        pm25 <= 12
          ? (pm25 / 12) * 50
          : pm25 <= 35.4
            ? 51 + ((pm25 - 12.1) / 23.3) * 49
            : pm25 <= 55.4
              ? 101 + ((pm25 - 35.5) / 19.9) * 49
              : pm25 <= 150.4
                ? 151 + ((pm25 - 55.5) / 94.9) * 49
                : 201 + ((pm25 - 150.5) / 99.9) * 99
      )
    );
    return {
      hourLabel: `${String(idx).padStart(2, '0')}:00`,
      hourIndex: idx,
      pm25,
      usAqi,
      windSpeedKmh,
    };
  });
}

export const PRESET_CITIES: Record<string, CityAirSnapshot> = {
  'Salt Lake City, US': {
    cityName: 'Salt Lake City',
    regionLabel: 'Wasatch Front Basin, Utah',
    latitude: 40.7608,
    longitude: -111.891,
    usAqi: 158,
    pm25: 68.4,
    pm10: 84.0,
    no2: 46.2,
    tempC: -3.0,
    windSpeedKmh: 5.0,
    humidityPct: 76,
    inversionRisk: 'Severe',
    inversionReason:
      'Cold surface air (-3.0°C) and stagnant wind (5 km/h) beneath a valley lid are trapping traffic and heating emissions near ground level.',
    primaryPollutantDrivers: [
      'Cold-start vehicle exhaust',
      'Residential gas & wood heating',
      'Valley thermal inversion cap',
    ],
    hourly: buildHourlyCurve(64, 4.5),
    source: 'benchmark',
    updatedAtIso: '2026-11-26T16:00:00Z',
  },
  'New Delhi, IN': {
    cityName: 'New Delhi',
    regionLabel: 'Indo-Gangetic Plain, India',
    latitude: 28.6139,
    longitude: 77.209,
    usAqi: 248,
    pm25: 198.0,
    pm10: 312.0,
    no2: 68.5,
    tempC: 11.0,
    windSpeedKmh: 4.0,
    humidityPct: 81,
    inversionRisk: 'Severe',
    inversionReason:
      'Calm boundary wind (4 km/h) and overnight cooling lock dense urban PM2.5 and regional biomass smoke in the lower atmosphere.',
    primaryPollutantDrivers: [
      'Diesel freight & two-wheeler traffic',
      'Solid-fuel cooking & street burning',
      'Regional winter haze stagnation',
    ],
    hourly: buildHourlyCurve(178, 3.5),
    source: 'benchmark',
    updatedAtIso: '2026-11-26T16:00:00Z',
  },
  'Milan, IT': {
    cityName: 'Milan',
    regionLabel: 'Po Valley Basin, Italy',
    latitude: 45.4642,
    longitude: 9.19,
    usAqi: 142,
    pm25: 52.0,
    pm10: 69.0,
    no2: 51.0,
    tempC: 2.0,
    windSpeedKmh: 6.0,
    humidityPct: 84,
    inversionRisk: 'Severe',
    inversionReason:
      'Po Valley high-pressure cold pool (2.0°C, 6 km/h wind) restricts vertical mixing of urban traffic and pellet-heating particulates.',
    primaryPollutantDrivers: [
      'Biomass pellet & wood stoves',
      'Urban commuter congestion',
      'High-humidity secondary nitrates',
    ],
    hourly: buildHourlyCurve(50, 5.2),
    source: 'benchmark',
    updatedAtIso: '2026-11-26T16:00:00Z',
  },
  'Kraków, PL': {
    cityName: 'Kraków',
    regionLabel: 'Vistula Valley, Poland',
    latitude: 50.0647,
    longitude: 19.945,
    usAqi: 164,
    pm25: 79.5,
    pm10: 104.0,
    no2: 41.0,
    tempC: -1.5,
    windSpeedKmh: 5.5,
    humidityPct: 79,
    inversionRisk: 'Severe',
    inversionReason:
      'Sub-zero valley air (-1.5°C) with 5.5 km/h wind concentrates peri-urban solid-fuel heating smoke overnight.',
    primaryPollutantDrivers: [
      'Peri-urban solid-fuel boilers',
      'Cold-weather traffic emissions',
      'Vistula valley wind shelter',
    ],
    hourly: buildHourlyCurve(74, 4.8),
    source: 'benchmark',
    updatedAtIso: '2026-11-26T16:00:00Z',
  },
  'Fairbanks, US': {
    cityName: 'Fairbanks',
    regionLabel: 'Tanana Valley, Alaska',
    latitude: 64.8378,
    longitude: -147.7164,
    usAqi: 172,
    pm25: 94.0,
    pm10: 102.0,
    no2: 34.0,
    tempC: -18.0,
    windSpeedKmh: 3.0,
    humidityPct: 72,
    inversionRisk: 'Severe',
    inversionReason:
      'Extreme Arctic surface inversion (-18.0°C, 3 km/h) pins wood-stove smoke and cold-engine exhaust below 60 meters.',
    primaryPollutantDrivers: [
      'Residential cordwood heating',
      'Sub-zero vehicle cold starts',
      'Steep Arctic temperature inversion',
    ],
    hourly: buildHourlyCurve(88, 2.8),
    source: 'benchmark',
    updatedAtIso: '2026-11-26T16:00:00Z',
  },
};

export const INITIAL_BASELINE_PLAN: TailoredPlan = {
  headline: 'Protect young lungs and cut cold-start & heating spikes today',
  situationBrief:
    'During a severe winter inversion, morning rush-hour exhaust and overnight heating emissions stay trapped near street level until midday warming weakens the cap. Shifting errands to the 13:00–15:00 dispersion window while purifying indoor rooms prevents both acute exposure and neighborhood PM2.5 buildup.',
  bestVentilationWindowNote:
    'Open cross-windows for 12 minutes around 13:30–14:00 when outdoor PM2.5 dips to its daily low (~41 µg/m³), then re-seal before 16:30 evening buildup.',
  communityTip:
    'Coordinate an idle-free school drop-off zone: 20 parents turning off engines during a 5-minute winter pickup saves ~140 g of fine exhaust particulates per week right at child breathing height.',
  generatedBy: 'baseline',
  generatedAtIso: '2026-11-26T16:00:00Z',
  actions: [
    {
      id: 'act-morning-errands',
      kind: 'routine',
      window: 'Morning',
      title: 'Skip cold-engine warm-up idling & chain school drop-off',
      actionSteps: [
        'Start the car only when everyone is buckled in; modern fuel-injected engines warm faster under gentle driving after 20–30 seconds.',
        'Combine school drop-off with grocery pickup in one warm-engine loop rather than two cold starts 2 hours apart.',
      ],
      directImpactSummary: 'Avoids 3.4 g PM2.5/day · Saves 7.8 kg CO₂e/week · -12% roadside exposure',
      whyItMatters:
        'A cold catalytic converter takes 3–5 minutes to reach operating temperature, emitting up to 70% of a short winter trip’s particulate and VOC load in the first two miles.',
      pm25AvoidedGramsPerDay: 3.4,
      co2eSavedKgPerWeek: 7.8,
      exposureDropPct: 12,
      costEstimate: '$0',
    },
    {
      id: 'act-midday-purge',
      kind: 'routine',
      window: 'Midday',
      title: 'Shift outdoor kids’ play & home air exchange to 13:00–15:00',
      actionSteps: [
        'Schedule park walks or outdoor errands during the afternoon inversion trough (13:00–15:00) on side streets away from arterial roads.',
        'Crack opposite windows for 10–15 minutes at 13:30 to flush indoor CO₂, then close and turn filters back to medium.',
      ],
      directImpactSummary: 'Cuts outdoor inhaled PM2.5 dose by 24% · Zero extra energy cost',
      whyItMatters:
        'Afternoon solar warming lifts the inversion boundary layer slightly, dropping street-level PM2.5 by ~40% compared with 08:00 and 20:00 peaks.',
      pm25AvoidedGramsPerDay: 0.4,
      co2eSavedKgPerWeek: 1.5,
      exposureDropPct: 24,
      costEstimate: '$0',
    },
    {
      id: 'act-corsi-filter',
      kind: 'indoor_hack',
      window: 'Evening',
      title: 'Run a 4-filter MERV-13 DIY cube or HEPA unit in main living room',
      actionSteps: [
        'Place the air cleaner 1 meter from walls in the room where children spend evening hours; keep fan on medium-low overnight.',
        'Set HVAC fan to "On" only if equipped with a MERV-13 pleated filter, and inspect seal gaps around the filter slot with painter’s tape.',
      ],
      directImpactSummary: 'Reduces indoor PM2.5 by 52% · Protects overnight recovery',
      whyItMatters:
        'Continuous MERV-13/HEPA circulation achieves 4–5 air changes per hour, capturing sub-micron winter smog that seeps under exterior door sweeps.',
      pm25AvoidedGramsPerDay: 0,
      co2eSavedKgPerWeek: 0,
      exposureDropPct: 52,
      costEstimate: '$65 DIY / filter',
    },
    {
      id: 'act-kitchen-vent',
      kind: 'indoor_hack',
      window: 'Evening',
      title: 'Use electric kettle/induction & vented range hood on every meal',
      actionSteps: [
        'Run the exhaust hood at medium-high whenever simmering or searing, and boil water in an electric kettle instead of on gas burners.',
        'If your hood only recirculates, crack a nearby window briefly or position a portable purifier 2 meters away during cooking.',
      ],
      directImpactSummary: 'Cuts indoor NO₂ & ultrafine spikes by 22% · Saves 2.6 kg CO₂e/week',
      whyItMatters:
        'Unvented indoor cooking can push kitchen PM2.5 above 150 µg/m³ during sealed winter evenings, compounding outdoor smog already trapped in the home.',
      pm25AvoidedGramsPerDay: 1.2,
      co2eSavedKgPerWeek: 2.6,
      exposureDropPct: 22,
      costEstimate: '$0–$25 kettle',
    },
    {
      id: 'act-transit-swap',
      kind: 'sustainable_swap',
      window: 'Commute & Heating',
      title: 'Replace 2 solo car commutes/week with transit, carpool, or remote day',
      actionSteps: [
        'Coordinate a two-family school carpool on Tue/Thu or use commuter rail/bus for downtown trips when AQI exceeds 100.',
        'Pre-check transit wait times indoors so kids spend under 4 minutes waiting curb-side.',
      ],
      directImpactSummary: 'Avoids 4.8 g PM2.5/day avg · Saves 14.5 kg CO₂e/week',
      whyItMatters:
        'Removing two cold-start urban commutes per week shrinks brake-dust, tire wear, and tailpipe NOₓ that react in cold moist air to form ammonium nitrate PM2.5.',
      pm25AvoidedGramsPerDay: 4.8,
      co2eSavedKgPerWeek: 14.5,
      exposureDropPct: 10,
      costEstimate: 'Saves ~$18/wk fuel',
    },
    {
      id: 'act-thermostat-setback',
      kind: 'sustainable_swap',
      window: 'Commute & Heating',
      title: 'Drop thermostat 2°C with wool layers & seal drafty door sweeps',
      actionSteps: [
        'Lower daytime setpoint from 21°C to 19°C and use thermal curtains after dusk to keep warmth inside without running extra furnace cycles.',
        'Install $10 foam weatherstripping on exterior doors to block both heat loss and cold smog infiltration.',
      ],
      directImpactSummary: 'Avoids 2.1 g NOₓ/PM2.5 eq/day · Saves 11.2 kg CO₂e/week · -14% infiltration',
      whyItMatters:
        'Space heating accounts for up to 35% of winter urban NOₓ; cutting furnace runtime lowers outdoor secondary smog precursors while tight door seals block drafts.',
      pm25AvoidedGramsPerDay: 2.1,
      co2eSavedKgPerWeek: 11.2,
      exposureDropPct: 14,
      costEstimate: '$10 weatherstrip',
    },
  ],
};
