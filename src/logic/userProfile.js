export const FITNESS_GOAL_OPTIONS = [
  {
    id: 'muscle_gain',
    label: 'Muskelaufbau',
    shortLabel: 'Aufbau',
    description: 'Leichter Überschuss mit viel Protein für Muskelaufbau.',
    calorieMultiplier: 1.12,
    proteinPerKg: 2.0,
    fatPerKg: 0.9,
  },
  {
    id: 'fat_loss',
    label: 'Fett verlieren',
    shortLabel: 'Defizit',
    description: 'Kontrolliertes Defizit mit hohem Proteinanteil.',
    calorieMultiplier: 0.85,
    proteinPerKg: 2.2,
    fatPerKg: 0.8,
  },
  {
    id: 'strength',
    label: 'Stärker werden',
    shortLabel: 'Kraft',
    description: 'Nahe Erhaltung mit etwas Extra-Energie für schwere Sätze.',
    calorieMultiplier: 1.05,
    proteinPerKg: 2.0,
    fatPerKg: 0.9,
  },
  {
    id: 'maintain',
    label: 'Gewicht halten',
    shortLabel: 'Stabil',
    description: 'Erhaltungskalorien mit ausgewogener Makro-Verteilung.',
    calorieMultiplier: 1.0,
    proteinPerKg: 1.8,
    fatPerKg: 0.85,
  },
];

export const ACTIVITY_OPTIONS = [
  { id: 'light', label: 'Leicht aktiv', description: 'Alltag plus 1-2 Trainings', multiplier: 1.35 },
  { id: 'moderate', label: 'Moderat', description: '3-4 Trainings pro Woche', multiplier: 1.55 },
  { id: 'active', label: 'Aktiv', description: '5-6 Trainings pro Woche', multiplier: 1.75 },
  { id: 'very_active', label: 'Sehr aktiv', description: 'Viel Sport oder körperliche Arbeit', multiplier: 1.9 },
];

export const TRAINING_FREQUENCY_OPTIONS = [
  {
    id: 2,
    label: '2x pro Woche',
    shortLabel: '2x/Woche',
    description: 'Mehr Pause zwischen den Einheiten, eher Ganzkörper denken.',
  },
  {
    id: 3,
    label: '3x pro Woche',
    shortLabel: '3x/Woche',
    description: 'Solider Rhythmus mit genug Erholung für große Muskelgruppen.',
  },
  {
    id: 4,
    label: '4x pro Woche',
    shortLabel: '4x/Woche',
    description: 'Ausgewogen: genug Trainingsreiz, Regeneration bleibt wichtig.',
  },
  {
    id: 5,
    label: '5x pro Woche',
    shortLabel: '5x/Woche',
    description: 'Hohe Frequenz: belastete Bereiche bewusst abwechseln.',
  },
  {
    id: 6,
    label: '6x pro Woche',
    shortLabel: '6x/Woche',
    description: 'Sehr hohe Frequenz: Regenerationshinweise ernst nehmen.',
  },
];

export const TRAINING_EXPERIENCE_OPTIONS = [
  {
    id: 'beginner',
    label: 'Einsteiger',
    shortLabel: 'Einsteiger',
    description: 'Technik aufbauen und Volumen bewusst schlank halten.',
  },
  {
    id: 'intermediate',
    label: 'Solide Routine',
    shortLabel: 'Routine',
    description: 'Normale Satzbereiche für regelmäßiges Training.',
  },
  {
    id: 'advanced',
    label: 'Fortgeschritten',
    shortLabel: 'Fortgeschritten',
    description: 'Mehr Arbeitsvolumen, wenn Regeneration und Technik passen.',
  },
];

export const APP_FEATURE_OPTIONS = [
  {
    id: 'nutrition',
    label: 'Ernährung',
    shortLabel: 'Essen',
    description: 'Kalorien, Makros, Lebensmittel und Tagesbudget anzeigen.',
  },
  {
    id: 'stats',
    label: 'Daten',
    shortLabel: 'Daten',
    description: 'Verlauf, Bestleistungen und Regeneration sichtbar halten.',
  },
  {
    id: 'ideas',
    label: 'Ideen',
    shortLabel: 'Ideen',
    description: 'Unterwegs Ideen, Bugs oder UI-Kommentare festhalten.',
  },
  {
    id: 'running',
    label: 'Cardio',
    shortLabel: 'Cardio',
    description: 'Laufen, Gehen, Rad und Laufband manuell erfassen.',
  },
];

