// Finde alternative Übungen für eine gegebene Übung
export const getAlternatives = (exercise, db) => {
  // Finde Übungen für denselben Muskel, bevorzuge anderen Übungstyp
  const sameMuscle = db.filter(e =>
    e.muscle === exercise.muscle &&
    e.id !== exercise.id
  );

  // Sortiere: Andere Übungstypen zuerst (z.B. Compound wenn Isolation gewählt wurde)
  return sameMuscle.sort((a, b) => {
    if (a.type !== exercise.type && b.type === exercise.type) return -1;
    if (a.type === exercise.type && b.type !== exercise.type) return 1;
    return 0;
  });
};

// Hole den letzten Log für eine Übung aus der History
export const getLastLog = (exerciseName, history) => {
  if (!history) return { weight: '', reps: '' };
  for (let i = history.length - 1; i >= 0; i--) {
    const pastWorkout = history[i];
    if (pastWorkout.logs && pastWorkout.logs[exerciseName] && pastWorkout.logs[exerciseName].length > 0) {
      for (let j = pastWorkout.logs[exerciseName].length - 1; j >= 0; j--) {
        const set = pastWorkout.logs[exerciseName][j];
        if (set.weight || set.reps) return { weight: set.weight || '', reps: set.reps || '' };
      }
    }
  }
  return { weight: '', reps: '' };
};

// Formatiere Dauer in lesbares Format
export const formatDuration = (minutes) => {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}h ${mins}min`;
};

// Formatiere Datum relativ (z.B. "Heute", "Gestern", "Vor 3 Tagen")
export const formatRelativeDate = (date) => {
  const now = new Date();
  const target = new Date(date);
  now.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);

  const diffDays = Math.floor((now - target) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Heute';
  if (diffDays === 1) return 'Gestern';
  if (diffDays < 7) return `Vor ${diffDays} Tagen`;
  if (diffDays < 30) return `Vor ${Math.floor(diffDays / 7)} Wochen`;
  return `Vor ${Math.floor(diffDays / 30)} Monaten`;
};

// Berechne geschätztes 1RM (One Rep Max)
export const calculate1RM = (weight, reps) => {
  if (reps <= 0 || weight <= 0) return 0;
  // Epley-Formel
  if (reps === 1) return weight;
  return Math.round(weight * (1 + reps / 30));
};

// Generiere Workout-Empfehlungen basierend auf trainierten Muskeln
export const getWorkoutRecommendations = (muscleIntensity, lastWorkoutDate) => {
  const now = new Date();
  const lastWorkout = lastWorkoutDate ? new Date(lastWorkoutDate) : null;
  const daysSinceLastWorkout = lastWorkout
    ? Math.floor((now - lastWorkout) / (1000 * 60 * 60 * 24))
    : null;

  const recommendations = [];

  // Finde am wenigsten trainierte Muskeln
  const muscles = Object.entries(muscleIntensity);
  if (muscles.length > 0) {
    const sortedMuscles = muscles.sort((a, b) => a[1] - b[1]);
    const leastTrainedMuscles = sortedMuscles.slice(0, 2).map(m => m[0]);

    recommendations.push({
      type: 'recovery',
      title: 'Erholte Muskeln',
      description: `${leastTrainedMuscles.join(' und ')} sind bereit für Training`,
      muscles: leastTrainedMuscles,
    });
  }

  // Ruhetag-Empfehlung
  if (daysSinceLastWorkout === 0) {
    recommendations.push({
      type: 'rest',
      title: 'Ruhetag empfohlen',
      description: 'Du hast heute bereits trainiert. Gönn dir Erholung!',
    });
  }

  return recommendations;
};

// Validiere Makronährstoffe
export const validateMacros = (protein, carbs, fat, kcal) => {
  const calculatedKcal = (protein * 4) + (carbs * 4) + (fat * 9);
  const tolerance = 50; // kcal Toleranz

  return {
    isValid: Math.abs(calculatedKcal - kcal) <= tolerance,
    calculatedKcal,
    difference: calculatedKcal - kcal,
  };
};

// Generiere zufällige Workout-Nachricht
export const getMotivationalMessage = () => {
  const messages = [
    "💪 Jeder Rep zählt!",
    "🔥 Du bist auf dem richtigen Weg!",
    "⚡ Stärker als gestern!",
    "🏆 Champions werden gemacht, nicht geboren!",
    "💥 Push your limits!",
    "🎯 Focus. Execute. Repeat.",
    "🌟 Dein Körper kann fast alles - überzeuge deinen Geist!",
    "⭐ Die einzige schlechte Übung ist die, die du nicht machst.",
  ];
  return messages[Math.floor(Math.random() * messages.length)];
};

// Berechne BMR (Basal Metabolic Rate) - Harris-Benedict-Formel
export const calculateBMR = (weight, height, age, gender = 'male') => {
  if (gender === 'male') {
    return Math.round(88.362 + (13.397 * weight) + (4.799 * height) - (5.677 * age));
  } else {
    return Math.round(447.593 + (9.247 * weight) + (3.098 * height) - (4.330 * age));
  }
};

// Berechne TDEE (Total Daily Energy Expenditure)
export const calculateTDEE = (bmr, activityLevel) => {
  const multipliers = {
    sedentär: 1.2,
    leicht: 1.375,
    moderat: 1.55,
    aktiv: 1.725,
    'sehr aktiv': 1.9,
  };

  return Math.round(bmr * (multipliers[activityLevel] || 1.55));
};
