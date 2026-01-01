import { Platform, Alert } from 'react-native';
import { COLORS } from './theme';
import { EXERCISE_DB, FOOD_DB_EXTENDED, MICRO_RDA } from './database';

// Hilfsfunktion: Datum formatieren für Speicherung
const getDateKey = (date = new Date()) => {
  return date.toISOString().split('T')[0];
};

// Hilfsfunktion: Wochentag aus Datum
const getWeekNumber = (date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 4 - (d.getDay() || 7));
  const yearStart = new Date(d.getFullYear(), 0, 1);
  return Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
};

export const initialState = {
  user: {
    name: 'Champ',
    goals: {
      kcal: 3200,
      p: 200,
      c: 350,
      f: 90,
      // Mikronährstoff-Ziele
      zn: 15,
      mg: 400,
      ca: 1000,
      fe: 15,
      vitD: 20,
      vitC: 100,
      vitB12: 4,
      omega3: 2,
    },
    weight: 80, // kg
    height: 180, // cm
    age: 25,
    activityLevel: 'moderat', // sedentär, leicht, moderat, aktiv, sehr aktiv
  },
  // Tägliche Ernährungslog - gruppiert nach Datum
  nutritionHistory: {}, // { '2025-12-15': [{ food, timestamp }, ...] }
  foodLog: [], // Heutiger Log für Kompatibilität
  history: [], // Workout History
  prs: {},
  activeWorkout: null,
  foodDB: FOOD_DB_EXTENDED,
  muscleIntensity: {},
  customExercises: [],
  // Trainingsplan
  trainingPlan: {
    monday: null,
    tuesday: null,
    wednesday: null,
    thursday: null,
    friday: null,
    saturday: null,
    sunday: null,
  },
  // Statistik-Cache
  statsCache: {
    weeklyAverage: {},
    monthlyAverage: {},
    yearlyTrends: [],
  },
  // Aktuelles Datum für Navigation
  currentDate: new Date().toISOString(),
};

// Berechne Tageszusammenfassung
export const calculateDailySummary = (foodLog) => {
  return foodLog.reduce((acc, item) => {
    return {
      kcal: acc.kcal + (item.kcal || 0),
      p: acc.p + (item.p || 0),
      c: acc.c + (item.c || 0),
      f: acc.f + (item.f || 0),
      micros: Object.keys(item.micros || {}).reduce((microAcc, key) => {
        microAcc[key] = (microAcc[key] || 0) + (item.micros[key] || 0);
        return microAcc;
      }, { ...acc.micros }),
    };
  }, { kcal: 0, p: 0, c: 0, f: 0, micros: {} });
};

// Berechne Wochenzusammenfassung
export const calculateWeeklySummary = (nutritionHistory, startDate = new Date()) => {
  const days = [];
  const start = new Date(startDate);
  start.setHours(0, 0, 0, 0);

  for (let i = 6; i >= 0; i--) {
    const date = new Date(start);
    date.setDate(date.getDate() - i);
    const dateKey = getDateKey(date);
    const dayLog = nutritionHistory[dateKey] || [];
    const summary = calculateDailySummary(dayLog);
    days.push({
      date: dateKey,
      dayName: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][date.getDay()],
      ...summary,
    });
  }

  return days;
};

// Berechne Monatszusammenfassung
export const calculateMonthlySummary = (nutritionHistory, year, month) => {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const weeks = [];

  for (let week = 0; week < Math.ceil(daysInMonth / 7); week++) {
    let weekSum = { kcal: 0, p: 0, c: 0, f: 0, micros: {}, days: 0 };

    for (let day = week * 7 + 1; day <= Math.min((week + 1) * 7, daysInMonth); day++) {
      const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayLog = nutritionHistory[dateKey] || [];
      if (dayLog.length > 0) {
        const summary = calculateDailySummary(dayLog);
        weekSum.kcal += summary.kcal;
        weekSum.p += summary.p;
        weekSum.c += summary.c;
        weekSum.f += summary.f;
        weekSum.days++;
        Object.keys(summary.micros).forEach(key => {
          weekSum.micros[key] = (weekSum.micros[key] || 0) + summary.micros[key];
        });
      }
    }

    if (weekSum.days > 0) {
      weeks.push({
        week: week + 1,
        avgKcal: Math.round(weekSum.kcal / weekSum.days),
        avgP: Math.round(weekSum.p / weekSum.days),
        avgC: Math.round(weekSum.c / weekSum.days),
        avgF: Math.round(weekSum.f / weekSum.days),
        avgMicros: Object.keys(weekSum.micros).reduce((acc, key) => {
          acc[key] = +(weekSum.micros[key] / weekSum.days).toFixed(1);
          return acc;
        }, {}),
        days: weekSum.days,
      });
    }
  }

  return weeks;
};

