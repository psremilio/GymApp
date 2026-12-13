import { estimateCardioCalories, getCardioActivityType } from './cardio';

const DEFAULT_WEIGHT_KG = 80;

export const getLocalDateKey = (timestamp = Date.now()) => {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const toNumber = (value, fallback = 0) => {
  const parsed = Number.parseFloat(String(value ?? '').replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const getNutritionCalorieTarget = (calorieGoal) => (
  Math.max(1, Math.round(toNumber(calorieGoal, 1)))
);

const getCardioSessionCalories = (session = {}, user = {}) => {
  const rawCalories = session.calories;
  const normalizedCalories = typeof rawCalories === 'string'
    ? rawCalories.trim().replace(',', '.')
    : rawCalories;
  const hasExplicitCalories = normalizedCalories !== ''
    && normalizedCalories !== null
    && normalizedCalories !== undefined
    && Number.isFinite(Number(normalizedCalories));

  return hasExplicitCalories
    ? Math.max(0, Number(normalizedCalories))
    : estimateCardioCalories(session, user);
};

const getLoggedSetCount = (logs = {}) => (
  Object.values(logs || {}).reduce((total, sets) => (
    total + (Array.isArray(sets)
      ? sets.filter((set) => toNumber(set?.reps) > 0).length
      : 0)
  ), 0)
);

const estimateStrengthMet = (session = {}) => {
  const durationMinutes = Math.max(1, toNumber(session.duration) / 60);
  const loggedSets = getLoggedSetCount(session.logs);
  const setsPerMinute = loggedSets / durationMinutes;
  const totalLoad = toNumber(session.report?.totalLoad);

  if (setsPerMinute >= 0.45 || totalLoad >= 12000) return 6;
  if (setsPerMinute >= 0.28 || totalLoad >= 6000) return 5;
  if (setsPerMinute >= 0.16 || totalLoad >= 2500) return 4.3;
  return 3.6;
};

export const estimateWorkoutCalories = (session = {}, user = {}) => {
  const durationMinutes = Math.max(0, toNumber(session.duration) / 60);
  if (durationMinutes <= 0) return 0;

  const weightKg = Math.max(35, Math.min(220, toNumber(user.weight, DEFAULT_WEIGHT_KG)));
  const met = estimateStrengthMet(session);
  return Math.round((met * 3.5 * weightKg * durationMinutes) / 200);
};

export const getWorkoutCalorieItemsForDate = (history = [], user = {}, dateKey = getLocalDateKey()) => (
  (Array.isArray(history) ? history : [])
    .filter((session) => session?.endTime && getLocalDateKey(session.endTime) === dateKey)
    .map((session) => ({
      id: `${session.name || 'Training'}-${session.endTime}`,
      name: session.name || session.workoutName || 'Training',
      endTime: session.endTime,
      duration: session.duration || 0,
      calories: estimateWorkoutCalories(session, user),
    }))
    .filter((item) => item.calories > 0)
);

export const getCardioCalorieItemsForDate = (cardioSessions = [], user = {}, dateKey = getLocalDateKey()) => (
  (Array.isArray(cardioSessions) ? cardioSessions : [])
    .filter((session) => session?.finishedAt && (session.dateKey || getLocalDateKey(session.finishedAt)) === dateKey)
    .map((session) => {
      const activity = getCardioActivityType(session.type);
      return {
        id: session.id || `${activity.id}-${session.finishedAt}`,
        name: activity.label,
        endTime: session.finishedAt,
        duration: session.durationSeconds || 0,
        calories: getCardioSessionCalories(session, user),
      };
    })
    .filter((item) => item.calories > 0)
);

export const calculateExerciseCaloriesForDate = (history = [], user = {}, dateKey = getLocalDateKey(), cardioSessions = []) => (
  [
    ...getWorkoutCalorieItemsForDate(history, user, dateKey),
    ...getCardioCalorieItemsForDate(cardioSessions, user, dateKey),
  ].reduce((sum, item) => sum + item.calories, 0)
);
