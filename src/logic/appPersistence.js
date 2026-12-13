import { useEffect, useRef, useState } from 'react';
import { loadWorkoutPresets, saveWorkoutPresets } from './workoutPresetsStorage';
import { loadCustomExercises, saveCustomExercises } from './customExercisesStorage';
import { loadTrainingPlans, saveTrainingPlans } from './trainingPlansStorage';
import { loadTrainingHistoryState, saveTrainingHistoryState } from './trainingHistoryStorage';
import { loadNutritionState, saveNutritionState } from './nutritionStorage';
import { loadUserPreferences, saveUserPreferences } from './userPreferencesStorage';
import { loadAppFeedback, saveAppFeedback } from './appFeedbackStorage';
import { loadCardioSessions, saveCardioSessions } from './cardioStorage';

const PERSISTED_SLICES = [
  {
    name: 'userPreferences',
    hydrateType: 'HYDRATE_USER_PREFERENCES',
    load: loadUserPreferences,
    select: (state) => state.user,
    save: saveUserPreferences,
  },
  {
    name: 'nutrition',
    hydrateType: 'HYDRATE_NUTRITION',
    load: loadNutritionState,
    select: (state) => [state.foodLog, state.foodDB],
    save: ([foodLog, foodDB]) => saveNutritionState({ foodLog, foodDB }),
  },
  {
    name: 'workoutPresets',
    hydrateType: 'HYDRATE_WORKOUT_PRESETS',
    load: loadWorkoutPresets,
    select: (state) => state.workoutPresets,
    save: saveWorkoutPresets,
  },
  {
    name: 'customExercises',
    hydrateType: 'HYDRATE_CUSTOM_EXERCISES',
    load: loadCustomExercises,
    select: (state) => state.customExercises,
    save: saveCustomExercises,
  },
  {
    name: 'trainingPlans',
    hydrateType: 'HYDRATE_TRAINING_PLANS',
    load: loadTrainingPlans,
    select: (state) => state.trainingPlans,
    save: saveTrainingPlans,
  },
  {
    name: 'trainingHistory',
    hydrateType: 'HYDRATE_TRAINING_HISTORY',
    load: loadTrainingHistoryState,
    select: (state) => ({
      history: state.history,
      prs: state.prs,
      muscleIntensity: state.muscleIntensity,
      lastWorkoutReport: state.lastWorkoutReport,
      activeWorkout: state.activeWorkout,
    }),
    save: (state) => (
      saveTrainingHistoryState({
        history: state.history,
        prs: state.prs,
        muscleIntensity: state.muscleIntensity,
        lastWorkoutReport: state.lastWorkoutReport,
        activeWorkout: state.activeWorkout,
      })
    ),
  },
  {
    name: 'cardioSessions',
    hydrateType: 'HYDRATE_CARDIO_SESSIONS',
    load: loadCardioSessions,
    select: (state) => state.cardioSessions,
    save: saveCardioSessions,
  },
  {
    name: 'appFeedback',
    hydrateType: 'HYDRATE_APP_FEEDBACK',
    load: loadAppFeedback,
    select: (state) => state.appFeedback,
    save: saveAppFeedback,
  },
];

const pendingSliceWrites = new Map();
const lastScheduledInputs = new Map();
let saveDrainPromise = Promise.resolve();
let saveDrainActive = false;

const areInputsEqual = (previous, next) => {
  if (Object.is(previous, next)) return true;
  if (Array.isArray(previous) && Array.isArray(next)) {
    return (
      previous.length === next.length &&
      previous.every((value, index) => Object.is(value, next[index]))
    );
  }

  if (
    previous &&
    next &&
    typeof previous === 'object' &&
    typeof next === 'object'
  ) {
    const previousKeys = Object.keys(previous);
    const nextKeys = Object.keys(next);
    return (
      previousKeys.length === nextKeys.length &&
      previousKeys.every((key) => (
        Object.prototype.hasOwnProperty.call(next, key) &&
        Object.is(previous[key], next[key])
      ))
    );
  }

  return false;
};

const drainPendingSliceWrites = async () => {
  const errors = [];

  while (true) {
    if (pendingSliceWrites.size === 0) {
      // Give saves queued in the same microtask turn a chance to join this drain.
      await Promise.resolve();
      if (pendingSliceWrites.size === 0) break;
    }

    const writes = Array.from(pendingSliceWrites.values());
    pendingSliceWrites.clear();

    await Promise.all(writes.map(async ({ slice, input }) => {
      try {
        await slice.save(input);
      } catch (error) {
        if (areInputsEqual(lastScheduledInputs.get(slice.name), input)) {
          lastScheduledInputs.delete(slice.name);
        }
        errors.push(error);
      }
    }));
  }

  if (errors.length > 0) throw errors[0];
};

const ensureSaveDrain = () => {
  if (saveDrainActive || pendingSliceWrites.size === 0) return saveDrainPromise;

  saveDrainActive = true;
  saveDrainPromise = (async () => {
    try {
      await drainPendingSliceWrites();
    } finally {
      saveDrainActive = false;
      // A write may have arrived after the drain's final empty-queue check.
      if (pendingSliceWrites.size > 0) await ensureSaveDrain();
    }
  })();

  return saveDrainPromise;
};