export const DEFAULT_ENABLED_FEATURES = {
  nutrition: true,
  stats: true,
  ideas: true,
  running: true,
};

export const DEFAULT_USER_PROFILE = {
  name: 'Champ',
  weight: 80,
  height: 180,
  age: 25,
  gender: 'male',
  activityLevel: 'moderate',
  trainingDaysPerWeek: 4,
  trainingExperience: 'intermediate',
  fitnessGoal: 'muscle_gain',
  equipment: [],
  enabledFeatures: DEFAULT_ENABLED_FEATURES,
  developerFeedbackMode: false,
  onboardingCompleted: false,
};

export const DEFAULT_USER_GOALS = {
  kcal: 3200,
  p: 200,
  c: 350,
  f: 90,
  zn: 15,
  mg: 400,
  ca: 1000,
  fe: 10,
  vitD: 20,
  vitC: 100,
  salt: 6,
};

const ACTIVITY_ALIASES = {
  sedentaer: 'light',
  sedentar: 'light',
  leicht: 'light',
  moderat: 'moderate',
  aktiv: 'active',
  'sehr aktiv': 'very_active',
};

const GOAL_ALIASES = {
  Muskelaufbau: 'muscle_gain',
  'Lean Bulk': 'muscle_gain',
  Stabil: 'maintain',
  'Gewicht halten': 'maintain',
  'Langsam Abnehmen': 'fat_loss',
  'Moderat Abnehmen': 'fat_loss',
  'Schnell Abnehmen': 'fat_loss',
};

const TRAINING_EXPERIENCE_ALIASES = {
  anfaenger: 'beginner',
  anfanger: 'beginner',
  beginner: 'beginner',
  einsteiger: 'beginner',
  routine: 'intermediate',
  intermediate: 'intermediate',
  fortgeschritten: 'advanced',
  advanced: 'advanced',
};

const clampNumber = (value, fallback, min, max) => {
  const parsed = Number.parseFloat(String(value ?? '').replace(',', '.'));
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(min, Math.min(max, parsed));
};

const roundTo = (value, step = 1) => Math.round(value / step) * step;

export const getFitnessGoalOption = (goalId) => {
  const normalizedId = GOAL_ALIASES[goalId] || goalId;
  return FITNESS_GOAL_OPTIONS.find((goal) => goal.id === normalizedId) || FITNESS_GOAL_OPTIONS[0];
};

export const getActivityOption = (activityLevel) => {
  const normalizedId = ACTIVITY_ALIASES[activityLevel] || activityLevel;
  return ACTIVITY_OPTIONS.find((activity) => activity.id === normalizedId) || ACTIVITY_OPTIONS[1];
};

export const getTrainingFrequencyOption = (trainingDays) => {
  const parsed = Number.parseInt(trainingDays, 10);
  const days = Number.isFinite(parsed)
    ? Math.max(2, Math.min(6, parsed))
    : DEFAULT_USER_PROFILE.trainingDaysPerWeek;
  return TRAINING_FREQUENCY_OPTIONS.find((option) => option.id === days) || TRAINING_FREQUENCY_OPTIONS[2];
};

