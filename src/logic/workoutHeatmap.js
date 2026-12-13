import { EXERCISE_DB } from './database';
import { SUBMUSCLE_ID_TO_LABEL, SUBMUSCLE_TO_PARENT } from './muscleMap';

const clamp01 = (value) => Math.max(0, Math.min(1, value));

const RECOVERY_DECAY_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

const makeProfile = (entries) => {
  const total = entries.reduce((sum, entry) => sum + entry.share, 0) || 1;
  return entries.map((entry) => ({
    subMuscleId: entry.subMuscleId,
    share: Number((entry.share / total).toFixed(4)),
  }));
};

const chestPress = (focus) => makeProfile([
  { subMuscleId: focus, share: 0.62 },
  { subMuscleId: 'triceps-lateral', share: 0.2 },
  { subMuscleId: 'delts-front', share: 0.18 },
]);

const chestFly = (focus) => makeProfile([
  { subMuscleId: focus, share: 0.82 },
  { subMuscleId: 'delts-front', share: 0.12 },
  { subMuscleId: 'triceps-lateral', share: 0.06 },
]);

const rowProfile = (focus) => makeProfile([
  { subMuscleId: focus, share: 0.42 },
  { subMuscleId: 'lats', share: 0.2 },
  { subMuscleId: 'biceps-short', share: 0.18 },
  { subMuscleId: 'delts-rear', share: 0.12 },
  { subMuscleId: 'forearms', share: 0.08 },
]);

const latPullProfile = () => makeProfile([
  { subMuscleId: 'lats', share: 0.56 },
  { subMuscleId: 'upper-back', share: 0.14 },
  { subMuscleId: 'biceps-long', share: 0.14 },
  { subMuscleId: 'biceps-short', share: 0.08 },
  { subMuscleId: 'delts-rear', share: 0.08 },
]);

const deadliftProfile = () => makeProfile([
  { subMuscleId: 'lower-back', share: 0.28 },
  { subMuscleId: 'glutes', share: 0.22 },
  { subMuscleId: 'hamstrings', share: 0.18 },
  { subMuscleId: 'traps', share: 0.16 },
  { subMuscleId: 'upper-back', share: 0.1 },
  { subMuscleId: 'forearms', share: 0.06 },
]);

const overheadPressProfile = (frontShare = 0.42, sideShare = 0.26) => makeProfile([
  { subMuscleId: 'delts-front', share: frontShare },
  { subMuscleId: 'delts-side', share: sideShare },
  { subMuscleId: 'triceps-lateral', share: 0.18 },
  { subMuscleId: 'chest-upper', share: 0.14 },
]);

const hammerCurlProfile = () => makeProfile([
  { subMuscleId: 'brachialis', share: 0.48 },
  { subMuscleId: 'biceps-long', share: 0.18 },
  { subMuscleId: 'biceps-short', share: 0.14 },
  { subMuscleId: 'forearms', share: 0.2 },
]);

const bicepsProfile = (focus) => makeProfile([
  { subMuscleId: focus, share: 0.52 },
  { subMuscleId: focus === 'biceps-long' ? 'biceps-short' : 'biceps-long', share: 0.2 },
  { subMuscleId: 'brachialis', share: 0.16 },
  { subMuscleId: 'forearms', share: 0.12 },
]);

const tricepsPressProfile = (primary, secondary) => makeProfile([
  { subMuscleId: primary, share: 0.5 },
  { subMuscleId: secondary, share: 0.2 },
  { subMuscleId: 'triceps-long', share: primary === 'triceps-long' ? 0.16 : 0.12 },
  { subMuscleId: 'forearms', share: 0.08 },
  { subMuscleId: 'delts-front', share: 0.06 },
]);

const squatProfile = () => makeProfile([
  { subMuscleId: 'quadriceps', share: 0.38 },
  { subMuscleId: 'glutes', share: 0.24 },
  { subMuscleId: 'hamstrings', share: 0.16 },
  { subMuscleId: 'calves', share: 0.1 },
  { subMuscleId: 'adductors', share: 0.07 },
  { subMuscleId: 'lower-back', share: 0.05 },
]);

