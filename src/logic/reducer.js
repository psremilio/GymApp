import { Platform, Alert } from 'react-native';
import { COLORS } from './theme';
import { calculateWorkoutHeatmap, mergeWorkoutReports } from './workoutHeatmap';
import { DEFAULT_USER, calculatePersonalGoals, normalizeUserPreferences } from './userProfile';
import { buildWorkoutFinishSummary } from './workoutSummary';
import { normalizeAppFeedback } from './appFeedbackStorage';
import { normalizeCardioSession, normalizeCardioSessions } from './cardio';
import { normalizeRestTimer } from './restTimer';
import { buildBackupMarker } from './backupStatus';

const initialFoodDB = [
  { id: 'f1', name: 'Hähnchen (100 g)', kcal: 165, p: 31, c: 0, f: 3.6, micros: { zn: 1, mg: 25 }, tags: ['protein', 'dinner'] },
  { id: 'f2', name: 'Reis (200 g)', kcal: 260, p: 5, c: 56, f: 0.5, micros: { mg: 30 }, tags: ['carbs', 'lunch'] },
  { id: 'f3', name: 'Ei (Stk)', kcal: 70, p: 6, c: 0.6, f: 5, micros: { zn: 0.6 }, tags: ['fat', 'breakfast'] },
  { id: 'f4', name: 'Whey Shake', kcal: 110, p: 24, c: 2, f: 1, micros: { ca: 100 }, tags: ['protein', 'snack'] },
  { id: 'f5', name: 'Haferflocken (50 g)', kcal: 180, p: 7, c: 30, f: 3.5, micros: { mg: 60, zn: 1.5 }, tags: ['carbs', 'breakfast'] },
  { id: 'f6', name: 'Magerquark (250 g)', kcal: 170, p: 30, c: 10, f: 1, micros: { ca: 250 }, tags: ['protein', 'dinner'] },
];

const SMART_MACRO_COPY = {
  p: {
    title: 'Protein auffüllen',
    goalLabel: 'Protein-Ziel',
    fallbackText: 'Plane beim nächsten Essen eine proteinreiche Option ein.',
    tag: 'protein',
    priority: 3,
  },
  c: {
    title: 'Kohlenhydrate auffüllen',
    goalLabel: 'Kohlenhydrat-Ziel',
    fallbackText: 'Plane beim nächsten Essen eine Kohlenhydratquelle ein.',
    tag: 'carbs',
    priority: 2,
  },
  f: {
    title: 'Fett gezielt ergänzen',
    goalLabel: 'Fett-Ziel',
    fallbackText: 'Plane beim nächsten Essen eine passende Fettquelle ein.',
    tag: 'fat',
    priority: 1,
  },
};

const SMART_FOOD_NAME_REPLACEMENTS = [
  [/Haehnchen/g, 'Hähnchen'],
  [/Huettenkaese/g, 'Hüttenkäse'],
  [/Suesskartoffel/g, 'Süßkartoffel'],
  [/weisser Reis/gi, 'weißer Reis'],
  [/\b(\d+(?:[,.]\d+)?)\s*g\b/g, '$1 g'],
];

const MAX_FOOD_LOG_ITEMS = 6000; // synchron mit nutritionStorage (frueher 800 = ~4 Monate)

const formatStoredFoodName = (name = '') => (
  SMART_FOOD_NAME_REPLACEMENTS.reduce(
    (result, [pattern, replacement]) => result.replace(pattern, replacement),
    String(name || '').trim()
  )
);

