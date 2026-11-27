import type {
  ActionItem,
  HourlyAirPoint,
  InversionRiskLevel,
} from '../types/air';

export interface AqiCategoryInfo {
  label: string;
  shortLabel: string;
  guidance: string;
  tone: 'good' | 'moderate' | 'sensitive' | 'unhealthy' | 'very_unhealthy' | 'hazardous';
}

export function getAqiCategory(usAqi: number): AqiCategoryInfo {
  if (!Number.isFinite(usAqi) || usAqi < 0) {
    return {
      label: 'Unavailable',
      shortLabel: 'N/A',
      guidance: 'Air quality reading is currently unavailable.',
      tone: 'moderate',
    };
  }
  if (usAqi <= 50) {
    return {
      label: 'Good',
      shortLabel: 'Good',
      guidance: 'Air is clear. Normal outdoor activity and cross-ventilation are safe.',
      tone: 'good',
    };
  }
  if (usAqi <= 100) {
    return {
      label: 'Moderate',
      shortLabel: 'Moderate',
      guidance: 'Acceptable overall; sensitive individuals should avoid vigorous roadside exercise.',
      tone: 'moderate',
    };
  }
  if (usAqi <= 150) {
    return {
      label: 'Unhealthy for Sensitive Groups',
      shortLabel: 'Sensitive Alert',
      guidance: 'Children, seniors, and anyone with asthma should limit prolonged outdoor exertion.',
      tone: 'sensitive',
    };
  }
  if (usAqi <= 200) {
    return {
      label: 'Unhealthy',
      shortLabel: 'Unhealthy',
      guidance: 'Keep windows sealed except during the midday dispersion trough; run indoor HEPA filtration.',
      tone: 'unhealthy',
    };
  }
  if (usAqi <= 300) {
    return {
      label: 'Very Unhealthy',
      shortLabel: 'Very Unhealthy',
      guidance: 'Health alert: shift commutes off peak smog hours, wear N95/KF94 outdoors, avoid burning wood.',
      tone: 'very_unhealthy',
    };
  }
  return {
    label: 'Hazardous',
    shortLabel: 'Hazardous',
    guidance: 'Emergency smog conditions: stay indoors with active filtration and eliminate all combustion.',
    tone: 'hazardous',
  };
}

export function calculateInversionRisk(
  windSpeedKmh: number,
  tempC: number,
  pm25: number
): { level: InversionRiskLevel; reason: string } {
  if (windSpeedKmh <= 7 && tempC <= 4 && pm25 >= 55) {
    return {
      level: 'Severe',
      reason: `Cold surface air (${tempC.toFixed(1)}°C) and stagnant wind (${windSpeedKmh.toFixed(0)} km/h) are trapping emissions near ground level.`,
    };
  }
  if (windSpeedKmh <= 12 && (tempC <= 8 || pm25 >= 30)) {
    return {
      level: 'Moderate',
      reason: `Light wind (${windSpeedKmh.toFixed(0)} km/h) slows vertical dispersion; morning and evening spikes are likely.`,
    };
  }
  return {
    level: 'Low',
    reason: `Breezier mixing (${windSpeedKmh.toFixed(0)} km/h) helps disperse urban exhaust and heating smoke.`,
  };
}

export interface VentilationWindow {
  startLabel: string;
  endLabel: string;
  avgPm25: number;
  avgUsAqi: number;
  hours: string[];
}

export function findBestVentilationWindow(
  hourly: HourlyAirPoint[]
): VentilationWindow {
  if (hourly.length === 0) {
    return {
      startLabel: '13:00',
      endLabel: '15:00',
      avgPm25: 0,
      avgUsAqi: 0,
      hours: ['13:00', '14:00'],
    };
  }
  if (hourly.length === 1) {
    return {
      startLabel: hourly[0].hourLabel,
      endLabel: hourly[0].hourLabel,
      avgPm25: Math.round(hourly[0].pm25),
      avgUsAqi: Math.round(hourly[0].usAqi),
      hours: [hourly[0].hourLabel],
    };
  }

  let bestIndex = 0;
  let bestAvgPm25 = Infinity;

  for (let i = 0; i < hourly.length - 1; i++) {
    const pairAvg = (hourly[i].pm25 + hourly[i + 1].pm25) / 2;
    if (pairAvg < bestAvgPm25) {
      bestAvgPm25 = pairAvg;
      bestIndex = i;
    }
  }

  const first = hourly[bestIndex];
  const second = hourly[bestIndex + 1];
  const endHourNum = (second.hourIndex + 1) % 24;
  const endLabel = `${String(endHourNum).padStart(2, '0')}:00`;

  return {
    startLabel: first.hourLabel,
    endLabel,
    avgPm25: Math.round(bestAvgPm25 * 10) / 10,
    avgUsAqi: Math.round((first.usAqi + second.usAqi) / 2),
    hours: [first.hourLabel, second.hourLabel],
  };
}

