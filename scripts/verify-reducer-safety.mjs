#!/usr/bin/env node

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();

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

const testExercise = {
  id: 'legacy-test',
  name: 'Legacy Bench',
  subMuscleId: 'chest-middle',
};

const heatmapModule = evaluateSourceModule({
  file: path.join(root, 'src', 'logic', 'workoutHeatmap.js'),
  dependencies: {
    EXERCISE_DB: [testExercise],
    SUBMUSCLE_ID_TO_LABEL: { 'chest-middle': 'Brustmitte' },
    SUBMUSCLE_TO_PARENT: { 'chest-middle': 'Chest' },
  },
  exports: ['calculateWorkoutHeatmap', 'mergeWorkoutReports'],
});
const heatmapCalls = [];
const calculateWorkoutHeatmap = (...args) => {
  heatmapCalls.push(args);
  return heatmapModule.calculateWorkoutHeatmap(...args);
};

const reducerModule = evaluateSourceModule({
  file: path.join(root, 'src', 'logic', 'reducer.js'),
  dependencies: {
    Platform: { OS: 'web' },
    Alert: { alert: () => assert.fail('Reducer safety test must not open an alert.') },
    COLORS: { primary: '#000', secondary: '#111', success: '#222' },
    calculateWorkoutHeatmap,
    mergeWorkoutReports: heatmapModule.mergeWorkoutReports,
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
const makeState = (overrides = {}) => ({
  ...initialState,
  history: [],
  prs: {},
  trainingPlans: [],
  ...overrides,
});

const activeWorkout = {
  id: 'active-1',
  name: 'Active workout',
  startTime: 123,
  exercises: [],
  sessionLogs: {},
  unknownWorkoutField: 'keep-me',
};

const activeState = makeState({ activeWorkout });
assert.strictEqual(
  appReducer(activeState, { type: 'START_WORKOUT' }),
  activeState,
  'START_WORKOUT must not replace an active workout.',
);

const idleState = makeState({ activeWorkout: null });
const normallyStarted = appReducer(idleState, {
  type: 'START_WORKOUT',
  payload: { id: 'new-session', exercises: [testExercise] },
});
assert.equal(normallyStarted.activeWorkout?.id, 'new-session', 'START_WORKOUT must still start from idle.');
const normallyExtended = appReducer(normallyStarted, {
  type: 'ADD_EXERCISE',
  payload: { ...testExercise, id: 'second-exercise' },
});
assert.equal(normallyExtended.activeWorkout.exercises.length, 2, 'ADD_EXERCISE must still work during a workout.');
assert.strictEqual(
  appReducer(idleState, { type: 'ADD_EXERCISE' }),
  idleState,
  'ADD_EXERCISE must be a referential no-op without an active workout.',
);
assert.strictEqual(
  appReducer(idleState, { type: 'FINISH_WORKOUT' }),
  idleState,
  'FINISH_WORKOUT must be a referential no-op without an active workout.',
);

const onceFinished = appReducer(activeState, {
  type: 'FINISH_WORKOUT',
  payload: { duration: 60, logs: {} },
});
assert.equal(onceFinished.history.length, 1, 'The first finish must append one history entry.');
assert.equal(onceFinished.activeWorkout, null, 'The first finish must clear the active workout.');
assert.strictEqual(
  heatmapCalls.at(-1)?.[1],
  activeWorkout.exercises,
  'Normal finish must pass active exercises to heatmap calculation.',
);
const twiceFinished = appReducer(onceFinished, { type: 'FINISH_WORKOUT' });
assert.strictEqual(twiceFinished, onceFinished, 'A rapid second finish must return the same state.');
assert.equal(twiceFinished.history.length, 1, 'A rapid second finish must not duplicate history.');

const legacyLogs = {
  'Legacy Bench': [{ weight: '100', reps: '5' }],
};
const legacySession = {
  id: 'legacy-session',
  name: 'Legacy workout',
  endTime: 456,
  duration: 90,
  logs: legacyLogs,
  exercises: [testExercise],
  unknownSessionField: { source: 'old-backup' },
};
const stateWithUnknownField = makeState({
  activeWorkout: null,
  unknownStateField: 'keep-state-shape',
});
const hydratedLegacy = appReducer(stateWithUnknownField, {
  type: 'HYDRATE_TRAINING_HISTORY',
  payload: {
    history: [legacySession],
    prs: {},
    muscleIntensity: {},
    lastWorkoutReport: null,
    activeWorkout: null,
  },
});

assert.equal(hydratedLegacy.history.length, 1, 'Legacy completed history must survive hydration.');
assert.strictEqual(hydratedLegacy.history[0].logs, legacyLogs, 'Legacy logs must be preserved.');
assert.deepEqual(
  hydratedLegacy.history[0].unknownSessionField,
  legacySession.unknownSessionField,
  'Unknown session fields must be preserved.',
);
assert.equal(hydratedLegacy.unknownStateField, 'keep-state-shape', 'Unknown state fields must be preserved.');
assert.ok(hydratedLegacy.history[0].report.totalLoad > 0, 'Legacy report must contain calculated load.');
assert.ok(
  Array.isArray(hydratedLegacy.history[0].report.exerciseReports),
  'Legacy report must use the current heatmap report schema.',
);
assert.equal(
  hydratedLegacy.lastWorkoutReport?.finishedAt,
  legacySession.endTime,
  'A derived legacy report must participate in last-workout hydration.',
);
assert.strictEqual(
  heatmapCalls.at(-1)?.[1],
  legacySession.exercises,
  'Legacy report derivation must pass the session exercises to heatmap calculation.',
);

const currentReport = {
  totalLoad: 42,
  subMuscleLoad: {},
  muscleLoad: {},
  muscleIntensity: {},
  unknownReportField: 'keep-report-shape',
};
const currentSession = {
  id: 'current-session',
  endTime: 789,
  logs: {},
  report: currentReport,
  unknownSessionField: 'still-here',
};
const hydratedCurrent = appReducer(idleState, {
  type: 'HYDRATE_TRAINING_HISTORY',
  payload: { history: [currentSession] },
});
assert.strictEqual(
  hydratedCurrent.history[0],
  currentSession,
  'Current history entries must retain their existing schema and object data.',
);
assert.strictEqual(
  hydratedCurrent.history[0].report,
  currentReport,
  'Existing reports must not be recalculated or narrowed.',
);

console.log(JSON.stringify({
  ok: true,
  checked: [
    'normal-start-and-add-flow',
    'start-workout-active-no-op',
    'add-exercise-without-active-no-op',
    'finish-workout-without-active-no-op',
    'rapid-double-finish-idempotency',
    'heatmap-exercise-context-forwarding',
    'legacy-history-report-derivation',
    'unknown-field-preservation',
    'current-report-preservation',
  ],
}, null, 2));
