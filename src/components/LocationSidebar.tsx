import React, { useState } from 'react';
import {
  MapPin,
  Search,
  Wind,
  Thermometer,
  AlertTriangle,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import type { CityAirSnapshot, HouseholdProfile } from '../types/air';
import { getAqiCategory, findBestVentilationWindow } from '../utils/impactMath';
import { PRESET_CITIES } from '../data/presets';
import { HourlyChart } from './HourlyChart';

interface LocationSidebarProps {
  air: CityAirSnapshot;
  profile: HouseholdProfile;
  isFetchingAir: boolean;
  airError: string | null;
  onSelectCity: (city: string) => void;
  onOpenProfile: () => void;
}

const SENSITIVITY_LABELS: Record<HouseholdProfile['sensitivity'], string> = {
  standard: 'General adult household',
  young_children: 'Young children at home',
  seniors_or_asthma: 'Asthma or senior sensitivity',
  pregnant_or_cardiac: 'Pregnancy / respiratory care',
};

const HEATING_LABELS: Record<HouseholdProfile['heating'], string> = {
  wood_stove_or_fireplace: 'Wood stove / fireplace',
  natural_gas_furnace: 'Natural gas furnace',
  electric_heat_pump: 'Electric heat pump',
  district_or_radiator: 'District / radiant heat',
};

const COMMUTE_LABELS: Record<HouseholdProfile['commute'], string> = {
  solo_gas_car: 'Solo gas car',
  carpool_or_hybrid: 'Carpool / hybrid',
  public_transit: 'Public transit',
  walk_or_ebike: 'Walk / e-bike',
  work_from_home: 'Work from home',
};

export const LocationSidebar: React.FC<LocationSidebarProps> = ({
  air,
  profile,
  isFetchingAir,
  airError,
  onSelectCity,
  onOpenProfile,
}) => {
  const [cityInput, setCityInput] = useState('');
  const aqiInfo = getAqiCategory(air.usAqi);
  const bestWindow = findBestVentilationWindow(air.hourly);

  const toneStyles: Record<typeof aqiInfo.tone, string> = {
    good: 'text-emerald-800 bg-emerald-50 border-emerald-200',
    moderate: 'text-amber-800 bg-amber-50 border-amber-200',
    sensitive: 'text-orange-800 bg-orange-50 border-orange-200',
    unhealthy: 'text-red-800 bg-red-50 border-red-200',
    very_unhealthy: 'text-purple-800 bg-purple-50 border-purple-200',
    hazardous: 'text-rose-900 bg-rose-100 border-rose-300',
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (cityInput.trim()) {
      onSelectCity(cityInput.trim());
      setCityInput('');
    }
  };

  return (
    <aside
      aria-label="Local air conditions and household profile"
      className="w-full lg:w-[300px] shrink-0 space-y-5"
    >
      {/* City Search & Live Telemetry Card */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <form onSubmit={handleSubmit} className="space-y-2.5">
          <label
            htmlFor="city-search-input"
            className="block text-xs font-medium text-slate-700"
          >
            Location &amp; winter smog monitor
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1 min-w-0">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="city-search-input"
                type="text"
                value={cityInput}
                onChange={(e) => setCityInput(e.target.value)}
                placeholder="Search any city..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-teal-700 focus:ring-1 focus:ring-teal-700"
              />
            </div>
            <button
              type="submit"
              disabled={isFetchingAir || !cityInput.trim()}
              className="px-3 py-2 min-h-[38px] text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              {isFetchingAir ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-label="Loading" />
              ) : (
                'Check'
              )}
            </button>
          </div>
        </form>

        {/* Quick Winter Smog City Presets */}
        <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Winter city presets">
          {Object.keys(PRESET_CITIES).map((presetKey) => {
            const shortName = PRESET_CITIES[presetKey].cityName;
            const isCurrent =
              air.cityName.toLowerCase() === shortName.toLowerCase();
            return (
              <button
                key={presetKey}
                type="button"
                onClick={() => onSelectCity(presetKey)}
                disabled={isFetchingAir}
                className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  isCurrent
                    ? 'bg-teal-700 text-white font-medium'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {shortName}
              </button>
            );
          })}
        </div>

        {airError && (
          <p role="alert" className="mt-3 text-xs text-red-700">
            {airError}
          </p>
        )}

        {/* Active City Readout */}
        <div className="mt-5 pt-4 border-t border-slate-100">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-slate-900 font-display font-semibold text-base">
                <MapPin className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                <span className="truncate">{air.cityName}</span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5 truncate">
                {air.regionLabel} · {air.source === 'live' ? 'Live telemetry' : 'Winter benchmark'}
              </p>
            </div>
          </div>

          {/* AQI Banner (Semantic color + explicit text label) */}
          <div
            className={`mt-4 rounded-lg border px-3.5 py-3 ${toneStyles[aqiInfo.tone]}`}
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-medium">US AQI</span>
              <span className="text-xs font-semibold">{aqiInfo.label}</span>
            </div>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
              <span
                data-testid="sidebar-aqi-value"
                className="font-mono text-3xl font-semibold tabular-nums"
              >
                {air.usAqi}
              </span>
              <span className="font-mono text-xs tabular-nums flex flex-wrap items-center gap-x-1.5">
                <span className="whitespace-nowrap">PM2.5 {air.pm25} µg/m³</span>
                <span aria-hidden="true">·</span>
                <span className="whitespace-nowrap">NO₂ {air.no2}</span>
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed opacity-90">
              {aqiInfo.guidance}
            </p>
          </div>

          {/* Weather & Inversion Metrics */}
          <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
            <div className="border border-slate-100 bg-slate-50 rounded-lg px-3 py-2">
              <dt className="text-slate-500 flex items-center gap-1">
                <Thermometer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Temperature</span>
              </dt>
              <dd className="font-mono text-sm font-medium text-slate-900 mt-0.5 tabular-nums">
                {air.tempC.toFixed(1)} °C
              </dd>
            </div>
            <div className="border border-slate-100 bg-slate-50 rounded-lg px-3 py-2">
              <dt className="text-slate-500 flex items-center gap-1">
                <Wind className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Surface wind</span>
              </dt>
              <dd className="font-mono text-sm font-medium text-slate-900 mt-0.5 tabular-nums">
                {air.windSpeedKmh.toFixed(1)} km/h
              </dd>
            </div>
          </dl>

          {/* Inversion Risk */}
          <div className="mt-4 pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-medium text-slate-700 flex items-center gap-1.5">
                {air.inversionRisk === 'Severe' ? (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                )}
                <span>Inversion trapping</span>
              </span>
              <span className="font-semibold text-slate-900">
                {air.inversionRisk}
              </span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {air.inversionReason}
            </p>
          </div>

          {/* 24h Hourly Chart */}
          <div className="mt-4 pt-4 border-t border-slate-100">
            <HourlyChart hourly={air.hourly} bestWindow={bestWindow} />
          </div>
        </div>
      </section>

      {/* Active Household Summary */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Household profile
          </h2>
          <button
            type="button"
            onClick={onOpenProfile}
            className="text-xs font-medium text-teal-700 hover:text-teal-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded"
          >
            Edit
          </button>
        </div>
        <dl className="space-y-2 text-xs">
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500">Members</dt>
            <dd className="font-medium text-slate-900 tabular-nums">
              {profile.householdSize} people
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500">Sensitivity</dt>
            <dd className="font-medium text-slate-900 text-right">
              {SENSITIVITY_LABELS[profile.sensitivity]}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500">Heating</dt>
            <dd className="font-medium text-slate-900 text-right">
              {HEATING_LABELS[profile.heating]}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500">Commute</dt>
            <dd className="font-medium text-slate-900 text-right">
              {COMMUTE_LABELS[profile.commute]}
            </dd>
          </div>
        </dl>
      </section>
    </aside>
  );
};