export const getTrainingExperienceOption = (experienceId) => {
  const normalizedKey = String(experienceId || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const normalizedId = TRAINING_EXPERIENCE_ALIASES[normalizedKey] || experienceId;
  return TRAINING_EXPERIENCE_OPTIONS.find((option) => option.id === normalizedId) || TRAINING_EXPERIENCE_OPTIONS[1];
};

export const calculateBMR = (weight, height, age, gender = 'male') => {
  const safeWeight = clampNumber(weight, DEFAULT_USER_PROFILE.weight, 35, 220);
  const safeHeight = clampNumber(height, DEFAULT_USER_PROFILE.height, 120, 230);
  const safeAge = clampNumber(age, DEFAULT_USER_PROFILE.age, 12, 90);
  const genderOffset = gender === 'female' ? -161 : 5;
  return Math.round((10 * safeWeight) + (6.25 * safeHeight) - (5 * safeAge) + genderOffset);
};

export const calculateTDEE = (bmr, activityLevel = DEFAULT_USER_PROFILE.activityLevel) => {
  const safeBmr = clampNumber(bmr, calculateBMR(
    DEFAULT_USER_PROFILE.weight,
    DEFAULT_USER_PROFILE.height,
    DEFAULT_USER_PROFILE.age,
    DEFAULT_USER_PROFILE.gender
  ), 800, 5000);
  return Math.round(safeBmr * getActivityOption(activityLevel).multiplier);
};

export const calculatePersonalMicroGoals = (profile = DEFAULT_USER_PROFILE) => {
  const weight = clampNumber(profile.weight, DEFAULT_USER_PROFILE.weight, 35, 220);
  const age = clampNumber(profile.age, DEFAULT_USER_PROFILE.age, 12, 90);
  const gender = profile.gender === 'female' ? 'female' : 'male';
  const activity = getActivityOption(profile.activityLevel);
  const activityFactor = Math.max(1, activity.multiplier / 1.55);
  const ageFactor = age > 50 ? 1.1 : 1;
  const weightFactor = Math.max(0.85, Math.min(1.25, weight / 80));

  return {
    zn: Math.round((gender === 'female' ? 11 : 15) * activityFactor),
    mg: Math.round((gender === 'female' ? 350 : 400) * weightFactor),
    ca: Math.round(1000 * ageFactor),
    fe: Math.round((gender === 'female' ? 18 : 10) * activityFactor),
    vitD: Math.round(20 * ageFactor),
    vitC: Math.round(100 * activityFactor),
    salt: 6,
  };
};

export const calculatePersonalGoals = (profile = DEFAULT_USER_PROFILE) => {
  const goal = getFitnessGoalOption(profile.fitnessGoal);
  const weight = clampNumber(profile.weight, DEFAULT_USER_PROFILE.weight, 35, 220);
  const bmr = calculateBMR(weight, profile.height, profile.age, profile.gender);
  const tdee = calculateTDEE(bmr, profile.activityLevel);
  const kcal = roundTo(tdee * goal.calorieMultiplier, 10);
  const p = Math.round(weight * goal.proteinPerKg);
  const f = Math.round(weight * goal.fatPerKg);
  const remainingKcal = Math.max(kcal - (p * 4) - (f * 9), kcal * 0.25);
  const c = Math.round(remainingKcal / 4);

  return {
    kcal,
    p,
    c,
    f,
    ...calculatePersonalMicroGoals(profile),
  };
};

export const normalizeUserPreferences = (user = {}) => {
  const merged = {
    ...DEFAULT_USER_PROFILE,
    ...(user || {}),
  };
  const incomingEnabledFeatures = (
    merged.enabledFeatures && typeof merged.enabledFeatures === 'object'
      ? merged.enabledFeatures
      : {}
  );
  const shouldEnableCardioMvp = incomingEnabledFeatures.running === false && !incomingEnabledFeatures.cardioMvpReady;
  const profile = {
    ...merged,
    name: String(merged.name || DEFAULT_USER_PROFILE.name).trim() || DEFAULT_USER_PROFILE.name,
    weight: clampNumber(merged.weight, DEFAULT_USER_PROFILE.weight, 35, 220),
    height: clampNumber(merged.height, DEFAULT_USER_PROFILE.height, 120, 230),
    age: Math.round(clampNumber(merged.age, DEFAULT_USER_PROFILE.age, 12, 90)),
    gender: merged.gender === 'female' ? 'female' : 'male',
    activityLevel: getActivityOption(merged.activityLevel).id,
    trainingDaysPerWeek: getTrainingFrequencyOption(merged.trainingDaysPerWeek).id,
    trainingExperience: getTrainingExperienceOption(merged.trainingExperience).id,
    fitnessGoal: getFitnessGoalOption(merged.fitnessGoal).id,
    equipment: Array.isArray(merged.equipment) ? Array.from(new Set(merged.equipment.filter(Boolean))) : [],
    enabledFeatures: {
      ...DEFAULT_ENABLED_FEATURES,
      ...incomingEnabledFeatures,
      running: shouldEnableCardioMvp
        ? true
        : incomingEnabledFeatures.running ?? DEFAULT_ENABLED_FEATURES.running,
      cardioMvpReady: true,
    },
    developerFeedbackMode: Boolean(merged.developerFeedbackMode),
    onboardingCompleted: Boolean(merged.onboardingCompleted),
  };

  return {
    ...profile,
    goals: {
      ...DEFAULT_USER_GOALS,
      ...calculatePersonalGoals(profile),
      ...(user?.goals || {}),
    },
  };
};

export const DEFAULT_USER = normalizeUserPreferences(DEFAULT_USER_PROFILE);
