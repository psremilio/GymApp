import { buildSuggestedPlan } from './plannerEngine';
import { getRecoveryLoadState } from './recoveryAdvisor';
import { formatMuscleLabel } from './displayLabels';
import { EQUIPMENT_TYPES } from './database';

// Erklaerbarer Tagesvorschlag: Was ist heute sinnvoll – und warum?
// Grundlage: Verlauf (wann welcher Bereich zuletzt trainiert wurde), Regeneration (muscleIntensity),
// Wochenrhythmus aus dem Profil und das Equipment. Reine Funktion, damit sie testbar bleibt.

const DAY_MS = 86_400_000;

// Sinnvolle Paarungen fuer eine einfache Einheit (interne Muskel-Schluessel bleiben unveraendert).
export const DAILY_FOCUS_PAIRS = [
  { id: 'push-pull', muscles: ['Brust', 'Ruecken'] },
  { id: 'legs-core', muscles: ['Beine', 'Core'] },
  { id: 'shoulders-arms', muscles: ['Schulter', 'Arme'] },
];

const clamp01 = (value) => {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? Math.max(0, Math.min(1, parsed)) : 0;
};

const startOfDay = (time) => {
  const date = new Date(time);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
};

const sessionTime = (session) => session?.endTime || session?.finishedAt || session?.startTime || 0;

const hasLoggedSets = (sets) => Array.isArray(sets) && sets.some((set) => (
  Number.parseFloat(set?.reps) > 0 || Number.parseFloat(set?.duration) > 0 || Number.parseFloat(set?.seconds) > 0
));

export const getLastTrainedByMuscle = (history = []) => {
  const lastTrained = {};
  history.forEach((session) => {
    const time = sessionTime(session);
    if (!time) return;
    (session.exercises || []).forEach((exercise) => {
      if (!exercise?.muscle) return;
      const logged = session.logs ? hasLoggedSets(session.logs[exercise.name]) : true;
      if (!logged) return;
      if (!lastTrained[exercise.muscle] || lastTrained[exercise.muscle] < time) lastTrained[exercise.muscle] = time;
    });
  });
  return lastTrained;
};

const daysBetween = (earlier, later) => Math.max(0, Math.round((startOfDay(later) - startOfDay(earlier)) / DAY_MS));

const formatDaysAgo = (days) => {
  if (days === null) return 'noch nie';
  if (days === 0) return 'heute';
  if (days === 1) return 'gestern';
  return `vor ${days} Tagen`;
};

const joinLabels = (labels) => (labels.length <= 1 ? labels.join('') : `${labels.slice(0, -1).join(', ')} und ${labels[labels.length - 1]}`);

const scoreMuscle = ({ days, intensity }) => {
  // Frische (0..1) aus Tagen seit dem letzten Training minus aktueller Belastung.
  const recency = days === null ? 1 : Math.min(days, 7) / 7;
  return recency - intensity;
};

