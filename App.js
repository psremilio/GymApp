import React, { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import {
  Animated,
  StyleSheet,
  View,
  Text,
  Pressable,
  Platform,
} from 'react-native';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';


import { COLORS, DESIGN } from './src/logic/theme';
import { initialState, appReducer } from './src/logic/reducer';
import { usePersistedAppState } from './src/logic/appPersistence';
import { FeedbackCaptureContext, buildFeedbackTarget } from './src/logic/feedbackCaptureContext';
import {
  dismissActiveWorkoutNotification,
  showActiveWorkoutNotification,
} from './src/logic/activeWorkoutNotifications';

import HomeView from './src/views/HomeView';
import NutritionView from './src/views/NutritionView';
import PlannerView from './src/views/PlannerView';
import CardioView from './src/views/CardioView';
import StatsView from './src/views/StatsView';
import SettingsView from './src/views/SettingsView';
import ActiveSession from './src/views/ActiveSession';
import WorkoutReportModal from './src/components/WorkoutReportModal';
import OnboardingModal from './src/components/OnboardingModal';
import FeedbackModal from './src/components/FeedbackModal';
import { FadeSlideIn, useReducedMotion } from './src/components/motion';

// Laesst das aktive Tab-Icon kurz "aufploppen", wenn es ausgewaehlt wird.
const TabIconPop = ({ active, children }) => {
  const scale = useRef(new Animated.Value(1)).current;
  const wasActive = useRef(active);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    scale.stopAnimation();
    if (reduceMotion) {
      scale.setValue(1);
    } else if (active && !wasActive.current) {
      scale.setValue(0.78);
      Animated.spring(scale, {
        toValue: 1,
        friction: 4,
        tension: 200,
        useNativeDriver: Platform.OS !== 'web',
      }).start();
    }
    wasActive.current = active;
  }, [active, reduceMotion, scale]);

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      {children}
    </Animated.View>
  );
};