const getLocalDateKey = (timestamp = Date.now()) => {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const normalizeKnownFoods = (items = []) => {
  const byId = new Map();
  [...initialFoodDB, ...(Array.isArray(items) ? items : [])].forEach((food) => {
    if (!food?.id || !food.name) return;
    byId.set(food.id, {
      micros: {},
      tags: [],
      ...food,
      name: formatStoredFoodName(food.name),
    });
  });
  return Array.from(byId.values()).slice(-400);
};

const normalizeFoodLog = (items = []) => (
  Array.isArray(items)
    ? items
      .filter((item) => item && item.name)
      .map((item, index) => {
        const timestamp = Number.isFinite(item.timestamp) ? item.timestamp : Date.now();
        return {
          micros: {},
          ...item,
          name: formatStoredFoodName(item.name),
          timestamp,
          dateKey: item.dateKey || getLocalDateKey(timestamp),
          logId: item.logId || `${item.id || item.baseFoodId || 'food'}-${timestamp}-${index}`,
        };
      })
      .slice(-MAX_FOOD_LOG_ITEMS)
    : []
);

const addOrUpdateFood = (foodDB, food) => {
  if (!food?.id || !food.name) return foodDB;
  const nextFood = {
    micros: {},
    tags: [],
    ...food,
    name: formatStoredFoodName(food.name),
  };
  const existingIndex = foodDB.findIndex((entry) => (
    entry.id === nextFood.id ||
    (nextFood.barcode && entry.barcode === nextFood.barcode)
  ));
  if (existingIndex === -1) return [...foodDB, nextFood].slice(-400);
  return foodDB.map((entry, index) => (
    index === existingIndex ? { ...entry, ...nextFood } : entry
  ));
};

const createFoodLogEntry = (entry, timestamp = Date.now()) => ({
  micros: {},
  ...entry,
  timestamp,
  dateKey: entry?.dateKey || getLocalDateKey(timestamp),
  logId: entry?.logId || `${entry?.id || entry?.baseFoodId || 'food'}-${timestamp}`,
});

const sortByUpdatedAt = (items = []) => (
  [...items].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
);

const toMacroNumber = (value) => {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const formatSmartFoodName = formatStoredFoodName;

const chooseSmartMacro = (deficits = {}) => (
  Object.keys(SMART_MACRO_COPY).reduce((bestKey, key) => {
    const current = deficits[key] || 0;
    const best = deficits[bestKey] || 0;
    if (current > best + 0.03) return key;
    if (Math.abs(current - best) <= 0.03 && SMART_MACRO_COPY[key].priority > SMART_MACRO_COPY[bestKey].priority) {
      return key;
    }
    return bestKey;
  }, 'p')
);

const scoreFoodForMacro = (food, macroKey, macroCopy) => {
  const macroValue = toMacroNumber(food?.[macroKey]);
  if (macroValue <= 0) return Number.NEGATIVE_INFINITY;
  const kcal = Math.max(toMacroNumber(food?.kcal), 1);
  const tags = Array.isArray(food?.tags) ? food.tags : [];
  const tagBonus = tags.includes(macroCopy.tag) ? 0.08 : 0;
  return (macroValue / kcal) + tagBonus + (macroValue / 1000);
};

const chooseSmartFood = (foodDB = [], macroKey, macroCopy) => (
  [...foodDB]
    .filter((food) => toMacroNumber(food?.[macroKey]) > 0)
    .sort((a, b) => {
      const scoreDiff = scoreFoodForMacro(b, macroKey, macroCopy) - scoreFoodForMacro(a, macroKey, macroCopy);
      if (scoreDiff !== 0) return scoreDiff;
      return String(a?.name || '').localeCompare(String(b?.name || ''));
    })[0]
);

const normalizeSavedTrainingPlans = (items = []) => (
  Array.isArray(items)
    ? sortByUpdatedAt(items
      .filter((plan) => plan && plan.id && plan.plan)
      .map((plan) => ({
        ...plan,
        version: plan.version || 1,
        versions: Array.isArray(plan.versions) ? plan.versions : [],
        completedDays: Array.isArray(plan.completedDays) ? plan.completedDays : [],
      })))
    : []
);

const normalizePlainObject = (value) => (
  value && typeof value === 'object' && !Array.isArray(value) ? value : {}
);

const normalizeWorkoutSessionLogs = (value) => (
  value && typeof value === 'object' && !Array.isArray(value) ? value : {}
);

const normalizeActiveWorkout = (value) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  if (!Array.isArray(value.exercises) || !value.startTime) return null;
  return {
    ...value,
    exercises: value.exercises.filter(Boolean),
    sessionLogs: normalizeWorkoutSessionLogs(value.sessionLogs),
  };
};

const getWorkoutFinishedAt = (session) => (
  session?.finishedAt || session?.endTime || session?.report?.finishedAt
);

const normalizeTrainingHistoryPayload = (payload = {}) => {
  const history = Array.isArray(payload.history)
    ? payload.history
      .filter((session) => session && getWorkoutFinishedAt(session) && session.logs)
      .map((session) => (
        session.report
          ? session
          : { ...session, report: calculateWorkoutHeatmap(session.logs, session.exercises || []) }
      ))
    : [];
  const recovery = mergeWorkoutReports.aggregateRecoveryIntensity(history);
  const latestWorkoutWithReport = [...history]
    .reverse()
    .find((session) => session?.report?.totalLoad > 0);
  const lastWorkoutReport = payload.lastWorkoutReport || (
    latestWorkoutWithReport
      ? {
        ...latestWorkoutWithReport.report,
        workoutName: latestWorkoutWithReport.name || 'Training',
        finishedAt: getWorkoutFinishedAt(latestWorkoutWithReport),
        duration: latestWorkoutWithReport.duration,
        exerciseIds: (latestWorkoutWithReport.exercises || []).map((exercise) => exercise.id),
        focus: latestWorkoutWithReport.focus,
        equipmentFilter: Array.isArray(latestWorkoutWithReport.equipmentFilter) ? latestWorkoutWithReport.equipmentFilter.filter(Boolean) : [],
      }
      : null
  );

  return {
    history,
    prs: normalizePlainObject(payload.prs),
    muscleIntensity: recovery.hasUsableTimestampedReports
      ? recovery.muscleIntensity
      : normalizePlainObject(payload.muscleIntensity),
    lastWorkoutReport,
    activeWorkout: normalizeActiveWorkout(payload.activeWorkout),
  };
};

const markTrainingPlanDayCompleted = (plans = [], payload = {}) => {
  const { planId, completedAt, workoutName, version } = payload;
  const dayIndex = Number.parseInt(payload.dayIndex, 10);

  if (!planId || !Number.isFinite(dayIndex) || dayIndex <= 0) return plans;

  return sortByUpdatedAt(plans.map((plan) => {
    if (plan.id !== planId) return plan;

    const nextCompletion = {
      dayIndex,
      completedAt: completedAt || Date.now(),
        workoutName: workoutName || 'Training',
      version: version || plan.version || 1,
    };

    const completedDays = [
      nextCompletion,
      ...(plan.completedDays || []).filter((entry) => (
        entry.dayIndex !== nextCompletion.dayIndex || entry.version !== nextCompletion.version
      )),
    ].slice(0, 40);

    return {
      ...plan,
      completedDays,
      updatedAt: completedAt || Date.now(),
    };
  }));
};

const getPlannedSetCount = (exercise) => {
  const parsed = Number.parseInt(exercise?.plannedSets ?? exercise?.sets, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return 1;
  return Math.min(parsed, 12);
};

const getValidLoggedSetCount = (sets = []) => (
  (sets || []).filter((set) => {
    const reps = Number.parseInt(set?.reps, 10);
    return Number.isFinite(reps) && reps > 0;
  }).length
);

const sanitizeWorkoutLogs = (workout, workoutLogs = {}) => {
  const plannedExerciseNames = new Set((workout?.exercises || []).map((exercise) => exercise.name));

  return Object.entries(workoutLogs || {}).reduce((result, [exerciseName, sets]) => {
    if (!plannedExerciseNames.has(exerciseName) && !Array.isArray(sets)) return result;

    const validSets = (sets || [])
      .map((set) => {
        const reps = Number.parseInt(set?.reps, 10);
        if (!Number.isFinite(reps) || reps <= 0) return null;

        const weight = Number.parseFloat(String(set?.weight ?? '').replace(',', '.'));
        const rir = Number.parseFloat(String(set?.rir ?? '').replace(',', '.'));

        return {
          weight: Number.isFinite(weight) && weight > 0 ? String(weight) : '',
          reps: String(reps),
          rir: Number.isFinite(rir) ? String(Math.max(0, Math.min(10, rir))) : '',
        };
      })
      .filter(Boolean);

    if (validSets.length > 0) {
      result[exerciseName] = validSets;
    }

    return result;
  }, {});
};

const buildPlanComparison = (workout, workoutLogs = {}) => {
  const plannedExercises = workout?.exercises || [];
  const plannedExerciseNames = new Set(plannedExercises.map((exercise) => exercise.name));
  const plannedRows = plannedExercises.map((exercise) => {
    const plannedSets = getPlannedSetCount(exercise);
    const completedSets = getValidLoggedSetCount(workoutLogs[exercise.name]);
    const delta = completedSets - plannedSets;

    return {
      id: exercise.id,
      name: exercise.name,
      plannedSets,
      completedSets,
      delta,
      status: completedSets >= plannedSets ? 'done' : completedSets > 0 ? 'partial' : 'missed',
    };
  });
  const extraRows = Object.keys(workoutLogs || {})
    .filter((exerciseName) => !plannedExerciseNames.has(exerciseName))
    .map((exerciseName) => ({
      id: `extra-${exerciseName}`,
      name: exerciseName,
      plannedSets: 0,
      completedSets: getValidLoggedSetCount(workoutLogs[exerciseName]),
      delta: getValidLoggedSetCount(workoutLogs[exerciseName]),
      status: 'extra',
    }))
    .filter((row) => row.completedSets > 0);
  const rows = [...plannedRows, ...extraRows];
  const plannedSets = plannedRows.reduce((sum, row) => sum + row.plannedSets, 0);
  const completedSets = plannedRows.reduce((sum, row) => sum + Math.min(row.completedSets, row.plannedSets), 0);

  return {
    plannedExercises: plannedRows.length,
    completedExercises: plannedRows.filter((row) => row.completedSets > 0).length,
    plannedSets,
    completedSets,
    extraSets: extraRows.reduce((sum, row) => sum + row.completedSets, 0),
    completionRatio: plannedSets > 0 ? Math.min(1, completedSets / plannedSets) : 0,
    rows,
  };
};

export const getWorkoutSessionIdentity = (session = {}) => {
  if (session.sessionId) return `session:${session.sessionId}`;

  const startTime = Number(session.startTime) || 0;
  const finishedAt = Number(getWorkoutFinishedAt(session)) || 0;
  const name = String(session.name || 'Training').trim();
  return `legacy:${startTime}:${finishedAt}:${name}`;
};

const deriveWorkoutPrs = (history = [], previousPrs = {}) => {
  const nextPrs = {};

  history.forEach((session) => {
    Object.entries(session?.logs || {}).forEach(([exerciseName, sets]) => {
      if (!exerciseName || !Array.isArray(sets)) return;

      sets.forEach((set) => {
        const reps = Number.parseInt(set?.reps, 10);
        const parsedWeight = Number.parseFloat(String(set?.weight ?? '').replace(',', '.'));
        const weight = Number.isFinite(parsedWeight) && parsedWeight > 0 ? parsedWeight : 0;
        if (!Number.isFinite(reps) || reps <= 0) return;

        if (!nextPrs[exerciseName]) {
          const previousExercisePr = previousPrs[exerciseName] || {};
          const { maxWeight: _oldMaxWeight, repPRs: _oldRepPrs, ...unknownPrFields } = previousExercisePr;
          nextPrs[exerciseName] = { ...unknownPrFields, maxWeight: 0, repPRs: {} };
        }
        nextPrs[exerciseName].maxWeight = Math.max(nextPrs[exerciseName].maxWeight, weight);
        nextPrs[exerciseName].repPRs[weight] = Math.max(
          nextPrs[exerciseName].repPRs[weight] || 0,
          reps,
        );
      });
    });
  });

  return nextPrs;
};

const buildStoredWorkoutReport = (session) => {
  if (!session?.report?.totalLoad) return null;
  return {
    ...session.report,
    workoutName: session.name || session.report.workoutName || 'Training',
    finishedAt: getWorkoutFinishedAt(session),
    duration: session.duration,
    exerciseIds: session.report.exerciseIds || (session.exercises || []).map((exercise) => exercise.id).filter(Boolean),
    focus: session.focus || session.report.focus,
    equipmentFilter: Array.isArray(session.equipmentFilter)
      ? session.equipmentFilter.filter(Boolean)
      : (session.report.equipmentFilter || []),
    streak: session.report.streak || session.report.finishSummary?.streak,
  };
};

const deriveLastWorkoutReport = (history = []) => {
  const latestSession = [...history]
    .filter((session) => session?.report?.totalLoad > 0)
    .sort((a, b) => (getWorkoutFinishedAt(b) || 0) - (getWorkoutFinishedAt(a) || 0))[0];
  return latestSession ? buildStoredWorkoutReport(latestSession) : null;
};

const getPlanCompletionKey = (planId, dayIndex, version) => (
  `${planId}:${dayIndex}:${version || 1}`
);

const deriveTrainingPlanCompletions = (plans = [], history = [], affectedSessions = []) => {
  const completionsByPlan = new Map();
  const affectedKeys = new Set();

  affectedSessions.forEach((session) => {
    const planId = session?.planMeta?.trainingPlanId;
    const dayIndex = Number.parseInt(session?.planMeta?.dayIndex, 10);
    if (!planId || !Number.isFinite(dayIndex) || dayIndex <= 0) return;
    affectedKeys.add(getPlanCompletionKey(planId, dayIndex, session.planMeta?.planVersion || 1));
  });

  [...history]
    .sort((a, b) => (getWorkoutFinishedAt(b) || 0) - (getWorkoutFinishedAt(a) || 0))
    .forEach((session) => {
      const planId = session?.planMeta?.trainingPlanId;
      const dayIndex = Number.parseInt(session?.planMeta?.dayIndex, 10);
      if (!planId || !Number.isFinite(dayIndex) || dayIndex <= 0) return;

      const completion = {
        dayIndex,
        completedAt: getWorkoutFinishedAt(session),
        workoutName: session.name || 'Training',
        version: session.planMeta?.planVersion || 1,
      };
      affectedKeys.add(getPlanCompletionKey(planId, dayIndex, completion.version));
      const planCompletions = completionsByPlan.get(planId) || [];
      const duplicate = planCompletions.some((entry) => (
        entry.dayIndex === completion.dayIndex && entry.version === completion.version
      ));
      if (!duplicate) {
        planCompletions.push(completion);
        completionsByPlan.set(planId, planCompletions);
      }
    });

  return plans.map((plan) => {
    const untouchedLegacyCompletions = (plan.completedDays || []).filter((entry) => (
      !affectedKeys.has(getPlanCompletionKey(plan.id, entry.dayIndex, entry.version || 1))
    ));
    return {
      ...plan,
      completedDays: [
        ...(completionsByPlan.get(plan.id) || []),
        ...untouchedLegacyCompletions,
      ].slice(0, 40),
    };
  });
};

const deriveHistoryState = (state, history, affectedSessions = []) => {
  const recovery = mergeWorkoutReports.aggregateRecoveryIntensity(history, Date.now());
  return {
    ...state,
    history,
    prs: deriveWorkoutPrs(history, state.prs),
    muscleIntensity: recovery.hasUsableTimestampedReports ? recovery.muscleIntensity : {},
    lastWorkoutReport: deriveLastWorkoutReport(history),
    trainingPlans: deriveTrainingPlanCompletions(state.trainingPlans, history, affectedSessions),
    workoutReportVisible: false,
  };
};

export const initialState = {
  user: DEFAULT_USER,
  foodLog: [],
  history: [],
  prs: {},
  activeWorkout: null,
  foodDB: initialFoodDB,
  muscleIntensity: {},
  lastWorkoutReport: null,
  workoutReportVisible: false,
  workoutPresets: [],
  trainingPlans: [],
  customExercises: [],
  cardioSessions: [],
  appFeedback: [],
  historyUndo: null,
};

export function appReducer(state, action) {
  switch (action.type) {
    case 'ADD_FOOD': {
      const food = action.payload?.food || action.payload;
      const logEntry = action.payload?.logEntry || food;
      if (!logEntry?.name) return state;
      const timestamp = Number.isFinite(logEntry.timestamp) ? logEntry.timestamp : Date.now();
      return {
        ...state,
        foodDB: addOrUpdateFood(state.foodDB, food),
        foodLog: normalizeFoodLog([...state.foodLog, createFoodLogEntry(logEntry, timestamp)]),
      };
    }
    case 'ADD_CUSTOM_FOOD': {
      const sourceFood = action.payload?.food || action.payload;
      if (!sourceFood?.name) return state;
      const newFood = {
        ...sourceFood,
        id: sourceFood.id || `f${Date.now()}`,
        micros: sourceFood.micros || {},
        tags: sourceFood.tags || [],
      };
      const logEntry = action.payload?.logEntry
        ? { ...action.payload.logEntry, baseFoodId: newFood.id }
        : newFood;
      const timestamp = Number.isFinite(logEntry.timestamp) ? logEntry.timestamp : Date.now();
      return {
        ...state,
        foodDB: addOrUpdateFood(state.foodDB, newFood),
        foodLog: normalizeFoodLog([...state.foodLog, createFoodLogEntry(logEntry, timestamp)]),
      };
    }
    case 'UPDATE_FOOD_LOG_ENTRY': {
      const updatedEntry = action.payload;
      if (!updatedEntry?.logId || !updatedEntry.name) return state;
      const timestamp = Number.isFinite(updatedEntry.timestamp) ? updatedEntry.timestamp : Date.now();
      const normalizedEntry = createFoodLogEntry(updatedEntry, timestamp);
      return {
        ...state,
        foodLog: normalizeFoodLog(state.foodLog.map((entry) => (
          entry.logId === normalizedEntry.logId ? normalizedEntry : entry
        ))),
      };
    }
    case 'TOGGLE_FOOD_FAVORITE': {
      const sourceFood = action.payload?.food || action.payload;
      const foodId = sourceFood?.baseFoodId || sourceFood?.id;
      if (!foodId) return state;

      const existing = state.foodDB.find((food) => food.id === foodId);
      if (!existing && !sourceFood?.name) return state;

      if (!existing) {
        return {
          ...state,
          foodDB: addOrUpdateFood(state.foodDB, {
            ...sourceFood,
            id: foodId,
            favorite: true,
          }),
        };
      }

      return {
        ...state,
        foodDB: state.foodDB.map((food) => (
          food.id === foodId ? { ...food, favorite: !food.favorite } : food
        )),
      };
    }
    case 'DELETE_FOOD_LOG_ENTRY':
      return {
        ...state,
        foodLog: state.foodLog.filter((entry) => entry.logId !== action.payload),
      };
    case 'CLEAR_FOOD_LOG':
      return {
        ...state,
        foodLog: [],
      };
    case 'HYDRATE_NUTRITION':
      return {
        ...state,
        foodLog: normalizeFoodLog(action.payload?.foodLog),
        foodDB: normalizeKnownFoods(action.payload?.foodDB),
      };
    case 'HYDRATE_USER_PREFERENCES':
      return {
        ...state,
        user: normalizeUserPreferences(action.payload || state.user),
      };
    case 'SAVE_USER_ONBOARDING': {
      const payload = action.payload || {};
      const calculatedGoals = calculatePersonalGoals(payload);
      return {
        ...state,
        user: normalizeUserPreferences({
          ...payload,
          onboardingCompleted: true,
          goals: payload.goals || calculatedGoals,
        }),
      };
    }
    case 'UPDATE_USER_PROFILE': {
      const nextProfile = {
        ...state.user,
        ...(action.payload || {}),
      };
      return {
        ...state,
        user: normalizeUserPreferences({
          ...nextProfile,
          goals: calculatePersonalGoals(nextProfile),
        }),
      };
    }
    case 'UPDATE_GOALS':
      return {
        ...state,
        user: normalizeUserPreferences({
          ...state.user,
          goals: {
            ...(state.user.goals || {}),
            ...(action.payload || {}),
          },
        }),
      };
    case 'RESET_ALL_DATA':
      return {
        ...initialState,
        user: normalizeUserPreferences(),
      };
    case 'START_WORKOUT': {
      if (state.activeWorkout) return state;
      const payload = action.payload || {};
      const startedAt = Date.now();
      return {
        ...state,
        activeWorkout: {
          ...payload,
          exercises: [...(payload.exercises || [])],
          sessionLogs: normalizeWorkoutSessionLogs(payload.sessionLogs),
          startTime: startedAt,
          sessionId: `workout-${startedAt}-${state.history.length}`,
        },
      };
    }
    case 'UPDATE_ACTIVE_WORKOUT_LOGS':
      if (!state.activeWorkout) return state;
      return {
        ...state,
        activeWorkout: {
          ...state.activeWorkout,
          sessionLogs: normalizeWorkoutSessionLogs(action.payload),
          updatedAt: Date.now(),
        },
      };
    case 'MARK_BACKUP_EXPORTED':
      return {
        ...state,
        user: { ...state.user, ...buildBackupMarker(state.history.length, action.payload?.now || Date.now()) },
      };
    case 'SET_ACTIVE_REST_TIMER':
      if (!state.activeWorkout) return state;
      return {
        ...state,
        activeWorkout: { ...state.activeWorkout, restTimer: normalizeRestTimer(action.payload) },
      };
    case 'ADD_EXERCISE':
      if (!state.activeWorkout) return state;
      return {
        ...state,
        activeWorkout: {
          ...state.activeWorkout,
          exercises: [...state.activeWorkout.exercises, action.payload],
        },
      };
    case 'REMOVE_WORKOUT_EXERCISE': {
      if (!state.activeWorkout) return state;
      const index = Number.parseInt(action.payload?.index, 10);
      const exercises = [...(state.activeWorkout.exercises || [])];

      if (!Number.isFinite(index) || index < 0 || index >= exercises.length) {
        return state;
      }

      return {
        ...state,
        activeWorkout: {
          ...state.activeWorkout,
          exercises: exercises.filter((_, exerciseIndex) => exerciseIndex !== index),
        },
      };
    }
    case 'MOVE_WORKOUT_EXERCISE': {
      if (!state.activeWorkout) return state;
      const fromIndex = Number.parseInt(action.payload?.fromIndex, 10);
      const toIndex = Number.parseInt(action.payload?.toIndex, 10);
      const exercises = [...(state.activeWorkout.exercises || [])];
      if (
        !Number.isFinite(fromIndex) ||
        !Number.isFinite(toIndex) ||
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= exercises.length ||
        toIndex >= exercises.length
      ) {
        return state;
      }

      const [movedExercise] = exercises.splice(fromIndex, 1);
      exercises.splice(toIndex, 0, movedExercise);

      return {
        ...state,
        activeWorkout: {
          ...state.activeWorkout,
          exercises,
        },
      };
    }
    case 'REPLACE_WORKOUT_EXERCISE': {
      if (!state.activeWorkout) return state;
      const index = Number.parseInt(action.payload?.index, 10);
      const replacement = action.payload?.exercise;
      const exercises = [...(state.activeWorkout.exercises || [])];

      if (
        !replacement ||
        !Number.isFinite(index) ||
        index < 0 ||
        index >= exercises.length
      ) {
        return state;
      }

      exercises[index] = replacement;

      return {
        ...state,
        activeWorkout: {
          ...state.activeWorkout,
          exercises,
        },
      };
    }
    case 'FINISH_WORKOUT': {
      if (!state.activeWorkout) return state;
      const newPrs = JSON.parse(JSON.stringify(state.prs));
      const { duration } = action.payload;
      const workoutLogs = sanitizeWorkoutLogs(state.activeWorkout, action.payload.logs);
      let prBroken = false;

      Object.keys(workoutLogs).forEach((exerciseName) => {
        const sets = workoutLogs[exerciseName];
        if (!sets) return;

        if (!newPrs[exerciseName]) newPrs[exerciseName] = { maxWeight: 0, repPRs: {} };
        const exercisePrs = newPrs[exerciseName];

        sets.forEach((set) => {
          const weight = parseFloat(set.weight) || 0;
          const reps = parseInt(set.reps, 10) || 0;

          if (weight > exercisePrs.maxWeight) {
            exercisePrs.maxWeight = weight;
            prBroken = true;
          }

          const oldRepPr = exercisePrs.repPRs[weight] || 0;
          if (reps > oldRepPr) {
            exercisePrs.repPRs[weight] = reps;
            prBroken = true;
          }
        });
      });

      if (prBroken && Platform.OS !== 'web') {
        Alert.alert('Neue Bestleistung!', 'Glückwunsch, du hast deinen bisherigen Rekord verbessert.');
      }

      const finishedAt = Date.now();
      const workoutReport = calculateWorkoutHeatmap(workoutLogs, state.activeWorkout?.exercises || []);
      const hasWorkoutData = workoutReport.totalLoad > 0;
      const planComparison = buildPlanComparison(state.activeWorkout, workoutLogs);
      const finishSummary = buildWorkoutFinishSummary({
        workout: state.activeWorkout,
        workoutLogs,
        workoutReport,
        planComparison,
        history: state.history,
        finishedAt,
        duration,
        prBroken,
      });
      // Der Pausen-Timer gehoert nur zum laufenden Training, nicht in den Verlauf.
      const { restTimer: _finishedRestTimer, ...finishedWorkout } = state.activeWorkout;
      const historyEntry = {
        ...finishedWorkout,
        sessionId: state.activeWorkout.sessionId || `workout-${state.activeWorkout.startTime || finishedAt}-${finishedAt}`,
        endTime: finishedAt,
        logs: workoutLogs,
        duration,
        report: { ...workoutReport, planComparison, finishSummary },
      };
      const nextTrainingPlans = markTrainingPlanDayCompleted(state.trainingPlans, {
        planId: state.activeWorkout?.planMeta?.trainingPlanId,
        dayIndex: state.activeWorkout?.planMeta?.dayIndex,
        version: state.activeWorkout?.planMeta?.planVersion,
        completedAt: finishedAt,
        workoutName: state.activeWorkout?.name,
      });

      const nextHistory = [...state.history, historyEntry];
      const recovery = mergeWorkoutReports.aggregateRecoveryIntensity(nextHistory, finishedAt);

      return {
        ...state,
        history: nextHistory,
        prs: newPrs,
        activeWorkout: null,
        trainingPlans: nextTrainingPlans,
        muscleIntensity: recovery.hasUsableTimestampedReports
          ? recovery.muscleIntensity
          : state.muscleIntensity,
        lastWorkoutReport: hasWorkoutData ? {
          ...workoutReport,
          workoutName: state.activeWorkout?.name || 'Training',
          finishedAt,
          duration,
          planComparison,
          finishSummary,
          streak: finishSummary.streak,
          exerciseIds: (state.activeWorkout?.exercises || []).map((exercise) => exercise.id),
          focus: state.activeWorkout?.focus,
          equipmentFilter: Array.isArray(state.activeWorkout?.equipmentFilter) ? state.activeWorkout.equipmentFilter.filter(Boolean) : [],
        } : state.lastWorkoutReport,
        workoutReportVisible: hasWorkoutData,
        historyUndo: null,
      };
    }
    case 'DELETE_WORKOUT_HISTORY_SESSION': {
      const identity = action.payload?.sessionIdentity || action.payload;
      if (!identity) return state;
      const index = state.history.findIndex((session) => getWorkoutSessionIdentity(session) === identity);
      if (index < 0) return state;

      const deletedSession = state.history[index];
      const nextHistory = state.history.filter((_, sessionIndex) => sessionIndex !== index);
      return {
        ...deriveHistoryState(state, nextHistory, [deletedSession]),
        historyUndo: { identity, session: deletedSession, index },
      };
    }
    case 'RESTORE_WORKOUT_HISTORY_SESSION': {
      const identity = action.payload?.sessionIdentity || action.payload;
      const undo = state.historyUndo;
      if (!undo || !identity || undo.identity !== identity) return state;
      if (state.history.some((session) => getWorkoutSessionIdentity(session) === identity)) {
        return { ...state, historyUndo: null };
      }

      const nextHistory = [...state.history];
      const restoreIndex = Math.max(0, Math.min(Number(undo.index) || 0, nextHistory.length));
      nextHistory.splice(restoreIndex, 0, undo.session);
      return {
        ...deriveHistoryState(state, nextHistory, [undo.session]),
        historyUndo: null,
      };
    }
    case 'CANCEL_WORKOUT':
      return { ...state, activeWorkout: null };
    case 'CLOSE_WORKOUT_REPORT':
      return { ...state, workoutReportVisible: false };
    case 'SHOW_WORKOUT_REPORT':
      return state.lastWorkoutReport ? { ...state, workoutReportVisible: true } : state;
    case 'HYDRATE_WORKOUT_PRESETS':
      return { ...state, workoutPresets: Array.isArray(action.payload) ? action.payload : [] };
    case 'HYDRATE_TRAINING_PLANS':
      return { ...state, trainingPlans: normalizeSavedTrainingPlans(action.payload) };
    case 'HYDRATE_CUSTOM_EXERCISES':
      return { ...state, customExercises: Array.isArray(action.payload) ? action.payload : [] };
    case 'HYDRATE_CARDIO_SESSIONS':
      return { ...state, cardioSessions: normalizeCardioSessions(action.payload, state.user) };
    case 'HYDRATE_APP_FEEDBACK':
      return { ...state, appFeedback: normalizeAppFeedback(action.payload) };
    case 'HYDRATE_TRAINING_HISTORY': {
      const trainingState = normalizeTrainingHistoryPayload(action.payload);
      return {
        ...state,
        history: trainingState.history,
        prs: trainingState.prs,
        muscleIntensity: trainingState.muscleIntensity,
        lastWorkoutReport: trainingState.lastWorkoutReport,
        activeWorkout: trainingState.activeWorkout,
        workoutReportVisible: false,
      };
    }
    case 'SAVE_CUSTOM_EXERCISE': {
      const nextExercise = {
        ...action.payload,
        id: action.payload?.id || `custom-${Date.now()}`,
        isCustom: true,
      };
      return {
        ...state,
        customExercises: [nextExercise, ...state.customExercises.filter((item) => item.id !== nextExercise.id)],
      };
    }
    case 'ADD_CARDIO_SESSION': {
      const nextSession = normalizeCardioSession(action.payload, state.user);
      if (nextSession.durationSeconds <= 0) return state;

      return {
        ...state,
        cardioSessions: normalizeCardioSessions([...(state.cardioSessions || []), nextSession], state.user),
      };
    }
    case 'DELETE_CARDIO_SESSION':
      return {
        ...state,
        cardioSessions: (state.cardioSessions || []).filter((session) => session.id !== action.payload),
      };
    case 'ADD_APP_FEEDBACK': {
      const title = String(action.payload?.title || '').trim();
      const comment = String(action.payload?.comment || '').trim();
      if (!title && !comment) return state;

      const now = Date.now();
      const nextItem = {
        id: action.payload?.id || `feedback-${now}`,
        type: action.payload?.type || 'idea',
        area: action.payload?.area || 'general',
        title,
        comment,
        status: 'open',
        appVersion: action.payload?.appVersion || 'local-build',
        source: action.payload?.source || (action.payload?.target ? 'developer-long-press' : 'manual'),
        target: action.payload?.target || null,
        createdAt: now,
      };

      return {
        ...state,
        appFeedback: normalizeAppFeedback([...(state.appFeedback || []), nextItem]),
      };
    }
    case 'DELETE_APP_FEEDBACK':
      return {
        ...state,
        appFeedback: normalizeAppFeedback((state.appFeedback || []).filter((item) => item.id !== action.payload)),
      };
    case 'SAVE_WORKOUT_PRESET': {
      const trimmedName = (action.payload?.name || '').trim() || 'Trainingsvorlage';
      const normalizedName = trimmedName.toLowerCase();
      const existingPreset = state.workoutPresets.find((preset) => preset.name.toLowerCase() === normalizedName);
      const nextPreset = {
        id: existingPreset?.id || `preset-${Date.now()}`,
        name: trimmedName,
        exerciseIds: Array.from(new Set(action.payload?.exerciseIds || [])),
        focus: action.payload?.focus || { muscles: [], subMuscles: [] },
        equipmentFilter: Array.from(new Set(action.payload?.equipmentFilter || existingPreset?.equipmentFilter || [])).filter(Boolean),
        startedCount: Math.max(0, Number.parseInt(existingPreset?.startedCount, 10) || 0),
        lastStartedAt: existingPreset?.lastStartedAt,
        updatedAt: Date.now(),
      };

      const workoutPresets = existingPreset
        ? state.workoutPresets.map((preset) => (preset.id === existingPreset.id ? nextPreset : preset))
        : [nextPreset, ...state.workoutPresets];

      return {
        ...state,
        workoutPresets: workoutPresets.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)),
      };
    }
    case 'MARK_WORKOUT_PRESET_STARTED': {
      const presetId = action.payload;
      if (!presetId) return state;

      let changed = false;
      const now = Date.now();
      const workoutPresets = state.workoutPresets.map((preset) => {
        if (preset.id !== presetId) return preset;
        changed = true;
        const startedCount = Math.max(0, Number.parseInt(preset.startedCount, 10) || 0);
        return {
          ...preset,
          startedCount: startedCount + 1,
          lastStartedAt: now,
        };
      });

      return changed ? { ...state, workoutPresets } : state;
    }
    case 'DELETE_WORKOUT_PRESET':
      return {
        ...state,
        workoutPresets: state.workoutPresets.filter((preset) => preset.id !== action.payload),
      };
    case 'SAVE_TRAINING_PLAN': {
      const now = Date.now();
      const trimmedName = (action.payload?.name || '').trim() || 'Wochenplan';
      const normalizedName = trimmedName.toLowerCase();
      const existingPlan = state.trainingPlans.find((plan) => (
        (action.payload?.id && plan.id === action.payload.id) ||
        (plan.name || '').toLowerCase() === normalizedName
      ));
      const previousVersion = existingPlan ? {
        version: existingPlan.version || 1,
        name: existingPlan.name,
        plan: existingPlan.plan,
        settings: existingPlan.settings || {},
        completedDays: existingPlan.completedDays || [],
        savedAt: existingPlan.updatedAt || existingPlan.createdAt || now,
      } : null;
      const nextPlan = {
        id: existingPlan?.id || action.payload?.id || `training-plan-${now}`,
        name: trimmedName,
        plan: action.payload?.plan || {},
        settings: action.payload?.settings || {},
        version: existingPlan ? (existingPlan.version || 1) + 1 : 1,
        versions: previousVersion
          ? [...(existingPlan.versions || []), previousVersion].slice(-8)
          : [],
        completedDays: existingPlan?.completedDays || [],
        createdAt: existingPlan?.createdAt || now,
        updatedAt: now,
      };
      const trainingPlans = existingPlan
        ? state.trainingPlans.map((plan) => (plan.id === existingPlan.id ? nextPlan : plan))
        : [nextPlan, ...state.trainingPlans];

      return {
        ...state,
        trainingPlans: sortByUpdatedAt(trainingPlans),
      };
    }
    case 'RENAME_TRAINING_PLAN': {
      const trimmedName = (action.payload?.name || '').trim();
      if (!action.payload?.id || !trimmedName) return state;

      return {
        ...state,
        trainingPlans: sortByUpdatedAt(state.trainingPlans.map((plan) => (
          plan.id === action.payload.id
            ? { ...plan, name: trimmedName, updatedAt: Date.now() }
            : plan
        ))),
      };
    }
    case 'DELETE_TRAINING_PLAN':
      return {
        ...state,
        trainingPlans: state.trainingPlans.filter((plan) => plan.id !== action.payload),
      };
    default:
      return state;
  }
}

