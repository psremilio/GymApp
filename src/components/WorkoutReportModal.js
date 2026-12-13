import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, DESIGN } from '../logic/theme';
import { formatGermanText, formatMuscleLabel } from '../logic/displayLabels';
import { buildTrainingStreakMilestone } from '../logic/workoutSummary';
import BodyModel from './BodyModel';
import Card from './Card';
import Button from './Button';
import { CountUpText, FadeSlideIn, GrowBarFill, PopIn, isReduceMotionEnabled } from './motion';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const getScoreTone = (score = 0) => {
  if (score >= 80) return COLORS.success;
  if (score >= 55) return COLORS.primary;
  return COLORS.warning;
};

// Grosser animierter Score-Ring: das visuelle Herzstueck des Belohnungsmoments.
const ScoreRing = ({ score = 0 }) => {
  const size = 132;
  const stroke = 11;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const safeScore = Math.max(0, Math.min(100, Number(score) || 0));
  const tone = getScoreTone(safeScore);
  const progress = useRef(new Animated.Value(isReduceMotionEnabled() ? safeScore : 0)).current;

  useEffect(() => {
    if (isReduceMotionEnabled()) {
      progress.setValue(safeScore);
      return;
    }
    Animated.timing(progress, {
      toValue: safeScore,
      duration: 1100,
      delay: 250,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [progress, safeScore]);

  return (
    <View
      style={styles.scoreRing}
      accessible
      accessibilityLabel={`Trainingsscore ${safeScore} von 100`}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke={COLORS.surfaceAlt} strokeWidth={stroke} fill="none" />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={tone}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={progress.interpolate({
            inputRange: [0, 100],
            outputRange: [circumference, 0],
          })}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={styles.scoreRingCenter}>
        <CountUpText value={safeScore} delay={250} duration={1100} style={[styles.scoreRingValue, { color: tone }]} />
        <Text style={styles.scoreRingLabel}>Score</Text>
      </View>
    </View>
  );
};

const HEAT_SCALE = [
  { label: '100%', note: 'stärkste Zone', color: '#B9F45C' },
  { label: '75%', note: 'sehr hoch', color: '#68D97E' },
  { label: '50%', note: 'moderat', color: '#1D8D78' },
  { label: '25%', note: 'leicht', color: '#10302C' },
  { label: '0%', note: 'kaum Last', color: '#171717' },
];

const EXERCISE_DETAIL_PREVIEW_COUNT = 3;

const formatDuration = (seconds = 0) => {
  const mins = Math.max(0, Math.round(seconds / 60));
  if (mins < 60) return `${mins} min`;
  const hours = Math.floor(mins / 60);
  const rest = mins % 60;
  return rest > 0 ? `${hours}h ${rest}m` : `${hours}h`;
};

const formatCompactNumber = (value = 0) => {
  const numeric = Math.round(Number(value) || 0);
  if (numeric >= 1000) return `${Math.round(numeric / 100) / 10}k`;
  return String(numeric);
};

const buildFallbackSummary = (report) => ({
  headline: 'Training gespeichert',
  subtitle: report.topTargets?.[0]
    ? `${formatGermanText(report.topTargets[0].label)} war heute dein stärkster Reiz.`
    : 'Dein Training wurde gespeichert.',
  duration: report.duration,
  exerciseCount: report.exerciseReports?.length || 0,
  setCount: report.exerciseReports?.reduce((sum, exercise) => sum + (exercise.validSets || 0), 0) || 0,
  totalVolume: 0,
  streak: report.streak || { current: 1, best: 1, sessionsLast7Days: 1 },
  highlights: [
    {
      id: 'sets',
      label: 'Sätze',
      value: String(report.exerciseReports?.reduce((sum, exercise) => sum + (exercise.validSets || 0), 0) || 0),
      detail: `${report.exerciseReports?.length || 0} Übungen`,
      icon: 'check-circle',
    },
    {
      id: 'reiz',
      label: 'Reizscore',
      value: String(report.totalLoad || 0),
      detail: 'Training',
      icon: 'activity',
    },
    {
      id: 'streak',
      label: 'Serie',
      value: String(report.streak?.current || 1),
      detail: (report.streak?.current || 1) === 1 ? 'Trainingstag' : 'Tage am Stück',
      icon: 'zap',
    },
  ],
  wins: report.topTargets?.[0]
    ? [`${formatGermanText(report.topTargets[0].label)}: ${Math.round(report.topTargets[0].shareOfWorkout * 100)}% Anteil an der Einheit.`]
    : [],
  analysis: {
    score: 70,
    status: 'Solide Einheit',
    strengths: [{
      id: 'saved',
      title: 'Training gespeichert',
      text: 'Die Einheit ist gespeichert und kann in Belastungsübersicht, Verlauf und Bestleistungen ausgewertet werden.',
      icon: 'check-circle',
    }],
    deficits: [{
      id: 'fallback',
      title: 'Noch wenig Vergleichsdaten',
      text: 'Für eine tiefere Defizit-Analyse braucht die App mehrere sauber erfasste Einheiten.',
      icon: 'info',
    }],
    nextAction: {
      title: 'Nächster Schritt',
      text: 'Beim nächsten Training denselben Ablauf sauber wiederholen oder als Vorlage speichern.',
      icon: 'corner-up-right',
    },
    scoreFactors: [
      { id: 'fallback-log', label: 'Training', value: 'gespeichert', tone: 'neutral' },
      { id: 'fallback-data', label: 'Daten', value: 'wenig', tone: 'warning' },
    ],
    scoreNote: 'Score aus Training, Reizscore und vorhandenen Vergleichsdaten.',
    scoreGuidance: {
      title: 'Score-Einordnung',
      text: 'Der Score ist eine Einordnung für die nächste Entscheidung, kein Druckwert. Erst sauber wiederholen, dann steigern.',
      tone: 'neutral',
    },
  },
});

const getPlanCompareStatusLabel = (status) => ({
  done: 'Erfüllt',
  extra: 'Extra',
  partial: 'Teilweise',
  missed: 'Offen',
}[status] || 'Offen');

const summarizeAnalysisItems = (items = []) => (
  items
    .slice(0, 3)
    .map((item) => item.title)
    .filter(Boolean)
    .join(', ')
);

const summarizeScoreFactors = (items = []) => (
  items
    .slice(0, 4)
    .map((item) => `${item.label} ${item.value}`)
    .filter(Boolean)
    .join(', ')
);

const formatWorkoutReportTitle = (name = 'Training') => {
  const formatted = formatGermanText(name || 'Training').replace(/\s+/g, ' ').trim();
  const withoutSuffix = formatted.replace(/\s+Training$/i, '').trim();
  const parts = withoutSuffix.split('+').map((part) => part.trim()).filter(Boolean);
  if (parts.length <= 3) return formatted;
  return `${parts.slice(0, 2).join(' + ')} + ${parts.length - 2} weitere Bereiche`;
};

const WorkoutReportModal = ({ visible, report, onClose, onSavePreset, onLogFood, presetExists = false }) => {
  const [saved, setSaved] = useState(false);
  const [showAllExerciseDetails, setShowAllExerciseDetails] = useState(false);

  useEffect(() => {
    if (visible) {
      setSaved(false);
      setShowAllExerciseDetails(false);
    }
  }, [visible, report?.finishedAt]);

  if (!report) return null;

  const topTargets = report.topTargets.slice(0, 8);
  const exerciseReports = Array.isArray(report.exerciseReports) ? report.exerciseReports : [];
  const visibleExerciseReports = showAllExerciseDetails
    ? exerciseReports
    : exerciseReports.slice(0, EXERCISE_DETAIL_PREVIEW_COUNT);
  const hiddenExerciseDetailCount = Math.max(0, exerciseReports.length - visibleExerciseReports.length);
  const planComparison = report.planComparison;
  const canSavePreset = Boolean(onSavePreset && report.exerciseIds?.length);
  const finishSummary = report.finishSummary || buildFallbackSummary(report);
  const reportTitle = formatWorkoutReportTitle(report.workoutName);
  const highlights = finishSummary.highlights || [];
  const wins = finishSummary.wins || [];
  const analysis = finishSummary.analysis || buildFallbackSummary(report).analysis;
  const scoreFactors = analysis.scoreFactors || [];
  const scoreNote = analysis.scoreNote || 'Score aus Plan, gültigen Sätzen, Bestleistungen und Belastungsbalance.';
  const scoreGuidance = analysis.scoreGuidance || null;
  const scoreBasisAccessibilityLabel = [
    'Score-Basis',
    scoreNote,
    scoreFactors.length ? summarizeScoreFactors(scoreFactors) : null,
  ].filter(Boolean).join(': ');
  const currentStreak = finishSummary.streak?.current || 1;
  const bestStreak = finishSummary.streak?.best || currentStreak;
  const sessionsLast7Days = finishSummary.streak?.sessionsLast7Days || 1;
  const weekBadgeText = sessionsLast7Days === 1 ? 'Einheit' : 'Einheiten';
  const currentStreakLabel = currentStreak === 1 ? '1 Trainingstag' : `${currentStreak} Tage am Stück`;
  const bestStreakLabel = bestStreak === 1 ? '1 Trainingstag' : `${bestStreak} Tage`;
  const streakMilestone = finishSummary.streak?.milestone || buildTrainingStreakMilestone(currentStreak);
  const streakMilestonePercent = Math.round((streakMilestone.progress || 0) * 100);
  const reportSummaryAccessibilityLabel = [
    `Trainingsreport Zusammenfassung: ${finishSummary.headline}`,
    finishSummary.subtitle,
    `Dauer ${formatDuration(report.duration)}`,
    `Trainingsserie ${currentStreakLabel}, Bestwert ${bestStreakLabel}`,
    `Analyse ${analysis.status}, Score ${analysis.score}`,
  ].filter(Boolean).join('. ');
  const reportStreakAccessibilityLabel = (
    `Trainingsserie: aktuell ${currentStreakLabel}, Bestwert ${bestStreakLabel}, ${sessionsLast7Days} ${weekBadgeText} in den letzten 7 Tagen. Serienziel: ${formatGermanText(streakMilestone.title)}. ${formatGermanText(streakMilestone.body)}`
  );
  const reportOverviewAccessibilityLabel = [
    `Trainingsreport Belastung: Reizscore ${report.totalLoad}`,
    `${report.topTargets.length} Zielbereiche`,
    `Volumen ${finishSummary.totalVolume > 0 ? formatCompactNumber(finishSummary.totalVolume) : finishSummary.totalReps || 0}`,
  ].join('. ');
  const workoutAnalysisAccessibilityLabel = [
    `Trainingsanalyse: ${analysis.status}`,
    `Score ${analysis.score} von 100`,
    scoreNote,
    scoreFactors.length ? `Score-Basis: ${summarizeScoreFactors(scoreFactors)}` : null,
    scoreGuidance?.text ? `${scoreGuidance.title || 'Score-Einordnung'}: ${scoreGuidance.text}` : null,
    (analysis.strengths || []).length ? `Stärken: ${summarizeAnalysisItems(analysis.strengths)}` : null,
    (analysis.deficits || []).length ? `Verbessern: ${summarizeAnalysisItems(analysis.deficits)}` : null,
    analysis.nextAction?.text ? `Nächster Schritt: ${analysis.nextAction.text}` : null,
  ].filter(Boolean).join('. ');
  const planComparisonAccessibilityLabel = planComparison ? [
    `Plan-Ist-Vergleich: ${planComparison.completedSets} von ${planComparison.plannedSets} geplanten Sätzen`,
    `${planComparison.completedExercises} von ${planComparison.plannedExercises} geplanten Übungen begonnen`,
    `Erledigt ${Math.round((planComparison.completionRatio || 0) * 100)} Prozent`,
    planComparison.extraSets > 0 ? `${planComparison.extraSets} zusätzliche Sätze` : null,
  ].filter(Boolean).join('. ') : '';
  const getPlanCompareRowAccessibilityLabel = (row) => (
    `${formatGermanText(row.name)}: ${row.completedSets} von ${row.plannedSets} geplanten Sätzen, Status ${getPlanCompareStatusLabel(row.status)}`
  );

  return (
    <Modal visible={visible} animationType="slide" transparent={false} presentationStyle="fullScreen" onRequestClose={onClose}>
      <View style={styles.modalContainer}>
        <SafeAreaView style={styles.sheet} edges={['top', 'right', 'bottom', 'left']} accessibilityViewIsModal testID="workout-report-screen">
          <ScrollView
            style={styles.reportScroll}
            contentContainerStyle={styles.reportScrollContent}
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled
            scrollEnabled
            bounces
            overScrollMode="always"
            removeClippedSubviews={false}
            showsVerticalScrollIndicator
            contentInsetAdjustmentBehavior="automatic"
          >
            <View style={styles.header}>
              <View style={styles.headerContent}>
                <Text style={styles.eyebrow} accessibilityRole="header">Trainingsreport</Text>
                <Text
                  style={styles.title}
                  numberOfLines={3}
                  adjustsFontSizeToFit
                  minimumFontScale={0.78}
                >
                  {reportTitle}
                </Text>
                <Text style={styles.subtitle}>
                  {finishSummary.headline} - Dauer: {formatDuration(report.duration)}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={onClose}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="Trainingsreport schließen"
                accessibilityHint="Schließt den Trainingsreport"
                hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
              >
                <Feather name="x" size={18} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.content}>
            <Card
              style={styles.finishHeroCard}
              accessible
              accessibilityLiveRegion="polite"
              accessibilityLabel={reportSummaryAccessibilityLabel}
              aria-live="polite"
            >
              <View style={styles.finishHeroTop}>
                <PopIn delay={80} style={styles.finishIconShell}>
                  <Feather name={finishSummary.prBroken ? 'award' : 'check'} size={24} color={COLORS.bg} />
                </PopIn>
                <FadeSlideIn delay={40} style={styles.finishHeroTextWrap} distance={8}>
                  <Text style={styles.finishEyebrow}>Training abgeschlossen</Text>
                  <Text style={styles.finishTitle}>{finishSummary.headline}</Text>
                </FadeSlideIn>
              </View>

              <View style={styles.scoreHeroRow}>
                <FadeSlideIn delay={150} distance={6}>
                  <ScoreRing score={analysis.score} />
                </FadeSlideIn>
                <FadeSlideIn delay={220} style={styles.scoreHeroCopy} distance={8}>
                  <Text style={styles.scoreHeroStatus}>{analysis.status}</Text>
                  <Text style={styles.finishSubtitle}>{finishSummary.subtitle}</Text>
                  {finishSummary.prBroken ? (
                    <PopIn delay={500} style={styles.prBanner}>
                      <MaterialCommunityIcons name="trophy" size={15} color={COLORS.secondary} />
                      <Text style={styles.prBannerText}>Neue Bestleistung</Text>
                    </PopIn>
                  ) : null}
                </FadeSlideIn>
              </View>

              {analysis.nextAction?.text ? (
                <View style={styles.nextStepZone} testID="report-next-step" accessible accessibilityLabel={`Nächster Schritt: ${formatGermanText(analysis.nextAction.text)}`}>
                  <Feather name="corner-up-right" size={16} color={COLORS.secondary} />
                  <View style={styles.nextStepCopy}>
                    <Text style={styles.nextStepLabel}>Nächster Schritt</Text>
                    <Text style={styles.nextStepText}>{formatGermanText(analysis.nextAction.text)}</Text>
                  </View>
                </View>
              ) : null}

              {canSavePreset || onLogFood ? (
                <View style={styles.reportActionZone} testID="report-actions">
                  {canSavePreset ? (
                    <Button
                      label={saved ? 'Vorlage gespeichert' : presetExists ? 'Vorlage aktualisieren' : 'Als Vorlage speichern'}
                      icon={saved ? 'check' : 'bookmark'}
                      variant={saved ? 'secondary' : 'primary'}
                      onPress={() => {
                        onSavePreset(report.workoutName || 'Trainingsvorlage');
                        setSaved(true);
                      }}
                      disabled={saved}
                      accessibilityHint={saved ? 'Diese Einheit wurde bereits als Vorlage gespeichert' : presetExists ? 'Überschreibt die gleichnamige Vorlage mit den Übungen dieser Einheit' : 'Speichert diese Einheit als wiederverwendbare Trainingsvorlage'}
                      style={styles.reportActionButton}
                    />
                  ) : null}
                  {onLogFood ? (
                    <Button
                      label="Essen nachtragen"
                      icon="plus"
                      variant="secondary"
                      onPress={onLogFood}
                      accessibilityHint="Schließt den Report und öffnet die Ernährung"
                      style={styles.reportActionButton}
                    />
                  ) : null}
                </View>
              ) : null}

              <View style={styles.highlightGrid}>
                {highlights.map((item, index) => {
                  const numericValue = Number(item.value);
                  const isNumeric = Number.isFinite(numericValue);
                  return (
                    <FadeSlideIn
                      key={item.id}
                      delay={300 + index * 90}
                      distance={10}
                      style={styles.highlightCard}
                    >
                      <View style={styles.highlightIconRow}>
                        <Feather name={item.icon || 'activity'} size={15} color={COLORS.primary} />
                        <Text style={styles.highlightLabel}>{item.label}</Text>
                      </View>
                      {isNumeric ? (
                        <CountUpText
                          value={numericValue}
                          delay={300 + index * 90}
                          duration={800}
                          style={styles.highlightValue}
                        />
                      ) : (
                        <Text style={styles.highlightValue}>{item.value}</Text>
                      )}
                      <Text style={styles.highlightDetail}>{item.detail}</Text>
                    </FadeSlideIn>
                  );
                })}
              </View>

              <View
                style={styles.streakStrip}
                accessible
                accessibilityLabel={reportStreakAccessibilityLabel}
              >
                <View style={styles.streakTitleRow}>
                  <MaterialCommunityIcons
                    name="fire"
                    size={22}
                    color={currentStreak > 1 ? COLORS.warning : COLORS.textMuted}
                    style={styles.streakFlame}
                  />
                  <View>
                    <Text style={styles.streakLabel}>Trainingsserie</Text>
                    <Text style={styles.streakValue}>
                      {currentStreak} aktuell · Bestwert {bestStreak}
                    </Text>
                  </View>
                </View>
                <PopIn delay={550} style={styles.weekBadge}>
                  <Text style={styles.weekBadgeValue}>{sessionsLast7Days}</Text>
                  <Text style={styles.weekBadgeText}>{weekBadgeText}</Text>
                </PopIn>
              </View>

              <View
                style={styles.streakMilestoneCard}
                accessible
                accessibilityLabel={`Serienziel: ${formatGermanText(streakMilestone.title)}. ${formatGermanText(streakMilestone.body)} Fortschritt ${streakMilestonePercent} Prozent.`}
              >
                <View style={styles.streakMilestoneTop}>
                  <View>
                    <Text style={styles.streakLabel}>Serienziel</Text>
                    <Text style={styles.streakValue}>{formatGermanText(streakMilestone.title)}</Text>
                  </View>
                  <Text style={styles.streakMilestonePercent}>{streakMilestonePercent}%</Text>
                </View>
                <Text style={styles.streakMilestoneText}>{formatGermanText(streakMilestone.body)}</Text>
                <View style={styles.streakMilestoneTrack}>
                  <GrowBarFill percent={streakMilestonePercent} delay={250} style={styles.streakMilestoneFill} />
                </View>
              </View>

              <View
                style={styles.analysisPanel}
                accessible
                accessibilityLabel={workoutAnalysisAccessibilityLabel}
              >
                <View style={styles.analysisHeader}>
                  <View>
                    <Text style={styles.analysisEyebrow}>Analyse</Text>
                    <Text style={styles.analysisTitle}>{analysis.status}</Text>
                  </View>
                  <View style={styles.analysisScorePill}>
                    <CountUpText value={analysis.score} delay={200} duration={900} style={styles.analysisScoreValue} />
                    <Text style={styles.analysisScoreLabel}>Score</Text>
                  </View>
                </View>

                <View
                  style={styles.scoreBasisBlock}
                  accessible
                  accessibilityLabel={scoreBasisAccessibilityLabel}
                >
                  <Text style={styles.scoreBasisTitle}>Score-Basis</Text>
                  {scoreNote ? (
                    <Text style={styles.scoreBasisText}>{scoreNote}</Text>
                  ) : null}
                  {scoreFactors.length > 0 ? (
                    <View style={styles.scoreFactorGrid}>
                      {scoreFactors.map((item) => (
                        <View
                          key={item.id || `${item.label}-${item.value}`}
                          style={[
                            styles.scoreFactorChip,
                            item.tone === 'positive' && styles.scoreFactorChipPositive,
                            item.tone === 'warning' && styles.scoreFactorChipWarning,
                          ]}
                        >
                          <Text style={styles.scoreFactorLabel}>{item.label}</Text>
                          <Text style={styles.scoreFactorValue}>{item.value}</Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                </View>

                {scoreGuidance ? (
                  <View
                    style={[
                      styles.scoreGuidanceBlock,
                      scoreGuidance.tone === 'positive' && styles.scoreGuidanceBlockPositive,
                      scoreGuidance.tone === 'warning' && styles.scoreGuidanceBlockWarning,
                    ]}
                    accessible
                    accessibilityLabel={`${scoreGuidance.title || 'Score-Einordnung'}: ${scoreGuidance.text}`}
                  >
                    <View style={styles.scoreGuidanceIcon}>
                      <Feather name="compass" size={14} color={COLORS.bg} />
                    </View>
                    <View style={styles.analysisItemTextWrap}>
                      <Text style={styles.scoreGuidanceTitle}>{scoreGuidance.title || 'Score-Einordnung'}</Text>
                      <Text style={styles.scoreGuidanceText}>{scoreGuidance.text}</Text>
                    </View>
                  </View>
                ) : null}

                <View style={styles.analysisColumns}>
                  <View style={styles.analysisColumn}>
                    <Text style={styles.analysisColumnTitle}>Was gut war</Text>
                    {(analysis.strengths || []).slice(0, 3).map((item) => (
                      <View key={item.id || item.title} style={styles.analysisItem}>
                        <View style={styles.analysisGoodIcon}>
                          <Feather name={item.icon || 'check'} size={13} color={COLORS.bg} />
                        </View>
                        <View style={styles.analysisItemTextWrap}>
                          <Text style={styles.analysisItemTitle}>{item.title}</Text>
                          <Text style={styles.analysisItemText}>{item.text}</Text>
                        </View>
                      </View>
                    ))}
                  </View>

                  <View style={styles.analysisColumn}>
                    <Text style={styles.analysisColumnTitle}>Verbessern</Text>
                    {(analysis.deficits || []).slice(0, 3).map((item) => (
                      <View key={item.id || item.title} style={styles.analysisItem}>
                        <View style={styles.analysisDeficitIcon}>
                          <Feather name={item.icon || 'alert-circle'} size={13} color={COLORS.bg} />
                        </View>
                        <View style={styles.analysisItemTextWrap}>
                          <Text style={styles.analysisItemTitle}>{item.title}</Text>
                          <Text style={styles.analysisItemText}>{item.text}</Text>
                        </View>
                      </View>
                    ))}
                  </View>
                </View>

                {/* Der naechste Schritt steht prominent oben (report-next-step); hier nur ohne Text als Rueckfall. */}
                {analysis.nextAction && !analysis.nextAction.text ? (
                  <View style={styles.nextActionRow}>
                    <View style={styles.nextActionIcon}>
                      <Feather name={analysis.nextAction.icon || 'corner-up-right'} size={15} color={COLORS.bg} />
                    </View>
                    <View style={styles.analysisItemTextWrap}>
                      <Text style={styles.nextActionTitle}>{analysis.nextAction.title}</Text>
                      <Text style={styles.nextActionText}>{analysis.nextAction.text}</Text>
                    </View>
                  </View>
                ) : null}
              </View>

              {wins.length > 0 && (
                <View style={styles.winList}>
                  {wins.map((win) => (
                    <View key={win} style={styles.winRow}>
                      <Feather name="star" size={14} color={COLORS.secondary} />
                      <Text style={styles.winText}>{win}</Text>
                    </View>
                  ))}
                </View>
              )}
            </Card>

            <View style={styles.sectionRow}>
              <Text style={styles.sectionTitle}>Auf einen Blick</Text>
            </View>
            <Card style={styles.heroCard}>
              <View
                style={styles.kpiRow}
                accessible
                accessibilityLabel={reportOverviewAccessibilityLabel}
              >
                <View style={styles.kpiCard}>
                  <Text style={styles.kpiLabel}>Reizscore</Text>
                  <Text style={styles.kpiValue}>{report.totalLoad}</Text>
                </View>
                <View style={styles.kpiCard}>
                  <Text style={styles.kpiLabel}>Ziele</Text>
                  <Text style={[styles.kpiValue, { color: COLORS.secondary }]}>{report.topTargets.length}</Text>
                </View>
                <View style={styles.kpiCard}>
                  <Text style={styles.kpiLabel}>Volumen</Text>
                  <Text style={[styles.kpiValue, { color: COLORS.warning }]}>
                    {finishSummary.totalVolume > 0 ? formatCompactNumber(finishSummary.totalVolume) : finishSummary.totalReps || 0}
                  </Text>
                </View>
              </View>

              <View style={styles.heatmapRow}>
                <View style={styles.heatmapBody}>
                  <BodyModel
                    subMuscleHeatmap={report.subMuscleIntensity}
                    muscleIntensity={report.muscleIntensity}
                    showLegend={false}
                    showHoverBadge={false}
                  />
                </View>

                <View style={styles.legendCard}>
                  <Text style={styles.legendTitle}>Legende</Text>
                  {HEAT_SCALE.map((entry) => (
                    <View key={entry.label} style={styles.legendRow}>
                      <View style={[styles.legendSwatch, { backgroundColor: entry.color }]} />
                      <View>
                        <Text style={styles.legendValue}>{entry.label}</Text>
                        <Text style={styles.legendNote}>{entry.note}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>

              <Text style={styles.noteText}>
                100% bedeutet die stärkste Zone dieser Einheit. Die Karte zeigt sofort, was du heute wirklich belastet hast.
              </Text>
            </Card>

            {planComparison ? (
              <>
                <View style={styles.sectionRow}>
                  <Text style={styles.sectionTitle}>Plan-Ist-Vergleich</Text>
                </View>
                <Card style={styles.planCompareCard}>
                  <View
                    style={styles.planCompareSummary}
                    accessible
                    accessibilityLabel={planComparisonAccessibilityLabel}
                  >
                    <View style={styles.planCompareKpi}>
                      <Text style={styles.kpiLabel}>Sätze</Text>
                      <Text style={styles.planCompareValue}>{planComparison.completedSets}/{planComparison.plannedSets}</Text>
                    </View>
                    <View style={styles.planCompareKpi}>
                      <Text style={styles.kpiLabel}>Übungen</Text>
                      <Text style={styles.planCompareValue}>{planComparison.completedExercises}/{planComparison.plannedExercises}</Text>
                    </View>
                    <View style={styles.planCompareKpi}>
                      <Text style={styles.kpiLabel}>Erledigt</Text>
                      <Text style={styles.planCompareValue}>{Math.round((planComparison.completionRatio || 0) * 100)}%</Text>
                    </View>
                  </View>

                  {planComparison.rows.slice(0, 5).map((row) => (
                    <View
                      key={row.id || row.name}
                      style={styles.planCompareRow}
                      accessible
                      accessibilityLabel={getPlanCompareRowAccessibilityLabel(row)}
                    >
                      <View style={styles.planCompareExercise}>
                        <Text style={styles.planCompareName}>{formatGermanText(row.name)}</Text>
                        <Text style={styles.planCompareMeta}>{row.completedSets} von {row.plannedSets} geplanten Sätzen</Text>
                      </View>
                      <View style={[
                        styles.planCompareStatus,
                        row.status === 'done' && styles.planCompareStatusDone,
                        row.status === 'partial' && styles.planCompareStatusPartial,
                        row.status === 'missed' && styles.planCompareStatusMissed,
                      ]}>
                        <Text style={[
                          styles.planCompareStatusText,
                          row.status === 'done' && styles.planCompareStatusDoneText,
                          row.status === 'missed' && styles.planCompareStatusMissedText,
                        ]}>
                          {getPlanCompareStatusLabel(row.status)}
                        </Text>
                      </View>
                    </View>
                  ))}
                </Card>
              </>
            ) : null}

            <View style={styles.sectionRow}>
              <Text style={styles.sectionTitle}>Stärkste Zielbereiche</Text>
            </View>
            <Card style={styles.listCard}>
              {topTargets.length === 0 ? (
                <Text style={styles.emptyText}>Noch keine Daten für dieses Training.</Text>
              ) : (
                topTargets.map((target, index) => (
                  <View key={target.subMuscleId} style={[styles.targetRow, index === topTargets.length - 1 && styles.targetRowLast]}>
                    <View style={styles.targetTopRow}>
                      <View style={styles.targetLeft}>
                        <View style={[styles.targetDot, { opacity: Math.max(0.25, target.intensity) }]} />
                        <View>
                          <Text style={styles.targetLabel}>{formatGermanText(target.label)}</Text>
                          <Text style={styles.targetMeta}>{formatMuscleLabel(target.muscle)}</Text>
                        </View>
                      </View>
                      <View style={styles.targetRight}>
                        <Text style={styles.targetValue}>{Math.round(target.intensity * 100)}% Belastung</Text>
                        <Text style={styles.targetShare}>{Math.round(target.shareOfWorkout * 100)}% Anteil</Text>
                      </View>
                    </View>
                    <View style={styles.targetBarTrack}>
                      <GrowBarFill
                        percent={Math.round(target.intensity * 100)}
                        delay={150 + index * 60}
                        style={styles.targetBarFill}
                      />
                    </View>
                  </View>
                ))
              )}
            </Card>

            <View style={styles.sectionRow}>
              <View style={styles.sectionHeaderLine}>
                <View style={styles.sectionTitleWrap}>
                  <Text style={styles.sectionTitle}>Übungsbeitrag</Text>
                  {exerciseReports.length > EXERCISE_DETAIL_PREVIEW_COUNT ? (
                    <Text style={styles.sectionSubtitle}>
                      Die wichtigsten Übungen zuerst, Details nur bei Bedarf.
                    </Text>
                  ) : null}
                </View>
                {exerciseReports.length > EXERCISE_DETAIL_PREVIEW_COUNT ? (
                  <TouchableOpacity
                    style={styles.reportToggleButton}
                    onPress={() => setShowAllExerciseDetails((current) => !current)}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel={showAllExerciseDetails ? 'Weniger Übungsbeiträge anzeigen' : 'Alle Übungsbeiträge anzeigen'}
                    accessibilityState={{ expanded: showAllExerciseDetails }}
                    hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
                  >
                    <Text style={styles.reportToggleText}>{showAllExerciseDetails ? 'Weniger' : 'Alle'}</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
            {visibleExerciseReports.map((exercise) => (
              <Card key={exercise.id} style={styles.exerciseCard}>
                <View style={styles.exerciseHeader}>
                  <View style={styles.exerciseTitleWrap}>
                    <Text style={styles.exerciseTitle}>{formatGermanText(exercise.name)}</Text>
                    <Text style={styles.exerciseLoad}>{exercise.totalLoad} Reizscore - {exercise.validSets} gültige Sätze</Text>
                  </View>
                </View>
                <View style={styles.exerciseChips}>
                  {exercise.topTargets.slice(0, 4).map((target) => (
                    <View key={`${exercise.id}-${target.subMuscleId}`} style={styles.exerciseChip}>
                      <Text style={styles.exerciseChipText}>
                        {formatGermanText(target.label)} {Math.round(target.share * 100)}%
                      </Text>
                    </View>
                  ))}
                </View>
              </Card>
            ))}
            {!showAllExerciseDetails && hiddenExerciseDetailCount > 0 ? (
              <Text style={styles.compactReportHint}>
                {hiddenExerciseDetailCount} weitere Übungen ausgeblendet.
              </Text>
            ) : null}

            <Button
              label="Trainingsreport schließen"
              onPress={onClose}
              variant="secondary"
              accessibilityHint="Schließt den Trainingsreport"
              style={{ marginTop: 10 }}
            />
            </View>
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  nextStepZone: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 14,
    padding: 12,
    borderRadius: DESIGN.buttonRadius,
    backgroundColor: COLORS.secondaryMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  nextStepCopy: {
    flex: 1,
    minWidth: 0,
  },
  nextStepLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  nextStepText: {
    color: COLORS.text,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    marginTop: 2,
  },
  reportActionZone: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  reportActionButton: {
    flexGrow: 1,
    flexBasis: 160,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  sheet: {
    flex: 1,
    backgroundColor: COLORS.bg,
    paddingTop: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  headerContent: {
    flex: 1,
    marginRight: 14,
  },
  eyebrow: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  title: {
    color: COLORS.text,
    fontSize: 22,
    lineHeight: 29,
    fontWeight: '900',
    marginTop: 6,
  },
  subtitle: {
    color: COLORS.textSec,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  reportScroll: {
    flex: 1,
    minHeight: 0,
  },
  reportScrollContent: {
    flexGrow: 1,
    width: '100%',
    maxWidth: DESIGN.appMaxWidth + 40,
    alignSelf: 'center',
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 190,
    flexGrow: 1,
  },
  heroCard: {
    backgroundColor: COLORS.surfaceRaised,
  },
  finishHeroCard: {
    backgroundColor: COLORS.surfaceRaised,
    borderColor: COLORS.borderStrong,
    padding: DESIGN.cardPaddingLarge,
  },
  scoreHeroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 18,
  },
  scoreHeroCopy: {
    flex: 1,
    marginLeft: 18,
  },
  scoreHeroStatus: {
    color: COLORS.text,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '900',
    marginBottom: 4,
  },
  scoreRing: {
    width: 132,
    height: 132,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreRingCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreRingValue: {
    fontSize: 32,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  scoreRingLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    marginTop: 2,
  },
  prBanner: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 30,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.secondary,
    backgroundColor: COLORS.secondaryMuted,
    paddingHorizontal: 11,
    marginTop: 10,
  },
  prBannerText: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    marginLeft: 6,
  },
  streakTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  streakFlame: {
    marginRight: 10,
  },
  finishHeroTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  finishIconShell: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  finishHeroTextWrap: {
    flex: 1,
  },
  finishEyebrow: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  finishTitle: {
    color: COLORS.text,
    fontSize: 22,
    lineHeight: 27,
    fontWeight: '900',
  },
  finishSubtitle: {
    color: COLORS.textSec,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 5,
  },
  highlightGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  highlightCard: {
    width: '48.5%',
    minHeight: 104,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 13,
    marginBottom: 8,
  },
  highlightIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  highlightLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    marginLeft: 6,
  },
  highlightValue: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '900',
    marginTop: 10,
    fontVariant: ['tabular-nums'],
  },
  highlightDetail: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 3,
  },
  streakStrip: {
    minHeight: 64,
    backgroundColor: COLORS.primaryMuted,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 18,
    padding: 13,
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  streakLabel: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  streakValue: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
    marginTop: 4,
  },
  weekBadge: {
    minWidth: 58,
    minHeight: 46,
    borderRadius: 16,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  weekBadgeValue: {
    color: COLORS.primary,
    fontSize: 18,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  weekBadgeText: {
    color: COLORS.textSec,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  streakMilestoneCard: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 13,
    marginTop: 8,
  },
  streakMilestoneTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  streakMilestonePercent: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: '900',
  },
  streakMilestoneText: {
    color: COLORS.textSec,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 8,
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
  analysisPanel: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 20,
    padding: 14,
    marginTop: 12,
  },
  analysisHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  analysisEyebrow: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  analysisTitle: {
    color: COLORS.text,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '900',
    marginTop: 3,
  },
  analysisScorePill: {
    minWidth: 62,
    minHeight: 50,
    borderRadius: 17,
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    marginLeft: 10,
  },
  analysisScoreValue: {
    color: COLORS.primary,
    fontSize: 20,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  analysisScoreLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  scoreBasisBlock: {
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 11,
    marginBottom: 12,
  },
  scoreBasisTitle: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  scoreBasisText: {
    color: COLORS.textSec,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '700',
    marginTop: 4,
  },
  scoreFactorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 9,
  },
  scoreFactorChip: {
    minWidth: 76,
    minHeight: 46,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginRight: 8,
    marginBottom: 8,
  },
  scoreFactorChipPositive: {
    borderColor: COLORS.success,
  },
  scoreFactorChipWarning: {
    borderColor: COLORS.warning,
  },
  scoreFactorLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  scoreFactorValue: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
    marginTop: 3,
  },
  scoreGuidanceBlock: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
  },
  scoreGuidanceBlockPositive: {
    borderColor: COLORS.success,
  },
  scoreGuidanceBlockWarning: {
    borderColor: COLORS.warning,
  },
  scoreGuidanceIcon: {
    width: 28,
    height: 28,
    borderRadius: 10,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    marginTop: 1,
  },
  scoreGuidanceTitle: {
    color: COLORS.secondary,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  scoreGuidanceText: {
    color: COLORS.text,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 3,
    fontWeight: '800',
  },
  analysisColumns: {
    marginTop: 2,
  },
  analysisColumn: {
    marginBottom: 12,
  },
  analysisColumnTitle: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0,
    marginBottom: 8,
  },
  analysisItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 15,
    padding: 11,
    marginBottom: 8,
  },
  analysisGoodIcon: {
    width: 24,
    height: 24,
    borderRadius: 9,
    backgroundColor: COLORS.success,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    marginTop: 1,
  },
  analysisDeficitIcon: {
    width: 24,
    height: 24,
    borderRadius: 9,
    backgroundColor: COLORS.warning,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    marginTop: 1,
  },
  analysisItemTextWrap: {
    flex: 1,
  },
  analysisItemTitle: {
    color: COLORS.text,
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '900',
  },
  analysisItemText: {
    color: COLORS.textSec,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 3,
    fontWeight: '700',
  },
  nextActionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.primaryMuted,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 16,
    padding: 12,
  },
  nextActionIcon: {
    width: 28,
    height: 28,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  nextActionTitle: {
    color: COLORS.primary,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  nextActionText: {
    color: COLORS.text,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 3,
    fontWeight: '800',
  },
  winList: {
    marginTop: 12,
  },
  winRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 7,
  },
  winText: {
    color: COLORS.textSec,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '800',
    marginLeft: 8,
    flex: 1,
  },
  kpiRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  kpiCard: {
    width: '31.8%',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 12,
  },
  kpiLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  kpiValue: {
    color: COLORS.primary,
    fontSize: 24,
    fontWeight: '900',
    marginTop: 8,
  },
  heatmapRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  heatmapBody: {
    flex: 1,
  },
  legendCard: {
    width: 118,
    marginLeft: 12,
    justifyContent: 'center',
  },
  legendTitle: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 9,
  },
  legendSwatch: {
    width: 16,
    height: 16,
    borderRadius: 5,
    marginRight: 10,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  legendValue: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
  },
  legendNote: {
    color: COLORS.textSec,
    fontSize: 11,
    marginTop: 1,
  },
  noteText: {
    color: COLORS.textSec,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 10,
    textAlign: 'center',
  },
  sectionRow: {
    marginTop: 22,
    marginBottom: 10,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
  },
  sectionHeaderLine: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  sectionTitleWrap: {
    flex: 1,
  },
  sectionSubtitle: {
    color: COLORS.textMuted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 4,
  },
  reportToggleButton: {
    minHeight: 36,
    borderRadius: 12,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  reportToggleText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  compactReportHint: {
    color: COLORS.textMuted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
    textAlign: 'center',
  },
  listCard: {
    backgroundColor: COLORS.surfaceRaised,
  },
  planCompareCard: {
    backgroundColor: COLORS.surfaceRaised,
  },
  planCompareSummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  planCompareKpi: {
    width: '31.8%',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 12,
  },
  planCompareValue: {
    color: COLORS.primary,
    fontSize: 20,
    fontWeight: '900',
    marginTop: 5,
  },
  planCompareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 10,
    marginTop: 10,
  },
  planCompareExercise: {
    flex: 1,
    marginRight: 10,
  },
  planCompareName: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
  },
  planCompareMeta: {
    color: COLORS.textSec,
    fontSize: 12,
    marginTop: 3,
  },
  planCompareStatus: {
    minWidth: 76,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    paddingHorizontal: 9,
    paddingVertical: 7,
    alignItems: 'center',
  },
  planCompareStatusDone: {
    borderColor: '#1D5C40',
    backgroundColor: '#0F2419',
  },
  planCompareStatusPartial: {
    borderColor: '#5B4615',
    backgroundColor: '#241B0A',
  },
  planCompareStatusMissed: {
    borderColor: '#67263A',
    backgroundColor: '#231016',
  },
  planCompareStatusText: {
    color: COLORS.warning,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  planCompareStatusDoneText: {
    color: COLORS.success,
  },
  planCompareStatusMissedText: {
    color: COLORS.danger,
  },
  targetRow: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  targetTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  targetRowLast: {
    borderBottomWidth: 0,
  },
  targetLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  targetDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.secondary,
    marginRight: 12,
  },
  targetBarTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    marginTop: 8,
  },
  targetBarFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: COLORS.secondary,
  },
  targetLabel: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
  },
  targetMeta: {
    color: COLORS.textSec,
    fontSize: 12,
    marginTop: 2,
  },
  targetRight: {
    alignItems: 'flex-end',
  },
  targetValue: {
    color: COLORS.secondary,
    fontSize: 13,
    fontWeight: '800',
  },
  targetShare: {
    color: COLORS.textSec,
    fontSize: 11,
    marginTop: 2,
  },
  exerciseCard: {
    backgroundColor: COLORS.surfaceRaised,
  },
  exerciseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  exerciseTitleWrap: {
    flex: 1,
  },
  exerciseTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
  },
  exerciseLoad: {
    color: COLORS.textSec,
    fontSize: 12,
    marginTop: 4,
  },
  exerciseChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 12,
  },
  exerciseChip: {
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginRight: 8,
    marginBottom: 8,
  },
  exerciseChipText: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '700',
  },
  emptyText: {
    color: COLORS.textSec,
    fontSize: 13,
  },
});

export default WorkoutReportModal;