const quadPressProfile = () => makeProfile([
  { subMuscleId: 'quadriceps', share: 0.48 },
  { subMuscleId: 'glutes', share: 0.18 },
  { subMuscleId: 'hamstrings', share: 0.14 },
  { subMuscleId: 'adductors', share: 0.12 },
  { subMuscleId: 'calves', share: 0.08 },
]);

const lungeProfile = () => makeProfile([
  { subMuscleId: 'quadriceps', share: 0.34 },
  { subMuscleId: 'glutes', share: 0.24 },
  { subMuscleId: 'hamstrings', share: 0.16 },
  { subMuscleId: 'adductors', share: 0.14 },
  { subMuscleId: 'calves', share: 0.12 },
]);

const hamstringProfile = () => makeProfile([
  { subMuscleId: 'hamstrings', share: 0.72 },
  { subMuscleId: 'glutes', share: 0.18 },
  { subMuscleId: 'calves', share: 0.1 },
]);

const gluteProfile = () => makeProfile([
  { subMuscleId: 'glutes', share: 0.62 },
  { subMuscleId: 'hamstrings', share: 0.2 },
  { subMuscleId: 'quadriceps', share: 0.08 },
  { subMuscleId: 'lower-back', share: 0.1 },
]);

const calfProfile = () => makeProfile([
  { subMuscleId: 'calves', share: 0.82 },
  { subMuscleId: 'tibialis', share: 0.18 },
]);

const absProfile = () => makeProfile([
  { subMuscleId: 'abs', share: 0.82 },
  { subMuscleId: 'obliques', share: 0.18 },
]);

const obliqueProfile = () => makeProfile([
  { subMuscleId: 'obliques', share: 0.7 },
  { subMuscleId: 'abs', share: 0.3 },
]);

