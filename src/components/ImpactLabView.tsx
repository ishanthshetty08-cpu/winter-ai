import React from 'react';
import { Check } from 'lucide-react';
import type { TailoredPlan } from '../types/air';
import {
  calculateCommunityImpact,
  type ImpactSummary,
} from '../utils/impactMath';

interface ImpactLabViewProps {
  plan: TailoredPlan;
  adoptedIds: string[];
  impact: ImpactSummary;
  communityHouseholds: number;
  onChangeHouseholds: (count: number) => void;
  onToggleAdopt: (actionId: string) => void;
}

const HOUSEHOLD_PRESETS = [25, 100, 250, 500];

export const ImpactLabView: React.FC<ImpactLabViewProps> = ({
  plan,
  adoptedIds,
  impact,
  communityHouseholds,
  onChangeHouseholds,
  onToggleAdopt,
}) => {
  const adoptedSet = new Set(adoptedIds);
  const community = calculateCommunityImpact(impact, communityHouseholds);

  return (
    <div className="space-y-6">
      {/* Header & Summary */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <h1 className="font-display text-xl sm:text-2xl font-semibold text-slate-900">
          Direct Impact &amp; Community Multiplier Lab
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 max-w-3xl leading-relaxed">
          Individual choices immediately reduce what your family inhales indoors—and when adopted across a school, apartment block, or neighborhood during a 5-day winter inversion, small habits prevent kilograms of fine particulates from ever entering the air basin.
        </p>

        {/* Community Scale Controls */}
        <div className="mt-6 pt-5 border-t border-slate-100">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <label
              htmlFor="community-households-slider"
              className="text-sm font-medium text-slate-900"
            >
              Simulate neighborhood adoption:{' '}
              <span
                data-testid="community-household-count"
                className="font-mono font-semibold text-teal-800 tabular-nums"
              >
                {community.households} households
              </span>
            </label>

            <div className="flex items-center gap-1.5">
              {HOUSEHOLD_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onChangeHouseholds(preset)}
                  className={`px-2.5 py-1 text-xs font-mono rounded-md transition-colors tabular-nums ${
                    community.households === preset
                      ? 'bg-teal-700 text-white font-medium'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <input
            id="community-households-slider"
            type="range"
            min={10}
            max={1000}
            step={5}
            value={communityHouseholds}
            onChange={(e) => onChangeHouseholds(Number(e.target.value))}
            className="mt-3 w-full accent-teal-700 cursor-pointer"
          />

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="border border-slate-200 rounded-lg p-4 bg-slate-50/70">
              <p className="text-xs text-slate-500">5-day inversion PM2.5 avoided</p>
              <p
                data-testid="community-pm25-kg"
                className="mt-1 font-mono text-2xl font-semibold text-teal-800 tabular-nums"
              >
                {community.fiveDayPm25AvoidedKg.toFixed(1)} kg
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Fine soot prevented in local airshed
              </p>
            </div>

            <div className="border border-slate-200 rounded-lg p-4 bg-slate-50/70">
              <p className="text-xs text-slate-500">Weekly CO₂e prevented</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {community.weeklyCo2eAvoidedTonnes.toFixed(2)} t
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Metric tonnes across {community.households} homes
              </p>
            </div>

            <div className="border border-slate-200 rounded-lg p-4 bg-slate-50/70">
              <p className="text-xs text-slate-500">Equivalent car miles avoided</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {community.equivalentCarMilesAvoided.toLocaleString()} mi
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Weekly passenger tailpipe offset
              </p>
            </div>

            <div className="border border-slate-200 rounded-lg p-4 bg-slate-50/70">
              <p className="text-xs text-slate-500">Wood-fire hours offset</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {community.woodFireHoursOffset.toLocaleString()} hrs
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Equivalent fireplace smoke prevented
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Choice-by-Choice Impact Ledger */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Household Impact Ledger
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Toggle actions to test how each routine or sustainable swap changes your personal &amp; community totals.
            </p>
          </div>
          <span className="font-mono text-xs font-medium text-slate-700 tabular-nums shrink-0">
            {impact.adoptedCount}/{impact.totalCount} active
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                <th className="py-3 px-6">Action &amp; Direct Mechanism</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Exposure Drop</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">PM2.5 Avoided</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">CO₂e / wk</th>
                <th className="py-3 px-6 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {plan.actions.map((action) => {
                const isAdopted = adoptedSet.has(action.id);
                return (
                  <tr
                    key={action.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-3.5 px-6 max-w-md">
                      <p className="font-medium text-slate-900">{action.title}</p>
                      <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                        {action.whyItMatters}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-800 tabular-nums whitespace-nowrap">
                      -{action.exposureDropPct}%
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-800 tabular-nums whitespace-nowrap">
                      {action.pm25AvoidedGramsPerDay} g/d
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-800 tabular-nums whitespace-nowrap">
                      {action.co2eSavedKgPerWeek} kg
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => onToggleAdopt(action.id)}
                        aria-pressed={isAdopted}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                          isAdopted
                            ? 'bg-teal-700 text-white hover:bg-teal-800'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {isAdopted && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                        <span>{isAdopted ? 'Adopted' : 'Adopt'}</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
