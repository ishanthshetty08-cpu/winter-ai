export type SensitivityLevel =
  | 'standard'
  | 'young_children'
  | 'seniors_or_asthma'
  | 'pregnant_or_cardiac';

export type HomeType = 'apartment' | 'townhouse' | 'detached_house';

export type HeatingType =
  | 'wood_stove_or_fireplace'
  | 'natural_gas_furnace'
  | 'electric_heat_pump'
  | 'district_or_radiator';

export type CommuteMode =
  | 'solo_gas_car'
  | 'carpool_or_hybrid'
  | 'public_transit'
  | 'walk_or_ebike'
  | 'work_from_home';

export type CommunityRole =
  | 'household'
  | 'parent_school_group'
  | 'neighborhood_lead';

export interface HouseholdProfile {
  city: string;
  householdSize: number;
  sensitivity: SensitivityLevel;
  homeType: HomeType;
  heating: HeatingType;
  commute: CommuteMode;
  communityRole: CommunityRole;
}

export interface HourlyAirPoint {
  hourLabel: string; // e.g., "06:00"
  hourIndex: number; // 0..23
  pm25: number;      // µg/m³
  usAqi: number;
  windSpeedKmh: number;
}

export type InversionRiskLevel = 'Low' | 'Moderate' | 'Severe';

export interface CityAirSnapshot {
  cityName: string;
  regionLabel: string;
  latitude: number;
  longitude: number;
  usAqi: number;
  pm25: number;
  pm10: number;
  no2: number;
  tempC: number;
  windSpeedKmh: number;
  humidityPct: number;
  inversionRisk: InversionRiskLevel;
  inversionReason: string;
  primaryPollutantDrivers: string[];
  hourly: HourlyAirPoint[];
  source: 'live' | 'benchmark';
  updatedAtIso: string;
}

export type ActionWindow = 'Morning' | 'Midday' | 'Evening' | 'Commute & Heating';

export interface ActionItem {
  id: string;
  kind: 'routine' | 'indoor_hack' | 'sustainable_swap';
  window: ActionWindow;
  title: string;
  actionSteps: string[];
  directImpactSummary: string;
  whyItMatters: string;
  pm25AvoidedGramsPerDay: number;
  co2eSavedKgPerWeek: number;
  exposureDropPct: number;
  costEstimate: string;
}

export interface TailoredPlan {
  headline: string;
  situationBrief: string;
  bestVentilationWindowNote: string;
  communityTip: string;
  actions: ActionItem[];
  generatedBy: 'gemini' | 'baseline';
  generatedAtIso: string;
}

export type ChatbotRole =
  | 'family_health'
  | 'indoor_engineer'
  | 'community_organizer';

export type ChatSpeedMode = 'balanced' | 'fast';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestampIso: string;
  modelUsed?: string;
}
