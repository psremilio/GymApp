import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import { COLORS, DESIGN } from '../logic/theme';
import { CountUpText, FadeSlideIn, isReduceMotionEnabled } from '../components/motion';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
import { getSmartSuggestions } from '../logic/reducer';
import { getFitnessGoalOption } from '../logic/userProfile';
import { buildRecoveryMenuInsight, getRecoveryLoadState } from '../logic/recoveryAdvisor';
import { formatGermanText, formatMuscleLabel } from '../logic/displayLabels';
import Card from '../components/Card';
import Button from '../components/Button';
import { buildDailyTrainingSuggestion } from '../logic/dailySuggestion';
import { buildHistoryWorkoutReport } from '../logic/workoutSummary';
import { buildPresetWorkout, getRecentPresets } from '../logic/workoutPresets';
import { getBackupStatus } from '../logic/backupStatus';
import { buildExerciseCatalog } from '../logic/exerciseLibrary';
import { formatExerciseName } from '../logic/displayLabels';
import BodyModel from '../components/BodyModel';

const formatDuration = (seconds = 0) => {
  const mins = Math.max(0, Math.round(seconds / 60));
  if (mins < 60) return `${mins} min`;
  const hours = Math.floor(mins / 60);
  const rest = mins % 60;
  return rest > 0 ? `${hours}h ${rest}m` : `${hours}h`;
};