const EXERCISE_ACTIVATION_MAP = {
  'chest-bench': chestPress('chest-middle'),
  'chest-incline-dumbbell': chestPress('chest-upper'),
  'chest-cable-fly': chestFly('chest-middle'),
  'chest-dips': makeProfile([
    { subMuscleId: 'chest-lower', share: 0.52 },
    { subMuscleId: 'triceps-lateral', share: 0.28 },
    { subMuscleId: 'delts-front', share: 0.2 },
  ]),
  'chest-machine-press': chestPress('chest-middle'),
  'chest-incline-press': chestPress('chest-upper'),
  'chest-decline-press': chestPress('chest-lower'),
  'chest-pec-deck': chestFly('chest-middle'),
  'chest-low-cable-fly': chestFly('chest-upper'),

  'back-deadlift': deadliftProfile(),
  'back-lat-pulldown': latPullProfile(),
  'back-row-barbell': rowProfile('upper-back'),
  'back-row-seated': rowProfile('upper-back'),
  'back-straight-arm': makeProfile([
    { subMuscleId: 'lats', share: 0.66 },
    { subMuscleId: 'upper-back', share: 0.14 },
    { subMuscleId: 'triceps-long', share: 0.1 },
    { subMuscleId: 'abs', share: 0.1 },
  ]),
  'back-shrugs': makeProfile([
    { subMuscleId: 'traps', share: 0.74 },
    { subMuscleId: 'upper-back', share: 0.16 },
    { subMuscleId: 'forearms', share: 0.1 },
  ]),
  'back-rack-pull': makeProfile([
    { subMuscleId: 'lower-back', share: 0.26 },
    { subMuscleId: 'traps', share: 0.24 },
    { subMuscleId: 'glutes', share: 0.18 },
    { subMuscleId: 'hamstrings', share: 0.16 },
    { subMuscleId: 'upper-back', share: 0.1 },
    { subMuscleId: 'forearms', share: 0.06 },
  ]),
  'back-pullups': latPullProfile(),
  'back-chest-supported-row': rowProfile('upper-back'),

  'shoulder-military-press': overheadPressProfile(),
  'shoulder-lateral-raise': makeProfile([
    { subMuscleId: 'delts-side', share: 0.74 },
    { subMuscleId: 'delts-front', share: 0.16 },
    { subMuscleId: 'delts-rear', share: 0.1 },
  ]),
  'shoulder-face-pull': makeProfile([
    { subMuscleId: 'delts-rear', share: 0.42 },
    { subMuscleId: 'upper-back', share: 0.24 },
    { subMuscleId: 'traps', share: 0.18 },
    { subMuscleId: 'forearms', share: 0.16 },
  ]),
  'shoulder-arnold-press': overheadPressProfile(0.4, 0.24),
  'shoulder-reverse-fly': makeProfile([
    { subMuscleId: 'delts-rear', share: 0.54 },
    { subMuscleId: 'upper-back', share: 0.22 },
    { subMuscleId: 'traps', share: 0.14 },
    { subMuscleId: 'delts-side', share: 0.1 },
  ]),
  'shoulder-upright-row': makeProfile([
    { subMuscleId: 'delts-side', share: 0.36 },
    { subMuscleId: 'traps', share: 0.28 },
    { subMuscleId: 'delts-front', share: 0.18 },
    { subMuscleId: 'upper-back', share: 0.1 },
    { subMuscleId: 'forearms', share: 0.08 },
  ]),
  'shoulder-front-raise': makeProfile([
    { subMuscleId: 'delts-front', share: 0.72 },
    { subMuscleId: 'chest-upper', share: 0.14 },
    { subMuscleId: 'delts-side', share: 0.14 },
  ]),

  'arms-pushdown': tricepsPressProfile('triceps-lateral', 'triceps-medial'),
  'arms-hammer-curl': hammerCurlProfile(),
  'arms-barbell-curl': bicepsProfile('biceps-short'),
  'arms-close-grip-bench': makeProfile([
    { subMuscleId: 'triceps-lateral', share: 0.36 },
    { subMuscleId: 'triceps-medial', share: 0.2 },
    { subMuscleId: 'chest-middle', share: 0.26 },
    { subMuscleId: 'delts-front', share: 0.18 },
  ]),
  'arms-skull-crusher': tricepsPressProfile('triceps-long', 'triceps-lateral'),
  'arms-wrist-curl': makeProfile([
    { subMuscleId: 'forearms', share: 0.82 },
    { subMuscleId: 'brachialis', share: 0.18 },
  ]),
  'arms-preacher-curl': bicepsProfile('biceps-short'),
  'arms-overhead-triceps': tricepsPressProfile('triceps-long', 'triceps-medial'),
  'arms-reverse-curl': makeProfile([
    { subMuscleId: 'forearms', share: 0.48 },
    { subMuscleId: 'brachialis', share: 0.28 },
    { subMuscleId: 'biceps-long', share: 0.14 },
    { subMuscleId: 'biceps-short', share: 0.1 },
  ]),
  'arms-incline-curl': bicepsProfile('biceps-long'),
  'arms-reverse-grip-pushdown': tricepsPressProfile('triceps-medial', 'triceps-lateral'),

  'legs-squat': squatProfile(),
  'legs-press': quadPressProfile(),
  'legs-lunge': lungeProfile(),
  'legs-curl': hamstringProfile(),
  'legs-calf-raise': calfProfile(),
  'legs-hip-thrust': gluteProfile(),
  'legs-adductor-machine': makeProfile([
    { subMuscleId: 'adductors', share: 0.8 },
    { subMuscleId: 'glutes', share: 0.12 },
    { subMuscleId: 'quadriceps', share: 0.08 },
  ]),
  'legs-bulgarian-split-squat': lungeProfile(),
  'legs-rdl': makeProfile([
    { subMuscleId: 'hamstrings', share: 0.4 },
    { subMuscleId: 'glutes', share: 0.28 },
    { subMuscleId: 'lower-back', share: 0.18 },
    { subMuscleId: 'traps', share: 0.08 },
    { subMuscleId: 'forearms', share: 0.06 },
  ]),
  'legs-tibialis-raise': makeProfile([
    { subMuscleId: 'tibialis', share: 0.84 },
    { subMuscleId: 'calves', share: 0.16 },
  ]),
  'legs-glute-bridge': gluteProfile(),

  'core-cable-crunch': absProfile(),
  'core-leg-raise': absProfile(),
  'core-machine-crunch': absProfile(),
  'core-russian-twist': obliqueProfile(),
  'core-side-plank': obliqueProfile(),
  'core-wood-chop': obliqueProfile(),
  'core-plank': makeProfile([
    { subMuscleId: 'abs', share: 0.6 },
    { subMuscleId: 'obliques', share: 0.2 },
    { subMuscleId: 'lower-back', share: 0.1 },
    { subMuscleId: 'delts-front', share: 0.1 },
  ]),
  'core-mountain-climbers': makeProfile([
    { subMuscleId: 'abs', share: 0.5 },
    { subMuscleId: 'obliques', share: 0.2 },
    { subMuscleId: 'quadriceps', share: 0.15 },
    { subMuscleId: 'delts-front', share: 0.15 },
  ]),
  'core-bicycle-crunch': obliqueProfile(),

  'chest-pushups': makeProfile([
    { subMuscleId: 'chest-middle', share: 0.44 },
    { subMuscleId: 'triceps-lateral', share: 0.24 },
    { subMuscleId: 'delts-front', share: 0.2 },
    { subMuscleId: 'abs', share: 0.12 },
  ]),

  'arms-diamond-pushup': makeProfile([
    { subMuscleId: 'triceps-lateral', share: 0.4 },
    { subMuscleId: 'triceps-medial', share: 0.16 },
    { subMuscleId: 'chest-middle', share: 0.26 },
    { subMuscleId: 'delts-front', share: 0.18 },
  ]),
  'arms-chin-up': makeProfile([
    { subMuscleId: 'biceps-long', share: 0.32 },
    { subMuscleId: 'biceps-short', share: 0.18 },
    { subMuscleId: 'lats', share: 0.3 },
    { subMuscleId: 'upper-back', share: 0.12 },
    { subMuscleId: 'forearms', share: 0.08 },
  ]),

  'shoulder-handstand-pushup': overheadPressProfile(0.46, 0.24),

  'legs-pistol-squat': makeProfile([
    { subMuscleId: 'quadriceps', share: 0.44 },
    { subMuscleId: 'glutes', share: 0.22 },
    { subMuscleId: 'hamstrings', share: 0.14 },
    { subMuscleId: 'calves', share: 0.1 },
    { subMuscleId: 'adductors', share: 0.1 },
  ]),
  'legs-bodyweight-squat': squatProfile(),

  'neck-flexion': makeProfile([{ subMuscleId: 'neck', share: 1 }]),
  'neck-extension': makeProfile([{ subMuscleId: 'neck', share: 1 }]),
};

