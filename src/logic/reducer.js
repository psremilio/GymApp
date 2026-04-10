import { Platform, Alert } from 'react-native';
import { COLORS } from './theme';
import { calculateWorkoutHeatmap, mergeWorkoutReports } from './workoutHeatmap';

const initialFoodDB = [
  { id: 'f1', name: 'Haehnchen (100g)', kcal: 165, p: 31, c: 0, f: 3.6, micros: { zn: 1, mg: 25 }, tags: ['protein', 'dinner'] },
  { id: 'f2', name: 'Reis (200g)', kcal: 260, p: 5, c: 56, f: 0.5, micros: { mg: 30 }, tags: ['carbs', 'lunch'] },
  { id: 'f3', name: 'Ei (Stk)', kcal: 70, p: 6, c: 0.6, f: 5, micros: { zn: 0.6 }, tags: ['fat', 'breakfast'] },
  { id: 'f4', name: 'Whey Shake', kcal: 110, p: 24, c: 2, f: 1, micros: { ca: 100 }, tags: ['protein', 'snack'] },
  { id: 'f5', name: 'Haferflocken (50g)', kcal: 180, p: 7, c: 30, f: 3.5, micros: { mg: 60, zn: 1.5 }, tags: ['carbs', 'breakfast'] },
  { id: 'f6', name: 'Magerquark (250g)', kcal: 170, p: 30, c: 10, f: 1, micros: { ca: 250 }, tags: ['protein', 'dinner'] },
];

export const initialState = {
  user: { name: 'Champ', goals: { kcal: 3200, p: 200, c: 350, f: 90, zn: 15, mg: 400 } },
  foodLog: [],
  history: [],
  prs: {},
  activeWorkout: null,
  foodDB: initialFoodDB,
  muscleIntensity: {},
  lastWorkoutReport: null,
  workoutReportVisible: false,
  workoutPresets: [],
  customExercises: [],
};

export function appReducer(state, action) {
  switch (action.type) {
    case 'ADD_FOOD': {
      const alreadyKnownFood = state.foodDB.some((food) => food.id === action.payload.id);
      return {
        ...state,
        foodDB: alreadyKnownFood ? state.foodDB : [...state.foodDB, action.payload],
        foodLog: [...state.foodLog, { ...action.payload, timestamp: Date.now() }],
      };
    }
    case 'ADD_CUSTOM_FOOD': {
      const newFood = { ...action.payload, id: `f${Date.now()}`, micros: {}, tags: [] };
      return {
        ...state,
        foodDB: [...state.foodDB, newFood],
        foodLog: [...state.foodLog, { ...newFood, timestamp: Date.now() }],
      };
    }
    case 'START_WORKOUT':
      return {
        ...state,
        activeWorkout: {
          ...action.payload,
          exercises: [...(action.payload.exercises || [])],
          startTime: Date.now(),
        },
      };
    case 'ADD_EXERCISE':
      return {
        ...state,
        activeWorkout: {
          ...state.activeWorkout,
          exercises: [...state.activeWorkout.exercises, action.payload],
        },
      };
    case 'FINISH_WORKOUT': {
      const newPrs = JSON.parse(JSON.stringify(state.prs));
      const { logs: workoutLogs, duration } = action.payload;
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
        Alert.alert('Neuer PR!', 'Glueckwunsch, du hast einen neuen Rekord.');
      }

      const finishedAt = Date.now();
      const workoutReport = calculateWorkoutHeatmap(workoutLogs);
      const hasWorkoutData = workoutReport.totalLoad > 0;
      const historyEntry = {
        ...state.activeWorkout,
        endTime: finishedAt,
        logs: workoutLogs,
        duration,
        report: workoutReport,
      };

      const recentReports = [...state.history, historyEntry]
        .slice(-5)
        .map((session) => session.report)
        .filter((report) => report && report.totalLoad > 0);
      const mergedReport = mergeWorkoutReports(recentReports);

      return {
        ...state,
        history: [...state.history, historyEntry],
        prs: newPrs,
        activeWorkout: null,
        muscleIntensity: mergedReport.muscleIntensity,
        lastWorkoutReport: hasWorkoutData ? {
          ...workoutReport,
          workoutName: state.activeWorkout?.name || 'Workout',
          finishedAt,
          duration,
        } : state.lastWorkoutReport,
        workoutReportVisible: hasWorkoutData,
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
    case 'HYDRATE_CUSTOM_EXERCISES':
      return { ...state, customExercises: Array.isArray(action.payload) ? action.payload : [] };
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
    case 'SAVE_WORKOUT_PRESET': {
      const trimmedName = (action.payload?.name || '').trim() || 'Workout Preset';
      const normalizedName = trimmedName.toLowerCase();
      const existingPreset = state.workoutPresets.find((preset) => preset.name.toLowerCase() === normalizedName);
      const nextPreset = {
        id: existingPreset?.id || `preset-${Date.now()}`,
        name: trimmedName,
        exerciseIds: Array.from(new Set(action.payload?.exerciseIds || [])),
        focus: action.payload?.focus || { muscles: [], subMuscles: [] },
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
    case 'DELETE_WORKOUT_PRESET':
      return {
        ...state,
        workoutPresets: state.workoutPresets.filter((preset) => preset.id !== action.payload),
      };
    default:
      return state;
  }
}

export const getSmartSuggestions = (currentLog, goals, foodDB) => {
  const current = currentLog.reduce(
    (acc, item) => ({ p: acc.p + item.p, c: acc.c + item.c, f: acc.f + item.f }),
    { p: 0, c: 0, f: 0 }
  );
  const deficits = {
    p: (goals.p - current.p) / goals.p,
    c: (goals.c - current.c) / goals.c,
    f: (goals.f - current.f) / goals.f,
  };
  const maxDeficitKey = Object.keys(deficits).reduce((a, b) => (deficits[a] > deficits[b] ? a : b));

  if (deficits[maxDeficitKey] <= 0) {
    return {
      title: 'Ziel erreicht!',
      text: 'Stark! Du bist voll im Plan.',
      icon: 'check-circle',
      color: COLORS.success,
    };
  }

  let filtered = foodDB.filter((food) => food[maxDeficitKey] > 10);
  if (!filtered.length) filtered = foodDB;
  const recommendation = filtered[Math.floor(Math.random() * filtered.length)];

  const title =
    maxDeficitKey === 'p' ? 'Protein fehlt' :
    maxDeficitKey === 'c' ? 'Carbs laden' :
    'Fette noetig';

  return {
    title,
    text: recommendation ? `Iss etwas ${recommendation.name}` : 'Check deine Makros',
    icon: 'flash',
    color: COLORS.primary,
    food: recommendation,
  };
};