export const buildDailyTrainingSuggestion = ({
  history = [],
  muscleIntensity = {},
  user = {},
  exercises = [],
  now = Date.now(),
} = {}) => {
  const targetDays = Math.max(2, Math.min(6, Number.parseInt(user?.trainingDaysPerWeek, 10) || 4));
  const lastTrained = getLastTrainedByMuscle(history);
  const sessionsLast7 = history.filter((session) => {
    const time = sessionTime(session);
    return time && now - time < 7 * DAY_MS;
  }).length;
  const lastSessionTime = history.reduce((latest, session) => Math.max(latest, sessionTime(session)), 0);
  const trainedToday = lastSessionTime > 0 && daysBetween(lastSessionTime, now) === 0;

  const muscleState = (muscle) => {
    const days = lastTrained[muscle] ? daysBetween(lastTrained[muscle], now) : null;
    const intensity = clamp01(muscleIntensity[muscle]);
    return { muscle, days, intensity, load: getRecoveryLoadState(intensity) };
  };

  const pairs = DAILY_FOCUS_PAIRS.map((pair) => {
    const states = pair.muscles.map(muscleState);
    const score = states.reduce((sum, state) => sum + scoreMuscle(state), 0) / states.length;
    return { ...pair, states, score };
  }).sort((a, b) => b.score - a.score);
  const best = pairs[0];
  const mostLoaded = pairs
    .flatMap((pair) => pair.states)
    .filter((state) => state.load.id !== 'fresh')
    .sort((a, b) => b.intensity - a.intensity)[0];

  const rhythmReason = `${Math.min(sessionsLast7, 7)} von ${targetDays} Einheiten in den letzten 7 Tagen.`;
  const allHighlyLoaded = pairs.every((pair) => pair.states.every((state) => state.load.id === 'high'));

  let mode = 'train';
  if (trainedToday) mode = 'done';
  else if (sessionsLast7 >= targetDays || allHighlyLoaded) mode = 'rest';

  const focusLabel = joinLabels(best.muscles.map(formatMuscleLabel));
  const reasons = [];

  if (mode === 'train') {
    best.states.forEach((state) => {
      reasons.push(state.days === null
        ? `${formatMuscleLabel(state.muscle)}: noch nicht trainiert.`
        : `${formatMuscleLabel(state.muscle)}: zuletzt ${formatDaysAgo(state.days)}, ${state.load.label}.`);
    });
    if (mostLoaded && !best.muscles.includes(mostLoaded.muscle)) {
      reasons.push(`${formatMuscleLabel(mostLoaded.muscle)} bekommt Pause (${mostLoaded.load.label}, ${formatDaysAgo(mostLoaded.days)}).`);
    }
    reasons.push(rhythmReason);
  } else if (mode === 'done') {
    reasons.push('Du hast heute schon trainiert.');
    reasons.push('Regeneration ist Teil des Fortschritts – morgen sind andere Bereiche dran.');
    reasons.push(rhythmReason);
  } else {
    reasons.push(sessionsLast7 >= targetDays
      ? `Wochenziel erreicht: ${rhythmReason}`
      : 'Alle großen Bereiche sind noch stark belastet.');
    reasons.push('Ein Ruhetag oder lockeres Cardio hilft der Regeneration.');
  }

  // Trainingsvorschlag fuer den gewaehlten Fokus, wenn moeglich mit dem Profil-Equipment.
  const profileEquipment = Array.isArray(user?.equipment) ? user.equipment.filter(Boolean) : [];
  const focusPool = exercises.filter((exercise) => best.muscles.includes(exercise.muscle));
  const equipmentPool = profileEquipment.length
    ? focusPool.filter((exercise) => profileEquipment.includes(exercise.equipment))
    : focusPool;
  const usesProfileEquipment = profileEquipment.length > 0 && equipmentPool.length >= 4;
  const pool = usesProfileEquipment ? equipmentPool : focusPool;
  const plan = buildSuggestedPlan(pool, { muscles: best.muscles, subMuscles: [] }, muscleIntensity, {
    trainingExperience: user?.trainingExperience,
    limit: 5,
  });

  if (mode === 'train' && usesProfileEquipment) {
    const labels = profileEquipment
      .map((id) => EQUIPMENT_TYPES.find((entry) => entry.id === id)?.label || id)
      .slice(0, 3);
    reasons.push(`Nur Übungen mit deinem Equipment: ${labels.join(', ')}.`);
  }

  const titles = {
    train: `Heute sinnvoll: ${focusLabel}`,
    done: 'Heute erledigt – gut gemacht',
    rest: 'Heute eher Pause',
  };

  return {
    mode,
    title: titles[mode],
    focusMuscles: best.muscles,
    focusLabel,
    reasons,
    plan,
    workout: plan.length ? {
      name: `Tagesvorschlag: ${focusLabel}`,
      exercises: plan,
      focus: { muscles: best.muscles, subMuscles: [] },
      equipmentFilter: usesProfileEquipment ? profileEquipment : [],
    } : null,
    sessionsLast7,
    targetDays,
  };
};