const buildDefaultProfile = (exercise) => {
  const subMuscleId = typeof exercise?.subMuscleId === 'string'
    ? exercise.subMuscleId.trim()
    : '';

  if (!subMuscleId || !SUBMUSCLE_TO_PARENT[subMuscleId]) return [];

  return makeProfile([
    { subMuscleId, share: 1 },
  ]);
};

const buildExerciseNameLookup = (workoutExercises) => {
  const exercisesByName = new Map();
  const addExercise = (exercise) => {
    const name = typeof exercise?.name === 'string' ? exercise.name : '';
    if (!name || exercisesByName.has(name)) return;
    exercisesByName.set(name, exercise);
  };

  // The session snapshot is authoritative for custom exercises. Keeping the
  // first occurrence makes duplicate names deterministic while the DB fallback
  // preserves reports for legacy history entries that only stored log names.
  (Array.isArray(workoutExercises) ? workoutExercises : []).forEach(addExercise);
  EXERCISE_DB.forEach(addExercise);

  return exercisesByName;
};

const isLoggedSet = (set) => {
  const reps = parseInt(set?.reps, 10);
  return Number.isFinite(reps) && reps > 0;
};

const calculateSetStimulus = (set) => {
  const reps = parseInt(set?.reps, 10);
  const weight = parseFloat(set?.weight);

  if (!Number.isFinite(reps) || reps <= 0) return 0;

  const safeWeight = Number.isFinite(weight) && weight > 0 ? weight : 0;
  const weightFactor = 1 + Math.min(safeWeight, 140) / 200;
  return reps * weightFactor;
};