export const getSmartSuggestions = (currentLog, goals, foodDB) => {
  const current = currentLog.reduce(
    (acc, item) => ({
      p: acc.p + toMacroNumber(item.p),
      c: acc.c + toMacroNumber(item.c),
      f: acc.f + toMacroNumber(item.f),
    }),
    { p: 0, c: 0, f: 0 }
  );
  const deficits = {
    p: Math.max((toMacroNumber(goals.p) - current.p) / Math.max(toMacroNumber(goals.p), 1), 0),
    c: Math.max((toMacroNumber(goals.c) - current.c) / Math.max(toMacroNumber(goals.c), 1), 0),
    f: Math.max((toMacroNumber(goals.f) - current.f) / Math.max(toMacroNumber(goals.f), 1), 0),
  };
  const maxDeficitKey = chooseSmartMacro(deficits);

  if (deficits[maxDeficitKey] <= 0) {
    return {
      title: 'Ziel erreicht!',
      text: 'Stark! Du bist voll im Plan.',
      icon: 'check-circle',
      color: COLORS.success,
    };
  }

  const macroCopy = SMART_MACRO_COPY[maxDeficitKey];
  const recommendation = chooseSmartFood(foodDB, maxDeficitKey, macroCopy);
  const foodName = recommendation ? formatSmartFoodName(recommendation.name) : '';

  return {
    title: macroCopy.title,
    text: foodName
      ? `${foodName} hilft dir, dein ${macroCopy.goalLabel} heute zu treffen.`
      : macroCopy.fallbackText,
    icon: 'flash',
    color: COLORS.primary,
    food: recommendation,
    actionLabel: recommendation ? `${foodName} zum heutigen Tageslog hinzufügen` : undefined,
  };
};
