// Erzeugt einen realistischen Demo-Datenstand (ueber den echten Reducer) als localStorage-Map.
// Nutzung: node scripts/build-demo-state.mjs [ausgabe.json | -]
import fs from 'node:fs';
import { loadLogic, getStorage } from './lib/load-app-logic.mjs';

const { appReducer, initialState } = loadLogic('reducer.js');
const { EXERCISE_DB } = loadLogic('database.js');
const { savePersistedAppState } = loadLogic('appPersistence.js');

const DAY = 86_400_000;
const realNow = Date.now;
const now = realNow();
const byId = Object.fromEntries(EXERCISE_DB.map((exercise) => [exercise.id, exercise]));
const pick = (...ids) => ids.map((id) => {
  if (!byId[id]) throw new Error(`Unbekannte Uebung ${id}`);
  return { ...byId[id], sets: 3, reps: '8-12', rest: 90 };
});

const workouts = [
  { daysAgo: 20, name: 'Oberkörper', ids: ['chest-bench', 'chest-incline-dumbbell', 'chest-cable-fly'], weights: [60, 22, 12] },
  { daysAgo: 17, name: 'Beine', ids: pickLegIds(), weights: [80, 120, 40] },
  { daysAgo: 13, name: 'Oberkörper', ids: ['chest-bench', 'chest-incline-dumbbell', 'chest-cable-fly'], weights: [62.5, 22, 14] },
  { daysAgo: 10, name: 'Beine', ids: pickLegIds(), weights: [82.5, 130, 42] },
  { daysAgo: 6, name: 'Oberkörper', ids: ['chest-bench', 'chest-incline-dumbbell', 'chest-dips'], weights: [65, 24, 0] },
  { daysAgo: 2, name: 'Beine', ids: pickLegIds(), weights: [85, 135, 45] },
];

function pickLegIds() {
  return EXERCISE_DB.filter((exercise) => exercise.muscle === 'Beine' && !exercise.isBodyweight).slice(0, 3).map((exercise) => exercise.id);
}

let state = appReducer(initialState, {
  type: 'SAVE_USER_ONBOARDING',
  payload: { name: 'Alex', onboardingCompleted: true, weight: 80, height: 182, age: 28, goal: 'muscle' },
});
state = { ...state, user: { ...state.user, onboardingCompleted: true } };

for (const workout of workouts) {
  const start = now - workout.daysAgo * DAY + 18 * 3_600_000;
  Date.now = () => start;
  state = appReducer(state, { type: 'START_WORKOUT', payload: { name: workout.name, exercises: pick(...workout.ids) } });
  const logs = {};
  state.activeWorkout.exercises.forEach((exercise, index) => {
    const weight = workout.weights[index];
    // Letzte Oberkoerper-Einheit: Bankdruecken am oberen Ende (12 Wdh.) -> "Bereit fuer mehr" in Daten
    const repPlan = workout.daysAgo === 6 && index === 0 ? [12, 11, 10] : [10, 9, 8];
    logs[exercise.name] = repPlan.map((reps) => ({ weight: exercise.isBodyweight ? '' : String(weight), reps: String(repPlan[0] === 12 ? reps : reps + ((6 - workout.daysAgo / 4 | 0) % 2)), confirmed: true }));
  });
  Date.now = () => start + 55 * 60_000;
  state = appReducer(state, { type: 'FINISH_WORKOUT', payload: { logs, duration: 55 * 60 } });
  state = appReducer(state, { type: 'CLOSE_WORKOUT_REPORT' });
}
Date.now = realNow;

const foods = state.foodDB.slice(0, 4);
for (const [index, food] of foods.entries()) {
  state = appReducer(state, { type: 'ADD_FOOD', payload: { food, logEntry: { ...food, grams: 150, timestamp: now - index * 3_600_000 } } });
}

await savePersistedAppState(state);
const out = Object.fromEntries(getStorage().data);
const target = process.argv[2];
if (target === '-') process.stdout.write(JSON.stringify(out));
else if (target) fs.writeFileSync(target, JSON.stringify(out));
else process.stdout.write(JSON.stringify({ keys: Object.keys(out), history: state.history.length, foodLog: state.foodLog.length }, null, 2));
