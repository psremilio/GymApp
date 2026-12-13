import { formatGermanText, formatMuscleLabel } from './displayLabels';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const getLocalDateKey = (timestamp = Date.now()) => {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getLocalDayIndex = (timestamp = Date.now()) => {
  const date = new Date(timestamp);
  return Math.floor(new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() / MS_PER_DAY);
};

const getValidSets = (logs = {}) => (
  Object.values(logs || {})
    .flat()
    .filter((set) => {
      const reps = Number.parseInt(set?.reps, 10);
      return Number.isFinite(reps) && reps > 0;
    })
);

const formatCompactNumber = (value = 0) => {
  const numeric = Math.round(Number(value) || 0);
  if (numeric >= 1000) return `${Math.round(numeric / 100) / 10}k`;
  return String(numeric);
};

const formatList = (items = [], limit = 2) => {
  const visibleItems = items.filter(Boolean).slice(0, limit);
  if (visibleItems.length === 0) return '';
  if (visibleItems.length === 1) return formatGermanText(visibleItems[0]);
  return `${visibleItems.slice(0, -1).map(formatGermanText).join(', ')} und ${formatGermanText(visibleItems[visibleItems.length - 1])}`;
};

const getSessionTimestamp = (session) => session?.endTime || session?.finishedAt || session?.timestamp;

const getSortedTrainingDayIndexes = (history = []) => (
  Array.from(new Set(
    (history || [])
      .map(getSessionTimestamp)
      .filter(Boolean)
      .map(getLocalDayIndex)
  )).sort((a, b) => a - b)
);

const getLocalStartOfDay = (timestamp = Date.now()) => {
  const date = new Date(timestamp);
  date.setHours(0, 0, 0, 0);
  return date;
};

const formatTimelineWeekday = (date) => (
  date.toLocaleDateString('de-DE', { weekday: 'short' }).replace('.', '')
);

const buildScoreGuidance = ({
  score,
  missedRows = [],
  partialRows = [],
  dominantShare = 0,
  topTarget = null,
  loggedSetCount = 0,
  completionRatio = 0,
}) => {
  if (score >= 86) {
    return {
      title: 'Score-Einordnung',
      text: 'Sehr stark: nicht blind mehr Volumen addieren. Hauptübung bestätigen oder klein steigern, dann sauber regenerieren.',
      tone: 'positive',
    };
  }

  if (missedRows.length > 0 || partialRows.length > 0 || completionRatio < 0.75) {
    return {
      title: 'Score-Einordnung',
      text: 'Der Score zeigt vor allem noch fehlende Planpunkte. Beim nächsten Mal den Plan kleiner halten oder die erste fehlende Übung zuerst komplett erfassen.',
      tone: 'warning',
    };
  }

  if (dominantShare >= 0.68 && topTarget) {
    return {
      title: 'Score-Einordnung',
      text: `Starker ${formatMuscleLabel(topTarget.muscle || topTarget.label)}-Fokus. Für die nächste Einheit Gegenspieler oder frischeren Bereich wählen, statt denselben Reiz zu stapeln.`,
      tone: 'warning',
    };
  }

  if (loggedSetCount < 4) {
    return {
      title: 'Score-Einordnung',
      text: 'Solider Einstieg. Der nächste Fortschritt kommt eher durch mehr gültige Sätze als durch neue Übungen.',
      tone: 'neutral',
    };
  }

  return {
    title: 'Score-Einordnung',
    text: 'Gute Trainingsbasis. Eine gezielte kleine Steigerung reicht; der Score ist Steuerung, kein Druck.',
    tone: 'positive',
  };
};

const calculateBestRun = (dayIndexes = []) => {
  let bestStreak = 0;
  let activeRun = 0;
  let previousDay = null;

  dayIndexes.forEach((dayIndex) => {
    activeRun = previousDay !== null && dayIndex === previousDay + 1 ? activeRun + 1 : 1;
    bestStreak = Math.max(bestStreak, activeRun);
    previousDay = dayIndex;
  });

  return bestStreak;
};

const STREAK_MILESTONE_TARGETS = [3, 7, 14, 30];

const formatTrainingMilestoneName = (target = 3) => `${target}er-Serie`;

export const buildTrainingStreakMilestone = (currentStreak = 0) => {
  const current = Math.max(0, Number.parseInt(currentStreak, 10) || 0);
  const target = STREAK_MILESTONE_TARGETS.find((item) => current < item)
    || STREAK_MILESTONE_TARGETS[STREAK_MILESTONE_TARGETS.length - 1];
  const remaining = Math.max(0, target - current);
  const label = formatTrainingMilestoneName(target);
  const progress = target > 0 ? Math.min(1, current / target) : 0;

  if (current === 0) {
    return {
      target,
      remaining,
      progress,
      label,
      title: 'Erste Serienmarke',
      body: `Noch ${remaining} Trainingstage in Folge bis zur ${label}.`,
      icon: 'flag',
      tone: 'neutral',
    };
  }

  if (remaining === 0) {
    return {
      target,
      remaining,
      progress: 1,
      label,
      title: `${label} gehalten`,
      body: 'Die höchste aktuelle Serienmarke steht. Jetzt stabil halten und sauber weitertrainieren.',
      icon: 'award',
      tone: 'positive',
    };
  }

  return {
    target,
    remaining,
    progress,
    label,
    title: remaining === 1 ? 'Noch 1 Trainingstag' : `Noch ${remaining} Trainingstage`,
    body: `Bis zur ${label}. Heute sauber trainieren, morgen weiterziehen.`,
    icon: 'target',
    tone: remaining === 1 ? 'warning' : 'neutral',
  };
};

export const buildTrainingActivityTimeline = (history = [], referenceTime = Date.now(), dayCount = 14) => {
  const requestedDayCount = Number.parseInt(dayCount, 10);
  const safeDayCount = Math.max(7, Math.min(31, Number.isFinite(requestedDayCount) ? requestedDayCount : 14));
  const currentDayStart = getLocalStartOfDay(referenceTime);
  const sessionCountByDay = new Map();

  (history || []).forEach((session) => {
    const timestamp = getSessionTimestamp(session);
    if (!timestamp) return;

    const dayIndex = getLocalDayIndex(timestamp);
    sessionCountByDay.set(dayIndex, (sessionCountByDay.get(dayIndex) || 0) + 1);
  });

  return Array.from({ length: safeDayCount }, (_, index) => {
    const daysAgo = safeDayCount - 1 - index;
    const date = new Date(currentDayStart);
    date.setDate(currentDayStart.getDate() - daysAgo);
    const timestamp = date.getTime();
    const dayIndex = getLocalDayIndex(timestamp);
    const sessions = sessionCountByDay.get(dayIndex) || 0;
    const weekday = formatTimelineWeekday(date);

    return {
      dateKey: getLocalDateKey(timestamp),
      dayIndex,
      label: daysAgo === 0 ? 'Heute' : weekday,
      weekday,
      dayOfMonth: String(date.getDate()).padStart(2, '0'),
      sessions,
      trained: sessions > 0,
      isToday: daysAgo === 0,
    };
  });
};

const buildTrainingStreakNextStep = ({ currentStreak, daysSinceLastTraining, lastTrainingDay }) => {
  if (lastTrainingDay === null) {
    return {
      title: 'Erste Serie starten',
      body: 'Ein Training abschließen, dann zählt die App deinen Rhythmus.',
      icon: 'flag',
      tone: 'neutral',
    };
  }

  if (daysSinceLastTraining === 0) {
    return currentStreak > 1
      ? {
          title: 'Heute erledigt',
          body: 'Die Serie ist für heute gesetzt. Morgen reicht eine weitere Einheit, um sie zu verlängern.',
          icon: 'check-circle',
          tone: 'positive',
        }
      : {
          title: 'Start gesetzt',
          body: 'Heute ist Tag 1. Morgen entscheidet, ob daraus eine Serie wird.',
          icon: 'zap',
          tone: 'positive',
        };
  }

  if (daysSinceLastTraining === 1) {
    return {
      title: 'Heute verlängern',
      body: 'Gestern trainiert. Eine Einheit heute hält die Serie am Laufen.',
      icon: 'zap',
      tone: 'warning',
    };
  }

  return {
    title: 'Serie neu starten',
    body: `Letzte Einheit vor ${daysSinceLastTraining} Tagen. Ein Training heute setzt wieder Tag 1.`,
    icon: 'refresh-cw',
    tone: 'warning',
  };
};

export const buildTrainingStreakStats = (history = [], referenceTime = Date.now()) => {
  const dayIndexes = getSortedTrainingDayIndexes(history);
  const daySet = new Set(dayIndexes);
  const currentDay = getLocalDayIndex(referenceTime);
  const lastTrainingTimestamp = (history || [])
    .map(getSessionTimestamp)
    .filter(Boolean)
    .sort((a, b) => b - a)[0] || null;
  const lastTrainingDay = dayIndexes.length > 0 ? dayIndexes[dayIndexes.length - 1] : null;
  const daysSinceLastTraining = lastTrainingDay === null ? null : Math.max(0, currentDay - lastTrainingDay);

  let currentStreak = 0;
  if (lastTrainingDay !== null && daysSinceLastTraining <= 1) {
    let cursor = lastTrainingDay;
    while (daySet.has(cursor)) {
      currentStreak += 1;
      cursor -= 1;
    }
  }

  const sessionsLast7Days = (history || []).filter((session) => {
    const timestamp = getSessionTimestamp(session);
    if (!timestamp) return false;
    const dayIndex = getLocalDayIndex(timestamp);
    return dayIndex >= currentDay - 6 && dayIndex <= currentDay;
  }).length;

  const statusText = currentStreak > 1
    ? `${currentStreak} Tage in Folge`
    : currentStreak === 1
      ? 'Serie gestartet'
      : lastTrainingDay === null
        ? 'Noch keine Serie'
        : 'Serie pausiert';

  const helperText = currentStreak > 1
    ? 'Starke Routine: mehrere Trainingstage direkt hintereinander.'
    : currentStreak === 1
      ? (daysSinceLastTraining === 0 ? 'Heute ist die erste Einheit der Serie gesetzt.' : 'Gestern trainiert: heute kannst du die Serie verlängern.')
      : lastTrainingDay === null
        ? 'Beende eine Einheit, dann baut sich hier deine Trainingsserie auf.'
        : `Letzte Einheit vor ${daysSinceLastTraining} Tagen. Eine neue Einheit startet die Serie wieder.`;

  const nextStep = buildTrainingStreakNextStep({ currentStreak, daysSinceLastTraining, lastTrainingDay });
  const milestone = buildTrainingStreakMilestone(currentStreak);

  return {
    current: currentStreak,
    best: calculateBestRun(dayIndexes),
    sessionsLast7Days,
    lastTrainingTimestamp,
    lastTrainingDateKey: lastTrainingTimestamp ? getLocalDateKey(lastTrainingTimestamp) : null,
    daysSinceLastTraining,
    statusText,
    helperText,
    nextStep,
    milestone,
  };
};

export const calculateWorkoutStreak = (history = [], finishedAt = Date.now()) => {
  const streakStats = buildTrainingStreakStats([...(history || []), { endTime: finishedAt }], finishedAt);

  return {
    current: streakStats.current,
    best: streakStats.best,
    sessionsLast7Days: streakStats.sessionsLast7Days,
    dateKey: getLocalDateKey(finishedAt),
    milestone: streakStats.milestone,
  };
};

const buildWorkoutAnalysis = ({
  validSets,
  totalReps,
  totalVolume,
  exerciseCount,
  workoutReport,
  planComparison,
  streak,
  prBroken,
}) => {
  const topTarget = workoutReport?.topTargets?.[0] || null;
  const secondTarget = workoutReport?.topTargets?.[1] || null;
  const completionRatio = planComparison?.completionRatio || 0;
  const missedRows = (planComparison?.rows || []).filter((row) => row.status === 'missed');
  const partialRows = (planComparison?.rows || []).filter((row) => row.status === 'partial');
  const extraRows = (planComparison?.rows || []).filter((row) => row.status === 'extra');
  const plannedSets = planComparison?.plannedSets || 0;
  const loggedSetCount = validSets.length;
  const dominantShare = topTarget?.shareOfWorkout || 0;
  const planCompletionPercent = Math.round(completionRatio * 100);

  const strengths = [
    prBroken ? {
      id: 'pr',
      title: 'Rekord gesetzt',
      text: 'Mindestens eine Bestleistung wurde verbessert. Das ist ein echter Fortschritt, nicht nur sauber gespeichert.',
      icon: 'award',
    } : null,
    planComparison && completionRatio >= 0.95 ? {
      id: 'plan-hit',
      title: 'Plan getroffen',
      text: `${planComparison.completedSets}/${planComparison.plannedSets} geplante Sätze wurden sauber abgeschlossen.`,
      icon: 'target',
    } : null,
    topTarget ? {
      id: 'main-stimulus',
      title: 'Klarer Trainingsreiz',
      text: `${formatGermanText(topTarget.label)} war der stärkste Bereich dieser Einheit.`,
      icon: 'activity',
    } : null,
    secondTarget && dominantShare <= 0.58 ? {
      id: 'balanced-load',
      title: 'Belastung nicht zu einseitig',
      text: `${formatGermanText(topTarget.label)} und ${formatGermanText(secondTarget.label)} haben beide nennenswert Arbeit bekommen.`,
      icon: 'shuffle',
    } : null,
    streak.sessionsLast7Days >= 2 ? {
      id: 'weekly-rhythm',
      title: 'Rhythmus bleibt sichtbar',
      text: `${streak.sessionsLast7Days} Einheiten in den letzten 7 Tagen geben der Woche Struktur.`,
      icon: 'calendar',
    } : null,
    extraRows.length > 0 ? {
      id: 'extra-work',
      title: 'Mehr gemacht als geplant',
      text: `${extraRows.reduce((sum, row) => sum + row.completedSets, 0)} zusätzliche Sätze wurden sinnvoll erfasst.`,
      icon: 'plus-circle',
    } : null,
  ].filter(Boolean).slice(0, 3);

  const deficits = [
    missedRows.length > 0 ? {
      id: 'missed-exercises',
      title: 'Offene Übungen',
      text: `${formatList(missedRows.map((row) => row.name))} blieb ohne gültigen Satz. Das ist der klarste Nachholpunkt.`,
      icon: 'alert-circle',
      priority: 3,
    } : null,
    partialRows.length > 0 ? {
      id: 'partial-volume',
      title: 'Satzvolumen nicht voll getroffen',
      text: `${formatList(partialRows.map((row) => row.name))} wurde begonnen, aber nicht vollständig abgeschlossen.`,
      icon: 'minus-circle',
      priority: 2,
    } : null,
    planComparison && completionRatio < 0.7 ? {
      id: 'low-plan-completion',
      title: 'Plan noch nicht rund',
      text: `Nur ${Math.round(completionRatio * 100)}% der geplanten Sätze zählen als erledigt. Beim nächsten Mal weniger Übungen oder konsequenter abschließen.`,
      icon: 'trending-down',
      priority: 2,
    } : null,
    dominantShare >= 0.68 && topTarget ? {
      id: 'one-sided-load',
      title: 'Sehr einseitiger Reiz',
      text: `${formatGermanText(topTarget.label)} hatte ${Math.round(dominantShare * 100)}% Anteil. Für Ausgleich beim nächsten Training Gegenspieler oder frische Bereiche priorisieren.`,
      icon: 'sliders',
      priority: 1,
    } : null,
    plannedSets > 0 && loggedSetCount < Math.max(3, Math.round(plannedSets * 0.45)) ? {
      id: 'low-session-load',
      title: 'Trainingsreiz eher klein',
      text: `${loggedSetCount} gültige Sätze sind gespeichert. Das reicht als Einstieg, ist aber noch kein voller Trainingsblock.`,
      icon: 'alert-triangle',
      priority: 1,
    } : null,
  ].filter(Boolean).sort((a, b) => b.priority - a.priority).slice(0, 3);

  if (strengths.length === 0) {
    strengths.push({
      id: 'logged-clean',
      title: 'Training sauber gespeichert',
      text: `${exerciseCount} Übungen, ${loggedSetCount} gültige Sätze und ${totalReps} Wiederholungen sind jetzt auswertbar.`,
      icon: 'check-circle',
    });
  }

  if (deficits.length === 0) {
    deficits.push({
      id: 'no-hard-deficit',
      title: 'Kein harter Bruch im Training',
      text: 'Plan, Reiz und gespeicherte Sätze sehen stimmig aus. Der nächste Schritt ist eher Progression als Reparatur.',
      icon: 'check',
      priority: 0,
    });
  }

  const nextAction = missedRows.length > 0
    ? {
      title: 'Nächster Schritt',
      text: `${formatGermanText(missedRows[0].name)} beim nächsten ähnlichen Training zuerst erledigen oder bewusst aus dem Plan nehmen.`,
      icon: 'corner-up-right',
    }
    : partialRows.length > 0
      ? {
        title: 'Nächster Schritt',
        text: `${formatGermanText(partialRows[0].name)} mit realistischem Satz-Ziel wiederholen, damit der Plan nicht nur angefangen wird.`,
        icon: 'corner-up-right',
      }
      : dominantShare >= 0.68 && topTarget
        ? {
          title: 'Nächster Schritt',
          text: `Nach dem starken ${formatMuscleLabel(topTarget.muscle || topTarget.label)}-Reiz beim nächsten Training einen frischeren Bereich wählen.`,
          icon: 'corner-up-right',
        }
        : {
          title: 'Nächster Schritt',
          text: totalVolume > 0
            ? 'Beim nächsten Durchlauf bei einer Hauptübung leicht steigern oder die gleiche Last sauber bestätigen.'
            : 'Beim nächsten Durchlauf dieselbe Vorlage nutzen und eine Übung mit klarer Wiederholungssteigerung angehen.',
          icon: 'corner-up-right',
        };

  const score = Math.max(42, Math.min(98, Math.round(
    54
    + (completionRatio * 24)
    + (prBroken ? 8 : 0)
    + (streak.sessionsLast7Days >= 2 ? 5 : 0)
    + (loggedSetCount >= 6 ? 5 : 0)
    - (missedRows.length * 7)
    - (partialRows.length * 3)
    - (dominantShare >= 0.72 ? 6 : 0)
  )));

  const status = score >= 86
    ? 'Starkes Training'
    : score >= 72
      ? 'Gutes Training'
      : score >= 60
        ? 'Solide Einheit'
        : 'Ausbaufähige Einheit';

  const scoreFactors = [
    {
      id: 'plan-completion',
      label: 'Plan',
      value: planComparison ? `${planCompletionPercent}%` : 'ohne Plan',
      tone: completionRatio >= 0.9 ? 'positive' : completionRatio >= 0.6 ? 'neutral' : 'warning',
    },
    {
      id: 'valid-sets',
      label: 'Sätze',
      value: plannedSets > 0 ? `${loggedSetCount}/${plannedSets}` : String(loggedSetCount),
      tone: loggedSetCount >= 6 ? 'positive' : loggedSetCount >= 3 ? 'neutral' : 'warning',
    },
    prBroken ? {
      id: 'pr-bonus',
      label: 'Bestleistung',
      value: '+8',
      tone: 'positive',
    } : null,
    streak.sessionsLast7Days >= 2 ? {
      id: 'weekly-rhythm',
      label: 'Woche',
      value: `${streak.sessionsLast7Days}x`,
      tone: 'positive',
    } : null,
    missedRows.length + partialRows.length > 0 ? {
      id: 'open-work',
      label: 'Offen',
      value: `${missedRows.length + partialRows.length}`,
      tone: 'warning',
    } : null,
    topTarget ? {
      id: 'load-balance',
      label: 'Balance',
      value: dominantShare >= 0.68 ? 'einseitig' : 'ok',
      tone: dominantShare >= 0.68 ? 'warning' : 'positive',
    } : null,
  ].filter(Boolean).slice(0, 4);

  const scoreNote = 'Score aus Planerfüllung, gültigen Sätzen, Bestleistungen, Wochenrhythmus und Belastungsbalance.';
  const scoreGuidance = buildScoreGuidance({
    score,
    missedRows,
    partialRows,
    dominantShare,
    topTarget,
    loggedSetCount,
    completionRatio,
  });

  return {
    score,
    status,
    strengths,
    deficits,
    nextAction,
    scoreFactors,
    scoreNote,
    scoreGuidance,
  };
};

export const buildWorkoutFinishSummary = ({
  workout,
  workoutLogs,
  workoutReport,
  planComparison,
  history,
  finishedAt,
  duration,
  prBroken,
}) => {
  const validSets = getValidSets(workoutLogs);
  const totalReps = validSets.reduce((sum, set) => sum + (Number.parseInt(set?.reps, 10) || 0), 0);
  const totalVolume = validSets.reduce((sum, set) => {
    const weight = Number.parseFloat(String(set?.weight ?? '').replace(',', '.'));
    const reps = Number.parseInt(set?.reps, 10) || 0;
    return Number.isFinite(weight) && weight > 0 ? sum + (weight * reps) : sum;
  }, 0);
  const exerciseCount = workoutReport?.exerciseReports?.length || Object.keys(workoutLogs || {}).length;
  const completionRatio = planComparison?.completionRatio || 0;
  const topTarget = workoutReport?.topTargets?.[0] || null;
  const streak = calculateWorkoutStreak(history, finishedAt);
  const durationMins = Math.max(1, Math.round((duration || 0) / 60));
  const analysis = buildWorkoutAnalysis({
    validSets,
    totalReps,
    totalVolume,
    exerciseCount,
    workoutReport,
    planComparison,
    streak,
    prBroken,
  });

  const headline = prBroken
    ? 'Neuer Rekord im Training'
    : streak.current > 1
      ? `${streak.current} Tage Trainingsserie`
      : completionRatio >= 1
        ? 'Plan sauber getroffen'
        : 'Training gespeichert';

  const subtitle = topTarget
    ? `${formatGermanText(topTarget.label)} war heute dein stärkster Reiz.`
    : `${exerciseCount} Übungen in ${durationMins} Minuten.`;

  const highlights = [
    {
      id: 'sets',
      label: 'Sätze',
      value: String(validSets.length),
      detail: `${exerciseCount} ${exerciseCount === 1 ? 'Übung' : 'Übungen'}`,
      icon: 'check-circle',
    },
    {
      id: 'volume',
      label: totalVolume > 0 ? 'Volumen' : 'Wdh.',
      value: totalVolume > 0 ? formatCompactNumber(totalVolume) : String(totalReps),
      detail: totalVolume > 0 ? 'kg bewegt' : 'Wiederholungen',
      icon: 'bar-chart-2',
    },
    {
      id: 'streak',
      label: 'Serie',
      value: `${streak.current}`,
      detail: streak.current === 1 ? 'Trainingstag' : 'Tage am Stück',
      icon: 'zap',
    },
  ];

  if (planComparison) {
    highlights.push({
      id: 'plan',
      label: 'Plan',
      value: `${Math.round(completionRatio * 100)}%`,
      detail: `${planComparison.completedSets}/${planComparison.plannedSets} Sätze`,
      icon: 'target',
    });
  }

  const wins = [
    prBroken ? 'Mindestens eine neue Bestleistung wurde erkannt.' : null,
    topTarget ? `${topTarget.label}: ${Math.round(topTarget.shareOfWorkout * 100)}% Anteil an der Einheit.` : null,
    streak.sessionsLast7Days > 1 ? `${streak.sessionsLast7Days} Einheiten in den letzten 7 Tagen.` : null,
    totalVolume > 0 ? `${formatCompactNumber(totalVolume)} kg Trainingsvolumen erfasst.` : `${totalReps} Wiederholungen sauber erfasst.`,
  ].filter(Boolean).slice(0, 4);

  return {
    workoutName: workout?.name || 'Training',
    headline,
    subtitle,
    finishedAt,
    duration,
    durationMins,
    exerciseCount,
    setCount: validSets.length,
    totalReps,
    totalVolume: Math.round(totalVolume),
    prBroken: Boolean(prBroken),
    topTarget,
    streak,
    analysis,
    highlights,
    wins,
  };
};

// Macht aus einem gespeicherten Verlaufseintrag ein Report-Objekt fuer WorkoutReportModal.
export const buildHistoryWorkoutReport = (workout = {}) => {
  if (!workout.report?.totalLoad) return null;
  return {
    ...workout.report,
    workoutName: workout.name || workout.report.workoutName || 'Training',
    duration: workout.duration || workout.report.duration || 0,
    finishedAt: workout.endTime || workout.report.finishedAt,
    exerciseIds: workout.report.exerciseIds || (workout.exercises || []).map((exercise) => exercise.id).filter(Boolean),
    focus: workout.focus || workout.report.focus,
    equipmentFilter: workout.equipmentFilter || workout.report.equipmentFilter || [],
  };
};
