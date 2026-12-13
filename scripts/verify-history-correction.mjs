#!/usr/bin/env node

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parse } from '@babel/parser';

const root = process.cwd();
const NOW = Date.UTC(2026, 7, 10, 12);
const HOUR = 60 * 60 * 1000;

const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const parseJs = (file) => parse(read(file), { sourceType: 'module', plugins: ['jsx'] });

const evaluateSourceModule = ({ file, dependencies, exports }) => {
  const source = read(file)
    .replace(/^import .*;\r?\n/gm, '')
    .replace(/^export\s+/gm, '');
  const dependencyNames = Object.keys(dependencies);
  const factory = new Function(
    ...dependencyNames,
    `${source}\nreturn { ${exports.join(', ')} };`,
  );
  return factory(...dependencyNames.map((name) => dependencies[name]));
};

['App.js', 'src/views/StatsView.js', 'src/logic/reducer.js'].forEach(parseJs);

const exercises = [
  { id: 'bench', name: 'Bankdrücken', muscle: 'Brust', subMuscleId: 'chest-middle' },
  { id: 'squat', name: 'Kniebeuge', muscle: 'Beine', subMuscleId: 'quads' },
];
const heatmapModule = evaluateSourceModule({
  file: 'src/logic/workoutHeatmap.js',
  dependencies: {
    EXERCISE_DB: exercises,
    SUBMUSCLE_ID_TO_LABEL: { 'chest-middle': 'Brustmitte', quads: 'Quadrizeps' },
    SUBMUSCLE_TO_PARENT: { 'chest-middle': 'Brust', quads: 'Beine' },
  },
  exports: ['calculateWorkoutHeatmap', 'mergeWorkoutReports'],
});

const reducerModule = evaluateSourceModule({
  file: 'src/logic/reducer.js',
  dependencies: {
    Platform: { OS: 'web' },
    Alert: { alert: () => assert.fail('History correction must not show a native alert.') },
    COLORS: { primary: '#000', secondary: '#111', success: '#222' },
    calculateWorkoutHeatmap: heatmapModule.calculateWorkoutHeatmap,
    mergeWorkoutReports: heatmapModule.mergeWorkoutReports,
    DEFAULT_USER: {},
    calculatePersonalGoals: () => ({}),
    normalizeUserPreferences: (value = {}) => value,
    buildWorkoutFinishSummary: () => ({ streak: {} }),
    normalizeAppFeedback: (value) => value,
    normalizeCardioSession: (value) => value,
    normalizeCardioSessions: (value) => value,
  },
  exports: ['initialState', 'appReducer', 'getWorkoutSessionIdentity'],
});

const { appReducer, initialState, getWorkoutSessionIdentity } = reducerModule;
const makeSession = ({ sessionId, name, finishedAt, logs, exerciseList, planMeta, extra }) => ({
  sessionId,
  id: 'reused-template-id',
  name,
  startTime: finishedAt - HOUR,
  endTime: finishedAt,
  duration: 3600,
  exercises: exerciseList,
  logs,
  report: heatmapModule.calculateWorkoutHeatmap(logs, exerciseList),
  planMeta,
  ...extra,
});

const older = makeSession({
  sessionId: 'older-session',
  name: 'Brust A',
  finishedAt: NOW - (48 * HOUR),
  logs: { Bankdrücken: [{ weight: '100', reps: '5' }] },
  exerciseList: [exercises[0]],
  planMeta: { trainingPlanId: 'plan-1', dayIndex: 1, planVersion: 2 },
  extra: { unknownSessionField: 'preserve-me' },
});
const recent = makeSession({
  sessionId: 'recent-session',
  name: 'Beine & Brust',
  finishedAt: NOW - HOUR,
  logs: {
    Bankdrücken: [{ weight: '120', reps: '3' }],
    Kniebeuge: [{ weight: '140', reps: '5' }],
  },
  exerciseList: exercises,
  planMeta: { trainingPlanId: 'plan-1', dayIndex: 2, planVersion: 2 },
});

const plan = {
  id: 'plan-1',
  version: 2,
  plan: {},
  completedDays: [
    { dayIndex: 2, version: 2, completedAt: recent.endTime },
    { dayIndex: 1, version: 2, completedAt: older.endTime },
    { dayIndex: 3, version: 1, completedAt: NOW - (300 * HOUR), legacyOnly: true },
  ],
  unknownPlanField: 'preserve-me-too',
};
const originalState = {
  ...initialState,
  history: [older, recent],
  prs: {
    Bankdrücken: { maxWeight: 120, repPRs: { 100: 5, 120: 3 }, unknownPrField: 'keep-pr-shape' },
    Kniebeuge: { maxWeight: 140, repPRs: { 140: 5 } },
  },
  muscleIntensity: heatmapModule.mergeWorkoutReports.aggregateRecoveryIntensity([older, recent], NOW).muscleIntensity,
  lastWorkoutReport: { ...recent.report, workoutName: recent.name, finishedAt: recent.endTime },
  trainingPlans: [plan],
  activeWorkout: { sessionId: 'active-untouched' },
  foodLog: [{ logId: 'food-untouched' }],
  cardioSessions: [{ id: 'cardio-untouched' }],
  unknownStateField: 'preserve-state',
};