const PersistenceGate = ({ mode, failedCount = 0, retrying = false, onRetry }) => {
  const isError = mode === 'error';

  return (
    <SafeAreaView
      style={styles.gateSafeArea}
      accessibilityViewIsModal={isError}
      importantForAccessibility="yes"
    >
      <View style={styles.gateCard}>
        <View
          style={styles.gateMessage}
          accessible
          accessibilityRole={isError ? 'alert' : 'progressbar'}
          accessibilityLiveRegion={isError ? 'assertive' : 'polite'}
          accessibilityLabel={isError
            ? 'Gespeicherte Daten konnten nicht sicher geladen werden.'
            : 'Gespeicherte Daten werden geladen.'}
        >
          <View style={[styles.gateIcon, isError && styles.gateIconError]}>
            <Feather
              name={isError ? 'shield' : 'database'}
              size={22}
              color={isError ? COLORS.danger : COLORS.primary}
            />
          </View>
          <Text style={styles.gateEyebrow}>{isError ? 'DATENSCHUTZ' : 'GYM APP'}</Text>
          <Text style={styles.gateTitle}>
            {isError ? 'Daten nicht geladen' : 'Deine Daten werden geladen'}
          </Text>
          <Text style={styles.gateBody}>
            {isError
              ? `Die App bleibt gesperrt, damit keine leeren Standarddaten deine gespeicherten Daten überschreiben. ${failedCount} Datenbereich${failedCount === 1 ? '' : 'e'} konnte${failedCount === 1 ? '' : 'n'} nicht gelesen werden.`
              : 'Einen Moment – dein Training, deine Ernährung und deine Einstellungen werden sicher vorbereitet.'}
          </Text>
        </View>
        {isError ? (
          <Pressable
            onPress={onRetry}
            disabled={retrying}
            accessibilityRole="button"
            accessibilityLabel="Gespeicherte Daten erneut laden"
            accessibilityHint="Versucht nur die nicht geladenen Datenbereiche erneut zu lesen."
            accessibilityState={{ disabled: retrying, busy: retrying }}
            style={({ pressed, focused }) => [
              styles.gateButton,
              pressed && !retrying && styles.gateButtonPressed,
              focused && styles.gateButtonFocused,
              retrying && styles.gateButtonDisabled,
            ]}
          >
            <Feather name="refresh-cw" size={18} color={COLORS.surfaceRaised} />
            <Text style={styles.gateButtonText}>
              {retrying ? 'Wird erneut geladen …' : 'Erneut versuchen'}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </SafeAreaView>
  );
};

// Sichtbare Warnung, wenn lokale Speicherung fehlschlaegt (z. B. voller Speicher oder gesperrter Browser-Speicher).
const SaveErrorBanner = ({ retrying, onRetry }) => (
  <View
    style={styles.saveErrorBanner}
    accessible
    accessibilityRole="alert"
    accessibilityLiveRegion="assertive"
    aria-live="assertive"
    testID="save-error-banner"
  >
    <Feather name="alert-triangle" size={16} color={COLORS.warning} />
    <View style={styles.saveErrorCopy}>
      <Text style={styles.saveErrorTitle}>Speichern fehlgeschlagen</Text>
      <Text style={styles.saveErrorText}>
        Deine letzten Änderungen sind nur in dieser Sitzung vorhanden. App offen lassen, Speicher prüfen und erneut speichern.
      </Text>
    </View>
    <Pressable
      onPress={onRetry}
      disabled={retrying}
      style={styles.saveErrorAction}
      accessibilityRole="button"
      accessibilityLabel="Erneut speichern"
      accessibilityHint="Versucht, alle offenen Änderungen noch einmal lokal zu speichern"
      accessibilityState={{ disabled: retrying, busy: retrying }}
    >
      <Text style={styles.saveErrorActionText}>{retrying ? 'Speichert …' : 'Erneut speichern'}</Text>
    </Pressable>
  </View>
);

export const getAppShellMode = ({ hydrated, failedSlices = [], activeWorkout }) => {
  if (!hydrated) return 'loading';
  if (failedSlices.length > 0) return 'error';
  return activeWorkout ? 'active-workout' : 'app';
};

export default function App() {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const [view, setView] = useState('home');
  const [onboardingVisible, setOnboardingVisible] = useState(false);
  const [initialOnboardingChecked, setInitialOnboardingChecked] = useState(false);
  const [feedbackVisible, setFeedbackVisible] = useState(false);
  const [feedbackTarget, setFeedbackTarget] = useState(null);
  const [previewWorkoutReport, setPreviewWorkoutReport] = useState(null);
  const [hydrationRetrying, setHydrationRetrying] = useState(false);
  const reduceMotion = useReducedMotion();
  const {
    hydrated,
    failedSlices,
    retryHydration,
    saveError,
    saveRetrying,
    retrySave,
  } = usePersistedAppState(state, dispatch, { includeStatus: true });
  const saveErrorBanner = saveError ? <SaveErrorBanner retrying={saveRetrying} onRetry={retrySave} /> : null;
  const appReady = hydrated && failedSlices.length === 0;
  const shellMode = getAppShellMode({ hydrated, failedSlices, activeWorkout: state.activeWorkout });
  const enabledFeatures = state.user?.enabledFeatures || {};
  const isFeatureEnabled = (featureId) => enabledFeatures[featureId] !== false;
  const developerFeedbackMode = Boolean(state.user?.developerFeedbackMode);
  const currentFeedbackView = state.activeWorkout ? 'active-session' : view;
  const displayedWorkoutReport = previewWorkoutReport || state.lastWorkoutReport;
  const openFeedback = (target = null) => {
    setFeedbackTarget(target);
    setFeedbackVisible(true);
  };
  const closeFeedback = () => {
    setFeedbackVisible(false);
    setFeedbackTarget(null);
  };
  const feedbackCaptureValue = useMemo(() => ({
    enabled: developerFeedbackMode,
    currentView: currentFeedbackView,
    captureTarget: (target) => openFeedback(buildFeedbackTarget({
      screen: currentFeedbackView,
      ...target,
    })),
  }), [currentFeedbackView, developerFeedbackMode]);
  const tabs = [
    { id: 'home', label: 'Start', icon: <Feather name="home" size={20} color={view === 'home' ? COLORS.primary : COLORS.textMuted} /> },
    { id: 'planner', label: 'Plan', icon: <Feather name="calendar" size={20} color={view === 'planner' ? COLORS.primary : COLORS.textMuted} /> },
    ...(isFeatureEnabled('running')
      ? [{ id: 'cardio', label: 'Cardio', icon: <MaterialCommunityIcons name="run" size={22} color={view === 'cardio' ? COLORS.primary : COLORS.textMuted} /> }]
      : []),
    ...(isFeatureEnabled('nutrition')
      ? [{ id: 'nutrition', label: 'Essen', icon: <MaterialCommunityIcons name="food-apple-outline" size={22} color={view === 'nutrition' ? COLORS.primary : COLORS.textMuted} /> }]
      : []),
    ...(isFeatureEnabled('stats')
      ? [{ id: 'stats', label: 'Daten', icon: <Feather name="bar-chart-2" size={20} color={view === 'stats' ? COLORS.primary : COLORS.textMuted} /> }]
      : []),
    {
      id: 'settings',
      label: 'Einstellungen',
      displayLabel: 'Mehr',
      icon: <Feather name="settings" size={20} color={view === 'settings' ? COLORS.primary : COLORS.textMuted} />,
    },
  ];

  const handleRetryHydration = async () => {
    if (hydrationRetrying) return;
    setHydrationRetrying(true);
    try {
      await retryHydration();
    } finally {
      setHydrationRetrying(false);
    }
  };

  useEffect(() => {
    if (view === 'nutrition' && !isFeatureEnabled('nutrition')) setView('home');
    if (view === 'cardio' && !isFeatureEnabled('running')) setView('home');
    if (view === 'stats' && !isFeatureEnabled('stats')) setView('home');
  }, [enabledFeatures.nutrition, enabledFeatures.running, enabledFeatures.stats, view]);

  useEffect(() => {
    if (!appReady || initialOnboardingChecked) return;
    setInitialOnboardingChecked(true);
    if (!state.user?.onboardingCompleted) {
      setOnboardingVisible(true);
    }
  }, [appReady, initialOnboardingChecked, state.user?.onboardingCompleted]);

  useEffect(() => {
    if (!appReady) return;
    if (state.activeWorkout) {
      showActiveWorkoutNotification(state.activeWorkout);
      return;
    }
    dismissActiveWorkoutNotification();
  }, [appReady, state.activeWorkout?.name, state.activeWorkout?.startTime]);

  return (
    <SafeAreaProvider>
      <FeedbackCaptureContext.Provider value={feedbackCaptureValue}>
        <ExpoStatusBar style={DESIGN.statusBarStyle || 'light'} backgroundColor={COLORS.bg} />
      {shellMode === 'loading' ? (
        <PersistenceGate mode="loading" />
      ) : shellMode === 'error' ? (
        <PersistenceGate
          mode="error"
          failedCount={failedSlices.length}
          retrying={hydrationRetrying}
          onRetry={handleRetryHydration}
        />
      ) : shellMode === 'active-workout' ? (
        <View style={styles.activeWorkoutShell}>
          {saveErrorBanner ? <SafeAreaView edges={['top']} style={styles.saveErrorSafeArea}>{saveErrorBanner}</SafeAreaView> : null}
          <ActiveSession workout={state.activeWorkout} dispatch={dispatch} history={state.history} customExercises={state.customExercises} />
        </View>
      ) : (
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.topRule} pointerEvents="none" />
          {saveErrorBanner}
          <View style={styles.content}>
            {developerFeedbackMode ? (
              <View style={styles.developerModeBanner} pointerEvents="none">
                <Feather name="crosshair" size={13} color={COLORS.secondary} />
                <Text style={styles.developerModeBannerText}>Entwickler-Modus: Element lang drücken</Text>
              </View>
            ) : null}
            {view !== 'planner' ? (
            <FadeSlideIn key={view} style={styles.viewFader} duration={200} distance={8}>
            {view === 'home' && (
              <HomeView
                state={state}
                dispatch={dispatch}
                setView={setView}
                onOpenFeedback={isFeatureEnabled('ideas') ? () => openFeedback() : undefined}
                onOpenWorkoutReport={setPreviewWorkoutReport}
                trainingDaysPerWeek={state.user?.trainingDaysPerWeek}
              />
            )}
            {view === 'nutrition' && isFeatureEnabled('nutrition') && <NutritionView state={state} dispatch={dispatch} />}
            {view === 'cardio' && isFeatureEnabled('running') && <CardioView state={state} dispatch={dispatch} />}
            {view === 'stats' && isFeatureEnabled('stats') && (
              <StatsView
                prs={state.prs}
                history={state.history}
                onOpenPlanner={() => setView('planner')}
                onOpenWorkoutReport={setPreviewWorkoutReport}
                onDeleteWorkout={(sessionIdentity) => dispatch({
                  type: 'DELETE_WORKOUT_HISTORY_SESSION',
                  payload: { sessionIdentity },
                })}
                onRestoreWorkout={(sessionIdentity) => dispatch({
                  type: 'RESTORE_WORKOUT_HISTORY_SESSION',
                  payload: { sessionIdentity },
                })}
              />
            )}
            {view === 'settings' && (
              <SettingsView
                state={state}
                dispatch={dispatch}
                developerFeedbackMode={developerFeedbackMode}
                onOpenOnboarding={() => setOnboardingVisible(true)}
                onOpenFeedback={() => openFeedback()}
                onToggleDeveloperFeedbackMode={(enabled) => dispatch({
                  type: 'UPDATE_USER_PROFILE',
                  payload: { developerFeedbackMode: enabled },
                })}
              />
            )}
            </FadeSlideIn>
            ) : null}
            <View
              style={[styles.viewFader, view !== 'planner' && styles.hiddenView]}
              accessibilityElementsHidden={view !== 'planner'}
              importantForAccessibility={view === 'planner' ? 'auto' : 'no-hide-descendants'}
              aria-hidden={view !== 'planner'}
            >
              <PlannerView
                state={state}
                dispatch={dispatch}
                onStart={(template) => dispatch({ type: 'START_WORKOUT', payload: template })}
              />
            </View>
          </View>
          <View style={styles.tabBar}>
            {tabs.map((tab) => {
              const active = view === tab.id;
              return (
                <Pressable
                  key={tab.id}
                  onPress={() => setView(tab.id)}
                  onLongPress={developerFeedbackMode ? () => openFeedback(buildFeedbackTarget({
                    kind: 'tab',
                    id: `tab:${tab.id}`,
                    label: `${tab.label} Tab`,
                    screen: currentFeedbackView,
                  })) : undefined}
                  delayLongPress={650}
                  style={({ pressed, hovered, focused }) => [
                    styles.tabItem,
                    active && styles.tabItemActive,
                    hovered && !active && styles.tabItemHover,
                    pressed && (reduceMotion ? styles.tabItemPressedReduced : styles.tabItemPressed),
                    focused && styles.tabItemFocused,
                  ]}
                  accessibilityRole="tab"
                  accessibilityLabel={`${tab.label} öffnen`}
                  accessibilityHint={active ? 'Aktuell ausgewählt' : `Wechselt zum Bereich ${tab.label}`}
                  accessibilityState={{ selected: active }}
                  aria-selected={active}
                  hitSlop={{ top: 4, right: 6, bottom: 4, left: 6 }}
                >
                  {active && <View style={styles.tabActiveMarker} />}
                  <TabIconPop active={active}>{tab.icon}</TabIconPop>
                  <Text
                    style={[styles.tabLabel, active && styles.tabLabelActive]}
                    numberOfLines={1}
                  >
                    {tab.displayLabel || tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <WorkoutReportModal
            visible={Boolean(previewWorkoutReport) || state.workoutReportVisible}
            report={displayedWorkoutReport}
            onClose={() => {
              if (previewWorkoutReport) {
                setPreviewWorkoutReport(null);
                return;
              }
              dispatch({ type: 'CLOSE_WORKOUT_REPORT' });
            }}
            presetExists={Boolean(displayedWorkoutReport?.workoutName) && (state.workoutPresets || []).some(
              (preset) => preset.name?.trim().toLowerCase() === String(displayedWorkoutReport.workoutName).trim().toLowerCase()
            )}
            onLogFood={isFeatureEnabled('nutrition') ? () => {
              if (previewWorkoutReport) setPreviewWorkoutReport(null);
              else dispatch({ type: 'CLOSE_WORKOUT_REPORT' });
              setView('nutrition');
            } : undefined}
            onSavePreset={(name) => dispatch({
              type: 'SAVE_WORKOUT_PRESET',
              payload: {
                name,
                exerciseIds: displayedWorkoutReport?.exerciseIds || [],
                focus: displayedWorkoutReport?.focus,
                equipmentFilter: displayedWorkoutReport?.equipmentFilter || [],
              },
            })}
          />
        </SafeAreaView>
      )}
        {appReady ? <OnboardingModal
          visible={onboardingVisible}
          user={state.user}
          onClose={() => setOnboardingVisible(false)}
          onSave={(userPreferences) => {
            dispatch({ type: 'SAVE_USER_ONBOARDING', payload: userPreferences });
            setOnboardingVisible(false);
          }}
        /> : null}
        {appReady ? <FeedbackModal
          visible={feedbackVisible}
          currentView={currentFeedbackView}
          selectedTarget={feedbackTarget}
          onClose={closeFeedback}
          onSave={(feedback) => {
            dispatch({ type: 'ADD_APP_FEEDBACK', payload: feedback });
            closeFeedback();
          }}
        /> : null}
      </FeedbackCaptureContext.Provider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  activeWorkoutShell: { flex: 1, backgroundColor: COLORS.bg },
  saveErrorSafeArea: { backgroundColor: COLORS.bg },
  saveErrorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 12,
    marginTop: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: DESIGN.cardRadius,
    borderWidth: 1,
    borderColor: COLORS.warning,
    backgroundColor: COLORS.warningMuted,
    zIndex: 5,
  },
  saveErrorCopy: { flex: 1, minWidth: 0 },
  saveErrorTitle: { color: COLORS.text, fontSize: 14, fontWeight: '800' },
  saveErrorText: { color: COLORS.textSec, fontSize: 13, lineHeight: 18, marginTop: 2 },
  saveErrorAction: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: DESIGN.buttonRadius,
    backgroundColor: COLORS.warning,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveErrorActionText: { color: COLORS.bg, fontSize: 13, fontWeight: '800' },
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.bg,
    position: 'relative',
  },
  gateSafeArea: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: DESIGN.screenPadding,
  },
  gateCard: {
    width: '100%',
    maxWidth: 440,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: DESIGN.heroRadius,
    backgroundColor: COLORS.surfaceRaised,
    padding: DESIGN.cardPaddingLarge,
  },
  gateMessage: {
    width: '100%',
    alignItems: 'center',
  },
  gateIcon: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: DESIGN.buttonRadius,
    backgroundColor: COLORS.primaryMuted,
    marginBottom: 16,
  },
  gateIconError: {
    backgroundColor: COLORS.dangerMuted,
  },
  gateEyebrow: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  gateTitle: {
    color: COLORS.text,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '900',
    textAlign: 'center',
  },
  gateBody: {
    color: COLORS.textSec,
    fontSize: 16,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: 10,
  },
  gateButton: {
    minHeight: DESIGN.controlHeight,
    marginTop: 20,
    paddingHorizontal: 18,
    borderRadius: DESIGN.buttonRadius,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gateButtonPressed: {
    opacity: DESIGN.pressOpacity,
  },
  gateButtonFocused: {
    borderWidth: DESIGN.focusRingWidth,
    borderColor: COLORS.focus,
  },
  gateButtonDisabled: {
    opacity: DESIGN.disabledOpacity,
  },
  gateButtonText: {
    color: COLORS.surfaceRaised,
    fontSize: 16,
    fontWeight: '900',
    marginLeft: 8,
  },
  topRule: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: COLORS.border,
    opacity: 0.8,
  },
  content: {
    flex: 1,
    width: '100%',
    maxWidth: DESIGN.appMaxWidth,
    alignSelf: 'center',
  },
  viewFader: {
    flex: 1,
  },
  hiddenView: {
    display: 'none',
  },
  developerModeBanner: {
    position: 'absolute',
    top: 8,
    right: 12,
    zIndex: 20,
    minHeight: 28,
    borderRadius: DESIGN.badgeRadius,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surfaceRaised,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  developerModeBannerText: {
    color: COLORS.textSec,
    fontSize: 11,
    fontWeight: '900',
    marginLeft: 6,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceRaised,
    width: '100%',
    maxWidth: DESIGN.appMaxWidth - 32,
    alignSelf: 'center',
    minHeight: 66,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: DESIGN.tabRadius + 10,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    paddingVertical: 7,
    marginBottom: 8,
    ...Platform.select({
      web: {
        boxShadow: DESIGN.tabShadowWeb,
      },
      default: {},
    }),
  },
  tabItem: {
    position: 'relative',
    flex: 1,
    minWidth: 48,
    maxWidth: 124,
    minHeight: 52,
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: DESIGN.tabRadius,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  tabItemActive: {
    backgroundColor: COLORS.primaryMuted,
    borderColor: COLORS.borderStrong,
  },
  tabItemHover: {
    backgroundColor: COLORS.surfaceAlt,
    borderColor: COLORS.borderStrong,
  },
  tabItemPressed: {
    opacity: DESIGN.pressOpacity,
    transform: [{ translateY: 1 }],
  },
  tabItemPressedReduced: {
    opacity: DESIGN.pressOpacity,
  },
  tabItemFocused: {
    borderColor: COLORS.secondary,
  },
  tabActiveMarker: {
    position: 'absolute',
    top: 5,
    width: 18,
    height: 2,
    borderRadius: 2,
    backgroundColor: COLORS.primary,
  },
  tabLabel: {
    marginTop: 4,
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  tabLabelActive: {
    color: COLORS.primary,
  },
});
