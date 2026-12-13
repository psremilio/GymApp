#!/usr/bin/env node

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const HOUR = 60 * 60 * 1000;
const NOW = Date.UTC(2026, 7, 10, 12);

const evaluateSourceModule = ({ file, dependencies, exports }) => {
  const source = fs.readFileSync(file, 'utf8')
    .replace(/^import .*;\r?\n/gm, '')
    .replace(/^export\s+/gm, '');
  const dependencyNames = Object.keys(dependencies);
  const factory = new Function(
    ...dependencyNames,
    `${source}\nreturn { ${exports.join(', ')} };`,
  );
  return factory(...dependencyNames.map((name) => dependencies[name]));
};

const chestExercise = {
  id: 'chest-bench',
  name: 'Bench',
  muscle: 'Brust',
  subMuscleId: 'chest-middle',
};
const customExercise = {
  id: 'custom-glute-pulse',
  name: 'Glute Pulse Spezial',
  muscle: 'Beine',
  subMuscleId: 'glutes',
  isCustom: true,
};
const heatmapModule = evaluateSourceModule({
  file: path.join(root, 'src', 'logic', 'workoutHeatmap.js'),
  dependencies: {
    EXERCISE_DB: [chestExercise],
    SUBMUSCLE_ID_TO_LABEL: {
      'chest-middle': 'Brustmitte',
      'triceps-lateral': 'Trizeps',
      'delts-front': 'Vordere Schulter',
      glutes: 'Gesaess',
    },
    SUBMUSCLE_TO_PARENT: {
      'chest-middle': 'Brust',
      'triceps-lateral': 'Arme',
      'delts-front': 'Schulter',
      glutes: 'Beine',
    },
  },
  exports: ['calculateWorkoutHeatmap', 'mergeWorkoutReports', 'aggregateRecoveryIntensity'],
});

const { calculateWorkoutHeatmap, mergeWorkoutReports, aggregateRecoveryIntensity } = heatmapModule;
const report = (muscleIntensity, muscleLoad = {}) => ({
  totalLoad: 100,
  subMuscleLoad: {},
  muscleLoad,
  muscleIntensity,
});
const session = (hoursAgo, muscleIntensity, extra = {}) => ({
  endTime: NOW - (hoursAgo * HOUR),
  logs: {},
  report: report(muscleIntensity),
  ...extra,
});

const recent = aggregateRecoveryIntensity([session(1, { Brust: 1 })], NOW);
const at72Hours = aggregateRecoveryIntensity([session(72, { Brust: 1 })], NOW);
const olderThanWeek = aggregateRecoveryIntensity([session((7 * 24) + 1, { Brust: 1 })], NOW);
assert.ok(recent.muscleIntensity.Brust > 0.98, 'A one-hour-old workload must remain nearly full.');
assert.ok(
  at72Hours.muscleIntensity.Brust > 0.3 && at72Hours.muscleIntensity.Brust < 0.35,
  'A 72-hour-old workload must be substantially diminished without being erased early.',
);
assert.deepEqual(olderThanWeek.muscleIntensity, {}, 'A workload older than seven days must be ready.');
assert.equal(
  olderThanWeek.hasUsableTimestampedReports,
  true,
  'An expired timestamped report must still suppress stale legacy fallback values.',
);

const repeated = aggregateRecoveryIntensity([
  session(2, { Brust: 0.7 }),
  session(8, { Brust: 0.7 }),
], NOW);
assert.equal(repeated.muscleIntensity.Brust, 1, 'Repeated recent sessions must combine and clamp at one.');

const independent = aggregateRecoveryIntensity([
  session(72, { Brust: 1 }),
  session(1, { Beine: 0.5 }),
], NOW);
assert.ok(independent.muscleIntensity.Brust < independent.muscleIntensity.Beine);
assert.ok(independent.muscleIntensity.Brust > 0.3, 'Chest age must not be normalized back to one.');
assert.ok(independent.muscleIntensity.Beine > 0.49 && independent.muscleIntensity.Beine < 0.5);