// Berechne Jahreszusammenfassung
export const calculateYearlySummary = (nutritionHistory, year) => {
  const months = [];

  for (let month = 0; month < 12; month++) {
    let monthSum = { kcal: 0, p: 0, c: 0, f: 0, micros: {}, days: 0 };
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayLog = nutritionHistory[dateKey] || [];
      if (dayLog.length > 0) {
        const summary = calculateDailySummary(dayLog);
        monthSum.kcal += summary.kcal;
        monthSum.p += summary.p;
        monthSum.c += summary.c;
        monthSum.f += summary.f;
        monthSum.days++;
        Object.keys(summary.micros).forEach(key => {
          monthSum.micros[key] = (monthSum.micros[key] || 0) + summary.micros[key];
        });
      }
    }

    months.push({
      month: month,
      monthName: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'][month],
      avgKcal: monthSum.days > 0 ? Math.round(monthSum.kcal / monthSum.days) : 0,
      avgP: monthSum.days > 0 ? Math.round(monthSum.p / monthSum.days) : 0,
      avgC: monthSum.days > 0 ? Math.round(monthSum.c / monthSum.days) : 0,
      avgF: monthSum.days > 0 ? Math.round(monthSum.f / monthSum.days) : 0,
      avgMicros: monthSum.days > 0 ? Object.keys(monthSum.micros).reduce((acc, key) => {
        acc[key] = +(monthSum.micros[key] / monthSum.days).toFixed(1);
        return acc;
      }, {}) : {},
      totalDays: monthSum.days,
    });
  }

  return months;
};

// Mangelanalyse
export const analyzeDeficiencies = (nutritionHistory, goals, daysToAnalyze = 7) => {
  const today = new Date();
  const deficiencies = [];
  let totalDays = 0;
  const totals = { kcal: 0, p: 0, c: 0, f: 0, micros: {} };

  for (let i = 0; i < daysToAnalyze; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const dateKey = getDateKey(date);
    const dayLog = nutritionHistory[dateKey] || [];

    if (dayLog.length > 0) {
      totalDays++;
      const summary = calculateDailySummary(dayLog);
      totals.kcal += summary.kcal;
      totals.p += summary.p;
      totals.c += summary.c;
      totals.f += summary.f;
      Object.keys(summary.micros).forEach(key => {
        totals.micros[key] = (totals.micros[key] || 0) + summary.micros[key];
      });
    }
  }

  if (totalDays === 0) return { deficiencies: [], message: 'Keine Daten vorhanden' };

  // Durchschnitte berechnen
  const averages = {
    kcal: totals.kcal / totalDays,
    p: totals.p / totalDays,
    c: totals.c / totalDays,
    f: totals.f / totalDays,
    micros: Object.keys(totals.micros).reduce((acc, key) => {
      acc[key] = totals.micros[key] / totalDays;
      return acc;
    }, {}),
  };

  // Makros prüfen
  const macroChecks = [
    { key: 'p', name: 'Protein', unit: 'g', goal: goals.p },
    { key: 'c', name: 'Kohlenhydrate', unit: 'g', goal: goals.c },
    { key: 'f', name: 'Fett', unit: 'g', goal: goals.f },
    { key: 'kcal', name: 'Kalorien', unit: 'kcal', goal: goals.kcal },
  ];

  macroChecks.forEach(({ key, name, unit, goal }) => {
    const avg = averages[key] || 0;
    const percentage = (avg / goal) * 100;

    if (percentage < 80) {
      deficiencies.push({
        type: 'macro',
        key,
        name,
        unit,
        average: Math.round(avg),
        goal,
        percentage: Math.round(percentage),
        severity: percentage < 50 ? 'kritisch' : 'niedrig',
        suggestion: getSuggestionForDeficiency(key, 'macro'),
      });
    }
  });

  // Mikros prüfen
  Object.keys(MICRO_RDA).forEach(key => {
    const microInfo = MICRO_RDA[key];
    const goal = goals[key] || microInfo.rda;
    const avg = averages.micros[key] || 0;
    const percentage = (avg / goal) * 100;

    if (percentage < 80) {
      deficiencies.push({
        type: 'micro',
        key,
        name: microInfo.name,
        unit: microInfo.unit,
        average: +avg.toFixed(1),
        goal,
        percentage: Math.round(percentage),
        severity: percentage < 50 ? 'kritisch' : 'niedrig',
        description: microInfo.description,
        suggestion: getSuggestionForDeficiency(key, 'micro'),
      });
    }
  });

  // Nach Schweregrad sortieren
  deficiencies.sort((a, b) => a.percentage - b.percentage);

  return { deficiencies, averages, totalDays };
};

