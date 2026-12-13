import { getTrainingExperienceOption } from './userProfile';

const unique = (items = []) => Array.from(new Set(items.filter(Boolean)));

export const TRAINING_DAY_OPTIONS = [2, 3, 4, 5, 6];

export const WEEKDAY_OPTIONS = [
  { id: 'mon', shortLabel: 'Mo', label: 'Montag' },
  { id: 'tue', shortLabel: 'Di', label: 'Dienstag' },
  { id: 'wed', shortLabel: 'Mi', label: 'Mittwoch' },
  { id: 'thu', shortLabel: 'Do', label: 'Donnerstag' },
  { id: 'fri', shortLabel: 'Fr', label: 'Freitag' },
  { id: 'sat', shortLabel: 'Sa', label: 'Samstag' },
  { id: 'sun', shortLabel: 'So', label: 'Sonntag' },
];

export const WEEKLY_VOLUME_TARGETS = {
  Brust: { min: 10, max: 18, deload: 6 },
  Ruecken: { min: 12, max: 20, deload: 7 },
  Schulter: { min: 10, max: 18, deload: 6 },
  Arme: { min: 8, max: 16, deload: 5 },
  Beine: { min: 12, max: 22, deload: 7 },
  Core: { min: 6, max: 14, deload: 4 },
  Nacken: { min: 2, max: 8, deload: 2 },
};

const DEFAULT_VOLUME_TARGET = { min: 6, max: 14, deload: 4 };

export const SPLIT_TEMPLATES = [
  {
    id: 'auto',
    label: 'Auto',
    description: 'Wählt den Split passend zur Anzahl deiner Trainingstage.',
  },
  {
    id: 'full-body',
    label: 'Ganzkörper',
    description: 'Hohe Frequenz, jede Einheit deckt mehrere große Muskelgruppen ab.',
    days: [
      {
        title: 'Ganzkörper A',
        focus: {
          muscles: ['Brust', 'Ruecken', 'Beine', 'Core'],
          subMuscles: ['chest-middle', 'lats', 'quadriceps', 'abs'],
        },
      },
      {
        title: 'Ganzkörper B',
        focus: {
          muscles: ['Beine', 'Ruecken', 'Schulter', 'Arme'],
          subMuscles: ['hamstrings', 'glutes', 'upper-back', 'delts-side', 'biceps-long', 'triceps-lateral'],
        },
      },
      {
        title: 'Ganzkörper C',
        focus: {
          muscles: ['Brust', 'Ruecken', 'Beine', 'Schulter', 'Core'],
          subMuscles: ['chest-upper', 'upper-back', 'glutes', 'delts-rear', 'obliques'],
        },
      },
    ],
    exerciseLimit: 6,
  },
  {
    id: 'upper-lower',
    label: 'Upper/Lower',
    description: 'Ober- und Unterkörper wechseln für saubere Regeneration.',
    days: [
      {
        title: 'Upper A',
        focus: {
          muscles: ['Brust', 'Ruecken', 'Schulter', 'Arme'],
          subMuscles: ['chest-middle', 'lats', 'delts-side', 'biceps-long', 'triceps-lateral'],
        },
      },
      {
        title: 'Lower A',
        focus: {
          muscles: ['Beine', 'Core'],
          subMuscles: ['quadriceps', 'hamstrings', 'glutes', 'calves', 'abs'],
        },
      },
      {
        title: 'Upper B',
        focus: {
          muscles: ['Ruecken', 'Brust', 'Schulter', 'Arme'],
          subMuscles: ['upper-back', 'chest-upper', 'delts-rear', 'biceps-short', 'triceps-long'],
        },
      },
      {
        title: 'Lower B',
        focus: {
          muscles: ['Beine', 'Core'],
          subMuscles: ['glutes', 'hamstrings', 'adductors', 'tibialis', 'obliques'],
        },
      },
    ],
    exerciseLimit: 6,
  },
  {
    id: 'push-pull-legs',
    label: 'Push/Pull/Legs',
    description: 'Klassischer Split mit klaren Druck-, Zug- und Bein-Tagen.',
    days: [
      {
        title: 'Push',
        focus: {
          muscles: ['Brust', 'Schulter', 'Arme'],
          subMuscles: ['chest-upper', 'chest-middle', 'delts-front', 'delts-side', 'triceps-lateral', 'triceps-long'],
        },
      },
      {
        title: 'Pull',
        focus: {
          muscles: ['Ruecken', 'Schulter', 'Arme'],
          subMuscles: ['lats', 'upper-back', 'traps', 'delts-rear', 'biceps-long', 'brachialis'],
        },
      },
      {
        title: 'Legs',
        focus: {
          muscles: ['Beine', 'Core'],
          subMuscles: ['quadriceps', 'hamstrings', 'glutes', 'calves', 'abs', 'obliques'],
        },
      },
    ],
    exerciseLimit: 6,
  },
];

