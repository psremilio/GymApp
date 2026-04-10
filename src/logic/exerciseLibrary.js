import { EXERCISE_DB, EQUIPMENT_TYPES } from './database';
import { SUBMUSCLE_ID_TO_LABEL } from './muscleMap';
import mediaQueries from './exerciseMediaQueries.json';

export const EXERCISE_TYPE_OPTIONS = [
  { id: 'all', label: 'Alle' },
  { id: 'compound', label: 'Verbund' },
  { id: 'isolation', label: 'Isolation' },
];

const ENGLISH_NAME_HINT = /\b(press|curl|raise|fly|row|pull|push|extension|bench|cable|machine|bodyweight|squat|bridge|carry|plank|crunch|shrug|dip|deck|lateral|reverse|front|rear|supported|overhead|single-arm|standing|seated|walk|kickback|pallof|wheel|rollout|t-?bar|rack)\b/i;
const GERMAN_NAME_HINT = /\b(bank|druecken|rudern|heben|zug|kniebeuge|waden|nacken|unterarm|koerpergewicht|ausfallschritte|ruecken|bauch|seitlich|sitzend|stehend|liegestuetz|klimmzug|beuger|adduktor|beinpresse|schraegbank)\b/i;

const EQUIPMENT_LABELS = EQUIPMENT_TYPES.reduce((acc, item) => {
  acc[item.id] = item.label;
  return acc;
}, {});

const SEARCH_ALIAS_MAP = {
  'chest-incline-press': ['schraegbank', 'schraegbankdruecken', 'obere brust presse'],
  'chest-decline-press': ['negativbank', 'decline bankdruecken', 'untere brust presse'],
  'chest-pec-deck': ['butterfly', 'brustmaschine'],
  'chest-low-cable-fly': ['kabel flys unten', 'unterer kabelzug fly'],
  'back-straight-arm': ['ueberzug kabel', 'lat iso kabel', 'gestreckter latzug'],
  'back-pullups': ['klimmzuege', 'klimmzug'],
  'back-chest-supported-row': ['rudern brustauflage', 'brustgestuetztes rudern'],
  'shoulder-military-press': ['schulterdruecken', 'overhead press'],
  'shoulder-lateral-raise': ['seitheben'],
  'shoulder-face-pull': ['face pull', 'hintere schulter kabel'],
  'shoulder-arnold-press': ['arnold druecken', 'arnold schulterpresse'],
  'shoulder-reverse-fly': ['reverse fly', 'hintere schulter fly'],
  'shoulder-upright-row': ['aufrechtes rudern'],
  'shoulder-front-raise': ['frontheben'],
  'shoulder-handstand-pushup': ['handstand liegestuetz', 'handstand pushup'],
  'arms-pushdown': ['trizeps pushdown', 'trizepsdruecken kabel'],
  'arms-hammer-curl': ['hammercurl', 'hammer curl'],
  'arms-barbell-curl': ['langhantelcurl', 'bizeps langhantel'],
  'arms-skull-crusher': ['trizeps extension liegend', 'franzoesisches druecken'],
  'arms-wrist-curl': ['unterarmcurl', 'handgelenk curl'],
  'arms-preacher-curl': ['scottcurl', 'bizepsmaschine polster'],
  'arms-overhead-triceps': ['trizeps ueberkopf', 'ueberkopf extension'],
  'arms-reverse-curl': ['reverse curl', 'obergriff curl'],
  'arms-incline-curl': ['schraegbank curl', 'bizeps schraegbank'],
  'arms-reverse-grip-pushdown': ['untergriff pushdown', 'trizeps untergriff'],
  'arms-diamond-pushup': ['diamant liegestuetz', 'enger liegestuetz'],
  'arms-chin-up': ['chin up', 'untergriff klimmzug'],
  'legs-press': ['beinpresse'],
  'legs-lunge': ['ausfallschritte', 'lunge'],
  'legs-curl': ['beinbeuger'],
  'legs-calf-raise': ['wadenheben'],
  'legs-hip-thrust': ['hueftstoss', 'glute bridge langhantel'],
  'legs-adductor-machine': ['adduktoren', 'innenseite oberschenkel'],
  'legs-bulgarian-split-squat': ['bulgarian split squat', 'bulgarische kniebeuge'],
  'legs-rdl': ['rumaenisches kreuzheben', 'romanian deadlift'],
  'legs-tibialis-raise': ['schienbeinheben', 'tibialis'],
  'legs-glute-bridge': ['glute bridge', 'bridges'],
  'legs-pistol-squat': ['einbeinige kniebeuge'],
  'legs-bodyweight-squat': ['koerpergewicht kniebeuge', 'air squat'],
  'core-cable-crunch': ['kabel crunch', 'bauch kabel'],
  'core-leg-raise': ['beinheben', 'haengendes beinheben'],
  'core-machine-crunch': ['crunch maschine', 'bauchmaschine'],
  'core-russian-twist': ['russian twist', 'rotation bauch'],
  'core-side-plank': ['seitlicher plank', 'seitenplanke'],
  'core-wood-chop': ['wood chop', 'holzfaeller kabel'],
  'core-plank': ['unterarmstuetz', 'unterarm plank', 'planke'],
  'core-mountain-climbers': ['mountain climber', 'bergsteiger'],
  'core-bicycle-crunch': ['fahrrad crunch', 'bicycle crunch'],
  'neck-flexion': ['nacken beugen', 'nacken flexion'],
  'neck-extension': ['nacken strecken', 'nacken extension'],
  'chest-incline-barbell': ['schraegbank langhantel', 'schraegbankdruecken langhantel'],
  'chest-decline-pushup': ['decline liegestuetz', 'liegestuetz mit erhoehten fuessen'],
  'back-single-arm-lat-pulldown': ['einarmiger latzug'],
  'back-back-extension': ['hyperextension', 'rueckenstrecker'],
  'back-barbell-shrug': ['langhantel shrug'],
  'back-tbar-row': ['t-bar rudern', 't bar row'],
  'shoulder-cable-lateral-raise': ['kabel seitheben'],
  'shoulder-machine-rear-delt': ['rear delt machine', 'hintere schulter maschine'],
  'shoulder-machine-lateral-raise': ['seitheben maschine'],
  'arms-bayesian-curl': ['bayesian curl', 'kabel curl gedehnt'],
  'arms-concentration-curl': ['konzentrationscurl'],
  'arms-cross-body-hammer': ['cross body hammer curl'],
  'arms-rope-hammer-curl': ['seil hammer curl'],
  'arms-cable-overhead-triceps': ['kabel ueberkopf trizeps', 'trizeps extension kabel'],
  'arms-single-arm-reverse-pushdown': ['einarmiger untergriff pushdown'],
  'legs-seated-calf-raise': ['sitzendes wadenheben'],
  'legs-standing-calf-raise': ['stehendes wadenheben'],
  'legs-nordic-curl': ['nordic hamstring curl'],
  'legs-cable-kickback': ['glute kickback kabel'],
  'legs-cossack-squat': ['cossack squat', 'seitliche kniebeuge'],
  'legs-cable-adduction': ['adduktion kabel'],
  'legs-banded-tibialis-raise': ['tibialis band'],
  'core-ab-wheel': ['ab wheel', 'rollout'],
  'core-pallof-press': ['pallof press', 'antirotation'],
  'neck-lateral-flexion': ['seitlicher nacken', 'nacken seitbeuge'],
  'arms-farmers-carry': ['farmer carry', 'farmers walk', 'griffkraft tragen'],
  'arms-bench-dips': ['bench dips', 'bank dips'],
  'back-cable-shrug': ['kabel shrug'],
  'legs-toe-raise-walk': ['heel walk', 'fersengang']
};

