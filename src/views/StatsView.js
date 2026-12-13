import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { COLORS, DESIGN } from '../logic/theme';
import { mergeWorkoutReports } from '../logic/workoutHeatmap';
import { buildHistoryWorkoutReport, buildTrainingActivityTimeline, buildTrainingStreakMilestone, buildTrainingStreakStats } from '../logic/workoutSummary';
import { SUBMUSCLE_ID_TO_LABEL, SUBMUSCLE_TO_PARENT } from '../logic/muscleMap';
import { formatGermanText, formatMuscleLabel } from '../logic/displayLabels';
import { getWorkoutSessionIdentity } from '../logic/reducer';
import BodyModel from '../components/BodyModel';
import Card from '../components/Card';
import Button from '../components/Button';
import { CountUpText, FadeSlideIn, GrowBarFill } from '../components/motion';
import ExerciseProgressChart from '../components/ExerciseProgressChart';
import { buildExerciseProgress, listReadyToIncrease, listTrackedExercises } from '../logic/exerciseProgress';

const PERIODS = [
  { id: 'day', label: 'Tag', days: 1 },
  { id: 'week', label: 'Woche', days: 7 },
  { id: 'month', label: 'Monat', days: 30 },
  { id: 'year', label: 'Jahr', days: 365 },
  { id: 'all', label: 'Alles', days: null },
];

const STREAK_NEXT_STEP_COLORS = {
  positive: COLORS.success,
  warning: COLORS.warning,
  neutral: COLORS.secondary,
};

const formatDuration = (seconds = 0) => {
  const minutes = Math.max(0, Math.round(seconds / 60));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
};

const formatDate = (timestamp) => (
  timestamp ? new Date(timestamp).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) : 'Noch offen'
);

const formatHistoryDate = (timestamp) => (
  timestamp
    ? new Date(timestamp).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })
    : 'Datum unbekannt'
);

const formatActiveTimelineDays = (count) => (
  count === 1 ? '1 aktiver Tag' : `${count} aktive Tage`
);

const formatWeeklyTrainingAverage = (activeDays = 0, weeks = 4) => {
  const average = activeDays / Math.max(weeks, 1);
  return `${average.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} pro Woche`;
};

const formatTrainingDayCount = (count = 0) => (
  count === 1 ? '1 Trainingstag' : `${count} Trainingstage`
);

const formatDelta = (value = 0) => {
  if (value > 0) return `+${value}`;
  return `${value}`;
};

const formatMonthTimelineDayLabel = (day = {}) => {
  const dayLabel = day.isToday ? 'Heute' : `${day.weekday} ${day.dayOfMonth}.`;
  const unit = day.sessions === 1 ? 'Einheit' : 'Einheiten';
  const status = day.trained ? 'Training gespeichert' : 'kein Training';
  return `28-Tage-Verlauf ${dayLabel}: ${day.sessions} ${unit}, ${status}.`;
};

const countLoggedSets = (logs = {}) => (
  Object.values(logs).reduce((sum, sets = []) => (
    sum + sets.filter((set) => Number.parseInt(set?.reps, 10) > 0).length
  ), 0)
);

const buildTopTargets = (subMuscleLoad = {}) => {
  const total = Object.values(subMuscleLoad).reduce((sum, value) => sum + value, 0);
  if (total <= 0) return [];

  return Object.entries(subMuscleLoad)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([subMuscleId, load]) => ({
      subMuscleId,
      label: formatGermanText(SUBMUSCLE_ID_TO_LABEL[subMuscleId] || subMuscleId),
      muscle: formatMuscleLabel(SUBMUSCLE_TO_PARENT[subMuscleId] || 'Muskel'),
      load,
      share: load / total,
    }));
};

