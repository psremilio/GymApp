#!/usr/bin/env node

import assert from 'node:assert/strict';
import fs from 'node:fs';
import Module from 'node:module';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { transformSync } = require('@babel/core');
const commonJsPlugin = require.resolve('@babel/plugin-transform-modules-commonjs');
const root = process.cwd();
const logicRoot = path.join(root, 'src', 'logic');
const persistencePath = path.join(logicRoot, 'appPersistence.js');
const asyncStorageModule = '@react-native-async-storage/async-storage';
const originalJsLoader = Module._extensions['.js'];
const originalModuleLoad = Module._load;

const KEYS = {
  userPreferences: 'gym-app:user-preferences:v1',
  nutrition: 'gym-app:nutrition:v1',
  workoutPresets: 'gym-app:workout-presets:v1',
  customExercises: 'gym-app:custom-exercises:v1',
  trainingPlans: 'gym-app:training-plans:v1',
  trainingHistory: 'gym-app:training-history:v1',
  cardioSessions: 'gym-app:cardio-sessions:v1',
  appFeedback: 'gym-app:app-feedback:v1',
};

let storage;
let reactMock;

Module._load = function loadWithMock(request, parent, isMain) {
  if (request === asyncStorageModule) return storage;
  if (request === 'react' && reactMock) return reactMock;
  return originalModuleLoad.call(this, request, parent, isMain);
};

Module._extensions['.js'] = (module, filename) => {
  const resolved = path.resolve(filename);
  if (!resolved.startsWith(`${path.resolve(logicRoot)}${path.sep}`)) {
    originalJsLoader(module, filename);
    return;
  }

  const source = fs.readFileSync(filename, 'utf8');
  const transformed = transformSync(source, {
    babelrc: false,
    configFile: false,
    filename,
    plugins: [commonJsPlugin],
    sourceType: 'module',
  });
  module._compile(transformed.code, filename);
};

const clearLogicModuleCache = () => {
  Object.keys(require.cache).forEach((filename) => {
    if (path.resolve(filename).startsWith(`${path.resolve(logicRoot)}${path.sep}`)) {
      delete require.cache[filename];
    }
  });
};

const loadFreshPersistence = () => {
  clearLogicModuleCache();
  return require(persistencePath);
};

const createStorage = ({ values = {}, rejectedReads = [] } = {}) => {
  const data = new Map(Object.entries(values));
  const rejected = new Set(rejectedReads);
  const writes = [];

  return {
    data,
    writes,
    getItem(key) {
      if (rejected.has(key)) return Promise.reject(new Error(`read rejected: ${key}`));
      return Promise.resolve(data.has(key) ? data.get(key) : null);
    },
    setItem(key, value) {
      writes.push({ key, value });
      data.set(key, value);
      return Promise.resolve();
    },
  };
};

const createState = (workoutPresets = []) => ({
  user: {},
  foodLog: [],
  foodDB: [],
  workoutPresets,
  customExercises: [],
  trainingPlans: [],
  history: [],
  prs: {},
  muscleIntensity: {},
  lastWorkoutReport: null,
  activeWorkout: null,
  cardioSessions: [],
  appFeedback: [],
});

const createReactHookHarness = () => {
  const hookState = [];
  const effectDependencies = [];
  let hookIndex = 0;
  let pendingEffects = [];

  const haveDependenciesChanged = (previous, next) => (
    !previous ||
    previous.length !== next.length ||
    previous.some((value, index) => !Object.is(value, next[index]))
  );

  return {
    react: {
      useState(initialValue) {
        const index = hookIndex++;
        if (!Object.prototype.hasOwnProperty.call(hookState, index)) {
          hookState[index] = typeof initialValue === 'function' ? initialValue() : initialValue;
        }
        const setValue = (nextValue) => {
          hookState[index] = typeof nextValue === 'function'
            ? nextValue(hookState[index])
            : nextValue;
        };
        return [hookState[index], setValue];
      },
      useRef(initialValue) {
        const index = hookIndex++;
        if (!Object.prototype.hasOwnProperty.call(hookState, index)) {
          hookState[index] = { current: initialValue };
        }
        return hookState[index];
      },
      useEffect(effect, dependencies) {
        const index = hookIndex++;
        if (haveDependenciesChanged(effectDependencies[index], dependencies)) {
          effectDependencies[index] = dependencies;
          pendingEffects.push(effect);
        }
      },
    },
    render(renderHook) {
      hookIndex = 0;
      pendingEffects = [];
      return renderHook();
    },
    async runEffects() {
      const effects = pendingEffects;
      pendingEffects = [];
      effects.forEach((effect) => effect());
      await new Promise((resolve) => setImmediate(resolve));
    },
  };
};