const TRACKING_MODE_MAP = {
  'core-plank': 'time',
  'core-side-plank': 'time',
  'arms-farmers-carry': 'time',
  'legs-toe-raise-walk': 'time',
};

const normalizeText = (value = '') => value
  .toLowerCase()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, ' ')
  .trim();

const unique = (items = []) => Array.from(new Set(items.filter(Boolean)));

const looksEnglish = (value = '') => ENGLISH_NAME_HINT.test(value);

const looksGerman = (value = '') => GERMAN_NAME_HINT.test(value);

const pickSecondaryName = (exercise) => {
  const aliases = getExerciseAliases(exercise);
  if (aliases.length === 0) return null;

  if (looksEnglish(exercise.name)) {
    return aliases.find((alias) => looksGerman(alias) && normalizeText(alias) !== normalizeText(exercise.name)) || null;
  }

  if (looksGerman(exercise.name)) {
    return aliases.find((alias) => looksEnglish(alias) && normalizeText(alias) !== normalizeText(exercise.name)) || null;
  }

  return aliases.find((alias) => normalizeText(alias) !== normalizeText(exercise.name)) || null;
};

export const getExerciseTrackingMode = (exercise) => {
  if (!exercise) return 'reps';
  return exercise.trackingMode || TRACKING_MODE_MAP[exercise.id] || 'reps';
};

export const getExerciseTrackingLabel = (exercise) => (
  getExerciseTrackingMode(exercise) === 'time' ? 'Sekunden' : 'Wiederholungen'
);

export const getExerciseTrackingShortLabel = (exercise) => (
  getExerciseTrackingMode(exercise) === 'time' ? 'sek' : 'reps'
);

export const getExerciseAliases = (exercise) => unique([
  ...(exercise.aliases || []),
  ...(SEARCH_ALIAS_MAP[exercise.id] || []),
  ...(mediaQueries[exercise.id] || []),
]);

export const enrichExercise = (exercise) => {
  const aliases = getExerciseAliases(exercise);
  return {
    ...exercise,
    aliases,
    trackingMode: getExerciseTrackingMode(exercise),
    isBodyweight: exercise.equipment === 'bodyweight' || exercise.isBodyweight === true,
  };
};

export const getExerciseDisplayMeta = (exercise) => {
  if (!exercise) return { title: '', secondaryTitle: '' };
  return {
    title: exercise.name,
    secondaryTitle: pickSecondaryName(exercise) || '',
  };
};

export const buildExerciseCatalog = (customExercises = []) => {
  const merged = [...customExercises, ...EXERCISE_DB];
  const seen = new Set();

  return merged
    .filter(Boolean)
    .filter((exercise) => {
      if (seen.has(exercise.id)) return false;
      seen.add(exercise.id);
      return true;
    })
    .map(enrichExercise);
};

export const getExerciseSearchTerms = (exercise) => unique([
  exercise.name,
  exercise.muscle,
  SUBMUSCLE_ID_TO_LABEL[exercise.subMuscleId],
  EQUIPMENT_LABELS[exercise.equipment],
  ...getExerciseAliases(exercise),
]);

export const matchesExerciseSearch = (exercise, query) => {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) return true;

  return getExerciseSearchTerms(exercise)
    .map((term) => normalizeText(term))
    .some((term) => term.includes(normalizedQuery));
};

export const filterExercisesByType = (items, typeFilter) => {
  if (!typeFilter || typeFilter === 'all') return items;
  return items.filter((exercise) => exercise.type === typeFilter);
};
