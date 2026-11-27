import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCommunityImpact,
  calculateImpactSummary,
  calculateInversionRisk,
  computeUsAqiFromPm25,
  findBestVentilationWindow,
  getAqiCategory,
} from './impactMath';
import type { ActionItem, HourlyAirPoint } from '../types/air';

test('getAqiCategory maps EPA thresholds accurately', () => {
  assert.equal(getAqiCategory(32).label, 'Good');
  assert.equal(getAqiCategory(88).label, 'Moderate');
  assert.equal(getAqiCategory(132).label, 'Unhealthy for Sensitive Groups');
  assert.equal(getAqiCategory(174).label, 'Unhealthy');
  assert.equal(getAqiCategory(240).label, 'Very Unhealthy');
  assert.equal(getAqiCategory(340).label, 'Hazardous');
});

test('calculateInversionRisk detects severe cold stagnation vs breezy mixing', () => {
  const severe = calculateInversionRisk(4, -2, 72);
  assert.equal(severe.level, 'Severe');

  const moderate = calculateInversionRisk(10, 5, 34);
  assert.equal(moderate.level, 'Moderate');

  const low = calculateInversionRisk(22, 6, 18);
  assert.equal(low.level, 'Low');
});

test('findBestVentilationWindow finds lowest 2-hour PM2.5 trough', () => {
  const hourly: HourlyAirPoint[] = [
    { hourLabel: '08:00', hourIndex: 8, pm25: 85, usAqi: 166, windSpeedKmh: 4 },
    { hourLabel: '09:00', hourIndex: 9, pm25: 70, usAqi: 158, windSpeedKmh: 5 },
    { hourLabel: '13:00', hourIndex: 13, pm25: 34, usAqi: 97, windSpeedKmh: 11 },
    { hourLabel: '14:00', hourIndex: 14, pm25: 30, usAqi: 89, windSpeedKmh: 12 },
    { hourLabel: '19:00', hourIndex: 19, pm25: 92, usAqi: 170, windSpeedKmh: 3 },
  ];

  const best = findBestVentilationWindow(hourly);
  assert.equal(best.startLabel, '13:00');
  assert.equal(best.endLabel, '15:00');
  assert.equal(best.avgPm25, 32);
  assert.equal(best.avgUsAqi, 93);
});

test('calculateImpactSummary compounds exposure drops safely and sums avoided emissions', () => {
  const actions: ActionItem[] = [
    {
      id: 'a1',
      kind: 'indoor_hack',
      window: 'Morning',
      title: 'Run MERV-13 cube filter',
      actionSteps: ['Place in living area'],
      directImpactSummary: 'Cuts indoor PM2.5 by ~50%',
      whyItMatters: 'Captures fine winter soot',
      pm25AvoidedGramsPerDay: 0,
      co2eSavedKgPerWeek: 0,
      exposureDropPct: 50,
      costEstimate: '$65 DIY',
    },
    {
      id: 'a2',
      kind: 'sustainable_swap',
      window: 'Commute & Heating',
      title: 'Skip evening wood fire',
      actionSteps: ['Use heat pump or layer blankets'],
      directImpactSummary: 'Avoids 18g PM2.5/day',
      whyItMatters: 'Single fireplace equals heavy traffic corridor',
      pm25AvoidedGramsPerDay: 18,
      co2eSavedKgPerWeek: 24,
      exposureDropPct: 20,
      costEstimate: '$0',
    },
  ];

  const summary = calculateImpactSummary(['a1', 'a2'], actions, 100);
  assert.equal(summary.adoptedCount, 2);
  assert.equal(summary.pm25AvoidedGramsPerDay, 18);
  assert.equal(summary.co2eSavedKgPerWeek, 24);
  // 1 - (0.5 * 0.8) = 0.6 -> 60% drop
  assert.equal(summary.inhaledExposureDropPct, 60);
  // Baseline indoor = 68 -> 68 * 0.4 = 27.2
  assert.equal(summary.estimatedIndoorPm25, 27.2);
});

test('calculateCommunityImpact scales 5-day inversion prevention accurately', () => {
  const community = calculateCommunityImpact(
    {
      adoptedCount: 2,
      totalCount: 4,
      pm25AvoidedGramsPerDay: 20,
      co2eSavedKgPerWeek: 20.2,
      inhaledExposureDropPct: 45,
      estimatedIndoorPm25: 18,
    },
    100
  );

  // 20g * 5 days * 100 households = 10,000g = 10 kg
  assert.equal(community.fiveDayPm25AvoidedKg, 10);
  // 20.2 * 100 / 1000 = 2.02 tonnes
  assert.equal(community.weeklyCo2eAvoidedTonnes, 2.02);
  assert.equal(community.equivalentCarMilesAvoided, 5000);
  assert.equal(community.woodFireHoursOffset, 667);
});

test('computeUsAqiFromPm25 computes standard EPA breakpoints', () => {
  assert.equal(computeUsAqiFromPm25(12.0), 50);
  assert.equal(computeUsAqiFromPm25(35.4), 100);
  assert.equal(computeUsAqiFromPm25(55.4), 150);
  assert.equal(computeUsAqiFromPm25(150.4), 200);
});
