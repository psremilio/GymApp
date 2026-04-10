const unique = (items = []) => Array.from(new Set(items.filter(Boolean)));

const getExercisePriority = (exercise, focus, intensityMap = {}) => {
  const exactSubMatch = focus.subMuscles.includes(exercise.subMuscleId) ? 30 : 0;
  const muscleMatch = focus.muscles.includes(exercise.muscle) ? 18 : 0;
  const compoundBonus = exercise.type === 'compound' ? 8 : 3;
  const freshness = Math.round((1 - Math.max(0, Math.min(1, intensityMap[exercise.muscle] || 0))) * 6);

  return exactSubMatch + muscleMatch + compoundBonus + freshness;
};

export const normalizeFocus = (focus = {}) => ({
  muscles: unique(focus.muscles),
  subMuscles: unique(focus.subMuscles),
});

export const deriveFocusFromExercises = (exercises = []) => normalizeFocus({
  muscles: exercises.map((exercise) => exercise.muscle),
  subMuscles: exercises.map((exercise) => exercise.subMuscleId),
});

export const matchesFocus = (exercise, focus) => (
  focus.subMuscles.includes(exercise.subMuscleId) ||
  focus.muscles.includes(exercise.muscle)
);

export const getMissingFocusTargets = (exercisePool, rawFocus) => {
  const focus = normalizeFocus(rawFocus);
  const coveredSubMuscles = new Set(exercisePool.map((exercise) => exercise.subMuscleId));
  const coveredMuscles = new Set(exercisePool.map((exercise) => exercise.muscle));

  return {
    subMuscles: focus.subMuscles.filter((subMuscleId) => !coveredSubMuscles.has(subMuscleId)),
    muscles: focus.muscles.filter((muscle) => !coveredMuscles.has(muscle)),
  };
};

export const getBodyweightFallbackExercises = (allExercises, rawFocus, filteredPool, options = {}) => {
  const focus = normalizeFocus(rawFocus);
  const limit = options.limit || 6;
  if (!focus.muscles.length && !focus.subMuscles.length) return [];

  const missing = getMissingFocusTargets(filteredPool, focus);
  const alreadyUsedIds = new Set((filteredPool || []).map((exercise) => exercise.id));
  const picked = [];

  const tryAdd = (items) => {
    const next = items.find((exercise) => !alreadyUsedIds.has(exercise.id) && !picked.some((entry) => entry.id === exercise.id));
    if (next) picked.push(next);
  };

  missing.subMuscles.forEach((subMuscleId) => {
    tryAdd(allExercises.filter((exercise) => exercise.equipment === 'bodyweight' && exercise.subMuscleId === subMuscleId));
  });

  missing.muscles.forEach((muscle) => {
    tryAdd(allExercises.filter((exercise) => exercise.equipment === 'bodyweight' && exercise.muscle === muscle));
  });

  return picked.slice(0, limit);
};

export const getRecommendedExercises = (
  exercisePool,
  rawFocus,
  intensityMap = {},
  options = {}
) => {
  const focus = normalizeFocus(rawFocus);
  const limit = options.limit || 8;
  const excludeIds = new Set(options.excludeIds || []);

  if (!focus.muscles.length && !focus.subMuscles.length) return [];

  const candidates = exercisePool.filter((exercise) => !excludeIds.has(exercise.id) && matchesFocus(exercise, focus));
  const picked = [];
  const usedIds = new Set();

  const ranked = (items) => items
    .slice()
    .sort((a, b) => {
      const scoreDiff = getExercisePriority(b, focus, intensityMap) - getExercisePriority(a, focus, intensityMap);
      if (scoreDiff !== 0) return scoreDiff;
      if (a.type !== b.type) return a.type === 'compound' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

  const addBest = (items) => {
    const best = ranked(items).find((exercise) => !usedIds.has(exercise.id));
    if (!best) return;
    usedIds.add(best.id);
    picked.push(best);
  };

  focus.subMuscles.forEach((subMuscleId) => {
    addBest(candidates.filter((exercise) => exercise.subMuscleId === subMuscleId));
  });

  focus.muscles.forEach((muscle) => {
    if (picked.some((exercise) => exercise.muscle === muscle)) return;
    addBest(candidates.filter((exercise) => exercise.muscle === muscle));
  });

  const targetSize = Math.min(
    limit,
    candidates.length,
    Math.max(
      picked.length,
      Math.min(10, focus.subMuscles.length + focus.muscles.length + 2)
    )
  );

  ranked(candidates).forEach((exercise) => {
    if (picked.length >= targetSize || usedIds.has(exercise.id)) return;
    usedIds.add(exercise.id);
    picked.push(exercise);
  });

  return picked;
};

export const buildSuggestedPlan = (exercisePool, rawFocus, intensityMap = {}) => {
  const focus = normalizeFocus(rawFocus);
  const suggestions = getRecommendedExercises(exercisePool, focus, intensityMap, { limit: 10 });

  return suggestions.map((exercise) => {
    const fatigue = Math.max(0, Math.min(1, intensityMap[exercise.muscle] || 0));
    const exactFocus = focus.subMuscles.includes(exercise.subMuscleId);
    const isCompound = exercise.type === 'compound';
    const baseSets = fatigue > 0.7 ? 2 : fatigue > 0.4 ? 3 : 4;
    const setTarget = exactFocus ? baseSets : Math.max(2, baseSets - 1);

    return {
      ...exercise,
      sets: isCompound ? setTarget : Math.max(2, setTarget - 1),
      reps: isCompound ? (exactFocus ? '6-10' : '8-12') : '10-15',
      rest: isCompound ? '90-120s' : '45-75s',
    };
  });
};
