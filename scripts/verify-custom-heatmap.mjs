#!/usr/bin/env node

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const source = fs.readFileSync(path.join(root, 'src', 'logic', 'workoutHeatmap.js'), 'utf8')
  .replace(/^import .*;\r?\n/gm, '')
  .replace(/^export\s+/gm, '');

const staticExercise = {
  id: 'chest-bench',
  name: 'Bankdruecken (LH)',
  muscle: 'Brust',
  subMuscleId: 'chest-middle',
};

const subMuscleParents = {
  'chest-middle': 'Brust',
  'triceps-lateral': 'Arme',
  'delts-front': 'Schulter',
  glutes: 'Beine',
};
const subMuscleLabels = {
  'chest-middle': 'Mittlere Brust',
  'triceps-lateral': 'Trizeps seitlicher Kopf',
  'delts-front': 'Vordere Schulter',
  glutes: 'Gesaess',
};

const factory = new Function(
  'EXERCISE_DB',
  'SUBMUSCLE_ID_TO_LABEL',
  'SUBMUSCLE_TO_PARENT',
  `${source}\nreturn { calculateWorkoutHeatmap };`,
);
const { calculateWorkoutHeatmap } = factory(
  [staticExercise],
  subMuscleLabels,
  subMuscleParents,
);

const staticLogs = {
  [staticExercise.name]: [
    { reps: '10', weight: '100' },
    { reps: '8', weight: '100' },
  ],
};
const staticReport = calculateWorkoutHeatmap(staticLogs);

assert.deepStrictEqual(staticReport, {
  totalLoad: 27,
  subMuscleLoad: {
    'chest-middle': 16.74,
    'triceps-lateral': 5.4,
    'delts-front': 4.859999999999999,
  },
  subMuscleIntensity: {
    'chest-middle': 1,
    'triceps-lateral': 0.32258064516129037,
    'delts-front': 0.2903225806451613,
  },
  muscleLoad: {
    Brust: 16.74,
    Arme: 5.4,
    Schulter: 4.859999999999999,
  },
  muscleIntensity: {
    Brust: 1,
    Arme: 0.32258064516129037,
    Schulter: 0.2903225806451613,
  },
  topTargets: [
    {
      subMuscleId: 'chest-middle',
      label: 'Mittlere Brust',
      muscle: 'Brust',
      load: 17,
      intensity: 1,
      shareOfWorkout: 0.62,
    },
    {
      subMuscleId: 'triceps-lateral',
      label: 'Trizeps seitlicher Kopf',
      muscle: 'Arme',
      load: 5,
      intensity: 0.32258064516129037,
      shareOfWorkout: 0.2,
    },
    {
      subMuscleId: 'delts-front',
      label: 'Vordere Schulter',
      muscle: 'Schulter',
      load: 5,
      intensity: 0.2903225806451613,
      shareOfWorkout: 0.17999999999999997,
    },
  ],
  exerciseReports: [{
    id: 'chest-bench',
    name: 'Bankdruecken (LH)',
    totalLoad: 27,
    validSets: 2,
    topTargets: [
      {
        subMuscleId: 'chest-middle',
        label: 'Mittlere Brust',
        muscle: 'Brust',
        share: 0.62,
      },
      {
        subMuscleId: 'triceps-lateral',
        label: 'Trizeps seitlicher Kopf',
        muscle: 'Arme',
        share: 0.2,
      },
      {
        subMuscleId: 'delts-front',
        label: 'Vordere Schulter',
        muscle: 'Schulter',
        share: 0.18,
      },
    ],
  }],
});
assert.deepStrictEqual(
  calculateWorkoutHeatmap(staticLogs, [staticExercise]),
  staticReport,
  'Passing the active static exercise must preserve its activation-map result.',
);

const customExercise = {
  id: 'custom-glute-pulse',
  name: 'Glute Pulse Spezial',
  muscle: 'Beine',
  subMuscleId: 'glutes',
  isCustom: true,
};
const customReport = calculateWorkoutHeatmap(
  { [customExercise.name]: [{ reps: '12', weight: '20' }] },
  [customExercise],
);

assert.ok(customReport.totalLoad > 0, 'Custom-only workout must produce load.');
assert.ok(customReport.subMuscleLoad.glutes > 0, 'Custom target must produce sub-muscle load.');
assert.ok(customReport.subMuscleIntensity.glutes > 0, 'Custom target must produce heatmap intensity.');
assert.ok(customReport.muscleLoad.Beine > 0, 'Custom target must contribute to its parent muscle.');
assert.ok(customReport.muscleIntensity.Beine > 0, 'Custom target must produce recovery intensity.');
assert.equal(customReport.topTargets[0].muscle, 'Beine');
assert.equal(customReport.exerciseReports[0].id, customExercise.id);

const duplicateReport = calculateWorkoutHeatmap(
  { [customExercise.name]: [{ reps: '5', weight: '0' }] },
  [
    customExercise,
    { ...customExercise, id: 'custom-duplicate', subMuscleId: 'chest-middle' },
  ],
);
assert.equal(duplicateReport.exerciseReports[0].id, customExercise.id, 'First duplicate must win.');
assert.ok(duplicateReport.subMuscleLoad.glutes > 0);
assert.equal(duplicateReport.subMuscleLoad['chest-middle'], undefined);

const invalidReport = calculateWorkoutHeatmap(
  { Broken: [{ reps: '10', weight: '10' }] },
  [{ id: 'custom-broken', name: 'Broken', muscle: 'Beine', subMuscleId: 'not-a-real-target' }],
);
assert.equal(invalidReport.totalLoad, 0, 'Invalid custom metadata must be ignored safely.');
assert.deepEqual(invalidReport.subMuscleLoad, {});
assert.equal(invalidReport.exerciseReports.length, 0);

console.log('Custom workout heatmap verification passed.');