// Vorschläge für Mängel
const getSuggestionForDeficiency = (key, type) => {
  const suggestions = {
    // Makros
    p: 'Mehr Hähnchen, Eier, Quark oder Whey Protein essen',
    c: 'Mehr Reis, Haferflocken oder Süßkartoffeln essen',
    f: 'Mehr Nüsse, Avocado oder Lachs essen',
    kcal: 'Generell mehr essen oder kalorienreiche Snacks hinzufügen',
    // Mikros
    zn: 'Mehr Rindfleisch, Kürbiskerne oder Cashews essen',
    mg: 'Mehr Spinat, Mandeln oder Haferflocken essen',
    ca: 'Mehr Milchprodukte, Käse oder Brokkoli essen',
    fe: 'Mehr rotes Fleisch, Spinat oder Hülsenfrüchte essen',
    vitD: 'Mehr Lachs, Eier essen oder Sonnenlicht tanken',
    vitC: 'Mehr Orangen, Paprika oder Brokkoli essen',
    vitB12: 'Mehr Fleisch, Fisch oder Eier essen',
    omega3: 'Mehr fetten Fisch, Walnüsse oder Chiasamen essen',
  };

  return suggestions[key] || 'Ernährung anpassen';
};

export function appReducer(state, action) {
  const today = getDateKey();

  switch (action.type) {
    // NEUE ACTION: Gespeicherte Daten laden
    case 'LOAD_SAVED_DATA': {
      const { user, nutritionHistory, foodLog, history, prs, trainingPlan, muscleIntensity } = action.payload;
      return {
        ...state,
        user: user ? { ...state.user, ...user } : state.user,
        nutritionHistory: nutritionHistory || state.nutritionHistory,
        foodLog: foodLog || state.foodLog,
        history: history || state.history,
        prs: prs || state.prs,
        trainingPlan: trainingPlan || state.trainingPlan,
        muscleIntensity: muscleIntensity || state.muscleIntensity,
      };
    }

    // NEUE ACTION: Alle Daten zurücksetzen
    case 'RESET_ALL_DATA': {
      return {
        ...initialState,
        foodDB: state.foodDB, // Behalte Standard-Lebensmittel
      };
    }

    case 'ADD_FOOD': {
      const foodWithTimestamp = { ...action.payload, timestamp: Date.now() };
      const updatedNutritionHistory = {
        ...state.nutritionHistory,
        [today]: [...(state.nutritionHistory[today] || []), foodWithTimestamp],
      };

      return {
        ...state,
        foodLog: [...state.foodLog, foodWithTimestamp],
        nutritionHistory: updatedNutritionHistory,
      };
    }

    case 'ADD_CUSTOM_FOOD': {
      const newFood = {
        ...action.payload,
        id: `f${Date.now()}`,
        micros: action.payload.micros || {},
        tags: action.payload.tags || []
      };
      const foodWithTimestamp = { ...newFood, timestamp: Date.now() };
      const updatedNutritionHistory = {
        ...state.nutritionHistory,
        [today]: [...(state.nutritionHistory[today] || []), foodWithTimestamp],
      };

      return {
        ...state,
        foodDB: [...state.foodDB, newFood],
        foodLog: [...state.foodLog, foodWithTimestamp],
        nutritionHistory: updatedNutritionHistory,
      };
    }

    case 'REMOVE_FOOD': {
      const { index, dateKey = today } = action.payload;
      const dayLog = state.nutritionHistory[dateKey] || [];
      const newDayLog = dayLog.filter((_, i) => i !== index);

      return {
        ...state,
        foodLog: dateKey === today ? newDayLog : state.foodLog,
        nutritionHistory: {
          ...state.nutritionHistory,
          [dateKey]: newDayLog,
        },
      };
    }

    case 'SET_DATE': {
      return {
        ...state,
        currentDate: action.payload,
        foodLog: state.nutritionHistory[getDateKey(new Date(action.payload))] || [],
      };
    }

    case 'UPDATE_GOALS': {
      return {
        ...state,
        user: {
          ...state.user,
          goals: { ...state.user.goals, ...action.payload },
        },
      };
    }

    case 'UPDATE_USER_PROFILE': {
      return {
        ...state,
        user: { ...state.user, ...action.payload },
      };
    }

    case 'SET_TRAINING_PLAN': {
      const { day, workoutId } = action.payload;
      return {
        ...state,
        trainingPlan: {
          ...state.trainingPlan,
          [day]: workoutId,
        },
      };
    }

    case 'START_WORKOUT':
      return { ...state, activeWorkout: { ...action.payload, startTime: Date.now() } };

    case 'ADD_EXERCISE':
      return {
        ...state,
        activeWorkout: {
          ...state.activeWorkout,
          exercises: [...state.activeWorkout.exercises, action.payload]
        }
      };

    case 'FINISH_WORKOUT': {
      const newPrs = JSON.parse(JSON.stringify(state.prs));
      const { logs: workoutLogs, duration } = action.payload;
      let prBroken = false;

      const currentMuscleVolume = {};

      Object.keys(workoutLogs).forEach(exName => {
        const sets = workoutLogs[exName];
        if (!sets) return;

        const exerciseInfo = EXERCISE_DB.find(ex => ex.name === exName);
        const muscle = exerciseInfo ? exerciseInfo.muscle : 'Unknown';
        if (!currentMuscleVolume[muscle]) currentMuscleVolume[muscle] = 0;

        if (!newPrs[exName]) newPrs[exName] = { maxWeight: 0, repPRs: {} };
        const exercisePrs = newPrs[exName];

        sets.forEach(set => {
          const weight = parseFloat(set.weight) || 0;
          const reps = parseInt(set.reps, 10) || 0;

          currentMuscleVolume[muscle] += weight * reps;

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

      if (prBroken && Platform.OS !== 'web') Alert.alert('Neuer PR!', '💪 Glückwunsch!');

      const relevantHistory = [...state.history, { logs: workoutLogs }].slice(-5);
      const aggregatedVolume = {};
      let maxGlobalVolume = 0;

      relevantHistory.forEach(session => {
        if (!session.logs) return;
        Object.keys(session.logs).forEach(exName => {
          const sets = session.logs[exName];
          const exerciseInfo = EXERCISE_DB.find(ex => ex.name === exName);
          const muscle = exerciseInfo ? exerciseInfo.muscle : 'Unknown';
          if (!aggregatedVolume[muscle]) aggregatedVolume[muscle] = 0;

          sets.forEach(set => {
            aggregatedVolume[muscle] += (parseFloat(set.weight) || 0) * (parseInt(set.reps) || 0);
          });
        });
      });

      maxGlobalVolume = Math.max(...Object.values(aggregatedVolume), 1);

      const newMuscleIntensity = {};
      for (const muscle in aggregatedVolume) {
        newMuscleIntensity[muscle] = aggregatedVolume[muscle] / maxGlobalVolume;
      }

      return {
        ...state,
        history: [...state.history, {
          ...state.activeWorkout,
          endTime: Date.now(),
          logs: workoutLogs,
          duration,
          date: today,
        }],
        prs: newPrs,
        activeWorkout: null,
        muscleIntensity: newMuscleIntensity,
      };
    }

    case 'ADD_CUSTOM_EXERCISE':
      return {
        ...state,
        customExercises: [...(state.customExercises || []), { ...action.payload, id: 'custom_' + Date.now() }],
      };

    case 'CANCEL_WORKOUT':
      return { ...state, activeWorkout: null };

    default:
      return state;
  }
}

export const getSmartSuggestions = (currentLog, goals, foodDB) => {
  const current = currentLog.reduce((acc, item) => ({
    p: acc.p + item.p,
    c: acc.c + item.c,
    f: acc.f + item.f
  }), { p: 0, c: 0, f: 0 });

  const deficits = {
    p: (goals.p - current.p) / goals.p,
    c: (goals.c - current.c) / goals.c,
    f: (goals.f - current.f) / goals.f
  };
  const maxDeficitKey = Object.keys(deficits).reduce((a, b) => deficits[a] > deficits[b] ? a : b);

  if (deficits[maxDeficitKey] <= 0) {
    return {
      title: "Ziel erreicht!",
      text: "Stark! Du bist voll im Plan.",
      icon: "check-circle",
      color: COLORS.success
    };
  }

  let filtered = foodDB.filter(f => f[maxDeficitKey] > 10);
  if (!filtered.length) filtered = foodDB;
  const rec = filtered[Math.floor(Math.random() * filtered.length)];

  let title = maxDeficitKey === 'p' ? 'Protein fehlt' : maxDeficitKey === 'c' ? 'Carbs laden' : 'Fette nötig';

  return {
    title,
    text: rec ? `Iss etwas ${rec.name}` : 'Check deine Makros',
    icon: 'flash',
    color: COLORS.primary,
    food: rec
  };
};

// Workout-Statistiken berechnen
export const calculateWorkoutStats = (history) => {
  if (history.length === 0) {
    return {
      totalWorkouts: 0,
      totalVolume: 0,
      avgDuration: 0,
      workoutsThisWeek: 0,
      workoutsThisMonth: 0,
      muscleDistribution: {},
      streak: 0,
    };
  }

  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - now.getDay());
  weekStart.setHours(0, 0, 0, 0);

  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  let totalVolume = 0;
  let totalDuration = 0;
  let workoutsThisWeek = 0;
  let workoutsThisMonth = 0;
  const muscleDistribution = {};

  history.forEach(workout => {
    const workoutDate = new Date(workout.endTime);

    if (workoutDate >= weekStart) workoutsThisWeek++;
    if (workoutDate >= monthStart) workoutsThisMonth++;

    totalDuration += workout.duration || 0;

    if (workout.logs) {
      Object.keys(workout.logs).forEach(exName => {
        const exerciseInfo = EXERCISE_DB.find(ex => ex.name === exName);
        const muscle = exerciseInfo ? exerciseInfo.muscle : 'Unknown';

        if (!muscleDistribution[muscle]) muscleDistribution[muscle] = 0;

        workout.logs[exName].forEach(set => {
          const volume = (parseFloat(set.weight) || 0) * (parseInt(set.reps) || 0);
          totalVolume += volume;
          muscleDistribution[muscle] += volume;
        });
      });
    }
  });

  // Streak berechnen
  let streak = 0;
  const sortedHistory = [...history].sort((a, b) => b.endTime - a.endTime);
  const today = getDateKey();
  let checkDate = new Date();

  for (let i = 0; i < 365; i++) {
    const dateKey = getDateKey(checkDate);
    const hasWorkout = sortedHistory.some(w => getDateKey(new Date(w.endTime)) === dateKey);

    if (hasWorkout) {
      streak++;
    } else if (dateKey !== today) {
      break;
    }

    checkDate.setDate(checkDate.getDate() - 1);
  }

  return {
    totalWorkouts: history.length,
    totalVolume: Math.round(totalVolume),
    avgDuration: Math.round(totalDuration / history.length),
    workoutsThisWeek,
    workoutsThisMonth,
    muscleDistribution,
    streak,
  };
};