const collectionHas = (collection, value) => {
  if (!collection || !value) return false;
  if (typeof collection.has === 'function') return collection.has(value);
  return Array.isArray(collection) ? collection.includes(value) : false;
};

const countByMuscle = (items = []) => items.reduce((result, exercise) => {
  if (!exercise?.muscle) return result;
  result[exercise.muscle] = (result[exercise.muscle] || 0) + 1;
  return result;
}, {});

const getUsageBonus = (exercise, frequencyMap = {}) => {
  const count = Math.max(
    frequencyMap[exercise.id] || 0,
    frequencyMap[exercise.name] || 0
  );
  if (!count) return 0;
  return Math.min(10, Math.round(Math.log2(count + 1) * 3));
};

const getExercisePriority = (exercise, focus, intensityMap = {}, options = {}) => {
  const exactSubMatch = focus.subMuscles.includes(exercise.subMuscleId) ? 30 : 0;
  const muscleMatch = focus.muscles.includes(exercise.muscle) ? 18 : 0;
  const compoundBonus = exercise.type === 'compound' ? 8 : 3;
  const freshness = Math.round((1 - Math.max(0, Math.min(1, intensityMap[exercise.muscle] || 0))) * 6);
  const coveredSubMuscle = collectionHas(options.coveredSubMuscles, exercise.subMuscleId);
  const coveredMuscle = collectionHas(options.coveredMuscles, exercise.muscle);
  const uncoveredSubBonus = exactSubMatch && !coveredSubMuscle ? 14 : 0;
  const uncoveredMuscleBonus = muscleMatch && !coveredMuscle ? 8 : 0;
  const coveragePenalty = (coveredSubMuscle ? 24 : 0) + (coveredMuscle ? 10 : 0);
  const usageBonus = getUsageBonus(exercise, options.frequencyMap);

  return exactSubMatch + muscleMatch + compoundBonus + freshness + uncoveredSubBonus + uncoveredMuscleBonus + usageBonus - coveragePenalty;
};

const spreadByMuscle = (items = []) => {
  const groups = items.reduce((result, exercise) => {
    const key = exercise.muscle || 'Andere';
    if (!result[key]) result[key] = [];
    result[key].push(exercise);
    return result;
  }, {});
  const orderedGroups = Object.entries(groups)
    .sort((a, b) => b[1].length - a[1].length)
    .map(([muscle, exercises]) => ({ muscle, exercises: [...exercises] }));
  const result = [];
  let lastMuscle = null;

  while (orderedGroups.some((group) => group.exercises.length > 0)) {
    const nextGroup = orderedGroups
      .filter((group) => group.exercises.length > 0)
      .sort((a, b) => {
        if (a.muscle === lastMuscle && b.muscle !== lastMuscle) return 1;
        if (b.muscle === lastMuscle && a.muscle !== lastMuscle) return -1;
        return b.exercises.length - a.exercises.length;
      })[0];

    if (!nextGroup) break;
    result.push(nextGroup.exercises.shift());
    lastMuscle = nextGroup.muscle;
  }

  return result;
};

export const normalizeFocus = (focus = {}) => ({
  muscles: unique(focus.muscles),
  subMuscles: unique(focus.subMuscles),
});

const clampTrainingDays = (days) => {
  const parsed = Number.parseInt(days, 10);
  if (!Number.isFinite(parsed)) return 4;
  return Math.max(2, Math.min(6, parsed));
};

const getAutoSplitId = (trainingDays) => {
  if (trainingDays <= 3) return 'full-body';
  if (trainingDays === 4) return 'upper-lower';
  return 'push-pull-legs';
};