const assertFailedSliceIsProtected = async ({
  values,
  rejectedReads,
  failedSlice,
  failedKey,
  recoveryValue,
}) => {
  storage = createStorage({ values, rejectedReads });
  const harness = createReactHookHarness();
  reactMock = harness.react;
  const { usePersistedAppState } = loadFreshPersistence();
  const state = createState();
  const dispatched = [];
  const dispatch = (action) => dispatched.push(action);
  const renderHook = () => usePersistedAppState(
    state,
    dispatch,
    { includeStatus: true }
  );

  const initialStatus = harness.render(renderHook);
  assert.equal(initialStatus.hydrated, false);
  await harness.runEffects();

  const hydratedStatus = harness.render(renderHook);
  assert.equal(hydratedStatus.hydrated, true);
  assert(hydratedStatus.failedSlices.includes(failedSlice), `${failedSlice} must be reported as failed`);
  await harness.runEffects();

  assert.equal(
    storage.writes.filter(({ key }) => key === failedKey).length,
    0,
    `${failedSlice} must not be overwritten by the hook after hydration failure`
  );

  if (recoveryValue !== undefined) {
    storage.data.set(failedKey, recoveryValue);
    await hydratedStatus.retryHydration();
    const recoveredStatus = harness.render(renderHook);
    assert.equal(
      recoveredStatus.failedSlices.includes(failedSlice),
      false,
      `${failedSlice} must leave the failed set after a successful retry`
    );
    assert(
      dispatched.some(({ type }) => type === 'HYDRATE_NUTRITION'),
      'a successful retry must dispatch the recovered hydration action'
    );
    await harness.runEffects();
    assert.equal(
      storage.writes.filter(({ key }) => key === failedKey).length,
      1,
      `${failedSlice} may autosave only after successful recovery`
    );
  }

  reactMock = null;
  return dispatched;
};

const verifyLoadFailureProtection = async () => {
  const corruptActions = await assertFailedSliceIsProtected({
    values: { [KEYS.nutrition]: '{not-json' },
    failedSlice: 'nutrition',
    failedKey: KEYS.nutrition,
    recoveryValue: JSON.stringify({ foodLog: [], foodDB: [] }),
  });
  const missingWorkoutAction = corruptActions.find(({ type }) => (
    type === 'HYDRATE_WORKOUT_PRESETS'
  ));
  assert.deepEqual(
    missingWorkoutAction?.payload,
    [],
    'a missing workout key must hydrate the compatible empty-list default'
  );

  await assertFailedSliceIsProtected({
    rejectedReads: [KEYS.workoutPresets],
    failedSlice: 'workoutPresets',
    failedKey: KEYS.workoutPresets,
  });
};