const StatsView = ({
  prs = {},
  history = [],
  onOpenPlanner,
  onDeleteWorkout,
  onRestoreWorkout,
  onOpenWorkoutReport,
  trainingDaysPerWeek = 4,
}) => {
  const [selectedPeriod, setSelectedPeriod] = useState('week');
  const [selectedEx, setSelectedEx] = useState(null);
  const [showAllPrs, setShowAllPrs] = useState(false);
  const [loadExpanded, setLoadExpanded] = useState(false);
  const [showAllHistory, setShowAllHistory] = useState(false);
  const [pendingDeleteIdentity, setPendingDeleteIdentity] = useState(null);
  const [undoItem, setUndoItem] = useState(null);
  const [progressExercise, setProgressExercise] = useState(null);
  const trackedExercises = useMemo(() => listTrackedExercises(history, 6), [history]);
  const trackedProgress = useMemo(
    () => trackedExercises.map((entry) => buildExerciseProgress(entry.name, history)),
    [history, trackedExercises]
  );
  const readyProgress = useMemo(() => listReadyToIncrease(trackedProgress), [trackedProgress]);
  const hasTrainingHistory = history.length > 0;

  const recentHistory = useMemo(() => (
    [...history].sort((a, b) => (
      (b.endTime || b.finishedAt || b.report?.finishedAt || 0)
      - (a.endTime || a.finishedAt || a.report?.finishedAt || 0)
    ))
  ), [history]);
  const visibleHistory = showAllHistory ? recentHistory : recentHistory.slice(0, 5);
  const hiddenHistoryCount = Math.max(0, recentHistory.length - visibleHistory.length);

  const confirmHistoryDelete = (session) => {
    const sessionIdentity = getWorkoutSessionIdentity(session);
    onDeleteWorkout?.(sessionIdentity);
    setPendingDeleteIdentity(null);
    setUndoItem({
      sessionIdentity,
      name: formatGermanText(session.name || 'Training'),
    });
  };

  const restoreDeletedHistory = () => {
    if (!undoItem) return;
    onRestoreWorkout?.(undoItem.sessionIdentity);
    setUndoItem(null);
  };

  const renderHistoryUndoNotice = () => {
    if (!undoItem) return null;
    return (
      <View
        style={styles.historyUndo}
        accessible
        accessibilityRole="alert"
        accessibilityLiveRegion="assertive"
        accessibilityLabel={`${undoItem.name} wurde gelöscht. Löschen rückgängig machen.`}
      >
        <View style={styles.historyUndoCopy}>
          <Feather name="check-circle" size={18} color={COLORS.success} />
          <Text style={styles.historyUndoText} numberOfLines={2}>
            {undoItem.name} wurde gelöscht.
          </Text>
        </View>
        <TouchableOpacity
          style={styles.historyUndoButton}
          onPress={restoreDeletedHistory}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Gelöschte Einheit wiederherstellen"
          accessibilityHint="Fügt die zuletzt gelöschte Einheit wieder an ihrer bisherigen Position ein"
        >
          <Text style={styles.historyUndoButtonText}>Rückgängig</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const activePeriod = PERIODS.find((period) => period.id === selectedPeriod) || PERIODS[1];
  const exerciseNames = Object.keys(prs);
  const sortedExerciseNames = useMemo(() => (
    [...exerciseNames].sort((a, b) => {
      const aData = prs[a] || {};
      const bData = prs[b] || {};
      const aScore = (Number(aData.maxWeight) || 0) * 100 + Object.keys(aData.repPRs || {}).length;
      const bScore = (Number(bData.maxWeight) || 0) * 100 + Object.keys(bData.repPRs || {}).length;
      return bScore - aScore || formatGermanText(a).localeCompare(formatGermanText(b), 'de');
    })
  ), [exerciseNames, prs]);
  const visibleExerciseNames = showAllPrs ? sortedExerciseNames : sortedExerciseNames.slice(0, 3);
  const hiddenPrExercises = Math.max(0, sortedExerciseNames.length - visibleExerciseNames.length);

  const filteredHistory = useMemo(() => {
    if (!activePeriod.days) return history;
    const from = Date.now() - activePeriod.days * 24 * 60 * 60 * 1000;
    return history.filter((session) => (session.endTime || 0) >= from);
  }, [activePeriod.days, history]);

  const reports = useMemo(
    () => filteredHistory.map((session) => session.report).filter((report) => report?.totalLoad > 0),
    [filteredHistory]
  );

  const mergedReport = useMemo(() => mergeWorkoutReports(reports), [reports]);
  const topTargets = useMemo(() => buildTopTargets(mergedReport.subMuscleLoad), [mergedReport.subMuscleLoad]);
  const visibleTopTargets = loadExpanded ? topTargets : topTargets.slice(0, 3);
  const hiddenLoadTargets = Math.max(0, topTargets.length - visibleTopTargets.length);
  const streakStats = useMemo(() => buildTrainingStreakStats(history), [history]);
  const streakTimeline = useMemo(() => buildTrainingActivityTimeline(history), [history]);
  const monthTimeline = useMemo(() => buildTrainingActivityTimeline(history, Date.now(), 28), [history]);
  const activeTimelineDays = streakTimeline.filter((day) => day.trained).length;
  const activeMonthDays = monthTimeline.filter((day) => day.trained).length;
  const summary = useMemo(() => {
    const sets = filteredHistory.reduce((sum, session) => sum + countLoggedSets(session.logs), 0);
    const duration = filteredHistory.reduce((sum, session) => sum + (session.duration || 0), 0);
    const exercises = new Set();

    filteredHistory.forEach((session) => {
      Object.keys(session.logs || {}).forEach((exerciseName) => exercises.add(exerciseName));
    });

    return {
      sessions: filteredHistory.length,
      sets,
      duration,
      exercises: exercises.size,
    };
  }, [filteredHistory]);
  const previousSummary = useMemo(() => {
    if (!activePeriod.days) {
      return { sessions: 0, sets: 0, duration: 0 };
    }

    const periodMs = activePeriod.days * 24 * 60 * 60 * 1000;
    const currentStart = Date.now() - periodMs;
    const previousStart = currentStart - periodMs;
    const previousHistory = history.filter((session) => {
      const endTime = session.endTime || 0;
      return endTime >= previousStart && endTime < currentStart;
    });

    return {
      sessions: previousHistory.length,
      sets: previousHistory.reduce((sum, session) => sum + countLoggedSets(session.logs), 0),
      duration: previousHistory.reduce((sum, session) => sum + (session.duration || 0), 0),
    };
  }, [activePeriod.days, history]);

  const totalRepRecords = useMemo(
    () => exerciseNames.reduce((acc, exName) => acc + Object.keys(prs[exName].repPRs || {}).length, 0),
    [exerciseNames, prs]
  );
  const summaryAccessibilityLabel = `Datenübersicht ${activePeriod.label}: ${summary.sessions} ${summary.sessions === 1 ? 'Einheit' : 'Einheiten'}, ${summary.sets} ${summary.sets === 1 ? 'erfasster Satz' : 'erfasste Sätze'}, ${summary.exercises} ${summary.exercises === 1 ? 'Übung' : 'Übungen'}, ${formatDuration(summary.duration)} Trainingszeit.`;
  const streakLastTrainingLabel = formatDate(streakStats.lastTrainingTimestamp).replace(/\.$/, '');
  const streakAccessibilityLabel = `Trainingsserie: aktuell ${formatTrainingDayCount(streakStats.current)}, Bestwert ${formatTrainingDayCount(streakStats.best)}, ${streakStats.sessionsLast7Days} ${streakStats.sessionsLast7Days === 1 ? 'Einheit' : 'Einheiten'} in den letzten 7 Tagen, letzte Einheit ${streakLastTrainingLabel}. ${streakStats.statusText}`;
  const streakNextStep = streakStats.nextStep || {
    title: 'Erste Serie starten',
    body: 'Ein Training abschließen, dann zählt die App deinen Rhythmus.',
    icon: 'flag',
    tone: 'neutral',
  };
  const streakNextStepColor = STREAK_NEXT_STEP_COLORS[streakNextStep.tone] || COLORS.secondary;
  const streakNextStepAccessibilityLabel = `Serienschritt: ${formatGermanText(streakNextStep.title)}. ${formatGermanText(streakNextStep.body)}`;
  const streakMilestone = streakStats.milestone || buildTrainingStreakMilestone(streakStats.current);
  const streakMilestoneColor = STREAK_NEXT_STEP_COLORS[streakMilestone.tone] || COLORS.secondary;
  const streakMilestonePercent = Math.round((streakMilestone.progress || 0) * 100);
  const streakMilestoneAccessibilityLabel = `Serienziel: ${formatGermanText(streakMilestone.title)}. ${formatGermanText(streakMilestone.body)} Fortschritt ${streakMilestonePercent} Prozent.`;
  const prSummaryAccessibilityLabel = `Bestleistungen: ${exerciseNames.length} ${exerciseNames.length === 1 ? 'Übung' : 'Übungen'} mit Rekorden, ${totalRepRecords} Wiederholungs-Rekorde.`;

  const sessionTrend = activePeriod.days ? summary.sessions - previousSummary.sessions : summary.sessions;
  const setDensity = summary.sessions ? Math.round(summary.sets / summary.sessions) : 0;
  const dominantTarget = topTargets[0];
  const focusLabel = dominantTarget ? dominantTarget.label : 'Noch offen';
  // Verstaendlicher Rhythmus statt undurchsichtigem Form-Score: Einheiten der letzten 7 Tage vs. Wochenziel.
  const weeklyTarget = Math.max(2, Math.min(6, Number.parseInt(trainingDaysPerWeek, 10) || 4));
  const rhythmPercent = Math.min(100, Math.round((streakStats.sessionsLast7Days / weeklyTarget) * 100));
  const rhythmLabel = streakStats.sessionsLast7Days >= weeklyTarget
    ? 'Wochenziel erreicht'
    : `noch ${weeklyTarget - streakStats.sessionsLast7Days} bis Wochenziel`;
  const trendLabel = sessionTrend > 0
    ? 'Einheiten mehr als davor'
    : sessionTrend < 0
      ? 'Einheiten weniger als davor'
      : 'gleich viele wie davor';

  if (!hasTrainingHistory) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.screenTitle} accessibilityRole="header">Daten</Text>
          <Text style={styles.subtitle}>Dein Trainingsverlauf wächst mit jeder abgeschlossenen Einheit.</Text>
        </View>

        <ScrollView contentContainerStyle={[styles.content, styles.emptyContent]}>
          {renderHistoryUndoNotice()}
          <FadeSlideIn>
            <Card style={styles.emptyStateCard}>
              <View style={styles.emptyStateIcon}>
                <Feather name="bar-chart-2" size={22} color={COLORS.primary} />
              </View>
              <Text style={styles.emptyStateTitle} accessibilityRole="header">Noch keine Trainingsdaten</Text>
              <Text style={styles.emptyStateText}>Schließe dein erstes Training mit erfassten Sätzen ab. Danach siehst du hier Verlauf, Belastung und Bestleistungen.</Text>
              <Button
                label="Training im Planer starten"
                icon="calendar"
                onPress={onOpenPlanner}
                style={styles.emptyStateButton}
                accessibilityHint="Öffnet den Planer, um die erste Trainingseinheit zu starten"
              />
            </Card>
          </FadeSlideIn>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.screenTitle} accessibilityRole="header">Daten</Text>
        <Text style={styles.subtitle}>Sieh, was du zuletzt trainiert hast, wie stark die Bereiche belastet wurden und wo Bestleistungen liegen.</Text>
      </View>

      <View style={styles.periodRow}>
        {PERIODS.map((period) => {
          const active = selectedPeriod === period.id;
          return (
            <TouchableOpacity
              key={period.id}
              style={[styles.periodChip, active && styles.periodChipActive]}
              onPress={() => setSelectedPeriod(period.id)}
              activeOpacity={0.85}
              accessibilityRole="tab"
              accessibilityLabel={`Zeitraum ${period.label} anzeigen`}
              accessibilityState={{ selected: active }}
              aria-selected={active}
              hitSlop={{ top: 4, right: 6, bottom: 4, left: 6 }}
            >
              <Text style={[styles.periodChipText, active && styles.periodChipTextActive]}>{period.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <FadeSlideIn>
        <Card style={styles.dashboardCard}>
          <View style={styles.dashboardHeader}>
            <View>
              <Text style={styles.dashboardEyebrow}>Zeitraum</Text>
              <Text style={styles.dashboardTitle}>{activePeriod.label} im Überblick</Text>
            </View>
            <View style={styles.periodBadge}>
              <Text style={styles.periodBadgeText}>{summary.sessions} Einh.</Text>
            </View>
          </View>
          <View
            style={styles.dashboardGrid}
            accessible
            accessibilityLabel={summaryAccessibilityLabel}
          >
            <View style={[styles.kpiTile, styles.kpiTilePrimary]}>
              <View style={styles.kpiHeader}>
                <Feather name="bar-chart-2" size={15} color={COLORS.bg} />
                <Text style={[styles.kpiLabel, styles.kpiLabelInverse]}>Sätze</Text>
              </View>
              <CountUpText value={summary.sets} style={styles.kpiValueInverse} />
              <Text style={styles.kpiMetaInverse}>{setDensity} pro Einheit</Text>
            </View>
            <View style={styles.kpiTile}>
              <View style={styles.kpiHeader}>
                <Feather name="activity" size={15} color={COLORS.secondary} />
                <Text style={styles.kpiLabel}>Rhythmus</Text>
              </View>
              <Text style={styles.kpiValue}>{`${streakStats.sessionsLast7Days}/${weeklyTarget}`}</Text>
              <Text style={styles.kpiMeta}>{rhythmLabel}</Text>
            </View>
            <View style={styles.kpiTile}>
              <View style={styles.kpiHeader}>
                <Feather name={sessionTrend >= 0 ? "trending-up" : "trending-down"} size={15} color={sessionTrend >= 0 ? COLORS.success : COLORS.warning} />
                <Text style={styles.kpiLabel}>Vergleich</Text>
              </View>
              <Text style={styles.kpiValue}>{formatDelta(sessionTrend)}</Text>
              <Text style={styles.kpiMeta}>{trendLabel}</Text>
            </View>
          </View>
          <View style={styles.dashboardFooter}>
            <View style={styles.readinessTrack}>
              <GrowBarFill percent={rhythmPercent} delay={150} style={styles.readinessFill} />
            </View>
            <View style={styles.dashboardMetaRow}>
              <Text style={styles.dashboardMetaLabel}>Trainingszeit</Text>
              <Text style={styles.dashboardMetaValue}>{formatDuration(summary.duration)}</Text>
              <View style={styles.dashboardMetaDivider} />
              <Text style={styles.dashboardMetaLabel}>Fokus</Text>
              <Text style={styles.dashboardMetaValue}>{focusLabel}</Text>
            </View>
          </View>
        </Card>
        </FadeSlideIn>

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionEyebrow}>Verlauf verwalten</Text>
            <Text style={styles.sectionTitle}>Letzte Einheiten</Text>
          </View>
          <Text style={styles.sectionMetric}>{history.length} gesamt</Text>
        </View>

        <Card style={styles.historyCard}>
          {renderHistoryUndoNotice()}

          {visibleHistory.map((session, index) => {
            const sessionIdentity = getWorkoutSessionIdentity(session);
            const isConfirming = pendingDeleteIdentity === sessionIdentity;
            const setCount = countLoggedSets(session.logs);
            const finishedAt = session.endTime || session.finishedAt || session.report?.finishedAt;
            return (
              <View
                key={`${sessionIdentity}-${index}`}
                style={[styles.historyRow, index === visibleHistory.length - 1 && styles.historyRowLast]}
                testID={`history-session-${sessionIdentity}`}
              >
                <TouchableOpacity
                  style={styles.historyRowMain}
                  onPress={() => {
                    const report = buildHistoryWorkoutReport(session);
                    if (report && onOpenWorkoutReport) onOpenWorkoutReport(report);
                  }}
                  disabled={!onOpenWorkoutReport || !session.report?.totalLoad}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel={`${formatGermanText(session.name || 'Training')} vom ${formatHistoryDate(finishedAt)}: Trainingsreport öffnen`}
                >
                  <Text style={styles.historyName} numberOfLines={2}>
                    {formatGermanText(session.name || 'Training')}
                  </Text>
                  <Text style={styles.historyMeta}>
                    {formatHistoryDate(finishedAt)} · {formatDuration(session.duration)} · {setCount} {setCount === 1 ? 'Satz' : 'Sätze'}
                  </Text>
                </TouchableOpacity>
                {session.report?.totalLoad && onOpenWorkoutReport ? (
                  <Feather name="chevron-right" size={18} color={COLORS.textMuted} />
                ) : null}

                {isConfirming ? (
                  <View
                    style={styles.historyConfirm}
                    accessibilityLiveRegion="polite"
                    accessibilityLabel={`${formatGermanText(session.name || 'Training')} wirklich löschen?`}
                  >
                    <Text style={styles.historyConfirmText}>Wirklich löschen?</Text>
                    <View style={styles.historyConfirmActions}>
                      <TouchableOpacity
                        style={styles.historyCancelButton}
                        onPress={() => setPendingDeleteIdentity(null)}
                        activeOpacity={0.85}
                        accessibilityRole="button"
                        accessibilityLabel="Löschen abbrechen"
                      >
                        <Text style={styles.historyCancelText}>Abbrechen</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.historyConfirmButton}
                        onPress={() => confirmHistoryDelete(session)}
                        activeOpacity={0.85}
                        accessibilityRole="button"
                        accessibilityLabel={`${formatGermanText(session.name || 'Training')} endgültig löschen`}
                      >
                        <Text style={styles.historyConfirmButtonText}>Löschen</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.historyDeleteButton}
                    onPress={() => {
                      setPendingDeleteIdentity(sessionIdentity);
                    }}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel={`${formatGermanText(session.name || 'Training')} löschen`}
                    accessibilityHint="Öffnet zuerst eine Bestätigung; die Einheit wird noch nicht gelöscht"
                  >
                    <Feather name="trash-2" size={18} color={COLORS.textMuted} />
                  </TouchableOpacity>
                )}
              </View>
            );
          })}

          {hiddenHistoryCount > 0 || showAllHistory ? (
            <TouchableOpacity
              style={styles.inlineToggleButton}
              onPress={() => setShowAllHistory((current) => !current)}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={showAllHistory ? 'Einheiten einklappen' : `Alle ${recentHistory.length} Einheiten anzeigen`}
              accessibilityState={{ expanded: showAllHistory }}
              aria-expanded={showAllHistory}
            >
              <Text style={styles.inlineToggleText}>
                {showAllHistory ? 'Auf fünf einklappen' : `+${hiddenHistoryCount} weitere Einheiten`}
              </Text>
              <Feather name={showAllHistory ? 'chevron-up' : 'chevron-down'} size={15} color={COLORS.secondary} />
            </TouchableOpacity>
          ) : null}
        </Card>

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionEyebrow}>Serie & Regelmäßigkeit</Text>
            <Text style={styles.sectionTitle}>Rhythmus halten</Text>
          </View>
          <Text style={styles.sectionMetric}>{formatActiveTimelineDays(activeTimelineDays)}</Text>
        </View>

        <Card style={styles.streakCard}>
          <View style={styles.streakHeader}>
            <View style={styles.streakIcon}>
              <Feather name="zap" size={18} color={COLORS.bg} />
            </View>
            <View style={styles.streakHeaderCopy}>
              <Text style={styles.cardTitle}>Trainingsserie</Text>
              <Text style={styles.cardText}>{streakStats.helperText}</Text>
            </View>
          </View>

          <View
            style={styles.streakMainRow}
            accessible
            accessibilityLabel={streakAccessibilityLabel}
          >
            <View style={styles.streakCurrentBlock}>
              <Text style={styles.summaryLabel}>Aktuell</Text>
              <CountUpText value={streakStats.current} style={styles.streakValue} />
              <Text style={styles.streakStatus}>{streakStats.statusText}</Text>
            </View>
            <View style={styles.streakSideGrid}>
              <View style={styles.streakStatPill}>
                <Text style={styles.streakPillLabel}>Bestwert</Text>
                <Text style={styles.streakPillValue}>{streakStats.best}</Text>
              </View>
              <View style={styles.streakStatPill}>
                <Text style={styles.streakPillLabel}>Letzte 7 Tage</Text>
                <Text style={styles.streakPillValue}>{streakStats.sessionsLast7Days}</Text>
              </View>
              <View style={styles.streakStatPillWide}>
                <Text style={styles.streakPillLabel}>Letzte Einheit</Text>
                <Text style={styles.streakPillValueSmall} numberOfLines={1}>{formatDate(streakStats.lastTrainingTimestamp)}</Text>
              </View>
            </View>
          </View>

          <View
            style={styles.streakNextStepPanel}
            accessible
            accessibilityLabel={streakNextStepAccessibilityLabel}
          >
            <View style={[styles.streakNextStepIcon, { borderColor: streakNextStepColor }]}>
              <Feather name={streakNextStep.icon || 'corner-up-right'} size={15} color={streakNextStepColor} />
            </View>
            <View style={styles.streakNextStepCopy}>
              <Text style={styles.streakNextStepEyebrow}>Nächster Serienschritt</Text>
              <Text style={styles.streakNextStepTitle}>{formatGermanText(streakNextStep.title)}</Text>
              <Text style={styles.streakNextStepText}>{formatGermanText(streakNextStep.body)}</Text>
            </View>
          </View>

          <View
            style={styles.streakMilestonePanel}
            accessible
            accessibilityLabel={streakMilestoneAccessibilityLabel}
          >
            <View style={styles.streakMilestoneHeader}>
              <View style={[styles.streakMilestoneIcon, { borderColor: streakMilestoneColor }]}>
                <Feather name={streakMilestone.icon || 'target'} size={15} color={streakMilestoneColor} />
              </View>
              <View style={styles.streakNextStepCopy}>
                <Text style={styles.streakNextStepEyebrow}>Serienziel</Text>
                <Text style={styles.streakNextStepTitle}>{formatGermanText(streakMilestone.title)}</Text>
                <Text style={styles.streakNextStepText}>{formatGermanText(streakMilestone.body)}</Text>
              </View>
            </View>
            <View style={styles.streakMilestoneTrack}>
              <GrowBarFill percent={streakMilestonePercent} delay={200} style={styles.streakMilestoneFill} />
            </View>
          </View>

          <View style={styles.streakTimelineBlock}>
            <View style={styles.streakTimelineHeader}>
              <Text style={styles.streakPillLabel}>14-Tage-Verlauf</Text>
              <Text style={styles.streakTimelineMeta}>{formatActiveTimelineDays(activeTimelineDays)}</Text>
            </View>
            <View style={styles.streakTimelineGrid}>
              {streakTimeline.map((day) => (
                <View
                  key={day.dateKey}
                  style={styles.streakDayWrap}
                  accessible
                  accessibilityLabel={`${day.isToday ? 'Heute' : day.weekday}: ${day.sessions} ${day.sessions === 1 ? 'Einheit' : 'Einheiten'}`}
                >
                  <View
                    style={[
                      styles.streakDayDot,
                      day.trained && styles.streakDayDotActive,
                      day.sessions > 1 && styles.streakDayDotMultiple,
                      day.isToday && styles.streakDayDotToday,
                    ]}
                  >
                    {day.sessions > 1 ? (
                      <Text style={styles.streakDayDotText}>{day.sessions}</Text>
                    ) : null}
                  </View>
                  <Text
                    style={[
                      styles.streakDayLabel,
                      day.trained && styles.streakDayLabelActive,
                      day.isToday && styles.streakDayLabelToday,
                    ]}
                    numberOfLines={1}
                  >
                    {day.label}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          <View
            style={styles.streakMonthBlock}
            accessible
            accessibilityLabel={`28-Tage-Verlauf: ${formatActiveTimelineDays(activeMonthDays)}`}
          >
            <View style={styles.streakTimelineHeader}>
              <Text style={styles.streakPillLabel}>28-Tage-Verlauf</Text>
              <Text style={styles.streakTimelineMeta}>{formatWeeklyTrainingAverage(activeMonthDays)}</Text>
            </View>
            <View style={styles.streakMonthGrid}>
              {monthTimeline.map((day) => (
                <View
                  key={`month-${day.dateKey}`}
                  style={[
                    styles.streakMonthDot,
                    day.trained && styles.streakMonthDotActive,
                    day.sessions > 1 && styles.streakMonthDotMultiple,
                    day.isToday && styles.streakMonthDotToday,
                  ]}
                  accessible
                  accessibilityLabel={formatMonthTimelineDayLabel(day)}
                />
              ))}
            </View>
          </View>
        </Card>

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionEyebrow}>Belastung</Text>
            <Text style={styles.sectionTitle}>Reizverteilung</Text>
          </View>
          <Text style={styles.sectionMetric}>{topTargets.length} Bereiche</Text>
        </View>

        <Card style={styles.heatmapCard}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.cardTitle}>Belastungsübersicht</Text>
              <Text style={styles.cardText}>Relative Reizverteilung im gewählten Zeitraum.</Text>
            </View>
          </View>

          <View style={styles.loadStatsRow}>
            <View style={styles.loadStat}>
              <Text style={styles.loadStatLabel}>Fokus</Text>
              <Text style={styles.loadStatValue} numberOfLines={1}>{focusLabel}</Text>
            </View>
            <View style={styles.loadStat}>
              <Text style={styles.loadStatLabel}>Volumen</Text>
              <Text style={styles.loadStatValue}>{summary.sets} Sätze</Text>
            </View>
            <View style={styles.loadStat}>
              <Text style={styles.loadStatLabel}>Varianz</Text>
              <Text style={styles.loadStatValue}>{summary.exercises} Übungen</Text>
            </View>
          </View>

          {reports.length === 0 ? (
            <View
              style={styles.emptyBlock}
              accessible
              accessibilityLabel={`Belastungsübersicht ${activePeriod.label}: Noch keine erfassten Sätze in diesem Zeitraum.`}
            >
              <Feather name="activity" size={18} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>Noch keine erfassten Sätze in diesem Zeitraum.</Text>
            </View>
          ) : (
            <>
              <BodyModel
                subMuscleHeatmap={mergedReport.subMuscleIntensity}
                muscleIntensity={mergedReport.muscleIntensity}
                showLegend={false}
                showHoverBadge={false}
              />

              <View style={styles.targetList}>
                {visibleTopTargets.map((target, index) => (
                  <View
                    key={target.subMuscleId}
                    style={styles.targetRow}
                    accessible
                    accessibilityLabel={`Belastungsbereich ${target.label} (${target.muscle}): ${Math.round(target.share * 100)} Prozent Anteil im gewählten Zeitraum.`}
                  >
                    <View style={styles.targetTopRow}>
                      <View style={styles.targetLeft}>
                        <View style={[styles.targetDot, { opacity: Math.max(0.28, target.share * 2.6) }]} />
                        <View>
                          <Text style={styles.targetName}>{target.label}</Text>
                          <Text style={styles.targetMeta}>{target.muscle}</Text>
                        </View>
                      </View>
                      <Text style={styles.targetValue}>{Math.round(target.share * 100)}%</Text>
                    </View>
                    <View style={styles.targetBarTrack}>
                      <GrowBarFill
                        percent={Math.round(target.share * 100)}
                        delay={120 + index * 60}
                        style={styles.targetBarFill}
                      />
                    </View>
                  </View>
                ))}
              </View>
              {hiddenLoadTargets > 0 || loadExpanded ? (
                <TouchableOpacity
                  style={styles.inlineToggleButton}
                  onPress={() => setLoadExpanded((current) => !current)}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel={loadExpanded ? 'Weniger Belastungsbereiche anzeigen' : `Alle ${topTargets.length} Belastungsbereiche anzeigen`}
                  accessibilityState={{ expanded: loadExpanded }}
                  aria-expanded={loadExpanded}
                >
                  <Text style={styles.inlineToggleText}>
                    {loadExpanded ? 'Weniger Bereiche' : `+${hiddenLoadTargets} weitere Bereiche`}
                  </Text>
                  <Feather name={loadExpanded ? 'chevron-up' : 'chevron-down'} size={15} color={COLORS.secondary} />
                </TouchableOpacity>
              ) : null}
            </>
          )}
        </Card>

        {trackedProgress.length > 0 ? (
          <>
            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionEyebrow}>Entwicklung</Text>
                <Text style={styles.sectionTitle}>Fortschritt je Übung</Text>
              </View>
              <Text style={styles.sectionMetric}>{trackedProgress.length} Übungen</Text>
            </View>
            {readyProgress.length > 0 ? (
              <Card style={styles.readyCard} testID="stats-ready-for-more">
                <View style={styles.readyHeader}>
                  <Feather name="trending-up" size={16} color={COLORS.success} />
                  <Text style={styles.readyTitle}>Bereit für mehr</Text>
                </View>
                <Text style={styles.readyIntro}>Hier hast du beim letzten Mal das obere Ende geschafft – eine kleine Steigerung passt.</Text>
                {readyProgress.map((progress) => (
                  <View key={progress.exerciseName} style={styles.readyRow} accessible accessibilityLabel={`${formatGermanText(progress.exerciseName)}: ${progress.nextStep}`}>
                    <Text style={styles.readyName}>{formatGermanText(progress.exerciseName)}</Text>
                    <Text style={styles.readyText}>{progress.nextStep}</Text>
                  </View>
                ))}
              </Card>
            ) : null}
            <Card style={styles.progressCard} testID="stats-exercise-progress">
              {trackedProgress.map((progress, index) => {
                const open = progressExercise === progress.exerciseName;
                const trendColor = progress.trend === 'up' ? COLORS.success : progress.trend === 'down' ? COLORS.warning : COLORS.textSec;
                return (
                  <View key={progress.exerciseName} style={[styles.progressRow, index === trackedProgress.length - 1 && styles.historyRowLast]}>
                    <TouchableOpacity
                      style={styles.progressRowHeader}
                      onPress={() => setProgressExercise(open ? null : progress.exerciseName)}
                      activeOpacity={0.85}
                      accessibilityRole="button"
                      accessibilityLabel={`${formatGermanText(progress.exerciseName)}: ${progress.changeText}. Verlauf ${open ? 'ausblenden' : 'anzeigen'}`}
                      accessibilityState={{ expanded: open }}
                    >
                      <View style={styles.progressRowCopy}>
                        <Text style={styles.historyName} numberOfLines={1}>{formatGermanText(progress.exerciseName)}</Text>
                        <Text style={[styles.progressRowMeta, { color: trendColor }]} numberOfLines={1}>{progress.changeText}</Text>
                      </View>
                      <Text style={styles.progressRowValue}>{`${progress.last.value} ${progress.unit}`}</Text>
                      <Feather name={open ? 'chevron-up' : 'chevron-down'} size={16} color={COLORS.textSec} />
                    </TouchableOpacity>
                    {open ? (
                      <View style={styles.progressChartWrap}>
                        <ExerciseProgressChart progress={progress} />
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </Card>
          </>
        ) : null}

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionEyebrow}>Bestleistungen</Text>
            <Text style={styles.sectionTitle}>Rekordboard</Text>
          </View>
          <Text style={styles.sectionMetric}>{totalRepRecords} PRs</Text>
        </View>

        <Card
          style={styles.prSummaryCard}
          accessible
          accessibilityLabel={prSummaryAccessibilityLabel}
        >
          <View style={styles.prSummaryBlock}>
            <Text style={styles.summaryLabel}>Übungen</Text>
            <CountUpText value={exerciseNames.length} style={styles.summaryValue} />
          </View>
          <View style={styles.prSummaryBlock}>
            <Text style={styles.summaryLabel}>Wdh.-Rekorde</Text>
            <CountUpText value={totalRepRecords} style={[styles.summaryValue, { color: COLORS.secondary }]} />
          </View>
        </Card>

        {exerciseNames.length === 0 ? (
          <Card outlined>
            <Text style={styles.cardTitle}>Noch keine Rekorde vorhanden</Text>
            <Text style={styles.cardText}>Beende ein Training mit erfassten Sätzen, dann baut sich diese Ansicht automatisch auf.</Text>
          </Card>
        ) : (
          visibleExerciseNames.map((exName) => {
            const prData = prs[exName];
            const repPrs = Object.entries(prData.repPRs || {}).sort((a, b) => Number(b[1]) - Number(a[1]) || Number(b[0]) - Number(a[0]));
            const visibleRepPrs = repPrs.slice(0, 3);
            const expanded = selectedEx === exName;
            const maxWeight = Number(prData.maxWeight) || 0;
            const maxWeightLabel = maxWeight > 0 ? `${maxWeight} kg` : 'Körpergewicht';

            return (
              <Card
                key={exName}
                onPress={() => setSelectedEx(expanded ? null : exName)}
                style={styles.prCard}
                accessibilityRole="button"
                accessibilityLabel={`${formatGermanText(exName)} Bestleistungen ${expanded ? 'ausblenden' : 'anzeigen'}`}
                accessibilityState={{ expanded }}
                aria-expanded={expanded}
              >
                <View style={styles.cardHeader}>
                  <View style={styles.cardHeaderLeft}>
                    <Text style={styles.cardTitle}>{formatGermanText(exName)}</Text>
                    <Text style={styles.cardText}>{repPrs.length} Wiederholungs-Rekorde gespeichert</Text>
                  </View>
                  <View style={styles.cardHeaderRight}>
                    <Text style={styles.maxWeight}>{maxWeightLabel}</Text>
                    <Feather name={expanded ? 'chevron-up' : 'chevron-down'} size={20} color={COLORS.textSec} style={{ marginLeft: 10 }} />
                  </View>
                </View>

                {expanded && (
                  <View style={styles.expandedBlock}>
                    <Text style={styles.expandedLabel}>Bestleistungen</Text>
                    {repPrs.length === 0 ? (
                      <Text style={styles.cardText}>Noch keine Wiederholungsdaten vorhanden.</Text>
                    ) : (
                      visibleRepPrs.map(([weight, reps]) => (
                        <View key={weight} style={styles.repRow}>
                          <View style={styles.repChip}>
                            <Text style={styles.repChipText}>{Number(weight) > 0 ? `${weight} kg` : 'Körpergewicht'}</Text>
                          </View>
                          <Text style={styles.repValue}>{reps} Wiederholungen</Text>
                        </View>
                      ))
                    )}
                    {repPrs.length > visibleRepPrs.length ? (
                      <Text style={styles.cardText}>{repPrs.length - visibleRepPrs.length} weitere Wiederholungs-Rekorde gespeichert.</Text>
                    ) : null}
                  </View>
                )}
              </Card>
            );
          })
        )}
        {hiddenPrExercises > 0 || showAllPrs ? (
          <TouchableOpacity
            style={styles.inlineToggleButton}
            onPress={() => setShowAllPrs((current) => !current)}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={showAllPrs ? 'Rekordboard einklappen' : `Alle ${sortedExerciseNames.length} Rekordübungen anzeigen`}
            accessibilityState={{ expanded: showAllPrs }}
            aria-expanded={showAllPrs}
          >
            <Text style={styles.inlineToggleText}>
              {showAllPrs ? 'Rekordboard einklappen' : `+${hiddenPrExercises} weitere Übungen`}
            </Text>
            <Feather name={showAllPrs ? 'chevron-up' : 'chevron-down'} size={15} color={COLORS.secondary} />
          </TouchableOpacity>
        ) : null}
      </ScrollView>

    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    padding: 20,
  },
  header: {
    marginBottom: 14,
  },
  screenTitle: {
    color: COLORS.text,
    fontSize: 28,
    fontWeight: '900',
  },
  subtitle: {
    color: COLORS.textSec,
    marginTop: 4,
    fontSize: 13,
    lineHeight: 19,
  },
  periodRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
  },
  periodChip: {
    minHeight: 44,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 13,
    marginRight: 8,
    marginBottom: 8,
  },
  periodChipActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryMuted,
  },
  periodChipText: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '800',
  },
  periodChipTextActive: {
    color: COLORS.primary,
  },
  content: {
    paddingBottom: 156,
  },
  emptyContent: {
    paddingTop: 8,
  },
  emptyStateCard: {
    backgroundColor: COLORS.surfaceRaised,
    borderColor: COLORS.borderStrong,
    paddingVertical: 22,
  },
  emptyStateIcon: {
    width: 46,
    height: 46,
    borderRadius: DESIGN.cardRadius,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  emptyStateTitle: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '900',
  },
  emptyStateText: {
    color: COLORS.textSec,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 7,
    maxWidth: 480,
  },
  emptyStateButton: {
    width: '100%',
    marginTop: 20,
    paddingHorizontal: 12,
  },
  dashboardCard: {
    backgroundColor: COLORS.surfaceRaised,
    borderColor: COLORS.borderStrong,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
  },
  dashboardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  dashboardEyebrow: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  dashboardTitle: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '900',
  },
  periodBadge: {
    minHeight: 30,
    borderRadius: DESIGN.badgeRadius,
    backgroundColor: COLORS.primaryMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  periodBadgeText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '900',
  },
  dashboardGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  kpiTile: {
    flex: 1,
    minWidth: 0,
    minHeight: 116,
    borderRadius: DESIGN.cardRadius,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    padding: 10,
    justifyContent: 'space-between',
  },
  kpiTilePrimary: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  kpiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 18,
  },
  kpiLabel: {
    flexShrink: 1,
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0,
    textTransform: 'uppercase',
    marginLeft: 5,
  },
  kpiLabelInverse: {
    color: COLORS.bg,
  },
  kpiValue: {
    color: COLORS.text,
    fontSize: 28,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  kpiValueInverse: {
    color: COLORS.bg,
    fontSize: 28,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  kpiMeta: {
    color: COLORS.textSec,
    fontSize: 11,
    fontWeight: '800',
    lineHeight: 15,
  },
  kpiMetaInverse: {
    color: COLORS.bg,
    fontSize: 11,
    fontWeight: '800',
    lineHeight: 15,
  },
  dashboardFooter: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 14,
    paddingTop: 14,
  },
  readinessTrack: {
    height: 7,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceAlt,
    overflow: 'hidden',
  },
  readinessFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: COLORS.primary,
  },
  dashboardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginTop: 10,
  },
  dashboardMetaLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    marginRight: 6,
  },
  dashboardMetaValue: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '900',
    marginRight: 10,
  },
  dashboardMetaDivider: {
    width: 1,
    height: 12,
    backgroundColor: COLORS.border,
    marginRight: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 14,
    marginBottom: 10,
  },
  sectionEyebrow: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase',
    marginBottom: 3,
  },
  sectionMetric: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '900',
    marginLeft: 12,
    marginBottom: 2,
  },
  historyCard: {
    backgroundColor: COLORS.surfaceRaised,
    paddingVertical: 4,
  },
  historyUndo: {
    minHeight: 56,
    borderRadius: DESIGN.cardRadius,
    borderWidth: 1,
    borderColor: COLORS.success,
    backgroundColor: COLORS.successMuted,
    paddingLeft: 12,
    paddingRight: 4,
    marginVertical: 8,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  historyUndoCopy: {
    minWidth: 150,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingRight: 8,
  },
  historyUndoText: {
    flex: 1,
    color: COLORS.text,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '800',
    marginLeft: 8,
  },
  historyUndoButton: {
    minWidth: 104,
    minHeight: 48,
    borderRadius: DESIGN.buttonRadius,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    backgroundColor: COLORS.primary,
  },
  historyUndoButtonText: {
    color: COLORS.surfaceRaised,
    fontSize: 12,
    fontWeight: '900',
  },
  readyCard: {
    backgroundColor: COLORS.successMuted,
    borderColor: COLORS.border,
    marginBottom: 10,
  },
  readyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  readyTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
  },
  readyIntro: {
    color: COLORS.textSec,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 4,
  },
  readyRow: {
    marginTop: 10,
  },
  readyName: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
  },
  readyText: {
    color: COLORS.textSec,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 2,
  },
  progressCard: {
    paddingVertical: 4,
  },
  progressRow: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingVertical: 10,
  },
  progressRowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
  },
  progressRowCopy: {
    flex: 1,
    minWidth: 0,
  },
  progressRowMeta: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  progressRowValue: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
  },
  progressChartWrap: {
    marginTop: 8,
  },
  historyRow: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingVertical: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  historyRowLast: {
    borderBottomWidth: 0,
  },
  historyRowMain: {
    flex: 1,
    minWidth: 0,
  },
  historyName: {
    color: COLORS.text,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '900',
  },
  historyMeta: {
    color: COLORS.textSec,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 3,
  },
  historyDeleteButton: {
    width: 44,
    height: 44,
    borderRadius: DESIGN.buttonRadius,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyDeleteText: {
    color: COLORS.danger,
    fontSize: 12,
    fontWeight: '900',
    marginLeft: 7,
  },
  historyConfirm: {
    flexBasis: '100%',
    borderRadius: DESIGN.cardRadius,
    borderWidth: 1,
    borderColor: COLORS.danger,
    backgroundColor: COLORS.dangerMuted,
    padding: 8,
  },
  historyConfirmText: {
    color: COLORS.text,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '900',
    marginBottom: 7,
  },
  historyConfirmActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  historyCancelButton: {
    minWidth: 104,
    minHeight: 48,
    borderRadius: DESIGN.buttonRadius,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    marginRight: 8,
    marginBottom: 2,
  },
  historyCancelText: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '900',
  },
  historyConfirmButton: {
    minWidth: 104,
    minHeight: 48,
    borderRadius: DESIGN.buttonRadius,
    backgroundColor: COLORS.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    marginBottom: 2,
  },
  historyConfirmButtonText: {
    color: COLORS.surfaceRaised,
    fontSize: 12,
    fontWeight: '900',
  },
  summaryCard: {
    backgroundColor: COLORS.surfaceRaised,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  summaryBlock: {
    width: '50%',
    paddingVertical: 8,
    paddingRight: 10,
  },
  summaryLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  summaryValue: {
    color: COLORS.primary,
    fontSize: 28,
    fontWeight: '900',
    marginTop: 8,
  },
  summaryValueSmall: {
    color: COLORS.primary,
    fontSize: 20,
    fontWeight: '900',
    marginTop: 10,
  },
  heatmapCard: {
    backgroundColor: COLORS.surfaceRaised,
  },
  loadStatsRow: {
    flexDirection: 'row',
    borderRadius: DESIGN.cardRadius,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    marginTop: 14,
    marginBottom: 12,
    overflow: 'hidden',
  },
  loadStat: {
    flex: 1,
    minHeight: 64,
    paddingHorizontal: 10,
    paddingVertical: 11,
    borderRightWidth: 1,
    borderRightColor: COLORS.border,
  },
  loadStatLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0,
    marginBottom: 7,
  },
  loadStatValue: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
  },
  streakCard: {
    backgroundColor: COLORS.surfaceRaised,
  },
  streakHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  streakIcon: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  streakHeaderCopy: {
    flex: 1,
  },
  streakMainRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  streakCurrentBlock: {
    width: 112,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginRight: 12,
  },
  streakValue: {
    color: COLORS.primary,
    fontSize: 32,
    fontWeight: '900',
    marginTop: 8,
  },
  streakStatus: {
    color: COLORS.textSec,
    fontSize: 12,
    lineHeight: 16,
    marginTop: 2,
    fontWeight: '700',
  },
  streakSideGrid: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  streakStatPill: {
    width: '50%',
    minHeight: 60,
    padding: 10,
  },
  streakStatPillWide: {
    width: '100%',
    minHeight: 58,
    padding: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  streakPillLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  streakPillValue: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '900',
    marginTop: 7,
  },
  streakPillValueSmall: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
    marginTop: 7,
  },
  streakNextStepPanel: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 14,
    paddingTop: 14,
    paddingBottom: 2,
  },
  streakNextStepIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceAlt,
    marginRight: 10,
  },
  streakNextStepCopy: {
    flex: 1,
  },
  streakNextStepEyebrow: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0,
    marginBottom: 4,
  },
  streakNextStepTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
    marginBottom: 3,
  },
  streakNextStepText: {
    color: COLORS.textSec,
    fontSize: 12,
    lineHeight: 17,
  },
  streakMilestonePanel: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 12,
    paddingTop: 12,
  },
  streakMilestoneHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  streakMilestoneIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceAlt,
    marginRight: 10,
  },
  streakMilestoneTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    marginTop: 10,
  },
  streakMilestoneFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: COLORS.primary,
  },
  streakTimelineBlock: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 14,
    paddingTop: 14,
  },
  streakTimelineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  streakTimelineMeta: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '900',
  },
  streakTimelineGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  streakMonthBlock: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 10,
    paddingTop: 12,
  },
  streakMonthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  streakMonthDot: {
    width: '7.14%',
    height: 13,
    marginBottom: 6,
    alignItems: 'center',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
  },
  streakMonthDotActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  streakMonthDotMultiple: {
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondary,
  },
  streakMonthDotToday: {
    borderWidth: 1,
    borderColor: COLORS.text,
  },
  streakDayWrap: {
    width: '14.28%',
    alignItems: 'center',
    marginBottom: 8,
  },
  streakDayDot: {
    width: 20,
    height: 20,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  streakDayDotActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  streakDayDotMultiple: {
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondary,
  },
  streakDayDotToday: {
    borderColor: COLORS.text,
  },
  streakDayDotText: {
    color: COLORS.bg,
    fontSize: 11,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  streakDayLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    marginTop: 4,
    maxWidth: 40,
  },
  streakDayLabelActive: {
    color: COLORS.text,
  },
  streakDayLabelToday: {
    color: COLORS.primary,
  },
  backupCard: {
    backgroundColor: COLORS.surfaceRaised,
  },
  backupHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  backupIcon: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  backupCopy: {
    flex: 1,
  },
  backupStatsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
  },
  backupStat: {
    width: '25%',
    minHeight: 58,
    paddingRight: 8,
  },
  backupStatValue: {
    color: COLORS.primary,
    fontSize: 20,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  backupStatLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    marginTop: 5,
  },
  backupNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.successMuted,
    borderWidth: 1,
    borderColor: COLORS.success,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  backupNoticeText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
    marginLeft: 8,
  },
  backupActions: {
    gap: 10,
  },
  backupActionButton: {
    width: '100%',
  },
  backupModalOverlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'center',
    padding: 20,
  },
  backupModal: {
    maxHeight: '88%',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 24,
    padding: 22,
  },
  backupModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  backupModalTitleWrap: {
    flex: 1,
    marginRight: 12,
  },
  backupModalEyebrow: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0,
    marginBottom: 4,
  },
  backupModalTitle: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '900',
  },
  backupCloseButton: {
    width: 36,
    height: 36,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  backupTextArea: {
    minHeight: 220,
    maxHeight: 320,
    backgroundColor: COLORS.surfaceRaised,
    color: COLORS.text,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 14,
    marginTop: 14,
    marginBottom: 14,
    fontSize: 12,
    lineHeight: 17,
    textAlignVertical: 'top',
    fontFamily: 'monospace',
  },
  backupError: {
    color: COLORS.warning,
    fontSize: 12,
    fontWeight: '800',
    lineHeight: 18,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardHeaderLeft: {
    flex: 1,
    marginRight: 12,
  },
  cardHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 4,
  },
  cardText: {
    color: COLORS.textSec,
    fontSize: 13,
    lineHeight: 18,
  },
  emptyBlock: {
    minHeight: 160,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    color: COLORS.textSec,
    fontSize: 13,
    marginTop: 10,
    textAlign: 'center',
  },
  targetList: {
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 10,
  },
  targetRow: {
    minHeight: 42,
    paddingVertical: 6,
  },
  targetTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  targetBarTrack: {
    height: 5,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    marginTop: 7,
  },
  targetBarFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: COLORS.primary,
  },
  targetLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  targetDot: {
    width: 11,
    height: 11,
    borderRadius: 999,
    backgroundColor: COLORS.primary,
    marginRight: 10,
  },
  targetName: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
  },
  targetMeta: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  targetValue: {
    color: COLORS.secondary,
    fontSize: 13,
    fontWeight: '900',
    marginLeft: 12,
  },
  inlineToggleButton: {
    minHeight: 44,
    borderRadius: DESIGN.buttonRadius,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surfaceAlt,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    marginBottom: 4,
    paddingHorizontal: 12,
  },
  inlineToggleText: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '900',
    marginRight: 6,
  },
  prSummaryCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceRaised,
    borderColor: COLORS.borderStrong,
    gap: 10,
  },
  prSummaryBlock: {
    flex: 1,
    minHeight: 76,
    borderRadius: DESIGN.cardRadius,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    padding: 12,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '900',
    marginTop: 0,
    marginBottom: 0,
  },
  prCard: {
    backgroundColor: COLORS.surfaceRaised,
  },
  maxWeight: {
    color: COLORS.success,
    fontWeight: '800',
    fontSize: 16,
    textAlign: 'right',
  },
  expandedBlock: {
    marginTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 14,
  },
  expandedLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0,
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  repRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  repChip: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  repChipText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '700',
  },
  repValue: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '800',
  },
});

export default StatsView;