const sumValues = (map) => Object.values(map).reduce((sum, value) => sum + value, 0);

const normalizeMap = (map) => {
  const max = Math.max(...Object.values(map), 0);
  if (max <= 0) return {};

  return Object.keys(map).reduce((result, key) => {
    result[key] = clamp01(map[key] / max);
    return result;
  }, {});
};

export const getExerciseActivationProfile = (exercise) => {
  if (!exercise) return [];
  return EXERCISE_ACTIVATION_MAP[exercise.id] || buildDefaultProfile(exercise);
};

export const calculateWorkoutHeatmap = (workoutLogs, workoutExercises = []) => {
  const subMuscleLoad = {};
  const muscleLoad = {};
  const exerciseReports = [];
  const exercisesByName = buildExerciseNameLookup(workoutExercises);

  Object.entries(workoutLogs || {}).forEach(([exerciseName, sets]) => {
    const exercise = exercisesByName.get(exerciseName);
    if (!exercise) return;

    const validSets = (sets || []).filter(isLoggedSet);
    const totalLoad = validSets.reduce((sum, set) => sum + calculateSetStimulus(set), 0);
    if (totalLoad <= 0) return;

    const activationProfile = getExerciseActivationProfile(exercise);
    if (activationProfile.length === 0) return;

    activationProfile.forEach((target) => {
      const targetLoad = totalLoad * target.share;
      const parentMuscle = SUBMUSCLE_TO_PARENT[target.subMuscleId];

      subMuscleLoad[target.subMuscleId] = (subMuscleLoad[target.subMuscleId] || 0) + targetLoad;
      if (parentMuscle) {
        muscleLoad[parentMuscle] = (muscleLoad[parentMuscle] || 0) + targetLoad;
      }
    });

    exerciseReports.push({
      id: exercise.id,
      name: exercise.name,
      totalLoad: Math.round(totalLoad),
      validSets: validSets.length,
      topTargets: activationProfile
        .slice()
        .sort((a, b) => b.share - a.share)
        .map((target) => ({
          subMuscleId: target.subMuscleId,
          label: SUBMUSCLE_ID_TO_LABEL[target.subMuscleId] || target.subMuscleId,
          muscle: SUBMUSCLE_TO_PARENT[target.subMuscleId],
          share: target.share,
        })),
    });
  });

  const totalLoad = sumValues(subMuscleLoad);
  const normalizedSubMuscleIntensity = normalizeMap(subMuscleLoad);
  const normalizedMuscleIntensity = normalizeMap(muscleLoad);

  const topTargets = Object.entries(subMuscleLoad)
    .sort((a, b) => b[1] - a[1])
    .map(([subMuscleId, load]) => ({
      subMuscleId,
      label: SUBMUSCLE_ID_TO_LABEL[subMuscleId] || subMuscleId,
      muscle: SUBMUSCLE_TO_PARENT[subMuscleId],
      load: Math.round(load),
      intensity: normalizedSubMuscleIntensity[subMuscleId] || 0,
      shareOfWorkout: totalLoad > 0 ? clamp01(load / totalLoad) : 0,
    }));

  return {
    totalLoad: Math.round(totalLoad),
    subMuscleLoad,
    subMuscleIntensity: normalizedSubMuscleIntensity,
    muscleLoad,
    muscleIntensity: normalizedMuscleIntensity,
    topTargets,
    exerciseReports: exerciseReports.sort((a, b) => b.totalLoad - a.totalLoad),
  };
};