export const loadPersistedAppState = async ({ sliceNames } = {}) => {
  const requestedNames = sliceNames ? new Set(sliceNames) : null;
  const slicesToLoad = requestedNames
    ? PERSISTED_SLICES.filter(({ name }) => requestedNames.has(name))
    : PERSISTED_SLICES;
  const loadedSlices = await Promise.all(slicesToLoad.map(async (slice) => {
    try {
      return {
        ok: true,
        name: slice.name,
        type: slice.hydrateType,
        payload: await slice.load(),
      };
    } catch (error) {
      return { ok: false, name: slice.name, error };
    }
  }));

  const actions = loadedSlices
    .filter((result) => result.ok)
    .map(({ type, payload }) => ({ type, payload }));
  const failures = loadedSlices.filter((result) => !result.ok);

  Object.defineProperties(actions, {
    failedSlices: {
      value: Object.freeze(failures.map(({ name }) => name)),
      enumerable: false,
    },
    hydrationErrors: {
      value: Object.freeze(failures.map(({ name, error }) => ({ name, error }))),
      enumerable: false,
    },
  });

  return actions;
};

export const savePersistedAppState = (state = {}, { skipSlices = [] } = {}) => {
  const skipped = new Set(skipSlices);

  PERSISTED_SLICES.forEach((slice) => {
    if (skipped.has(slice.name)) return;

    const input = slice.select(state);
    if (
      lastScheduledInputs.has(slice.name) &&
      areInputsEqual(lastScheduledInputs.get(slice.name), input)
    ) return;

    lastScheduledInputs.set(slice.name, input);
    // A newer pending value replaces an older one that has not started writing yet.
    pendingSliceWrites.set(slice.name, { slice, input });
  });

  return ensureSaveDrain();
};

export const usePersistedAppState = (state, dispatch, options = {}) => {
  const [hydrationStatus, setHydrationStatus] = useState({
    hydrated: false,
    failedSlices: [],
    hydrationErrors: [],
  });
  const [saveStatus, setSaveStatus] = useState({ failed: false, failedAt: null, retrying: false });
  const mountedRef = useRef(true);
  const hydrationRetryRef = useRef(null);
  const latestStateRef = useRef(state);
  const failedSlicesRef = useRef([]);
  latestStateRef.current = state;
  failedSlicesRef.current = hydrationStatus.failedSlices;

  const runSave = () => savePersistedAppState(latestStateRef.current, {
    skipSlices: failedSlicesRef.current,
  }).then(() => {
    if (!mountedRef.current) return true;
    setSaveStatus((current) => (current.failed || current.retrying
      ? { failed: false, failedAt: null, retrying: false }
      : current));
    return true;
  }, () => {
    // Zustand bleibt im Speicher; fehlgeschlagene Bereiche werden beim naechsten Speichern erneut geschrieben.
    if (!mountedRef.current) return false;
    setSaveStatus({ failed: true, failedAt: Date.now(), retrying: false });
    return false;
  });

  const retrySave = () => {
    setSaveStatus((current) => ({ ...current, retrying: true }));
    return runSave();
  };

  useEffect(() => {
    mountedRef.current = true;

    loadPersistedAppState()
      .then((actions) => {
        if (!mountedRef.current) return;
        actions.forEach((action) => dispatch(action));
        setHydrationStatus({
          hydrated: true,
          failedSlices: actions.failedSlices,
          hydrationErrors: actions.hydrationErrors,
        });
      })
      .catch((error) => {
        if (!mountedRef.current) return;
        setHydrationStatus({
          hydrated: true,
          failedSlices: PERSISTED_SLICES.map(({ name }) => name),
          hydrationErrors: PERSISTED_SLICES.map(({ name }) => ({ name, error })),
        });
      });

    return () => {
      mountedRef.current = false;
    };
  }, [dispatch]);

  const retryHydration = () => {
    if (hydrationRetryRef.current) return hydrationRetryRef.current;

    const slicesToRetry = hydrationStatus.failedSlices;
    if (slicesToRetry.length === 0) return Promise.resolve(hydrationStatus);

    const retryPromise = loadPersistedAppState({ sliceNames: slicesToRetry })
      .then((actions) => {
        if (!mountedRef.current) return hydrationStatus;
        actions.forEach((action) => dispatch(action));
        const nextStatus = {
          hydrated: true,
          failedSlices: actions.failedSlices,
          hydrationErrors: actions.hydrationErrors,
        };
        setHydrationStatus(nextStatus);
        return nextStatus;
      })
      .finally(() => {
        if (hydrationRetryRef.current === retryPromise) {
          hydrationRetryRef.current = null;
        }
      });

    hydrationRetryRef.current = retryPromise;
    return retryPromise;
  };

  useEffect(() => {
    if (!hydrationStatus.hydrated) return;

    runSave();
  }, [
    hydrationStatus.hydrated,
    hydrationStatus.failedSlices,
    state.user,
    state.foodLog,
    state.foodDB,
    state.workoutPresets,
    state.customExercises,
    state.trainingPlans,
    state.history,
    state.prs,
    state.muscleIntensity,
    state.lastWorkoutReport,
    state.activeWorkout,
    state.cardioSessions,
    state.appFeedback,
  ]);

  return options.includeStatus
    ? { ...hydrationStatus, retryHydration, saveError: saveStatus.failed, saveErrorAt: saveStatus.failedAt, saveRetrying: saveStatus.retrying, retrySave }
    : hydrationStatus.hydrated;
};
