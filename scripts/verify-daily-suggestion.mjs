// Prueft Tagesvorschlag (erklaerbar) und Fortschritt je Uebung.
import assert from 'node:assert/strict';
import { loadLogic } from './lib/load-app-logic.mjs';

const { buildDailyTrainingSuggestion, getLastTrainedByMuscle } = loadLogic('dailySuggestion.js');
const { buildExerciseProgress, listTrackedExercises } = loadLogic('exerciseProgress.js');
const { EXERCISE_DB } = loadLogic('database.js');

const DAY = 86_400_000;
const now = new Date('2026-11-04T12:00:00').getTime();
const ex = (id) => EXERCISE_DB.find((exercise) => exercise.id === id);
const legsExercise = EXERCISE_DB.find((exercise) => exercise.muscle === 'Beine' && exercise.equipment === 'barbell');
const session = (daysAgo, exercises, weight = 60, reps = 8) => ({
  endTime: now - daysAgo * DAY,
  exercises,
  logs: Object.fromEntries(exercises.map((exercise) => [exercise.name, [{ weight: String(weight), reps: String(reps) }]])),
  report: {},
});

// 1) Ohne Verlauf: Training empfohlen, Plan vorhanden, Gruende erklaeren "noch nicht trainiert".
const empty = buildDailyTrainingSuggestion({ history: [], exercises: EXERCISE_DB, now });
assert.equal(empty.mode, 'train');
assert.ok(empty.workout && empty.workout.exercises.length >= 3, 'empty history must still offer a plan');
assert.ok(empty.reasons.some((reason) => reason.includes('noch nicht trainiert')));
assert.ok(empty.workout.exercises.every((exercise) => empty.focusMuscles.includes(exercise.muscle)), 'plan must match the suggested focus');

// 2) Beine gestern belastet -> Vorschlag meidet Beine und erklaert die Pause.
const legsYesterday = [session(1, [legsExercise])];
const afterLegs = buildDailyTrainingSuggestion({
  history: legsYesterday,
  muscleIntensity: { Beine: 0.8 },
  user: { trainingDaysPerWeek: 4 },
  exercises: EXERCISE_DB,
  now,
});
assert.equal(afterLegs.mode, 'train');
assert.ok(!afterLegs.focusMuscles.includes('Beine'), `must not suggest legs right after legs (${afterLegs.focusMuscles})`);
assert.ok(afterLegs.reasons.some((reason) => reason.startsWith('Beine bekommt Pause')), 'must explain why legs rest');
assert.ok(afterLegs.reasons.some((reason) => reason.includes('von 4 Einheiten')), 'must explain weekly rhythm');

// 3) Heute schon trainiert -> "done"; Wochenziel erreicht -> "rest".
assert.equal(buildDailyTrainingSuggestion({ history: [session(0, [ex('chest-bench')])], exercises: EXERCISE_DB, now }).mode, 'done');
const fullWeek = [1, 2, 3].map((days) => session(days, [ex('chest-bench')]));
assert.equal(buildDailyTrainingSuggestion({ history: fullWeek, user: { trainingDaysPerWeek: 3 }, exercises: EXERCISE_DB, now }).mode, 'rest');

// 4) Profil-Equipment wird beachtet, wenn genug passende Uebungen existieren.
const dumbbellOnly = buildDailyTrainingSuggestion({ history: [], user: { equipment: ['dumbbell'] }, exercises: EXERCISE_DB, now });
assert.ok(dumbbellOnly.workout.exercises.every((exercise) => exercise.equipment === 'dumbbell'), 'plan must respect profile equipment');
assert.ok(dumbbellOnly.reasons.some((reason) => reason.includes('Kurzhantel')));

assert.ok(getLastTrainedByMuscle(legsYesterday).Beine, 'last trained map must contain legs');

// 5) Fortschritt: Gewicht steigt, Text und naechster Schritt sind verstaendlich.
const bench = ex('chest-bench');
const progressHistory = [session(20, [bench], 60, 8), session(13, [bench], 62.5, 8), session(6, [bench], 65, 12)];
const progress = buildExerciseProgress(bench.name, progressHistory);
assert.equal(progress.metric, 'weight');
assert.equal(progress.trend, 'up');
assert.equal(progress.points.length, 3);
assert.match(progress.changeText, /^\+5 kg seit/);
assert.match(progress.nextStep, /Gewicht leicht erhöhen/);

// 6) Koerpergewicht: Wiederholungen statt 0 kg.
const dips = ex('chest-dips');
const bodyweight = buildExerciseProgress(dips.name, [session(5, [dips], 0, 8), session(1, [dips], 0, 10)]);
assert.equal(bodyweight.metric, 'reps');
assert.match(bodyweight.changeText, /\+2 Wdh\./);
assert.ok(!/0 kg/.test(bodyweight.bestText));

assert.equal(progress.readyToIncrease, true, '12 reps at the top of the range -> ready for more');
assert.equal(bodyweight.readyToIncrease, false);
assert.equal(buildExerciseProgress('Unbekannt', progressHistory).hasData, false);
assert.equal(listTrackedExercises(progressHistory)[0].name, bench.name);

console.log(JSON.stringify({ ok: true, checked: [
  'daily-suggestion-empty-history', 'daily-suggestion-avoids-loaded-muscle', 'daily-suggestion-done-and-rest',
  'daily-suggestion-profile-equipment', 'exercise-progress-weight', 'exercise-progress-bodyweight-reps',
] }, null, 2));

// Vorlagen-Schnellstart
const { getRecentPresets, buildPresetWorkout } = loadLogic('workoutPresets.js');
const presets = [
  { id: 'a', name: 'Alt', exerciseIds: ['chest-bench'], updatedAt: 1 },
  { id: 'b', name: 'Neu', exerciseIds: ['chest-bench', 'unbekannt'], updatedAt: 5 },
  { id: 'c', name: 'Leer', exerciseIds: [], updatedAt: 9 },
  { id: 'd', name: 'Zuletzt gestartet', exerciseIds: ['chest-dips'], updatedAt: 2, lastStartedAt: 10 },
];
assert.deepEqual(getRecentPresets(presets).map((preset) => preset.id), ['d', 'b', 'a']);
const presetWorkout = buildPresetWorkout(presets[1], EXERCISE_DB);
assert.equal(presetWorkout.exercises.length, 1, 'unknown exercise ids are skipped');
assert.equal(presetWorkout.presetId, 'b');
assert.equal(buildPresetWorkout(presets[2], EXERCISE_DB), null);
console.log('preset quickstart ok');