export interface ImpactSummary {
  adoptedCount: number;
  totalCount: number;
  pm25AvoidedGramsPerDay: number;
  co2eSavedKgPerWeek: number;
  inhaledExposureDropPct: number;
  estimatedIndoorPm25: number;
}

export function calculateImpactSummary(
  adoptedIds: string[],
  actions: ActionItem[],
  outdoorPm25: number
): ImpactSummary {
  const adoptedSet = new Set(adoptedIds);
  const adopted = actions.filter((a) => adoptedSet.has(a.id));

  const pm25AvoidedGramsPerDay =
    Math.round(
      adopted.reduce((sum, item) => sum + Math.max(0, item.pm25AvoidedGramsPerDay), 0) * 10
    ) / 10;

  const co2eSavedKgPerWeek =
    Math.round(
      adopted.reduce((sum, item) => sum + Math.max(0, item.co2eSavedKgPerWeek), 0) * 10
    ) / 10;

  // Exposure reduction compounds diminishingly so total drop never exceeds 88%
  const remainingExposureRatio = adopted.reduce((ratio, item) => {
    const drop = Math.min(0.65, Math.max(0, item.exposureDropPct) / 100);
    return ratio * (1 - drop);
  }, 1);

  const inhaledExposureDropPct = Math.round((1 - remainingExposureRatio) * 100);

  // Typical unmitigated winter building infiltration ratio ~0.68 of outdoor PM2.5
  const baselineIndoor = Math.max(4, outdoorPm25 * 0.68);
  const estimatedIndoorPm25 =
    Math.round(Math.max(2, baselineIndoor * remainingExposureRatio) * 10) / 10;

  return {
    adoptedCount: adopted.length,
    totalCount: actions.length,
    pm25AvoidedGramsPerDay,
    co2eSavedKgPerWeek,
    inhaledExposureDropPct,
    estimatedIndoorPm25,
  };
}

export interface CommunityImpactResult {
  households: number;
  fiveDayPm25AvoidedKg: number;
  weeklyCo2eAvoidedTonnes: number;
  equivalentCarMilesAvoided: number;
  woodFireHoursOffset: number;
}

export function calculateCommunityImpact(
  summary: ImpactSummary,
  households: number
): CommunityImpactResult {
  const safeHouseholds = Math.max(1, Math.round(households));
  // 5-day winter inversion episode
  const fiveDayPm25AvoidedKg =
    Math.round(((summary.pm25AvoidedGramsPerDay * 5 * safeHouseholds) / 1000) * 100) / 100;

  const weeklyCo2eAvoidedTonnes =
    Math.round(((summary.co2eSavedKgPerWeek * safeHouseholds) / 1000) * 100) / 100;

  // Avg passenger vehicle ~0.404 kg CO2e per mile
  const equivalentCarMilesAvoided = Math.round(
    (summary.co2eSavedKgPerWeek * safeHouseholds) / 0.404
  );

  // Avg residential wood fire emits ~15 g PM2.5/hr
  const woodFireHoursOffset = Math.round(
    (summary.pm25AvoidedGramsPerDay * 5 * safeHouseholds) / 15
  );

  return {
    households: safeHouseholds,
    fiveDayPm25AvoidedKg,
    weeklyCo2eAvoidedTonnes,
    equivalentCarMilesAvoided,
    woodFireHoursOffset,
  };
}

export function computeUsAqiFromPm25(pm25: number): number {
  const c = Math.max(0, Math.floor(pm25 * 10) / 10);
  const breakpoints: Array<[number, number, number, number]> = [
    [0.0, 12.0, 0, 50],
    [12.1, 35.4, 51, 100],
    [35.5, 55.4, 101, 150],
    [55.5, 150.4, 151, 200],
    [150.5, 250.4, 201, 300],
    [250.5, 350.4, 301, 400],
    [350.5, 500.4, 401, 500],
  ];
  for (const [cLow, cHigh, iLow, iHigh] of breakpoints) {
    if (c <= cHigh) {
      return Math.round(((iHigh - iLow) / (cHigh - cLow)) * (c - cLow) + iLow);
    }
  }
  return 500;
}