const getLocalDateKey = (timestamp = Date.now()) => {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const RECOVERY_STATUS_COLORS = {
  danger: COLORS.danger,
  warning: COLORS.warning,
  success: COLORS.success,
  neutral: COLORS.textMuted,
};

const ProgressRing = ({ progress = 0, label }) => {
  const size = 98;
  const stroke = 9;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const safeProgress = Math.max(0, Math.min(1, Number(progress) || 0));
  const animatedProgress = useRef(new Animated.Value(isReduceMotionEnabled() ? safeProgress : 0)).current;

  useEffect(() => {
    if (isReduceMotionEnabled()) {
      animatedProgress.setValue(safeProgress);
      return;
    }
    Animated.timing(animatedProgress, {
      toValue: safeProgress,
      duration: 750,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [animatedProgress, safeProgress]);

  return (
    <View style={styles.progressRing} accessible accessibilityLabel={`Tagesziel ${label}`}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke={COLORS.surfaceAlt} strokeWidth={stroke} fill="none" />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={COLORS.primary}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={animatedProgress.interpolate({
            inputRange: [0, 1],
            outputRange: [circumference, 0],
          })}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={styles.progressRingLabel}>
        <Text style={styles.progressRingValue}>{label}</Text>
      </View>
    </View>
  );
};

const getTimeGreeting = (date = new Date()) => {
  const hour = date.getHours();
  if (hour < 5) return 'Noch wach';
  if (hour < 11) return 'Guten Morgen';
  if (hour < 14) return 'Mahlzeit';
  if (hour < 18) return 'Guten Tag';
  return 'Guten Abend';
};

const HomeView = ({ state, dispatch, setView, onOpenFeedback, onOpenWorkoutReport }) => {
  const { width } = useWindowDimensions();
  const [recoveryMenuVisible, setRecoveryMenuVisible] = useState(false);
  const [suggestionNotice, setSuggestionNotice] = useState('');
  const wideLayout = width >= 760;
  const todayDateKey = getLocalDateKey();
  const todayFoodLog = useMemo(
    () => state.foodLog.filter((item) => (item.dateKey || getLocalDateKey(item.timestamp)) === todayDateKey),
    [state.foodLog, todayDateKey]
  );
  const todayCals = todayFoodLog.reduce((acc, item) => acc + item.kcal, 0);
  const kcalGoal = state.user.goals.kcal || 1;
  const progress = Math.min(todayCals / kcalGoal, 1);
  const remainingCals = Math.max(kcalGoal - todayCals, 0);
  // Zaehlt Uebungen mit Bestwert (frueher jede Gewicht/Wdh.-Kombination -> unverstaendlich hohe Zahl).
  const prCount = Object.values(state.prs || {}).filter(
    (pr) => pr && (pr.maxWeight > 0 || Object.keys(pr.repPRs || {}).length > 0)
  ).length;
  const exerciseCatalog = useMemo(() => buildExerciseCatalog(state.customExercises || []), [state.customExercises]);
  const dailySuggestion = useMemo(() => buildDailyTrainingSuggestion({
    history: state.history,
    muscleIntensity: state.muscleIntensity,
    user: state.user,
    exercises: exerciseCatalog,
  }), [state.history, state.muscleIntensity, state.user, exerciseCatalog]);
  const [dailyReasonsOpen, setDailyReasonsOpen] = useState(true);
  const lastHistoryReport = useMemo(() => {
    const last = (state.history || [])[state.history.length - 1];
    return last ? buildHistoryWorkoutReport(last) : null;
  }, [state.history]);
  const recentPresets = useMemo(() => getRecentPresets(state.workoutPresets, 3), [state.workoutPresets]);
  const backupStatus = getBackupStatus(state.user, state.history.length);
  const [backupReminderHidden, setBackupReminderHidden] = useState(false);
  const startPreset = (preset) => {
    const workout = buildPresetWorkout(preset, exerciseCatalog);
    if (!workout) return;
    dispatch({ type: 'MARK_WORKOUT_PRESET_STARTED', payload: preset.id });
    dispatch({ type: 'START_WORKOUT', payload: workout });
  };
  const startDailySuggestion = () => {
    if (dailySuggestion.workout) dispatch({ type: 'START_WORKOUT', payload: dailySuggestion.workout });
  };
  const recoveryCount = Object.keys(state.muscleIntensity || {}).length;
  const recoveryItems = useMemo(() => (
    Object.entries(state.muscleIntensity || {})
      .map(([muscle, intensity]) => ({
        muscle,
        intensity: Math.max(0, Math.min(1, intensity || 0)),
      }))
      .sort((a, b) => b.intensity - a.intensity)
  ), [state.muscleIntensity]);
  const recoveryMenuInsight = useMemo(() => (
    buildRecoveryMenuInsight({
      muscleIntensity: state.muscleIntensity,
      profile: state.user,
    })
  ), [state.muscleIntensity, state.user]);
  const topRecoveryItem = recoveryItems[0] || null;
  const topRecoveryState = topRecoveryItem ? getRecoveryLoadState(topRecoveryItem.intensity) : null;
  const recoveryHomeText = topRecoveryItem && recoveryCount > 0
    ? `${formatMuscleLabel(topRecoveryItem.muscle)} ${topRecoveryState.label}`
    : 'Noch kein Trainingsverlauf';
  const recoveryHomeColor = RECOVERY_STATUS_COLORS[topRecoveryState?.tone || 'neutral'] || COLORS.textMuted;
  const recoveryModalStatusLabel = topRecoveryItem && recoveryCount > 0
    ? `Regeneration: ${recoveryCount} belastete Bereiche. Stärkster Bereich ${formatMuscleLabel(topRecoveryItem.muscle)} ${topRecoveryState.label}.`
    : 'Regeneration: Noch kein Trainingsverlauf. Nach deinem ersten gespeicherten Training zeigt die App belastete Bereiche.';
  const recentWorkouts = state.history.slice(-3).reverse();
  const lastWorkoutReport = state.lastWorkoutReport;
  const currentStreak = lastWorkoutReport?.streak?.current || lastWorkoutReport?.finishSummary?.streak?.current || 0;
  const trainingSeriesMeta = currentStreak > 1
    ? `${currentStreak} Tage Serie`
    : currentStreak === 1
      ? 'Serie gestartet'
      : 'gesamte Trainings';
  const goalOption = getFitnessGoalOption(state.user?.fitnessGoal);
  const suggestion = useMemo(
    () => getSmartSuggestions(todayFoodLog, state.user.goals, state.foodDB),
    [todayFoodLog, state.foodDB, state.user.goals]
  );
  const nutritionEnabled = state.user?.enabledFeatures?.nutrition !== false;
  const statsEnabled = state.user?.enabledFeatures?.stats !== false;
  const cardioEnabled = state.user?.enabledFeatures?.running !== false;
  const hasSmartSuggestionAction = Boolean(suggestion.food && nutritionEnabled);
  const nutritionProgressPercent = Math.round(progress * 100);
  const nextTrainingLabel = currentStreak > 0
    ? currentStreak === 1
      ? '1 Tag aktiv'
      : `${currentStreak} Tage aktiv`
    : 'Plan offen';
  const smartSuggestionAccessibilityLabel = hasSmartSuggestionAction
    ? 'Ernährung zum Coach-Hinweis öffnen'
    : undefined;
  const smartSuggestionAccessibilityHint = hasSmartSuggestionAction
    ? 'Öffnet den Ernährungsbereich, damit du den Vorschlag bewusst eintragen kannst'
    : undefined;

  const openRecoveryTarget = (targetView) => {
    setRecoveryMenuVisible(false);
    setView(targetView);
  };

  const handleSmartSuggestionPress = () => {
    if (!hasSmartSuggestionAction) return;
    setSuggestionNotice('Öffne Ernährung zum Eintragen.');
    setView('nutrition');
  };

  const openRecentWorkoutReport = (workout) => {
    const report = buildHistoryWorkoutReport(workout);
    if (report && onOpenWorkoutReport) {
      onOpenWorkoutReport(report);
      return;
    }
    setView('stats');
  };

  return (
    <>
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>{getTimeGreeting()}</Text>
          <Text style={styles.username}>{state.user.name}</Text>
        </View>
        <View style={styles.headerActions}>
          {onOpenFeedback ? (
            <Pressable
              style={styles.headerSettingsButton}
              onPress={onOpenFeedback}
              accessibilityRole="button"
              accessibilityLabel="Idee oder Build-Kommentar festhalten"
              accessibilityHint="Öffnet einen lokalen Dialog für Ideen, Fehler und UI-Kommentare"
              hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
            >
              <Feather name="message-square" size={18} color={COLORS.secondary} />
            </Pressable>
          ) : null}
          <Pressable
            style={styles.headerSettingsButton}
            onPress={() => setView('settings')}
            accessibilityRole="button"
            accessibilityLabel="Einstellungen öffnen"
            accessibilityHint="Öffnet Profil, Sicherung und App-Einstellungen"
            hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
          >
            <Feather name="settings" size={18} color={COLORS.text} />
          </Pressable>
        </View>
      </View>

      <FadeSlideIn delay={0}>
      <Card style={styles.dailyCard} testID="daily-suggestion-card">
        <View style={styles.dailyHeader}>
          <View style={styles.dailyIcon}>
            <Feather name={dailySuggestion.mode === 'train' ? 'compass' : 'moon'} size={18} color={COLORS.primary} />
          </View>
          <View style={styles.dailyHeaderCopy}>
            <Text style={styles.dailyEyebrow}>Tagesvorschlag</Text>
            <Text style={styles.dailyTitle} accessibilityRole="header">{dailySuggestion.title}</Text>
          </View>
        </View>
        <Pressable
          onPress={() => setDailyReasonsOpen((open) => !open)}
          style={styles.dailyWhyToggle}
          accessibilityRole="button"
          accessibilityLabel={dailyReasonsOpen ? 'Begründung ausblenden' : 'Warum dieser Vorschlag? Begründung anzeigen'}
          accessibilityState={{ expanded: dailyReasonsOpen }}
        >
          <Text style={styles.dailyWhyText}>Warum?</Text>
          <Feather name={dailyReasonsOpen ? 'chevron-up' : 'chevron-down'} size={16} color={COLORS.textSec} />
        </Pressable>
        {dailyReasonsOpen ? (
          <View style={styles.dailyReasons} accessible accessibilityLabel={`Begründung: ${dailySuggestion.reasons.join(' ')}`}>
            {dailySuggestion.reasons.map((reason) => (
              <View key={reason} style={styles.dailyReasonRow}>
                <View style={styles.dailyReasonDot} />
                <Text style={styles.dailyReasonText}>{reason}</Text>
              </View>
            ))}
          </View>
        ) : null}
        {dailySuggestion.mode === 'train' && dailySuggestion.plan.length ? (
          <Text style={styles.dailyPlanText} numberOfLines={2}>
            {dailySuggestion.plan.map((exercise) => formatExerciseName(exercise.name)).join(' · ')}
          </Text>
        ) : null}
        <View style={styles.dailyActions}>
          {dailySuggestion.mode === 'done' && lastHistoryReport && onOpenWorkoutReport ? (
            <Button
              label="Report ansehen"
              icon="award"
              onPress={() => onOpenWorkoutReport(lastHistoryReport)}
              accessibilityLabel="Trainingsreport von heute ansehen"
              accessibilityHint="Öffnet den Report des heutigen Trainings"
              style={styles.dailyActionButton}
            />
          ) : null}
          {dailySuggestion.workout ? (
            <Button
              label={dailySuggestion.mode === 'train' ? 'Vorschlag starten' : 'Trotzdem trainieren'}
              icon="play"
              variant={dailySuggestion.mode === 'train' ? 'primary' : dailySuggestion.mode === 'done' ? 'ghost' : 'secondary'}
              onPress={startDailySuggestion}
              accessibilityLabel={`Tagesvorschlag ${dailySuggestion.focusLabel} starten`}
              accessibilityHint="Startet direkt ein Training mit den vorgeschlagenen Übungen"
              style={styles.dailyActionButton}
            />
          ) : null}
          {dailySuggestion.mode !== 'done' ? (
            <Button
              label="Selbst wählen"
              icon="sliders"
              variant="ghost"
              onPress={() => setView('planner')}
              accessibilityLabel="Im Planer selbst Muskeln und Equipment wählen"
              style={styles.dailyActionButton}
            />
          ) : null}
        </View>
      </Card>
      </FadeSlideIn>

      {backupStatus.shouldRemind && !backupReminderHidden ? (
        <View style={styles.backupReminder} testID="home-backup-reminder" accessible={false}>
          <Feather name="shield" size={16} color={COLORS.secondary} />
          <Text style={styles.backupReminderText}>
            {backupStatus.workoutsSinceBackup} Trainings seit der letzten Sicherung. Deine Daten liegen nur auf diesem Gerät.
          </Text>
          <Pressable
            onPress={() => setView('settings')}
            style={styles.backupReminderAction}
            accessibilityRole="button"
            accessibilityLabel="Jetzt Datensicherung erstellen"
            accessibilityHint="Öffnet die Einstellungen mit der Datensicherung"
          >
            <Text style={styles.backupReminderActionText}>Sichern</Text>
          </Pressable>
          <Pressable
            onPress={() => setBackupReminderHidden(true)}
            style={styles.backupReminderClose}
            accessibilityRole="button"
            accessibilityLabel="Sicherungs-Erinnerung ausblenden"
          >
            <Feather name="x" size={16} color={COLORS.textMuted} />
          </Pressable>
        </View>
      ) : null}

      {recentPresets.length > 0 ? (
        <FadeSlideIn delay={20}>
        <View style={styles.presetQuickRow} testID="home-preset-quickstart">
          <Text style={styles.presetQuickLabel}>Deine Vorlagen</Text>
          <View style={styles.presetQuickList}>
            {recentPresets.map((preset) => (
              <Pressable
                key={preset.id}
                onPress={() => startPreset(preset)}
                style={({ pressed }) => [styles.presetQuickChip, pressed && styles.presetQuickChipPressed]}
                accessibilityRole="button"
                accessibilityLabel={`Vorlage ${preset.name} starten`}
                accessibilityHint={`Startet direkt ein Training mit ${preset.exerciseIds.length} Übungen`}
              >
                <Feather name="play" size={13} color={COLORS.primary} />
                <Text style={styles.presetQuickText} numberOfLines={1}>{formatGermanText(preset.name)}</Text>
                <Text style={styles.presetQuickMeta}>{preset.exerciseIds.length} Üb.</Text>
              </Pressable>
            ))}
          </View>
        </View>
        </FadeSlideIn>
      ) : null}

      <FadeSlideIn>
      <Card style={styles.heroCard}>
        <View style={styles.heroSignalNotch} pointerEvents="none" />
        <View style={[styles.heroShell, wideLayout && styles.heroShellWide]}>
          <View style={[styles.heroMain, wideLayout && styles.heroMainWide]}>
            <View style={styles.heroTopRow}>
              <View style={styles.heroBadge}>
                <Text style={styles.heroBadgeText}>Heute</Text>
              </View>
              <Text style={styles.heroMeta}>{goalOption.shortLabel}</Text>
            </View>

            <Text style={styles.heroTitle}>
              {state.user?.onboardingCompleted
                ? 'Heute im Überblick'
                : 'Training, Ernährung und Regeneration in einem Ablauf.'}
            </Text>
            <Text style={styles.heroText}>
              {remainingCals > 0 ? `Noch ${remainingCals} kcal bis zum Tagesziel.` : 'Kalorienziel heute erreicht.'}
            </Text>

            <View style={styles.heroActions}>
              <Pressable
                style={[styles.heroActionSecondary, !nutritionEnabled && styles.heroActionSolo]}
                onPress={() => setView('planner')}
                accessibilityRole="button"
                accessibilityLabel="Neues Training planen öffnen"
                accessibilityHint="Öffnet den Planer für ein neues Training"
              >
                <Feather name="calendar" size={16} color={COLORS.text} />
                <Text style={styles.heroActionSecondaryText}>Planer</Text>
              </Pressable>
              {nutritionEnabled ? (
                <Pressable
                  style={styles.heroActionSecondary}
                  onPress={() => setView('nutrition')}
                  accessibilityRole="button"
                  accessibilityLabel="Ernährung erfassen öffnen"
                  accessibilityHint="Öffnet den Ernährungsbereich zum Erfassen von Lebensmitteln"
                >
                  <Feather name="plus" size={16} color={COLORS.text} />
                  <Text style={styles.heroActionSecondaryText}>Essen erfassen</Text>
                </Pressable>
              ) : null}
            </View>
          </View>

          <View style={[styles.heroSidePanel, wideLayout && styles.heroSidePanelWide]}>
            <View style={styles.heroRingRow}>
              <ProgressRing progress={progress} label={`${nutritionProgressPercent}%`} />
              <View style={styles.heroRingCopy}>
                <Text style={styles.heroSideLabel}>Tagesziel</Text>
                <Text style={styles.heroRingText}>{remainingCals > 0 ? `${remainingCals} kcal offen` : 'Ziel erreicht'}</Text>
              </View>
            </View>
            <View style={styles.heroSideDivider} />
            <View style={styles.heroSideRow}>
              <Text style={styles.heroSideMetaLabel}>Kalorien</Text>
              <Text style={styles.heroSideMetaValue}>{todayCals} / {kcalGoal}</Text>
            </View>
            <View style={styles.heroSideRow}>
              <Text style={styles.heroSideMetaLabel}>Rhythmus</Text>
              <Text style={styles.heroSideMetaValue}>{nextTrainingLabel}</Text>
            </View>
            <Pressable
              style={styles.heroRecoveryRow}
              onPress={() => setRecoveryMenuVisible(true)}
              accessibilityRole="button"
              accessibilityLabel="Regenerationskarte öffnen"
              accessibilityHint="Öffnet das Regenerationsmenü mit belasteten Bereichen"
            >
              <View style={[styles.recoveryStatusDot, { backgroundColor: recoveryHomeColor }]} />
              <Text style={styles.heroRecoveryText} numberOfLines={1}>{recoveryHomeText}</Text>
              <Feather name="arrow-up-right" size={14} color={COLORS.secondary} />
            </Pressable>
          </View>
        </View>
      </Card>
      </FadeSlideIn>

      <FadeSlideIn delay={70}>
      <Card style={styles.insightStrip}>
        <View style={styles.insightBlock}>
          <Text style={styles.metricLabel}>Rekorde</Text>
          <CountUpText value={prCount} style={styles.metricValue} />
          <Text style={styles.metricMeta}>Übungen mit Bestwert</Text>
        </View>
        <View style={styles.insightDivider} />
        <View
          style={styles.insightBlock}
          accessible
          accessibilityLabel={`Einheiten: ${state.history.length}. ${trainingSeriesMeta}`}
        >
          <Text style={styles.metricLabel}>Einheiten</Text>
          <CountUpText value={state.history.length} style={styles.metricValue} />
          <View style={styles.metricMetaRow}>
            {currentStreak > 1 ? (
              <MaterialCommunityIcons name="fire" size={14} color={COLORS.warning} style={styles.metricMetaIcon} />
            ) : null}
            <Text style={styles.metricMeta}>{trainingSeriesMeta}</Text>
          </View>
        </View>
        <View style={styles.insightDivider} />
        <Pressable
          style={styles.insightBlock}
          onPress={() => setRecoveryMenuVisible(true)}
          accessibilityRole="button"
          accessibilityLabel="Regenerationskarte öffnen"
          accessibilityHint="Öffnet das Regenerationsmenü mit belasteten Bereichen"
        >
          <View style={styles.metricTitleRow}>
            <Text style={styles.metricLabel}>Regeneration</Text>
            <Feather name="arrow-up-right" size={15} color={COLORS.secondary} />
          </View>
          <CountUpText value={recoveryCount} style={[styles.metricValue, { color: COLORS.secondary }]} />
          <Text style={styles.metricMeta}>belastete Bereiche</Text>
        </Pressable>
      </Card>
      </FadeSlideIn>

      <FadeSlideIn delay={140}>
      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>Als Nächstes</Text>
      </View>
      <View style={styles.quickStack}>
        <Pressable
          style={styles.quickCommand}
          onPress={() => setView('planner')}
          accessibilityRole="button"
          accessibilityLabel="Training mit Auswahl planen öffnen"
          accessibilityHint="Öffnet den Planer mit Muskel- und Equipment-Auswahl"
        >
          <View style={styles.quickIconTile}>
            <Feather name="activity" size={20} color={COLORS.primary} />
          </View>
          <View style={styles.quickCopy}>
            <Text style={styles.quickTitle}>Training planen</Text>
            <Text style={styles.quickText}>Muskelgruppen wählen und direkt Vorschläge bekommen.</Text>
          </View>
          <Feather name="chevron-right" size={18} color={COLORS.textMuted} />
        </Pressable>
        {cardioEnabled ? (
          <Pressable
            style={styles.quickCommand}
            onPress={() => setView('cardio')}
            accessibilityRole="button"
            accessibilityLabel="Cardio erfassen oeffnen"
            accessibilityHint="Oeffnet den Cardio-Bereich fuer Laufen, Gehen, Rad und Laufband"
          >
            <View style={styles.quickIconTile}>
              <MaterialCommunityIcons name="run" size={21} color={COLORS.primary} />
            </View>
            <View style={styles.quickCopy}>
              <Text style={styles.quickTitle}>Cardio erfassen</Text>
              <Text style={styles.quickText}>Laufen, Gehen, Rad oder Laufband mit Distanz, Tempo und Belastung speichern.</Text>
            </View>
            <Feather name="chevron-right" size={18} color={COLORS.textMuted} />
          </Pressable>
        ) : null}
        {statsEnabled ? (
          <Pressable
            style={styles.quickCommand}
            onPress={() => setView('stats')}
            accessibilityRole="button"
            accessibilityLabel="Leistungsdaten öffnen"
            accessibilityHint="Öffnet Daten, Verlauf und Bestleistungen"
          >
            <View style={styles.quickIconTile}>
              <Feather name="bar-chart-2" size={20} color={COLORS.secondary} />
            </View>
            <View style={styles.quickCopy}>
              <Text style={styles.quickTitle}>Leistungsdaten</Text>
              <Text style={styles.quickText}>Bestleistungen, Verlauf und saubere Wiederholungsdaten im Blick.</Text>
            </View>
            <Feather name="chevron-right" size={18} color={COLORS.textMuted} />
          </Pressable>
        ) : null}
      </View>
      </FadeSlideIn>

      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>Coach-Hinweis</Text>
      </View>
      <Pressable
        style={styles.suggestionCard}
        onPress={hasSmartSuggestionAction ? handleSmartSuggestionPress : undefined}
        accessibilityRole={hasSmartSuggestionAction ? 'button' : undefined}
        accessibilityLabel={smartSuggestionAccessibilityLabel}
        accessibilityHint={smartSuggestionAccessibilityHint}
      >
        <View style={styles.suggestionRail} />
        <View style={styles.suggestionContent}>
          <View style={styles.suggestionHeader}>
            <View style={[styles.iconShell, { backgroundColor: suggestion.color === COLORS.success ? COLORS.secondaryMuted : COLORS.surfaceAlt }]}>
              <MaterialCommunityIcons name={suggestion.icon} size={22} color={suggestion.color} />
            </View>
            <Text style={styles.suggestionEyebrow}>Heute relevant</Text>
          </View>
          <Text style={styles.suggestionTitle}>{formatGermanText(suggestion.title)}</Text>
          <Text style={styles.cardText}>{formatGermanText(suggestion.text)}</Text>
          {suggestionNotice ? (
            <View
              style={styles.suggestionNotice}
              accessible
              accessibilityLiveRegion="polite"
              accessibilityLabel={`Smart-Vorschlag Status: ${suggestionNotice}`}
              aria-live="polite"
            >
              <Feather name="check-circle" size={13} color={COLORS.success} />
              <Text style={styles.suggestionNoticeText}>{suggestionNotice}</Text>
            </View>
          ) : null}
        </View>
        {hasSmartSuggestionAction ? <Feather name="arrow-up-right" size={18} color={COLORS.textSec} /> : null}
      </Pressable>

      {lastWorkoutReport && (
        <>
          <View style={styles.sectionRow}>
            <Text style={styles.sectionTitle}>Letzte Trainingsbelastung</Text>
          </View>
          <Card style={styles.recoveryCard}>
            <Text style={styles.cardTitle}>{lastWorkoutReport.workoutName}</Text>
            <Text style={styles.cardText}>Gewichtete Verteilung aus der letzten beendeten Einheit.</Text>
            <BodyModel
              subMuscleHeatmap={lastWorkoutReport.subMuscleIntensity}
              muscleIntensity={lastWorkoutReport.muscleIntensity}
              showLegend={false}
            />
            <View style={styles.workoutMetaRow}>
              {lastWorkoutReport.topTargets.slice(0, 3).map((target) => (
                <View key={target.subMuscleId} style={styles.workoutMetaChip}>
                  <Feather name="activity" size={13} color={COLORS.primary} />
                  <Text style={styles.workoutMetaText}>{formatGermanText(target.label)}</Text>
                </View>
              ))}
            </View>
            <Pressable
              style={styles.reportCardAction}
              onPress={() => dispatch({ type: 'SHOW_WORKOUT_REPORT' })}
              accessibilityRole="button"
              accessibilityLabel="Trainingsreport zur letzten Belastung öffnen"
              accessibilityHint="Öffnet den zuletzt gespeicherten Trainingsreport mit Analyse, Plan-Ist-Vergleich und nächstem Schritt"
            >
              <Feather name="file-text" size={15} color={COLORS.bg} />
              <Text style={styles.reportCardActionText}>Trainingsreport öffnen</Text>
            </Pressable>
          </Card>
        </>
      )}

      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>Letzte Einheiten</Text>
        {state.history.length > 0 && (
          <Pressable
            onPress={() => setView('stats')}
            accessibilityRole="button"
            accessibilityLabel="Letzte Einheiten in Daten ansehen"
            accessibilityHint="Öffnet die Datenansicht mit dem Trainingsverlauf"
            style={styles.sectionActionButton}
          >
            <Text style={styles.sectionAction}>Mehr sehen</Text>
          </Pressable>
        )}
      </View>

      {recentWorkouts.length === 0 ? (
        <Card outlined style={styles.emptyCard}>
          <Text style={styles.cardTitle}>Noch kein Training gespeichert</Text>
          <Text style={styles.cardText}>Starte im Planer eine Einheit, dann erscheinen hier deine letzten Einträge.</Text>
        </Card>
      ) : (
        recentWorkouts.map((workout, index) => {
          const historyReport = buildHistoryWorkoutReport(workout);
          return (
          <Card
            key={`${workout.name}-${workout.endTime}-${index}`}
            style={styles.workoutCard}
            onPress={historyReport ? () => openRecentWorkoutReport(workout) : undefined}
            accessibilityRole={historyReport ? 'button' : undefined}
            accessibilityLabel={historyReport ? `${formatGermanText(workout.name)} Trainingsreport öffnen` : undefined}
            accessibilityHint={historyReport ? 'Öffnet den Report dieser gespeicherten Einheit' : undefined}
          >
            <View style={styles.workoutHeader}>
              <View>
                <Text style={styles.cardTitle}>{formatGermanText(workout.name)}</Text>
                <Text style={styles.cardText}>{new Date(workout.endTime).toLocaleDateString()}</Text>
              </View>
              <View style={styles.workoutBadge}>
                <Text style={styles.workoutBadgeText}>{Object.keys(workout.logs || {}).length} Üb.</Text>
              </View>
            </View>

            <View style={styles.workoutMetaRow}>
              <View style={styles.workoutMetaChip}>
                <Feather name="clock" size={13} color={COLORS.secondary} />
                <Text style={styles.workoutMetaText}>{formatDuration(workout.duration)}</Text>
              </View>
              <View style={styles.workoutMetaChip}>
                <Feather name="check-circle" size={13} color={COLORS.success} />
                <Text style={styles.workoutMetaText}>{Object.keys(workout.logs || {}).length} Übungen</Text>
              </View>
            </View>
            {historyReport ? (
              <View style={styles.workoutReportHint}>
                <Feather name="file-text" size={13} color={COLORS.secondary} />
                <Text style={styles.workoutReportHintText}>Report öffnen</Text>
              </View>
            ) : null}
          </Card>
          );
        })
      )}
    </ScrollView>

    <Modal
      visible={recoveryMenuVisible}
      animationType="slide"
      transparent
      onRequestClose={() => setRecoveryMenuVisible(false)}
    >
      <View style={styles.modalContainer}>
        <View style={styles.recoveryModal} accessibilityViewIsModal>
          <View style={styles.modalHeader}>
            <View>
              <Text style={styles.modalEyebrow}>Regeneration</Text>
              <Text style={styles.modalTitle} accessibilityRole="header">Regeneration</Text>
            </View>
            <Pressable
              style={styles.modalCloseButton}
              onPress={() => setRecoveryMenuVisible(false)}
              accessibilityLabel="Regeneration schließen"
              accessibilityHint="Schließt das Regenerationsmenü"
              accessibilityRole="button"
              hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
            >
              <Feather name="x" size={18} color={COLORS.text} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.modalScrollContent}>
            <View
              style={styles.recoverySummaryPanel}
              accessible
              accessibilityLiveRegion="polite"
              accessibilityLabel={recoveryModalStatusLabel}
              aria-live="polite"
            >
              <View style={styles.iconShell}>
                <Feather name="activity" size={22} color={COLORS.secondary} />
              </View>
              <View style={styles.suggestionContent}>
                <Text style={styles.cardTitle}>
                  {recoveryCount > 0 ? `${recoveryCount} belastete Bereiche` : 'Noch kein Trainingsverlauf'}
                </Text>
                <Text style={styles.cardText}>
                  {recoveryCount > 0
                    ? 'Die Karte zeigt, welche Muskelgruppen aus den letzten Einheiten noch belastet sind.'
                    : 'Nach deinem ersten gespeicherten Training zeigt die App, welche Bereiche noch belastet sind.'}
                </Text>
              </View>
            </View>

            <View
              style={styles.recoveryNextStepPanel}
              accessible
              accessibilityLabel={`Regeneration nächster Schritt: ${formatGermanText(recoveryMenuInsight.title)}. ${formatGermanText(recoveryMenuInsight.body)}`}
            >
              <View style={[
                styles.recoveryNextStepIcon,
                { borderColor: RECOVERY_STATUS_COLORS[recoveryMenuInsight.tone] || COLORS.borderStrong },
              ]}>
                <Feather
                  name={recoveryMenuInsight.icon || 'activity'}
                  size={16}
                  color={RECOVERY_STATUS_COLORS[recoveryMenuInsight.tone] || COLORS.textSec}
                />
              </View>
              <View style={styles.recoveryNextStepContent}>
                <Text style={styles.recoveryNextStepEyebrow}>{formatGermanText(recoveryMenuInsight.eyebrow)}</Text>
                <Text style={styles.recoveryNextStepTitle}>{formatGermanText(recoveryMenuInsight.title)}</Text>
                <Text style={styles.recoveryNextStepText}>{formatGermanText(recoveryMenuInsight.body)}</Text>
              </View>
            </View>

            {recoveryCount > 0 ? (
              <>
                <View style={styles.recoveryModalMapCard}>
                  <BodyModel muscleIntensity={state.muscleIntensity} />
                </View>

                <View style={styles.recoveryList}>
                  {recoveryItems.slice(0, 5).map((item) => {
                    const percent = Math.round(item.intensity * 100);
                    const muscleLabel = formatMuscleLabel(item.muscle);
                    const status = item.intensity > 0.72
                      ? 'hoch'
                      : item.intensity > 0.42
                        ? 'moderat'
                        : 'leicht';
                    const statusLabel = `${status} belastet`;
                    return (
                      <View
                        key={item.muscle}
                        style={styles.recoveryListRow}
                        accessible
                        accessibilityLabel={`Regenerationsbereich ${muscleLabel}: ${statusLabel}, ${percent} Prozent.`}
                      >
                        <View>
                          <Text style={styles.recoveryListTitle}>{muscleLabel}</Text>
                          <Text style={styles.recoveryListMeta}>{statusLabel}</Text>
                        </View>
                        <Text style={styles.recoveryListValue}>{percent}%</Text>
                      </View>
                    );
                  })}
                </View>
              </>
            ) : (
              <View style={styles.emptyRecoveryPanel}>
                <Text style={styles.cardTitle}>Erst ein Training abschließen</Text>
                <Text style={styles.cardText}>Danach kann die App anzeigen, welche Bereiche frisch oder noch vorbelastet sind.</Text>
              </View>
            )}

            <View style={styles.modalActions}>
              <Pressable
                style={styles.modalPrimaryAction}
                onPress={() => openRecoveryTarget('planner')}
                accessibilityRole="button"
                accessibilityLabel="Training aus Regeneration planen"
                accessibilityHint="Schließt das Regenerationsmenü und öffnet den Planer"
              >
                <Feather name="zap" size={16} color={COLORS.bg} />
                <Text style={styles.modalPrimaryActionText}>Training planen</Text>
              </Pressable>
              <Pressable
                style={styles.modalSecondaryAction}
                onPress={() => openRecoveryTarget('stats')}
                accessibilityRole="button"
                accessibilityLabel="Regenerationsdaten ansehen"
                accessibilityHint="Schließt das Regenerationsmenü und öffnet die Datenansicht"
              >
                <Feather name="bar-chart-2" size={16} color={COLORS.text} />
                <Text style={styles.modalSecondaryActionText}>Daten ansehen</Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  content: {
    padding: DESIGN.screenPadding,
    paddingBottom: 156,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingHorizontal: 2,
  },
  greeting: {
    color: COLORS.textSec,
    fontSize: 13,
    textTransform: 'uppercase',
    letterSpacing: 0,
  },
  username: {
    color: COLORS.text,
    fontSize: 28,
    fontWeight: '700',
    marginTop: 4,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerSettingsButton: {
    width: 42,
    height: 42,
    borderRadius: DESIGN.buttonRadius,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    backgroundColor: COLORS.surfaceRaised,
    borderColor: COLORS.borderStrong,
    padding: 0,
    overflow: 'hidden',
    marginBottom: 12,
  },
  heroSignalNotch: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 44,
    height: 3,
    backgroundColor: COLORS.secondary,
    zIndex: 2,
  },
  heroShell: {
    flexDirection: 'column',
  },
  heroShellWide: {
    flexDirection: 'row',
    minHeight: 326,
  },
  heroMain: {
    flex: 1,
    padding: 18,
    overflow: 'hidden',
  },
  heroMainWide: {
    padding: 24,
    justifyContent: 'space-between',
  },
  heroSidePanel: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    padding: 15,
  },
  heroSidePanelWide: {
    width: 256,
    borderTopWidth: 0,
    borderLeftWidth: 1,
    borderLeftColor: COLORS.border,
    padding: 20,
    justifyContent: 'center',
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  heroBadge: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: DESIGN.badgeRadius,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  heroBadgeText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  heroMeta: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  heroTitle: {
    color: COLORS.text,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '900',
    maxWidth: 430,
  },
  heroText: {
    color: COLORS.textSec,
    fontSize: 14,
    lineHeight: 22,
    marginTop: 9,
    marginBottom: 18,
  },
  heroRingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroRingCopy: {
    flex: 1,
    marginLeft: 14,
  },
  heroRingText: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
    marginTop: 7,
  },
  progressRing: {
    width: 98,
    height: 98,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressRingLabel: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressRingValue: {
    color: COLORS.primary,
    fontSize: 24,
    fontWeight: '900',
  },
  progressTrack: {
    height: 9,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 999,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  heroSideHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  heroSideLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  heroSideValue: {
    color: COLORS.primary,
    fontSize: 36,
    fontWeight: '900',
    marginTop: 5,
  },
  heroSideDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 12,
  },
  heroSideRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  heroSideMetaLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  heroSideMetaValue: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
    marginTop: 3,
  },
  heroRecoveryRow: {
    minHeight: 44,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    marginTop: 4,
  },
  heroRecoveryText: {
    color: COLORS.textSec,
    fontSize: 11,
    fontWeight: '800',
    flex: 1,
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 999,
  },
  heroActions: {
    flexDirection: 'row',
    marginTop: 18,
  },
  heroActionPrimary: {
    flex: 1,
    minHeight: 48,
    borderRadius: DESIGN.buttonRadius,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  heroActionSolo: {
    marginRight: 0,
  },
  heroActionPrimaryText: {
    color: COLORS.bg,
    fontWeight: '900',
    marginLeft: 8,
    textTransform: 'uppercase',
    fontSize: 13,
  },
  heroActionSecondary: {
    flex: 1,
    minHeight: 48,
    borderRadius: DESIGN.buttonRadius,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  heroActionSecondaryText: {
    color: COLORS.text,
    fontWeight: '900',
    marginLeft: 8,
    textTransform: 'uppercase',
    fontSize: 13,
  },
  metricsRow: {
    flexDirection: 'row',
    marginTop: 14,
  },
  backupReminder: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    paddingLeft: 12,
    marginBottom: 12,
    borderRadius: DESIGN.cardRadius,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.secondaryMuted,
  },
  backupReminderText: {
    flex: 1,
    color: COLORS.text,
    fontSize: 13,
    lineHeight: 18,
  },
  backupReminderAction: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: DESIGN.buttonRadius,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backupReminderActionText: {
    color: COLORS.bg,
    fontSize: 13,
    fontWeight: '800',
  },
  backupReminderClose: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetQuickRow: {
    marginBottom: 12,
  },
  presetQuickLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  presetQuickList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  presetQuickChip: {
    minHeight: 44,
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    borderRadius: DESIGN.buttonRadius,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surfaceRaised,
  },
  presetQuickChipPressed: {
    opacity: DESIGN.pressOpacity,
  },
  presetQuickText: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
    flexShrink: 1,
  },
  presetQuickMeta: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  dailyCard: {
    backgroundColor: COLORS.surfaceRaised,
    borderColor: COLORS.borderStrong,
    marginBottom: 12,
  },
  dailyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dailyIcon: {
    width: 40,
    height: 40,
    borderRadius: DESIGN.buttonRadius,
    backgroundColor: COLORS.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dailyHeaderCopy: {
    flex: 1,
    minWidth: 0,
  },
  dailyEyebrow: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  dailyTitle: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '800',
    marginTop: 2,
  },
  dailyWhyToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    minHeight: 44,
    marginTop: 8,
    justifyContent: 'center',
  },
  dailyWhyText: {
    color: COLORS.textSec,
    fontSize: 13,
    fontWeight: '800',
  },
  dailyReasons: {
    gap: 6,
    marginBottom: 4,
  },
  dailyReasonRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  dailyReasonDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.secondary,
    marginTop: 7,
  },
  dailyReasonText: {
    flex: 1,
    color: COLORS.textSec,
    fontSize: 14,
    lineHeight: 20,
  },
  dailyPlanText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 19,
    marginTop: 10,
  },
  dailyActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
  },
  dailyActionButton: {
    flexGrow: 1,
  },
  insightStrip: {
    marginTop: 0,
    marginBottom: 0,
    flexDirection: 'row',
    alignItems: 'stretch',
    backgroundColor: COLORS.surfaceRaised,
    borderColor: COLORS.borderStrong,
    paddingVertical: 12,
    paddingHorizontal: 4,
  },
  insightBlock: {
    minHeight: 44,
    flex: 1,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  insightDivider: {
    width: 1,
    backgroundColor: COLORS.border,
    marginVertical: 4,
  },
  metricCard: {
    flex: 1,
    marginRight: 8,
    marginBottom: 0,
  },
  metricLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0,
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  metricTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  metricValue: {
    color: COLORS.primary,
    fontSize: 32,
    fontWeight: '900',
  },
  metricMeta: {
    color: COLORS.textSec,
    fontSize: 12,
    marginTop: 4,
  },
  metricMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metricMetaIcon: {
    marginTop: 4,
    marginRight: 3,
  },
  recoveryStatusPill: {
    minHeight: 26,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    marginTop: 8,
  },
  recoveryStatusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: 6,
  },
  recoveryStatusText: {
    color: COLORS.textSec,
    fontSize: 11,
    fontWeight: '800',
    flex: 1,
  },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 12,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
  },
  sectionActionButton: {
    minHeight: 44,
    minWidth: 44,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  sectionAction: {
    color: COLORS.secondary,
    fontSize: 13,
    fontWeight: '700',
  },
  quickGrid: {
    flexDirection: 'row',
  },
  quickStack: {
    gap: 10,
  },
  quickCommand: {
    minHeight: 70,
    borderRadius: DESIGN.cardRadius,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
  },
  quickIconTile: {
    width: 44,
    height: 44,
    borderRadius: DESIGN.buttonRadius,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
  },
  quickCopy: {
    flex: 1,
    marginRight: 10,
  },
  quickCard: {
    flex: 1,
    marginRight: 8,
    minHeight: 152,
  },
  quickTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 6,
  },
  quickText: {
    color: COLORS.textSec,
    fontSize: 13,
    lineHeight: 19,
  },
  suggestionCard: {
    flexDirection: 'row',
    alignItems: 'stretch',
    backgroundColor: COLORS.surfaceRaised,
    borderRadius: DESIGN.cardRadius,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 0,
    overflow: 'hidden',
  },
  suggestionRail: {
    width: 7,
    backgroundColor: COLORS.secondary,
  },
  suggestionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  suggestionEyebrow: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0,
  },
  suggestionTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
    marginBottom: 4,
  },
  iconShell: {
    width: 38,
    height: 38,
    borderRadius: DESIGN.buttonRadius,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  suggestionContent: {
    flex: 1,
    padding: 16,
  },
  suggestionNotice: {
    alignSelf: 'flex-start',
    minHeight: 26,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    marginTop: 10,
  },
  suggestionNoticeText: {
    color: COLORS.textSec,
    fontSize: 11,
    fontWeight: '800',
    marginLeft: 6,
  },
  recoveryCard: {
    paddingTop: 14,
  },
  reportCardAction: {
    minHeight: 44,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  reportCardActionText: {
    color: COLORS.bg,
    fontSize: 13,
    fontWeight: '900',
    marginLeft: 7,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'center',
    padding: 20,
  },
  recoveryModal: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 26,
    padding: 22,
    maxHeight: '88%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  modalEyebrow: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  modalTitle: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '900',
  },
  modalCloseButton: {
    width: 38,
    height: 38,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modalScrollContent: {
    paddingBottom: 4,
  },
  recoverySummaryPanel: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 14,
    marginBottom: 14,
  },
  recoveryNextStepPanel: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 14,
    marginBottom: 14,
  },
  recoveryNextStepIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    backgroundColor: COLORS.surfaceRaised,
  },
  recoveryNextStepContent: {
    flex: 1,
  },
  recoveryNextStepEyebrow: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase',
    marginBottom: 3,
  },
  recoveryNextStepTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
    marginBottom: 4,
  },
  recoveryNextStepText: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 18,
  },
  recoveryModalMapCard: {
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 20,
    padding: 12,
    marginBottom: 14,
  },
  recoveryList: {
    marginBottom: 14,
  },
  recoveryListRow: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 8,
  },
  recoveryListTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
  },
  recoveryListMeta: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 3,
  },
  recoveryListValue: {
    color: COLORS.secondary,
    fontSize: 18,
    fontWeight: '900',
  },
  emptyRecoveryPanel: {
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
  },
  modalActions: {
    flexDirection: 'row',
  },
  modalPrimaryAction: {
    flex: 1,
    minHeight: 46,
    borderRadius: 15,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  modalPrimaryActionText: {
    color: COLORS.bg,
    fontSize: 13,
    fontWeight: '900',
    marginLeft: 7,
  },
  modalSecondaryAction: {
    flex: 1,
    minHeight: 46,
    borderRadius: 15,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  modalSecondaryActionText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
    marginLeft: 7,
  },
  workoutCard: {
    backgroundColor: COLORS.surfaceRaised,
  },
  workoutHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  workoutBadge: {
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  workoutBadgeText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '800',
  },
  workoutMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 14,
  },
  workoutMetaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 10,
    marginBottom: 8,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  workoutMetaText: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 6,
  },
  workoutReportHint: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 8,
    paddingTop: 10,
  },
  workoutReportHintText: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '900',
    marginLeft: 7,
  },
  emptyCard: {
    marginBottom: 0,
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
    lineHeight: 19,
  },
});

export default HomeView;