export const mergeWorkoutReports = (reports) => {
  const subMuscleLoad = {};
  const muscleLoad = {};

  (reports || []).forEach((report) => {
    Object.entries(report?.subMuscleLoad || {}).forEach(([subMuscleId, load]) => {
      subMuscleLoad[subMuscleId] = (subMuscleLoad[subMuscleId] || 0) + load;
    });

    Object.entries(report?.muscleLoad || {}).forEach(([muscle, load]) => {
      muscleLoad[muscle] = (muscleLoad[muscle] || 0) + load;
    });
  });

  return {
    subMuscleLoad,
    subMuscleIntensity: normalizeMap(subMuscleLoad),
    muscleLoad,
    muscleIntensity: normalizeMap(muscleLoad),
  };
};

const toTimestamp = (value) => {
  if (Number.isFinite(value)) return value;
  if (typeof value !== 'string' || !value.trim()) return null;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const getReportMuscleIntensity = (report) => {
  const storedIntensity = Object.entries(report?.muscleIntensity || {}).reduce((result, [muscle, value]) => {
    const intensity = Number(value);
    if (muscle && Number.isFinite(intensity) && intensity > 0) {
      result[muscle] = clamp01(intensity);
    }
    return result;
  }, {});

  if (Object.keys(storedIntensity).length > 0) return storedIntensity;

  const validMuscleLoad = Object.entries(report?.muscleLoad || {}).reduce((result, [muscle, value]) => {
    const load = Number(value);
    if (muscle && Number.isFinite(load) && load > 0) result[muscle] = load;
    return result;
  }, {});
  return normalizeMap(validMuscleLoad);
};

const getRecoveryDecay = (ageMs) => {
  if (ageMs >= RECOVERY_DECAY_WINDOW_MS) return 0;

  // Recovery is deliberately conservative: workload starts at full strength,
  // then follows a smooth quadratic fade (about 0.33 after 72 hours) and is
  // treated as recovered after seven days. Unlike normalizeMap, this leaves
  // absolute age visible when an older session is the only remaining load.
  const remainingWindow = 1 - clamp01(Math.max(0, ageMs) / RECOVERY_DECAY_WINDOW_MS);
  return remainingWindow * remainingWindow;
};

export const aggregateRecoveryIntensity = (completedSessions, now = Date.now()) => {
  const muscleIntensity = {};
  let usableReportCount = 0;
  const referenceTime = Number.isFinite(now) ? now : Date.now();

  (Array.isArray(completedSessions) ? completedSessions : []).forEach((session) => {
    const report = session?.report;
    const finishedAt = [session?.finishedAt, session?.endTime, report?.finishedAt]
      .map(toTimestamp)
      .find((timestamp) => timestamp !== null) ?? null;
    const reportIntensity = getReportMuscleIntensity(report);

    if (finishedAt === null || Object.keys(reportIntensity).length === 0) return;
    usableReportCount += 1;

    const decay = getRecoveryDecay(Math.max(0, referenceTime - finishedAt));
    if (decay <= 0) return;

    Object.entries(reportIntensity).forEach(([muscle, intensity]) => {
      muscleIntensity[muscle] = clamp01((muscleIntensity[muscle] || 0) + (intensity * decay));
    });
  });

  return {
    muscleIntensity,
    hasUsableTimestampedReports: usableReportCount > 0,
    usableReportCount,
  };
};

// Keep the helper available through the established report-aggregation seam
// without changing the persisted report format or Stats' normal merge result.
mergeWorkoutReports.aggregateRecoveryIntensity = aggregateRecoveryIntensity;