const verifyLatestSaveWins = async () => {
  storage = createStorage();
  let releaseFirstWorkoutWrite;
  let workoutWriteCount = 0;

  storage.setItem = (key, value) => {
    storage.writes.push({ key, value });
    if (key === KEYS.workoutPresets && workoutWriteCount++ === 0) {
      return new Promise((resolve) => {
        releaseFirstWorkoutWrite = () => {
          storage.data.set(key, value);
          resolve();
        };
      });
    }
    storage.data.set(key, value);
    return Promise.resolve();
  };

  const { savePersistedAppState } = loadFreshPersistence();
  const stateA = createState([{ id: 'A' }]);
  const saveA = savePersistedAppState(stateA);
  assert.equal(typeof releaseFirstWorkoutWrite, 'function', 'the first workout write must be deferred');

  const stateB = {
    ...stateA,
    workoutPresets: [{ id: 'B' }],
  };
  const saveB = savePersistedAppState(stateB);
  const stateC = {
    ...stateA,
    workoutPresets: [{ id: 'C' }],
  };
  const saveC = savePersistedAppState(stateC);
  assert.equal(
    storage.writes.filter(({ key }) => key === KEYS.workoutPresets).length,
    1,
    'the newer workout write must wait for the older write'
  );

  releaseFirstWorkoutWrite();
  await Promise.all([saveA, saveB, saveC]);

  const workoutWrites = storage.writes.filter(({ key }) => key === KEYS.workoutPresets);
  assert.equal(workoutWrites.length, 2, 'the pending intermediate state must be coalesced away');
  assert.deepEqual(JSON.parse(workoutWrites[0].value), [{ id: 'A' }]);
  assert.deepEqual(JSON.parse(workoutWrites[1].value), [{ id: 'C' }]);
  assert.deepEqual(JSON.parse(storage.data.get(KEYS.workoutPresets)), [{ id: 'C' }]);
  assert.equal(
    storage.writes.length,
    Object.keys(KEYS).length + 1,
    'only the changed workout slice may write again after the initial app save'
  );

  const totalWritesBeforeUnchangedSave = storage.writes.length;
  await savePersistedAppState(stateC);
  assert.equal(
    storage.writes.length,
    totalWritesBeforeUnchangedSave,
    'an unchanged app state must not rewrite all persistence slices'
  );
};

const verifySaveFailureIsReported = async () => {
  storage = createStorage();
  let rejectWrites = true;
  const baseSetItem = storage.setItem.bind(storage);
  storage.setItem = (key, value) => (
    rejectWrites ? Promise.reject(new Error(`quota exceeded: ${key}`)) : baseSetItem(key, value)
  );
  const harness = createReactHookHarness();
  reactMock = harness.react;
  const { usePersistedAppState } = loadFreshPersistence();
  const state = createState([{ id: 'unsaved-preset' }]);
  const renderHook = () => usePersistedAppState(state, () => {}, { includeStatus: true });

  harness.render(renderHook);
  await harness.runEffects();
  harness.render(renderHook);
  await harness.runEffects();
  await new Promise((resolve) => setImmediate(resolve));
  const failedStatus = harness.render(renderHook);
  assert.equal(failedStatus.saveError, true, 'a rejected write must surface as saveError instead of being swallowed');
  assert.equal(storage.data.has(KEYS.workoutPresets), false);

  rejectWrites = false;
  const retried = await failedStatus.retrySave();
  assert.equal(retried, true, 'retrySave must resolve true after a successful write');
  const recoveredStatus = harness.render(renderHook);
  assert.equal(recoveredStatus.saveError, false, 'a successful retry must clear the save error');
  assert.deepEqual(JSON.parse(storage.data.get(KEYS.workoutPresets)), [{ id: 'unsaved-preset' }]);
  reactMock = null;
};

const verifyFoodLogKeepsLongHistory = async () => {
  storage = createStorage();
  clearLogicModuleCache();
  const { saveNutritionState, loadNutritionState } = require(path.join(logicRoot, 'nutritionStorage.js'));
  const foodLog = Array.from({ length: 2000 }, (_, index) => ({ id: `e${index}`, name: 'Reis', timestamp: index }));
  await saveNutritionState({ foodLog, foodDB: [] });
  const loaded = await loadNutritionState();
  assert.equal(loaded.foodLog.length, 2000, 'nutrition log must keep more than the old 800-entry limit');
  assert.equal(loaded.foodLog[0].id, 'e0', 'oldest food entries must not be dropped silently');
};

try {
  await verifyLoadFailureProtection();
  await verifyLatestSaveWins();
  await verifySaveFailureIsReported();
  await verifyFoodLogKeepsLongHistory();
  console.log(JSON.stringify({
    ok: true,
    checked: [
      'missing-storage-defaults',
      'corrupt-json-failed-slice-write-protection',
      'rejected-read-failed-slice-write-protection',
      'successful-failed-slice-retry',
      'serialized-coalesced-latest-save-wins',
      'unchanged-slices-not-rewritten',
      'save-failure-visible-and-retryable',
      'food-log-keeps-long-history',
    ],
  }, null, 2));
} finally {
  Module._extensions['.js'] = originalJsLoader;
  Module._load = originalModuleLoad;
  clearLogicModuleCache();
}
