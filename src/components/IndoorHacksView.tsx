import React, { useState } from 'react';
import { Check, ShieldCheck, Wind } from 'lucide-react';
import type {
  CityAirSnapshot,
  HouseholdProfile,
  TailoredPlan,
} from '../types/air';
import { findBestVentilationWindow, type ImpactSummary } from '../utils/impactMath';

interface IndoorHacksViewProps {
  air: CityAirSnapshot;
  profile: HouseholdProfile;
  plan: TailoredPlan;
  adoptedIds: string[];
  impact: ImpactSummary;
  onToggleAdopt: (actionId: string) => void;
}

const CORSI_MATERIALS = [
  '1 standard 20-inch (50 cm) 3-speed box fan',
  '4 pleated MERV-13 furnace filters (20×20×1 or 20×20×2 in)',
  '1 roll of 2-inch painter’s tape or duct tape to seal every seam',
  'Cardboard shroud ring on fan face to eliminate air bypass',
];

export const IndoorHacksView: React.FC<IndoorHacksViewProps> = ({
  air,
  profile,
  plan,
  adoptedIds,
  impact,
  onToggleAdopt,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const adoptedSet = new Set(adoptedIds);
  const bestWindow = findBestVentilationWindow(air.hourly);
  const indoorActions = plan.actions.filter((a) => a.kind === 'indoor_hack');

  const unmitigatedIndoor = Math.round(air.pm25 * 0.68 * 10) / 10;
  const whoGuideline = 15;
  const indoorBarPct = Math.min(
    100,
    Math.round((impact.estimatedIndoorPm25 / Math.max(50, air.pm25)) * 100)
  );
  const unmitigatedBarPct = Math.min(
    100,
    Math.round((unmitigatedIndoor / Math.max(50, air.pm25)) * 100)
  );

  return (
    <div className="space-y-6">
      {/* Top Split: DIY Filter Guide + Image */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-5 relative min-h-[240px] bg-slate-100">
          {!imgFailed ? (
            <img
              src="/src/assets/images/indoor_air_purifier_guide_1795759944854.jpg"
              alt="DIY MERV-13 box fan air purifier running beside sealed winter living room window"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full lg:h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-slate-500 bg-gradient-to-br from-slate-100 to-teal-50">
              <Wind className="w-8 h-8 text-teal-700 mb-2" aria-hidden="true" />
              <span className="text-xs font-medium text-slate-700">
                MERV-13 DIY Air Cleaner Diagram
              </span>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 p-6 space-y-4">
          <div>
            <p className="text-xs font-medium text-teal-800">
              Indoor Air Quality Protocol · Tailored for {profile.homeType.replace('_', ' ')}
            </p>
            <h1 className="mt-1 font-display text-xl sm:text-2xl font-semibold text-slate-900">
              Build a Clean-Air Room on Any Budget
            </h1>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Even when windows stay closed during winter inversions, fine PM2.5 slips through door sweeps, bath vents, and chimney dampers. A 4-filter MERV-13 box fan cube delivers 450–600 CFM of clean air—matching commercial purifiers costing 5× more.
            </p>
          </div>

          <div className="pt-3 border-t border-slate-100">
            <h2 className="text-xs font-semibold text-slate-900">
              15-Minute DIY Corsi-Rosenthal Cube (~$65 total)
            </h2>
            <ul className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
              {CORSI_MATERIALS.map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Indoor vs Outdoor Exposure Comparison */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Estimated Indoor PM2.5 Exposure in {air.cityName}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Shows how your currently adopted indoor hacks lower breathable particulate levels compared with an unmitigated room.
            </p>
          </div>
          <span className="font-mono text-xs text-slate-600 tabular-nums shrink-0">
            WHO 24h target: ≤ {whoGuideline} µg/m³
          </span>
        </div>

        <div className="space-y-3">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-slate-600">Outdoor ambient PM2.5</span>
              <span className="font-mono font-medium text-slate-900 tabular-nums">
                {air.pm25} µg/m³
              </span>
            </div>
            <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-slate-400 rounded-full w-full" />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-slate-600">Unfiltered indoor air (~68% infiltration)</span>
              <span className="font-mono font-medium text-amber-800 tabular-nums">
                {unmitigatedIndoor} µg/m³
              </span>
            </div>
            <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                style={{ width: `${unmitigatedBarPct}%` }}
                className="h-full bg-amber-500 rounded-full transition-all duration-300"
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="font-medium text-teal-800">
                Your home with {impact.adoptedCount} active actions
              </span>
              <span className="font-mono font-semibold text-teal-800 tabular-nums">
                {impact.estimatedIndoorPm25} µg/m³ (-{impact.inhaledExposureDropPct}%)
              </span>
            </div>
            <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                style={{ width: `${indoorBarPct}%` }}
                className="h-full bg-teal-700 rounded-full transition-all duration-300"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Active Plan Indoor Hacks + Timed Ventilation Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {indoorActions.map((hack) => {
          const isAdopted = adoptedSet.has(hack.id);
          return (
            <article
              key={hack.id}
              className={`bg-white border rounded-xl p-5 flex flex-col justify-between ${
                isAdopted ? 'border-teal-600 bg-teal-50/20' : 'border-slate-200'
              }`}
            >
              <div>
                <p className="text-xs text-slate-500">
                  {hack.window} · {hack.costEstimate} · -{hack.exposureDropPct}% inhaled dose
                </p>
                <h3 className="mt-1.5 font-display text-base font-semibold text-slate-900">
                  {hack.title}
                </h3>
                <ul className="mt-3 space-y-1.5 text-sm text-slate-700 list-disc pl-4">
                  {hack.actionSteps.map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ul>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                <p className="text-xs text-slate-600">{hack.whyItMatters}</p>
                <button
                  type="button"
                  onClick={() => onToggleAdopt(hack.id)}
                  aria-pressed={isAdopted}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    isAdopted
                      ? 'bg-teal-700 text-white hover:bg-teal-800'
                      : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                  }`}
                >
                  {isAdopted && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                  <span>{isAdopted ? 'Active' : 'Activate'}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Timed Winter Ventilation Rule */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <h2 className="font-display text-base font-semibold text-slate-900">
          Precision Ventilation Schedule for Today
        </h2>
        <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="border border-slate-100 bg-slate-50 rounded-lg p-3.5">
            <p className="font-semibold text-slate-900">06:00–11:00 · Seal &amp; Filter</p>
            <p className="mt-1 text-slate-600 leading-relaxed">
              Morning rush exhaust is trapped under cold air. Keep exterior doors closed and run kitchen exhaust during breakfast.
            </p>
          </div>
          <div className="border border-teal-200 bg-teal-50/50 rounded-lg p-3.5">
            <p className="font-semibold text-teal-900">
              {bestWindow.startLabel}–{bestWindow.endLabel} · 12-Min Air Purge
            </p>
            <p className="mt-1 text-teal-800 leading-relaxed">
              Lowest outdoor PM2.5 today (~{bestWindow.avgPm25} µg/m³). Cross-open two opposite windows briefly to clear indoor CO₂.
            </p>
          </div>
          <div className="border border-slate-100 bg-slate-50 rounded-lg p-3.5">
            <p className="font-semibold text-slate-900">16:30–23:00 · Lock &amp; Recirculate</p>
            <p className="mt-1 text-slate-600 leading-relaxed">
              Evening heating smoke spikes rapidly after sunset. Close blinds/curtains and keep bedroom purifiers on medium-low.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