const recentIdentity = getWorkoutSessionIdentity(recent);
assert.equal(recentIdentity, 'session:recent-session');
assert.notEqual(getWorkoutSessionIdentity(older), recentIdentity, 'Reusable template IDs must not define session identity.');

const originalDateNow = Date.now;
Date.now = () => NOW;
try {
  const deleted = appReducer(originalState, {
    type: 'DELETE_WORKOUT_HISTORY_SESSION',
    payload: { sessionIdentity: recentIdentity },
  });
  assert.deepEqual(deleted.history, [older], 'Delete must remove exactly the addressed session.');
  assert.equal(deleted.prs.Bankdrücken.maxWeight, 100, 'PRs must be recomputed from surviving history.');
  assert.equal(deleted.prs.Bankdrücken.unknownPrField, 'keep-pr-shape');
  assert.equal(deleted.prs.Kniebeuge, undefined, 'Records that only existed in the deleted session must disappear.');
  assert.ok(deleted.muscleIntensity.Brust > 0, 'Surviving timestamped recovery must remain.');
  assert.equal(deleted.muscleIntensity.Beine, undefined, 'Deleted load must leave recovery state.');
  assert.equal(deleted.lastWorkoutReport.finishedAt, older.endTime, 'Latest report must move to the newest surviving session.');
  assert.deepEqual(deleted.trainingPlans[0].completedDays.map((entry) => entry.dayIndex), [1, 3]);
  assert.equal(deleted.trainingPlans[0].completedDays[1].legacyOnly, true, 'Unlinked legacy completion metadata must survive.');
  assert.equal(deleted.trainingPlans[0].unknownPlanField, plan.unknownPlanField);
  assert.strictEqual(deleted.activeWorkout, originalState.activeWorkout, 'Active session must not be touched.');
  assert.strictEqual(deleted.foodLog, originalState.foodLog, 'Nutrition must not be touched.');
  assert.strictEqual(deleted.cardioSessions, originalState.cardioSessions, 'Cardio must not be touched.');
  assert.equal(deleted.unknownStateField, originalState.unknownStateField);
  assert.equal(deleted.history[0].unknownSessionField, older.unknownSessionField);

  const doubleDelete = appReducer(deleted, {
    type: 'DELETE_WORKOUT_HISTORY_SESSION',
    payload: { sessionIdentity: recentIdentity },
  });
  assert.strictEqual(doubleDelete, deleted, 'A duplicate delete must be a referential no-op.');

  const restored = appReducer(deleted, {
    type: 'RESTORE_WORKOUT_HISTORY_SESSION',
    payload: { sessionIdentity: recentIdentity },
  });
  assert.deepEqual(restored.history, [older, recent], 'Undo must restore the original position.');
  assert.equal(restored.prs.Bankdrücken.maxWeight, 120);
  assert.equal(restored.prs.Kniebeuge.maxWeight, 140);
  assert.ok(restored.muscleIntensity.Beine > 0.9, 'Restored load must return to recovery.');
  assert.equal(restored.lastWorkoutReport.finishedAt, recent.endTime);
  assert.deepEqual(restored.trainingPlans[0].completedDays.map((entry) => entry.dayIndex), [2, 1, 3]);
  assert.equal(restored.historyUndo, null, 'Undo token must be consumed exactly once.');

  const doubleRestore = appReducer(restored, {
    type: 'RESTORE_WORKOUT_HISTORY_SESSION',
    payload: { sessionIdentity: recentIdentity },
  });
  assert.strictEqual(doubleRestore, restored, 'A duplicate restore must be a referential no-op.');
} finally {
  Date.now = originalDateNow;
}

const appSource = read('App.js');
const statsSource = read('src/views/StatsView.js');
[
  "type: 'DELETE_WORKOUT_HISTORY_SESSION'",
  "type: 'RESTORE_WORKOUT_HISTORY_SESSION'",
  'onDeleteWorkout={(sessionIdentity)',
  'onRestoreWorkout={(sessionIdentity)',
].forEach((needle) => assert.ok(appSource.includes(needle), `Missing App wiring: ${needle}`));
[
  'Letzte Einheiten',
  'recentHistory.slice(0, 5)',
  'Wirklich löschen?',
  'Rückgängig',
  'minHeight: 48',
  'accessibilityLiveRegion="assertive"',
  'onDeleteWorkout?.(sessionIdentity)',
  'onRestoreWorkout?.(undoItem.sessionIdentity)',
].forEach((needle) => assert.ok(statsSource.includes(needle), `Missing history UI behavior: ${needle}`));
assert.equal(
  statsSource.split('{renderHistoryUndoNotice()}').length - 1,
  2,
  'Undo must remain visible both with remaining history and after deleting the final session.',
);
assert.equal(statsSource.includes('Alert.alert'), false, 'History correction must use inline confirmation, not native Alert.');

console.log(JSON.stringify({
  ok: true,
  checked: [
    'babel-parse',
    'stable-session-identity',
    'delete-and-double-delete',
    'restore-and-double-restore',
    'pr-recompute',
    'timestamp-aware-recovery-recompute',
    'latest-report-recompute',
    'plan-completion-recompute',
    'unrelated-and-unknown-field-preservation',
    'inline-confirmation-and-undo-wiring',
    '48dp-actions-and-five-item-collapse',
  ],
}, null, 2));
