import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import type {
  CommuteMode,
  CommunityRole,
  HeatingType,
  HomeType,
  HouseholdProfile,
  SensitivityLevel,
} from '../types/air';

interface ProfileModalProps {
  isOpen: boolean;
  profile: HouseholdProfile;
  onClose: () => void;
  onSave: (updated: HouseholdProfile, regeneratePlan: boolean) => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  profile,
  onClose,
  onSave,
}) => {
  const [draft, setDraft] = useState<HouseholdProfile>(profile);

  useEffect(() => {
    setDraft(profile);
  }, [profile, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.city.trim()) return;
    onSave({ ...draft, city: draft.city.trim() }, true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
    >
      <div className="w-full max-w-xl bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2
            id="profile-modal-title"
            className="font-display text-lg font-semibold text-slate-900"
          >
            Household &amp; Lifestyle Profile
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile dialog"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="profile-city"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                City or neighborhood
              </label>
              <input
                id="profile-city"
                type="text"
                required
                value={draft.city}
                onChange={(e) => setDraft({ ...draft, city: e.target.value })}
                placeholder="e.g., Salt Lake City, Milan, New Delhi"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700 focus:ring-1 focus:ring-teal-700"
              />
            </div>

            <div>
              <label
                htmlFor="profile-size"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Household size
              </label>
              <input
                id="profile-size"
                type="number"
                min={1}
                max={15}
                value={draft.householdSize}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    householdSize: Math.max(1, Number(e.target.value) || 1),
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg tabular-nums focus:outline-none focus:border-teal-700 focus:ring-1 focus:ring-teal-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="profile-sensitivity"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Health sensitivity
              </label>
              <select
                id="profile-sensitivity"
                value={draft.sensitivity}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    sensitivity: e.target.value as SensitivityLevel,
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-teal-700 focus:ring-1 focus:ring-teal-700"
              >
                <option value="standard">General adult household</option>
                <option value="young_children">Young children / infants</option>
                <option value="seniors_or_asthma">Asthma, COPD, or seniors</option>
                <option value="pregnant_or_cardiac">Pregnancy or cardiac care</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="profile-home-type"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Home type
              </label>
              <select
                id="profile-home-type"
                value={draft.homeType}
                onChange={(e) =>
                  setDraft({ ...draft, homeType: e.target.value as HomeType })
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-teal-700 focus:ring-1 focus:ring-teal-700"
              >
                <option value="apartment">Apartment / condo</option>
                <option value="townhouse">Townhouse / duplex</option>
                <option value="detached_house">Detached house</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="profile-heating"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Primary home heating
              </label>
              <select
                id="profile-heating"
                value={draft.heating}
                onChange={(e) =>
                  setDraft({ ...draft, heating: e.target.value as HeatingType })
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-teal-700 focus:ring-1 focus:ring-teal-700"
              >
                <option value="natural_gas_furnace">Natural gas furnace / boiler</option>
                <option value="wood_stove_or_fireplace">Wood stove / fireplace</option>
                <option value="electric_heat_pump">Electric heat pump</option>
                <option value="district_or_radiator">District heating / radiator</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="profile-commute"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Primary commute mode
              </label>
              <select
                id="profile-commute"
                value={draft.commute}
                onChange={(e) =>
                  setDraft({ ...draft, commute: e.target.value as CommuteMode })
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-teal-700 focus:ring-1 focus:ring-teal-700"
              >
                <option value="solo_gas_car">Solo gas vehicle</option>
                <option value="carpool_or_hybrid">Carpool or hybrid vehicle</option>
                <option value="public_transit">Bus / rail transit</option>
                <option value="walk_or_ebike">Walk or e-bike</option>
                <option value="work_from_home">Mostly remote / home</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="profile-role"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Community focus
            </label>
            <select
              id="profile-role"
              value={draft.communityRole}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  communityRole: e.target.value as CommunityRole,
                })
              }
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-teal-700 focus:ring-1 focus:ring-teal-700"
            >
              <option value="household">Individual family / household</option>
              <option value="parent_school_group">Parent / school carpool group</option>
              <option value="neighborhood_lead">Neighborhood / HOA organizer</option>
            </select>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 min-h-[40px] text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 min-h-[40px] text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
            >
              Save &amp; Tailor Plan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