const customReport = calculateWorkoutHeatmap(
  { [customExercise.name]: [{ reps: '12', weight: '20' }] },
  [customExercise],
);
assert.ok(customReport.muscleIntensity.Beine > 0, 'Custom exercise heatmap compatibility must remain intact.');
const customRecovery = aggregateRecoveryIntensity([{
  finishedAt: NOW - HOUR,
  logs: {},
  report: customReport,
}], NOW);
assert.ok(customRecovery.muscleIntensity.Beine > 0.98, 'Custom exercise reports must feed recovery.');

const reducerModule = evaluateSourceModule({
  file: path.join(root, 'src', 'logic', 'reducer.js'),
  dependencies: {
    Platform: { OS: 'web' },
    Alert: { alert: () => assert.fail('Recovery verification must not open an alert.') },
    COLORS: { primary: '#000', secondary: '#111', success: '#222' },
    calculateWorkoutHeatmap,
    mergeWorkoutReports,
    DEFAULT_USER: {},
    calculatePersonalGoals: () => ({}),
    normalizeUserPreferences: (value = {}) => value,
    buildWorkoutFinishSummary: () => ({ streak: {} }),
    normalizeAppFeedback: (value) => value,
    normalizeCardioSession: (value) => value,
    normalizeCardioSessions: (value) => value,
  },
  exports: ['initialState', 'appReducer'],
});
const { appReducer, initialState } = reducerModule;

const originalDateNow = Date.now;
Date.now = () => NOW;
try {
  const hydrated = appReducer(initialState, {
    type: 'HYDRATE_TRAINING_HISTORY',
    payload: {
      history: [session(72, { Brust: 1 }, {
        endTime: undefined,
        finishedAt: NOW - (72 * HOUR),
      })],
      muscleIntensity: { Brust: 0.99, Beine: 0.99 },
    },
  });
  assert.ok(hydrated.muscleIntensity.Brust > 0.3 && hydrated.muscleIntensity.Brust < 0.35);
  assert.equal(hydrated.muscleIntensity.Beine, undefined, 'Timestamped history must replace legacy recovery values.');
  assert.equal(hydrated.lastWorkoutReport?.finishedAt, NOW - (72 * HOUR));

  const legacyOnly = appReducer(initialState, {
    type: 'HYDRATE_TRAINING_HISTORY',
    payload: { history: [], muscleIntensity: { Brust: 0.42 } },
  });
  assert.deepEqual(legacyOnly.muscleIntensity, { Brust: 0.42 });

  const finished = appReducer({
    ...initialState,
    history: [session(72, { Brust: 1 })],
    activeWorkout: {
      id: 'custom-session',
      name: 'Custom workout',
      startTime: NOW - HOUR,
      exercises: [customExercise],
      sessionLogs: {},
    },
  }, {
    type: 'FINISH_WORKOUT',
    payload: {
      duration: 60,
      logs: { [customExercise.name]: [{ reps: '12', weight: '20' }] },
    },
  });
  assert.equal(finished.history.length, 2);
  assert.ok(finished.muscleIntensity.Beine > 0.99, 'Finished workout must immediately affect its muscle.');
  assert.ok(
    finished.muscleIntensity.Brust > 0.3 && finished.muscleIntensity.Brust < 0.35,
    'FINISH_WORKOUT must retain independently decayed prior muscle load.',
  );
} finally {
  Date.now = originalDateNow;
}

console.log(JSON.stringify({
  ok: true,
  checked: [
    'recent-vs-72h-vs-week-old-decay',
    'repeated-session-saturation',
    'independent-muscle-decay',
    'hydrate-recovery-and-legacy-fallback',
    'finish-workout-recovery-wiring',
    'custom-exercise-heatmap-compatibility',
  ],
}, null, 2));
