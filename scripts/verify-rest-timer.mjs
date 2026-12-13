// Pausen-Timer: Parsing der Planpause, Berechnung aus der Uhr, Verlaengern, Ablauf, Reducer-Persistenz.
import assert from 'node:assert/strict';
import { loadLogic } from './lib/load-app-logic.mjs';

const timer = loadLogic('restTimer.js');
const { appReducer, initialState } = loadLogic('reducer.js');

assert.equal(timer.parseRestSeconds('90-120s'), 90);
assert.equal(timer.parseRestSeconds('60-90 s'), 60);
assert.equal(timer.parseRestSeconds('2 min'), 120);
assert.equal(timer.parseRestSeconds(75), 75);
assert.equal(timer.parseRestSeconds(''), timer.DEFAULT_REST_SECONDS);
assert.equal(timer.parseRestSeconds('5s'), timer.MIN_REST_SECONDS);

const start = 1_000_000;
const t = timer.createRestTimer({ exerciseName: 'Dips', rest: '60-90s', now: start });
assert.deepEqual(timer.getRestTimerState(t, start + 30_000).remaining, 30);
assert.equal(timer.getRestTimerState(t, start + 61_000).done, true);
assert.equal(timer.getRestTimerState(t, start + 200_000).expired, true);
assert.equal(timer.getRestTimerState(timer.extendRestTimer(t, 15), start + 30_000).remaining, 45);
assert.equal(timer.formatRestTime(75), '1:15');
assert.equal(timer.getRestTimerState(null), null);
assert.equal(timer.normalizeRestTimer({ startedAt: 'x' }), null);

// Reducer: Timer wird am aktiven Training gespeichert (uebersteht Neustart) und beim Ende entfernt.
let state = appReducer(initialState, { type: 'START_WORKOUT', payload: { name: 'Test', exercises: [] } });
state = appReducer(state, { type: 'SET_ACTIVE_REST_TIMER', payload: t });
assert.deepEqual(state.activeWorkout.restTimer, timer.normalizeRestTimer(t));
state = appReducer(state, { type: 'SET_ACTIVE_REST_TIMER', payload: null });
assert.equal(state.activeWorkout.restTimer, null);
assert.equal(appReducer(initialState, { type: 'SET_ACTIVE_REST_TIMER', payload: t }), initialState, 'without active workout nothing changes');

console.log(JSON.stringify({ ok: true, checked: ['rest-parse', 'rest-clock-based', 'rest-extend', 'rest-expire', 'rest-reducer-persisted'] }, null, 2));
