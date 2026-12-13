#!/usr/bin/env node

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const appBackupPath = path.join(root, 'src', 'logic', 'appBackup.js');
const dataBackupPanelPath = path.join(root, 'src', 'components', 'DataBackupPanel.js');
const source = fs.readFileSync(appBackupPath, 'utf8');
const dataBackupPanelSource = fs.readFileSync(dataBackupPanelPath, 'utf8');
const moduleUrl = `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`;
const {
  APP_BACKUP_SCHEMA,
  APP_BACKUP_VERSION,
  buildAppBackup,
  buildAppFeedbackExport,
  confirmPreparedAppBackupImport,
  parseAppBackupText,
  prepareAppBackupImport,
  stringifyAppBackup,
} = await import(moduleUrl);

const assertRejectsWithCode = (label, text, expectedCode) => {
  assert.throws(
    () => parseAppBackupText(text),
    (error) => error?.code === expectedCode,
    `${label} should fail with ${expectedCode}`
  );
};

const currentState = {
  user: { name: 'Backup Test', weight: 82 },
  foodLog: [{ logId: 'food-log-1', name: 'Skyr', timestamp: 1710000000000 }],
  foodDB: [{ id: 'food-1', name: 'Skyr' }],
  history: [{ id: 'workout-1', endTime: 1710000100000, logs: {}, report: { totalLoad: 0 } }],
  prs: { Squat: { maxWeight: 100 } },
  muscleIntensity: { legs: 0.8 },
  lastWorkoutReport: { totalLoad: 1000 },
  activeWorkout: { id: 'active-1', startTime: 1710000200000, exercises: [] },
  cardioSessions: [{ id: 'cardio-1', durationSeconds: 1800 }],
  workoutPresets: [{ id: 'preset-1', name: 'Ganzkörper' }],
  trainingPlans: [{ id: 'plan-1', name: 'Plan' }],
  customExercises: [{ id: 'custom-1', name: 'Eigene Übung', customImageUrl: 'file:///local/custom-1.jpg' }],
  appFeedback: [{ id: 'feedback-1', title: 'Idee' }],
};

const parsedCurrent = parseAppBackupText(stringifyAppBackup(currentState));
assert.deepEqual(parsedCurrent, buildAppBackup(currentState).data, 'current backup must round-trip exactly');

let importCommitCount = 0;
const preparedImport = prepareAppBackupImport(stringifyAppBackup(currentState));
assert.equal(importCommitCount, 0, 'preparing a backup must not commit or dispatch data');
assert.deepEqual(preparedImport.preview, {
  profiles: 1,
  nutritionLogs: 1,
  savedFoods: 1,
  workouts: 1,
  personalRecords: 1,
  cardioSessions: 1,
  workoutPresets: 1,
  trainingPlans: 1,
  customExercises: 1,
  feedbackNotes: 1,
  activeWorkouts: 1,
  localImageReferences: 1,
}, 'prepared import must expose complete slice counts and local image references');
confirmPreparedAppBackupImport(preparedImport, (data) => {
  importCommitCount += 1;
  assert.deepEqual(data, parsedCurrent, 'confirmed import must commit the validated data');
});
assert.equal(importCommitCount, 1, 'explicit confirmation must commit exactly once');
assert.throws(
  () => confirmPreparedAppBackupImport(preparedImport, () => { importCommitCount += 1; }),
  (error) => error?.code === 'unprepared-import',
  'a prepared import cannot be confirmed twice'
);
assert.equal(importCommitCount, 1, 'replayed confirmation must not commit again');

assert.match(dataBackupPanelSource, /label="Datensicherung prüfen"/, 'UI must expose a validation-only first step');
assert.match(dataBackupPanelSource, /label="Import jetzt bestätigen"/, 'UI must require explicit second confirmation');
assert.match(
  dataBackupPanelSource,
  /Lokale Bilddateien eigener Übungen werden nicht in das JSON eingebettet/,
  'UI must explain that local custom-exercise images are references only'
);

const legacyBackup = {
  user: { name: 'Legacy User' },
  history: [{ id: 'legacy-workout' }],
};
const parsedLegacy = parseAppBackupText(JSON.stringify(legacyBackup));
assert.deepEqual(parsedLegacy.user, legacyBackup.user, 'schema-less legacy user must be preserved');
assert.deepEqual(parsedLegacy.history, legacyBackup.history, 'schema-less legacy history must be preserved');
assert.deepEqual(parsedLegacy.foodLog, [], 'missing legacy fields retain their historical defaults');

assertRejectsWithCode('empty object', '{}', 'empty-backup');
assertRejectsWithCode(
  'feedback-only export',
  JSON.stringify(buildAppFeedbackExport(currentState)),
  'foreign-schema'
);

const futureBackup = buildAppBackup(currentState);
futureBackup.version = APP_BACKUP_VERSION + 1;
assertRejectsWithCode('future backup', JSON.stringify(futureBackup), 'unsupported-version');

const wrongFieldTypeBackup = buildAppBackup(currentState);
wrongFieldTypeBackup.data.history = {};
assertRejectsWithCode('wrong field type', JSON.stringify(wrongFieldTypeBackup), 'invalid-field-type');
assertRejectsWithCode('malformed JSON', '{"schema":', 'malformed-json');

const incompleteCurrentBackup = {
  schema: APP_BACKUP_SCHEMA,
  version: APP_BACKUP_VERSION,
  data: { history: [] },
};
assertRejectsWithCode('incomplete current backup', JSON.stringify(incompleteCurrentBackup), 'incomplete-backup');

console.log(JSON.stringify({
  ok: true,
  checked: [
    'current-backup-round-trip',
    'prepare-does-not-commit',
    'slice-count-preview',
    'explicit-confirm-commits-once',
    'confirmation-replay-rejected',
    'local-image-reference-warning',
    'schema-less-legacy-backup',
    'empty-object-rejected',
    'foreign-schema-rejected',
    'future-version-rejected',
    'wrong-field-type-rejected',
    'malformed-json-rejected',
    'incomplete-current-backup-rejected',
  ],
}, null, 2));