const buildWeekdaySchedule = (trainingDays, startIndex = 0) => {
  const safeStartIndex = Math.max(0, Math.min(WEEKDAY_OPTIONS.length - 1, Number.parseInt(startIndex, 10) || 0));
  const pickedIndexes = [];

  Array.from({ length: trainingDays }).forEach((_, index) => {
    const rawIndex = (safeStartIndex + Math.round(index * (7 / trainingDays))) % 7;
    let weekdayIndex = rawIndex;
    while (pickedIndexes.includes(weekdayIndex)) {
      weekdayIndex = (weekdayIndex + 1) % 7;
    }
    pickedIndexes.push(weekdayIndex);
  });

  return pickedIndexes.map((weekdayIndex) => ({
    ...WEEKDAY_OPTIONS[weekdayIndex],
    index: weekdayIndex,
  }));
};

export const getSplitTemplate = (splitId = 'auto', trainingDays = 4) => {
  const effectiveSplitId = splitId === 'auto' ? getAutoSplitId(clampTrainingDays(trainingDays)) : splitId;
  return SPLIT_TEMPLATES.find((template) => template.id === effectiveSplitId) || SPLIT_TEMPLATES[1];
};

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
      const scoreDiff = getExercisePriority(b, focus, intensityMap, options) - getExercisePriority(a, focus, intensityMap, options);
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
    if (options.skipCoveredFocus && collectionHas(options.coveredSubMuscles, subMuscleId)) return;
    addBest(candidates.filter((exercise) => exercise.subMuscleId === subMuscleId));
  });

  focus.muscles.forEach((muscle) => {
    if (options.skipCoveredFocus && collectionHas(options.coveredMuscles, muscle)) return;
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
  const focusMusclesWithCandidates = unique([
    ...focus.muscles,
    ...candidates
      .filter((exercise) => focus.subMuscles.includes(exercise.subMuscleId))
      .map((exercise) => exercise.muscle),
  ]).filter((muscle) => candidates.some((exercise) => exercise.muscle === muscle));
  const balancedMuscleCap = Math.max(
    1,
    Math.ceil(targetSize / Math.max(1, focusMusclesWithCandidates.length))
  );
  const addRankedCandidates = (allowExercise) => {
    ranked(candidates).forEach((exercise) => {
      if (picked.length >= targetSize || usedIds.has(exercise.id)) return;
      if (!allowExercise(exercise)) return;
      usedIds.add(exercise.id);
      picked.push(exercise);
    });
  };

  addRankedCandidates((exercise) => {
    if (focusMusclesWithCandidates.length <= 1) return true;
    if (!focusMusclesWithCandidates.includes(exercise.muscle)) return true;
    return (countByMuscle(picked)[exercise.muscle] || 0) < balancedMuscleCap;
  });

  if (picked.length < targetSize) {
    addRankedCandidates(() => true);
  }

  return options.spreadMuscles === false ? picked : spreadByMuscle(picked);
};

export const buildSuggestedPlan = (exercisePool, rawFocus, intensityMap = {}, options = {}) => {
  return buildSuggestedPlanWithOptions(exercisePool, rawFocus, intensityMap, options);
};

const getExperienceSetAdjustment = (experience, exactFocus, fatigue) => {
  if (experience.id === 'beginner') return -1;
  if (experience.id === 'advanced' && exactFocus && fatigue < 0.42) return 1;
  return 0;
};

const getExperienceReps = (experience, isCompound, exactFocus) => {
  if (experience.id === 'beginner') return isCompound ? '8-12' : '10-15';
  if (experience.id === 'advanced' && isCompound && exactFocus) return '5-8';
  return isCompound ? (exactFocus ? '6-10' : '8-12') : '10-15';
};

const getExperienceRest = (experience, isCompound, exactFocus) => {
  if (experience.id === 'beginner') return isCompound ? '90-150s' : '60-90s';
  if (experience.id === 'advanced' && isCompound && exactFocus) return '120-180s';
  return isCompound ? '90-120s' : '45-75s';
};

export const buildSuggestedPlanWithOptions = (
  exercisePool,
  rawFocus,
  intensityMap = {},
  options = {}
) => {
  const focus = normalizeFocus(rawFocus);
  const limit = options.limit || 10;
  const trainingExperience = getTrainingExperienceOption(options.trainingExperience);
  const suggestions = getRecommendedExercises(exercisePool, focus, intensityMap, {
    ...options,
    limit,
    excludeIds: options.excludeIds || [],
  });

  return suggestions.map((exercise) => {
    const fatigue = Math.max(0, Math.min(1, intensityMap[exercise.muscle] || 0));
    const exactFocus = focus.subMuscles.includes(exercise.subMuscleId);
    const isCompound = exercise.type === 'compound';
    const baseSets = fatigue > 0.7 ? 2 : fatigue > 0.4 ? 3 : 4;
    const setTarget = exactFocus ? baseSets : Math.max(2, baseSets - 1);
    const adjustedSetTarget = Math.max(
      2,
      Math.min(5, setTarget + getExperienceSetAdjustment(trainingExperience, exactFocus, fatigue))
    );

    return {
      ...exercise,
      sets: isCompound ? adjustedSetTarget : Math.max(2, adjustedSetTarget - 1),
      reps: getExperienceReps(trainingExperience, isCompound, exactFocus),
      rest: getExperienceRest(trainingExperience, isCompound, exactFocus),
    };
  });
};

const uniqueExercises = (items = []) => {
  const seen = new Set();
  return items.filter((exercise) => {
    if (!exercise || seen.has(exercise.id)) return false;
    seen.add(exercise.id);
    return true;
  });
};

const buildFocusPool = (allExercises, focus, equipmentFilter = []) => {
  const basePool = allExercises.filter((exercise) => matchesFocus(exercise, focus));
  const filteredPool = equipmentFilter.length > 0
    ? basePool.filter((exercise) => equipmentFilter.includes(exercise.equipment))
    : basePool;
  const fallbackExercises = equipmentFilter.length > 0 && !equipmentFilter.includes('bodyweight')
    ? getBodyweightFallbackExercises(allExercises, focus, filteredPool, { limit: 4 })
    : [];

  return uniqueExercises([...filteredPool, ...fallbackExercises]);
};

const countPlannedSets = (exercises = []) => exercises.reduce((sum, exercise) => {
  const parsed = Number.parseInt(exercise.sets, 10);
  return sum + (Number.isFinite(parsed) ? parsed : 0);
}, 0);

const parseNumber = (value) => {
  const parsed = Number.parseFloat(String(value ?? '').replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : null;
};

const parseRepRange = (value) => {
  const raw = String(value || '').match(/\d+/g)?.map((entry) => Number.parseInt(entry, 10)) || [];
  if (raw.length === 0) return { min: 8, max: 12 };
  if (raw.length === 1) return { min: raw[0], max: raw[0] };
  return { min: Math.min(raw[0], raw[1]), max: Math.max(raw[0], raw[1]) };
};

const roundWeightStep = (weight, step = 2.5) => Math.round(weight / step) * step;

const getRecentExerciseSets = (history = [], exerciseName) => {
  if (!exerciseName) return [];

  for (let i = history.length - 1; i >= 0; i--) {
    const sets = history[i]?.logs?.[exerciseName];
    if (Array.isArray(sets) && sets.length > 0) {
      return sets
        .map((set) => ({
          weight: parseNumber(set.weight),
          reps: parseNumber(set.reps),
          rir: parseNumber(set.rir),
        }))
        .filter((set) => set.reps !== null || set.weight !== null);
    }
  }

  return [];
};

const getBestProgressionSet = (sets = []) => {
  if (!sets.length) return null;

  return sets
    .slice()
    .sort((a, b) => {
      const aScore = (a.weight || 0) * (1 + (a.reps || 0) / 30) + (a.reps || 0) * 0.01;
      const bScore = (b.weight || 0) * (1 + (b.reps || 0) / 30) + (b.reps || 0) * 0.01;
      return bScore - aScore;
    })[0];
};

const buildProgressionRecommendation = (exercise, history = []) => {
  const recentSets = getRecentExerciseSets(history, exercise.name);
  const bestSet = getBestProgressionSet(recentSets);
  if (!bestSet || bestSet.reps === null) return null;

  const repRange = parseRepRange(exercise.reps);
  const isLoaded = bestSet.weight !== null && bestSet.weight > 0 && exercise.isBodyweight !== true;
  const rir = bestSet.rir;
  const hardEnough = rir === null || rir <= 2;
  const tooHard = rir !== null && rir <= 0 && bestSet.reps < repRange.min;
  const tooEasy = rir !== null && rir >= 4;
  const reachedTop = bestSet.reps >= repRange.max;
  const belowTarget = bestSet.reps < repRange.min;

  if (isLoaded) {
    if (tooHard) {
      const nextWeight = Math.max(0, roundWeightStep(bestSet.weight * 0.95));
      return {
        status: 'reduce',
        label: `${nextWeight}kg x ${repRange.min}-${repRange.max}`,
        note: 'Letzter Satz war zu schwer für den Zielbereich.',
        last: bestSet,
      };
    }

    if (reachedTop && hardEnough) {
      const nextWeight = roundWeightStep(bestSet.weight + (bestSet.weight >= 80 ? 5 : 2.5));
      return {
        status: 'increase',
        label: `${nextWeight}kg x ${repRange.min}-${repRange.max}`,
        note: 'Oberes Wiederholungs-Ziel erreicht: Gewicht moderat steigern.',
        last: bestSet,
      };
    }

    if (belowTarget || tooEasy) {
      return {
        status: belowTarget ? 'hold' : 'reps',
        label: `${bestSet.weight}kg x ${repRange.min}-${repRange.max}`,
        note: belowTarget
          ? 'Gewicht halten, erst Wiederholungs-Ziel stabilisieren.'
          : 'Satz war noch leicht: gleiche Last, mehr saubere Wiederholungen anpeilen.',
        last: bestSet,
      };
    }

    return {
      status: 'hold',
      label: `${bestSet.weight}kg x ${Math.min(repRange.max, bestSet.reps + 1)}`,
      note: 'Nächster kleiner Wiederholungs-Schritt im Zielbereich.',
      last: bestSet,
    };
  }

  if (reachedTop && hardEnough) {
    return {
      status: 'increase',
      label: `${Math.max(repRange.max + 1, bestSet.reps + 2)} Wdh.`,
      note: 'Oberes Wiederholungs-Ziel erreicht: schwerere Variante oder Zusatzwiederholungen.',
      last: bestSet,
    };
  }

  return {
    status: belowTarget ? 'hold' : 'reps',
    label: `${Math.min(repRange.max, Math.max(repRange.min, bestSet.reps + 1))} Wdh.`,
    note: belowTarget ? 'Technik stabilisieren, bis der Zielbereich sitzt.' : 'Nächster Wiederholungs-Schritt.',
    last: bestSet,
  };
};

const attachProgressionRecommendations = (exercises = [], history = []) => (
  exercises.map((exercise) => ({
    ...exercise,
    progression: buildProgressionRecommendation(exercise, history),
  }))
);

export const enrichWeeklyPlanWithProgression = (plan, history = []) => {
  if (!plan) return plan;

  return {
    ...plan,
    days: (plan.days || []).map((day) => ({
      ...day,
      exercises: attachProgressionRecommendations(day.exercises || [], history),
    })),
  };
};

const getVolumeStatus = (sets, target, fatigue) => {
  if (sets <= 0) return 'empty';
  if (fatigue > 0.72 && sets >= target.min) return 'recovery';
  if (sets < target.min) return 'low';
  if (sets > target.max) return 'high';
  return 'ok';
};

const VOLUME_STATUS_LABELS = {
  empty: 'fehlt',
  low: 'zu wenig',
  ok: 'im Ziel',
  high: 'zu viel',
  recovery: 'reduzieren',
};

const getVolumeRecommendation = (status, muscle, sets, target) => {
  if (status === 'empty') return `${muscle} fehlt im Wochenplan.`;
  if (status === 'low') return `${target.min - sets} Sätze bis zum Mindestziel.`;
  if (status === 'high') return `${sets - target.max} Sätze über dem Zielbereich.`;
  if (status === 'recovery') return 'Hohe Vorbelastung: Volumen eher am unteren Ende halten.';
  return 'Volumen liegt im Zielbereich.';
};

const buildWeeklyVolumeTargets = (days = [], intensityMap = {}) => {
  const setCounts = {};

  days.forEach((day) => {
    (day.exercises || []).forEach((exercise) => {
      const parsedSets = Number.parseInt(exercise.sets, 10);
      const sets = Number.isFinite(parsedSets) ? parsedSets : 0;
      if (!exercise.muscle || sets <= 0) return;
      setCounts[exercise.muscle] = (setCounts[exercise.muscle] || 0) + sets;
    });
  });

  return unique([...Object.keys(WEEKLY_VOLUME_TARGETS), ...Object.keys(setCounts)])
    .map((muscle) => {
      const target = WEEKLY_VOLUME_TARGETS[muscle] || DEFAULT_VOLUME_TARGET;
      const sets = setCounts[muscle] || 0;
      const fatigue = Math.max(0, Math.min(1, intensityMap[muscle] || 0));
      const status = getVolumeStatus(sets, target, fatigue);

      return {
        muscle,
        sets,
        target,
        status,
        statusLabel: VOLUME_STATUS_LABELS[status],
        fatigue,
        recommendation: getVolumeRecommendation(status, muscle, sets, target),
      };
    });
};

const buildRecoveryWarnings = (volumeTargets = []) => (
  volumeTargets
    .filter((entry) => ['high', 'recovery'].includes(entry.status))
    .map((entry) => ({
      muscle: entry.muscle,
      status: entry.status,
      text: entry.status === 'recovery'
        ? `${entry.muscle}: hohe Vorbelastung, plane eher Deload-Volumen (${entry.target.deload}-${entry.target.min} Sätze).`
        : `${entry.muscle}: ${entry.sets} Sätze liegen über dem Zielbereich ${entry.target.min}-${entry.target.max}.`,
    }))
);

const buildDeloadRecommendation = (volumeTargets = []) => {
  const recoveryCount = volumeTargets.filter((entry) => entry.status === 'recovery').length;
  const highCount = volumeTargets.filter((entry) => entry.status === 'high').length;

  if (recoveryCount + highCount >= 2) {
    return {
      active: true,
      text: 'Leichte Woche sinnvoll: Zielvolumen auf etwa 60-70% senken und keine neuen Bestleistungen erzwingen.',
    };
  }

  if (recoveryCount === 1) {
    return {
      active: true,
      text: 'Ein Bereich ist vorbelastet: dort nur Techniksätze oder unteres Zielvolumen planen.',
    };
  }

  return {
    active: false,
    text: 'Keine Deload-Warnung aus aktuellem Volumen und Muskelstatus.',
  };
};

export const buildWeeklyPlan = (allExercises, options = {}) => {
  const trainingDays = clampTrainingDays(options.trainingDays);
  const equipmentFilter = unique(options.equipmentFilter || []);
  const selectedSplitId = options.splitId || 'auto';
  const split = getSplitTemplate(selectedSplitId, trainingDays);
  const sourceDays = split.days || [];
  const usedExerciseIds = new Set();
  const intensityMap = options.intensityMap || {};
  const useWeekdays = options.useWeekdays === true;
  const weekdaySchedule = useWeekdays ? buildWeekdaySchedule(trainingDays, options.weekdayStartIndex) : [];

  const days = Array.from({ length: trainingDays }, (_, index) => {
    const sourceDay = sourceDays[index % sourceDays.length];
    const focus = normalizeFocus(sourceDay?.focus || {});
    const pool = buildFocusPool(allExercises, focus, equipmentFilter);
    const firstPass = buildSuggestedPlanWithOptions(pool, focus, intensityMap, {
      limit: split.exerciseLimit || 6,
      excludeIds: Array.from(usedExerciseIds),
    });
    const fillPass = firstPass.length >= 4
      ? []
      : buildSuggestedPlanWithOptions(pool, focus, intensityMap, {
        limit: split.exerciseLimit || 6,
      });
    const exercises = attachProgressionRecommendations(
      uniqueExercises([...firstPass, ...fillPass]).slice(0, split.exerciseLimit || 6),
      options.history || []
    );

    exercises.forEach((exercise) => usedExerciseIds.add(exercise.id));

    return {
      id: `${split.id}-${index + 1}`,
      index: index + 1,
      title: sourceDay?.title || `Training ${index + 1}`,
      focus,
      exercises,
      exerciseCount: exercises.length,
      setCount: countPlannedSets(exercises),
      muscles: unique(exercises.map((exercise) => exercise.muscle)),
      weekday: weekdaySchedule[index] || null,
    };
  });
  const volumeTargets = buildWeeklyVolumeTargets(days, intensityMap);
  const recoveryWarnings = buildRecoveryWarnings(volumeTargets);

  return {
    split: {
      id: split.id,
      requestedId: selectedSplitId,
      label: split.label,
      description: split.description,
    },
    trainingDays,
    useWeekdays,
    weekdayStartIndex: options.weekdayStartIndex || 0,
    weekdaySchedule,
    equipmentFilter,
    days,
    exerciseCount: days.reduce((sum, day) => sum + day.exerciseCount, 0),
    setCount: days.reduce((sum, day) => sum + day.setCount, 0),
    coverage: unique(days.flatMap((day) => day.muscles)),
    volumeTargets,
    recoveryWarnings,
    deloadRecommendation: buildDeloadRecommendation(volumeTargets),
  };
};
