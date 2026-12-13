import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'gym-app:training-history:v1';
const MAX_HISTORY_ITEMS = 500;

const normalizeHistory = (items) => (
  Array.isArray(items)
    ? items
      .filter((item) => item && item.endTime && item.logs && item.report)
      .slice(-MAX_HISTORY_ITEMS)
    : []
);

const normalizeObject = (value) => (
  value && typeof value === 'object' && !Array.isArray(value) ? value : {}
);

const normalizeActiveWorkout = (value) => (
  value &&
  typeof value === 'object' &&
  !Array.isArray(value) &&
  value.startTime &&
  Array.isArray(value.exercises)
    ? value
    : null
);

export const loadTrainingHistoryState = async () => {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (raw === null) {
    return {
      history: [],
      prs: {},
      muscleIntensity: {},
      lastWorkoutReport: null,
      activeWorkout: null,
    };
  }

  const parsed = JSON.parse(raw);
  return {
    history: normalizeHistory(parsed?.history),
    prs: normalizeObject(parsed?.prs),
    muscleIntensity: normalizeObject(parsed?.muscleIntensity),
    lastWorkoutReport: parsed?.lastWorkoutReport || null,
    activeWorkout: normalizeActiveWorkout(parsed?.activeWorkout),
  };
};

export const saveTrainingHistoryState = async ({
  history = [],
  prs = {},
  muscleIntensity = {},
  lastWorkoutReport = null,
  activeWorkout = null,
} = {}) => {
  // Fehler werden bewusst weitergereicht: appPersistence meldet sie sichtbar statt still Daten zu verlieren.
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({
    history: normalizeHistory(history),
    prs: normalizeObject(prs),
    muscleIntensity: normalizeObject(muscleIntensity),
    lastWorkoutReport,
    activeWorkout: normalizeActiveWorkout(activeWorkout),
    updatedAt: Date.now(),
  }));
};
