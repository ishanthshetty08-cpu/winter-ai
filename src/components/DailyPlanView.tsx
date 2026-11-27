import React, { useState } from 'react';
import {
  Check,
  Loader2,
  RefreshCw,
  AlertCircle,
  Users,
} from 'lucide-react';
import type {
  ActionItem,
  ActionWindow,
  CityAirSnapshot,
  TailoredPlan,
} from '../types/air';
import type { ImpactSummary } from '../utils/impactMath';

interface DailyPlanViewProps {
  air: CityAirSnapshot;
  plan: TailoredPlan;
  adoptedIds: string[];
  impact: ImpactSummary;
  isGenerating: boolean;
  planError: string | null;
  onToggleAdopt: (actionId: string) => void;
  onGeneratePlan: () => void;
  onOpenIndoorHacks: () => void;
}

const KIND_LABELS: Record<ActionItem['kind'], string> = {
  routine: 'Low-Emission Routine',
  indoor_hack: 'Indoor Air Hack',
  sustainable_swap: 'Sustainable Alternative',
};

const WINDOW_FILTERS: Array<'All' | ActionWindow> = [
  'All',
  'Morning',
  'Midday',
  'Evening',
  'Commute & Heating',
];

export const DailyPlanView: React.FC<DailyPlanViewProps> = ({
  air,
  plan,
  adoptedIds,
  impact,
  isGenerating,
  planError,
  onToggleAdopt,
  onGeneratePlan,
  onOpenIndoorHacks,
}) => {
  const [windowFilter, setWindowFilter] = useState<'All' | ActionWindow>('All');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const adoptedSet = new Set(adoptedIds);
  const filteredActions =
    windowFilter === 'All'
      ? plan.actions
      : plan.actions.filter((a) => a.window === windowFilter);

  return (
    <div className="space-y-6">
      {/* Editorial Winter Inversion Hero Card */}
      <section className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-900 min-h-[220px] flex flex-col justify-end">
        {!heroImgFailed ? (
          <img
            src="/src/assets/images/winter_inversion_valley_1795759944917.jpg"
            alt={`Winter temperature inversion haze over ${air.cityName} valley`}
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-br from-slate-800 via-slate-900 to-teal-950"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-slate-950/20"
        />

        <div className="relative z-10 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-teal-300 tracking-wide">
              {air.cityName} · {air.inversionRisk} inversion risk ·{' '}
              {plan.generatedBy === 'gemini' ? 'AI-tailored guidance' : 'Baseline winter plan'}
            </p>
            <h1 className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-white leading-tight">
              {plan.headline}
            </h1>
            <p className="mt-2.5 text-sm text-slate-200 leading-relaxed max-w-[65ch]">
              {plan.situationBrief}
            </p>
          </div>

          <div className="shrink-0">
            <button
              type="button"
              onClick={onGeneratePlan}
              disabled={isGenerating}
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] text-sm font-medium bg-teal-600 hover:bg-teal-500 text-white rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Tailoring Plan...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" aria-hidden="true" />
                  <span>Generate Tailored Plan</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {planError && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3 text-sm text-red-800"
        >
          <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-medium">Unable to refresh AI plan</p>
            <p className="text-xs text-red-700 mt-0.5">{planError}</p>
          </div>
        </div>
      )}

      {/* 4-Column Direct Impact KPI Strip */}
      <section
        aria-label="Adopted choices direct impact summary"
        className="grid grid-cols-2 xl:grid-cols-4 gap-4"
      >
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Inhaled PM2.5 reduction</p>
          <p
            data-testid="metric-exposure-drop"
            className="mt-1 font-mono text-2xl font-semibold text-teal-800 tabular-nums"
          >
            -{impact.inhaledExposureDropPct}%
          </p>
          <p className="mt-1 text-xs text-slate-600 tabular-nums">
            {impact.adoptedCount} of {impact.totalCount} actions active
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Est. indoor PM2.5</p>
          <p
            data-testid="metric-indoor-pm25"
            className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums"
          >
            {impact.estimatedIndoorPm25} µg/m³
          </p>
          <p className="mt-1 text-xs text-slate-600 tabular-nums">
            vs {air.pm25} µg/m³ outdoor
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">PM2.5 avoided daily</p>
          <p
            data-testid="metric-pm25-avoided"
            className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums"
          >
            {impact.pm25AvoidedGramsPerDay} g
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Local soot &amp; exhaust prevented
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Weekly CO₂e prevented</p>
          <p
            data-testid="metric-co2e-saved"
            className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums"
          >
            {impact.co2eSavedKgPerWeek} kg
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Heating &amp; transit footprint
          </p>
        </div>
      </section>

      {/* Filter Bar + Action List */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Today’s Routines, Air Hacks &amp; Swaps
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {plan.bestVentilationWindowNote}
            </p>
          </div>

          <div
            role="group"
            aria-label="Filter actions by time of day or category"
            className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto shrink-0"
          >
            {WINDOW_FILTERS.map((filter) => {
              const isSelected = windowFilter === filter;
              return (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setWindowFilter(filter)}
                  aria-pressed={isSelected}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {filter}
                </button>
              );
            })}
          </div>
        </div>

        {isGenerating ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4" aria-busy="true">
            {[1, 2, 3, 4].map((skeleton) => (
              <div
                key={skeleton}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 animate-pulse"
              >
                <div className="h-3 w-48 bg-slate-200 rounded" />
                <div className="h-5 w-3/4 bg-slate-200 rounded" />
                <div className="h-12 w-full bg-slate-100 rounded" />
                <div className="h-16 w-full bg-slate-100 rounded" />
              </div>
            ))}
          </div>
        ) : filteredActions.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
            <p className="text-sm font-medium text-slate-900">
              No actions scheduled in the “{windowFilter}” window.
            </p>
            <button
              type="button"
              onClick={() => setWindowFilter('All')}
              className="mt-3 px-4 py-2 text-xs font-medium text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors"
            >
              Show All Actions
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredActions.map((action) => {
              const isAdopted = adoptedSet.has(action.id);
              return (
                <article
                  key={action.id}
                  data-testid={`action-card-${action.id}`}
                  className={`bg-white rounded-xl border p-5 flex flex-col justify-between transition-colors ${
                    isAdopted ? 'border-teal-600 bg-teal-50/20' : 'border-slate-200'
                  }`}
                >
                  <div>
                    {/* Unboxed inline metadata with typographic separators */}
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                      <span className="font-medium text-slate-700">
                        {action.window}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{KIND_LABELS[action.kind]}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {action.costEstimate}
                      </span>
                    </div>

                    <h3 className="mt-2 font-display text-base font-semibold text-slate-900 leading-snug">
                      {action.title}
                    </h3>

                    <ul className="mt-3 space-y-1.5 text-sm text-slate-700 list-disc pl-4">
                      {action.actionSteps.map((step, idx) => (
                        <li key={idx} className="leading-relaxed">
                          {step}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Direct Impact Explanation */}
                  <div className="mt-4 pt-3.5 border-t border-slate-100 space-y-2.5">
                    <div>
                      <p className="text-xs font-semibold text-teal-800">
                        Direct impact · {action.directImpactSummary}
                      </p>
                      <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                        {action.whyItMatters}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-1">
                      <span className="font-mono text-xs text-slate-500 tabular-nums">
                        -{action.exposureDropPct}% exposure · {action.pm25AvoidedGramsPerDay}g PM2.5/day
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleAdopt(action.id)}
                        aria-pressed={isAdopted}
                        aria-label={`${isAdopted ? 'Remove' : 'Adopt'} ${action.title}`}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                          isAdopted
                            ? 'bg-teal-700 text-white hover:bg-teal-800'
                            : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                        }`}
                      >
                        {isAdopted && (
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{isAdopted ? 'Adopted' : 'Adopt Action'}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Community Action Note & Cross-link to Indoor Hacks */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Users className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Community multiplier tip
            </h2>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed max-w-3xl">
              {plan.communityTip}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenIndoorHacks}
          className="px-4 py-2 min-h-[38px] text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
        >
          View Indoor Air Guide
        </button>
      </section>
    </div>
  );
};
