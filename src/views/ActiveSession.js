import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Pressable,
  TouchableOpacity,
  TextInput,
  Modal,
  Platform,
  KeyboardAvoidingView,
  useWindowDimensions,
  Vibration,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as FileSystem from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';
import { Feather } from '@expo/vector-icons';
import { COLORS, DESIGN } from '../logic/theme';
import { createRestTimer, extendRestTimer, formatRestTime, getRestTimerState } from '../logic/restTimer';
import { EQUIPMENT_TYPES } from '../logic/database';
import { getLastLog } from '../logic/helpers';
import {
  buildExerciseSwapOptions,
  buildExerciseCatalog,
  EXERCISE_TYPE_OPTIONS,
  filterExercisesByType,
  getExerciseDisplayMeta,
  getExerciseTrackingMode,
  getExerciseTrackingShortLabel,
  matchesExerciseSearch,
} from '../logic/exerciseLibrary';
import { deriveFocusFromExercises, getRecommendedExercises, normalizeFocus } from '../logic/plannerEngine';
import {
  SUBMUSCLE_GROUPS,
  SUBMUSCLE_ID_TO_LABEL,
} from '../logic/muscleMap';
import { formatGermanText, formatMuscleLabel } from '../logic/displayLabels';
import Button from '../components/Button';
import Card from '../components/Card';
import { CountUpText, GrowBarFill, PopIn } from '../components/motion';
import ExerciseInfoModal from '../components/ExerciseInfoModal';

const EQUIPMENT_LABELS = EQUIPMENT_TYPES.reduce((acc, eq) => {
  acc[eq.id] = eq.label;
  return acc;
}, {});

const CUSTOM_IMAGE_DIR = FileSystem.documentDirectory
  ? `${FileSystem.documentDirectory}custom-exercise-images/`
  : null;
const WEB_CUSTOM_IMAGE_MAX_SIZE = 720;
const WEB_CUSTOM_IMAGE_QUALITY = 0.76;
const SEARCH_RESULT_LIMIT = 24;
const DEFAULT_BROWSE_LIMIT = 28;
const COMPACT_HEIGHT_BREAKPOINT = 420;
const NARROW_WIDTH_BREAKPOINT = 480;

const getImageExtension = (uri = '') => {
  const cleanUri = uri.split('?')[0] || '';
  const extension = cleanUri.split('.').pop()?.toLowerCase();
  if (['jpg', 'jpeg', 'png', 'webp'].includes(extension)) return extension;
  return 'jpg';
};

const persistCustomExerciseImage = async (uri) => {
  if (!uri) return uri;

  if (Platform.OS === 'web') {
    return persistWebCustomExerciseImage(uri);
  }

  if (!CUSTOM_IMAGE_DIR) return uri;

  await FileSystem.makeDirectoryAsync(CUSTOM_IMAGE_DIR, { intermediates: true }).catch(() => {});
  const targetUri = `${CUSTOM_IMAGE_DIR}exercise-${Date.now()}.${getImageExtension(uri)}`;
  await FileSystem.copyAsync({ from: uri, to: targetUri });
  return targetUri;
};

const persistWebCustomExerciseImage = async (uri) => {
  if (
    !uri ||
    uri.startsWith('data:') ||
    typeof window === 'undefined' ||
    typeof document === 'undefined'
  ) {
    return uri;
  }

  const image = await new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = uri;
  });

  const sourceWidth = image.naturalWidth || image.width || WEB_CUSTOM_IMAGE_MAX_SIZE;
  const sourceHeight = image.naturalHeight || image.height || WEB_CUSTOM_IMAGE_MAX_SIZE;
  const scale = Math.min(1, WEB_CUSTOM_IMAGE_MAX_SIZE / Math.max(sourceWidth, sourceHeight));
  const width = Math.max(1, Math.round(sourceWidth * scale));
  const height = Math.max(1, Math.round(sourceHeight * scale));
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');

  canvas.width = width;
  canvas.height = height;
  if (!context) return uri;

  context.fillStyle = '#111827';
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);

  if (uri.startsWith('blob:') && window.URL?.revokeObjectURL) {
    window.URL.revokeObjectURL(uri);
  }

  return canvas.toDataURL('image/jpeg', WEB_CUSTOM_IMAGE_QUALITY);
};

const sortExercises = (items = []) => items
  .slice()
  .sort((a, b) => {
    if (a.type !== b.type) return a.type === 'compound' ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

const formatSwapReason = (exercise) => (
  Array.isArray(exercise?.swapReasonLabels) ? exercise.swapReasonLabels.join(', ') : ''
);

const formatTimer = (elapsed) => {
  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
};

const formatTimeOfDay = (timestamp) => {
  const value = Number(timestamp);
  if (!Number.isFinite(value) || value <= 0) return '';
  return new Date(value).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
};

const formatSavedAge = (timestamp) => {
  const value = Number(timestamp);
  if (!Number.isFinite(value) || value <= 0) return '';
  const ageSeconds = Math.max(0, Math.floor((Date.now() - value) / 1000));
  if (ageSeconds < 45) return 'gerade eben';
  const ageMinutes = Math.max(1, Math.round(ageSeconds / 60));
  if (ageMinutes === 1) return 'vor 1 Min.';
  if (ageMinutes < 60) return `vor ${ageMinutes} Min.`;
  return `um ${formatTimeOfDay(value)}`;
};

const getElapsedSeconds = (startTime) => (
  Math.max(0, Math.floor((Date.now() - (Number(startTime) || Date.now())) / 1000))
);

const SessionTimer = React.memo(({ startTime, compact = false }) => {
  const [elapsed, setElapsed] = useState(() => getElapsedSeconds(startTime));

  useEffect(() => {
    setElapsed(getElapsedSeconds(startTime));
    const timer = setInterval(() => setElapsed(getElapsedSeconds(startTime)), 1000);
    return () => clearInterval(timer);
  }, [startTime]);

  return <Text style={[styles.timer, compact && styles.timerCompact]}>{formatTimer(elapsed)}</Text>;
});

SessionTimer.displayName = 'SessionTimer';

// Pausen-Anzeige nach einem bestaetigten Satz. Rechnet aus der Startzeit, aktualisiert nur sich selbst.
const RestTimerBar = React.memo(({ timer, onExtend, onDismiss, style }) => {
  const [now, setNow] = useState(() => Date.now());
  const wasDone = useRef(false);

  useEffect(() => {
    if (!timer) return undefined;
    setNow(Date.now());
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [timer]);

  const state = getRestTimerState(timer, now);
  useEffect(() => {
    if (!state) return;
    if (state.done && !wasDone.current && Platform.OS !== 'web') Vibration.vibrate(400);
    wasDone.current = state.done;
  }, [state?.done]);

  if (!state || state.expired) return null;
  const label = state.done
    ? 'Pause vorbei – weiter geht’s'
    : `Pause ${formatRestTime(state.remaining)}`;

  return (
    <View
      style={[styles.restBar, state.done && styles.restBarDone, style]}
      testID="rest-timer"
      accessible
      accessibilityRole="timer"
      accessibilityLabel={state.done ? `Pause vorbei nach ${state.exerciseName}` : `Pause läuft: noch ${state.remaining} Sekunden nach ${state.exerciseName}`}
      accessibilityLiveRegion={state.done ? 'polite' : 'none'}
    >
      <View style={styles.restBarTrack} pointerEvents="none">
        <View style={[styles.restBarFill, { width: `${Math.round(state.progress * 100)}%` }]} />
      </View>
      <Feather name={state.done ? 'play-circle' : 'clock'} size={16} color={state.done ? COLORS.success : COLORS.secondary} />
      <View style={styles.restBarCopy}>
        <Text style={styles.restBarTitle}>{label}</Text>
        {state.exerciseName ? <Text style={styles.restBarMeta} numberOfLines={1}>nach {formatGermanText(state.exerciseName)}</Text> : null}
      </View>
      {!state.done ? (
        <TouchableOpacity
          onPress={onExtend}
          style={styles.restBarButton}
          accessibilityRole="button"
          accessibilityLabel="Pause um 15 Sekunden verlängern"
        >
          <Text style={styles.restBarButtonText}>+15 s</Text>
        </TouchableOpacity>
      ) : null}
      <TouchableOpacity
        onPress={onDismiss}
        style={styles.restBarButton}
        accessibilityRole="button"
        accessibilityLabel={state.done ? 'Pausenhinweis schließen' : 'Pause überspringen'}
      >
        <Text style={styles.restBarButtonText}>{state.done ? 'OK' : 'Überspringen'}</Text>
      </TouchableOpacity>
    </View>
  );
});

RestTimerBar.displayName = 'RestTimerBar';

const createDefaultCustomExercise = () => {
  const firstGroup = SUBMUSCLE_GROUPS[0];
  const firstSub = firstGroup?.options?.[0];

  return {
    name: '',
    muscle: firstGroup?.muscle || 'Brust',
    subMuscleId: firstSub?.id || 'chest-middle',
    type: 'compound',
    equipment: 'bodyweight',
    trackingMode: 'reps',
    aliasesText: '',
    description: '',
    tips: '',
    customImageUrl: '',
  };
};

const getPlannedSetCount = (exercise) => {
  const parsed = Number.parseInt(exercise?.plannedSets ?? exercise?.sets, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return 1;
  return Math.min(parsed, 12);
};

const hasSuggestedValue = (set = {}) => Boolean(set.weight || set.reps);

// ACTIVE_SESSION_INTEGRITY_START
const hasReducerValidTrackingValue = (set = {}) => {
  const repsOrSeconds = Number.parseInt(set?.reps, 10);
  return Number.isFinite(repsOrSeconds) && repsOrSeconds > 0;
};

const isConfirmedValidSet = (set = {}) => (
  (set.confirmed === true || set.touched === true) && hasReducerValidTrackingValue(set)
);

const createUnconfirmedSuggestion = (set = {}) => ({
  ...set,
  confirmed: false,
});

const normalizePersistedSessionSet = (set = {}) => ({
  ...set,
  // `touched` is dual-read for logs written by the earlier active-session draft.
  confirmed: set.confirmed === true || set.touched === true,
});

const updateSessionSet = (set = {}, field, value) => ({
  ...set,
  [field]: value,
  confirmed: true,
});

const confirmSessionSet = (set = {}) => (
  hasReducerValidTrackingValue(set) ? { ...set, confirmed: true } : set
);

const getConfirmedWorkoutLogs = (logsByExercise = {}) => (
  Object.entries(logsByExercise || {}).reduce((result, [exerciseName, sets]) => {
    const confirmedSets = Array.isArray(sets) ? sets.filter(isConfirmedValidSet) : [];
    if (confirmedSets.length > 0) result[exerciseName] = confirmedSets;
    return result;
  }, {})
);
// ACTIVE_SESSION_INTEGRITY_END

// ACTIVE_SESSION_PERFORMANCE_START
const limitExerciseSearchResults = ({
  availableExercises = [],
  highlightedIds = new Set(),
  highlightedCount = 0,
  isSearching = false,
  searchLimit = SEARCH_RESULT_LIMIT,
  browseLimit = DEFAULT_BROWSE_LIMIT,
} = {}) => {
  const remaining = availableExercises.filter((exercise) => !highlightedIds.has(exercise.id));
  if (!isSearching) {
    return { items: remaining.slice(0, browseLimit), hiddenCount: 0 };
  }

  const remainingLimit = Math.max(0, searchLimit - highlightedCount);
  const items = remaining.slice(0, remainingLimit);
  return {
    items,
    hiddenCount: Math.max(0, remaining.length - items.length),
  };
};
// ACTIVE_SESSION_PERFORMANCE_END

const hasLoggedSets = (sets = []) => (
  Array.isArray(sets) && sets.some(isConfirmedValidSet)
);

const countLoggedSets = (logsByExercise = {}) => (
  Object.values(logsByExercise || {}).reduce((acc, sets) => (
    acc + (Array.isArray(sets) ? sets.filter(isConfirmedValidSet).length : 0)
  ), 0)
);

const isBandExercise = (exercise = {}) => exercise.equipment === 'band';

const formatLastSetValue = (set = {}, exercise = {}) => {
  if (!hasSuggestedValue(set)) return '';

  const trackingMode = getExerciseTrackingMode(exercise);
  const pieces = [];

  if (set.weight && exercise.isBodyweight !== true) {
    pieces.push(isBandExercise(exercise) ? `Band ${set.weight}` : `${set.weight} kg`);
  }

  if (set.reps) {
    pieces.push(`${set.reps} ${trackingMode === 'time' ? 'Sek.' : 'Wdh.'}`);
  }

  return pieces.join(' · ');
};

const buildInitialSets = (exercise, history) => {
  const plannedSetCount = getPlannedSetCount(exercise);
  const lastLog = getLastLog(exercise.name, history);
  const firstSet = hasSuggestedValue(lastLog) ? lastLog : { weight: '', reps: '', rir: '' };

  return Array.from({ length: plannedSetCount }, (_, index) => (
    createUnconfirmedSuggestion(
      index === 0 ? firstSet : { weight: '', reps: '', rir: '' }
    )
  ));
};

const buildInitialSessionLogs = (workout = {}, history = []) => {
  const savedLogs = workout.sessionLogs && typeof workout.sessionLogs === 'object'
    ? workout.sessionLogs
    : {};
  return (workout.exercises || []).reduce((result, exercise) => {
    result[exercise.name] = Array.isArray(savedLogs[exercise.name])
      ? savedLogs[exercise.name].map(normalizePersistedSessionSet)
      : buildInitialSets(exercise, history);
    return result;
  }, {});
};

const ActiveSession = ({ workout, dispatch, history, customExercises = [] }) => {
  const { width: viewportWidth, height: viewportHeight } = useWindowDimensions();
  const compactViewport = viewportHeight <= COMPACT_HEIGHT_BREAKPOINT;
  const narrowViewport = viewportWidth <= NARROW_WIDTH_BREAKPOINT;
  // Desktop: Inhalte wie die restliche App auf eine lesbare Breite begrenzen.
  const wideGutter = Math.max(0, Math.round((viewportWidth - DESIGN.appMaxWidth) / 2));
  const wideRowStyle = wideGutter > 0 ? { paddingHorizontal: wideGutter + 20 } : null;
  const [exerciseModalVisible, setExerciseModalVisible] = useState(false);
  const [cancelModalVisible, setCancelModalVisible] = useState(false);
  const [presetModalVisible, setPresetModalVisible] = useState(false);
  const [customModalVisible, setCustomModalVisible] = useState(false);
  const [finishAttempted, setFinishAttempted] = useState(false);
  const [swapTarget, setSwapTarget] = useState(null);
  const [swapConfirmTarget, setSwapConfirmTarget] = useState(null);
  const [removeExerciseTarget, setRemoveExerciseTarget] = useState(null);
  const [detailExercise, setDetailExercise] = useState(null);
  const [detailMode, setDetailMode] = useState('view');
  const [searchQuery, setSearchQuery] = useState('');
  const [presetName, setPresetName] = useState(workout.name || 'Trainingsvorlage');
  const [typeFilter, setTypeFilter] = useState('all');
  const [customExerciseDraft, setCustomExerciseDraft] = useState(createDefaultCustomExercise);
  const canSavePreset = workout.exercises.length > 0 && presetName.trim().length > 0;
  const presetSaveHint = canSavePreset
    ? 'Speichert dieses Training als wiederverwendbare Vorlage im Planer'
    : workout.exercises.length === 0
      ? 'Füge zuerst mindestens eine Übung hinzu'
      : 'Gib zuerst einen Vorlagennamen ein';

  const [logs, setLogs] = useState(() => buildInitialSessionLogs(workout, history));
  const [initialSavedLogCount] = useState(() => countLoggedSets(workout.sessionLogs));

  useEffect(() => {
    setLogs((currentLogs) => {
      const nextLogs = {};
      let changed = false;
      workout.exercises.forEach((exercise) => {
        const current = currentLogs[exercise.name];
        if (Array.isArray(current)) {
          nextLogs[exercise.name] = current;
        } else {
          nextLogs[exercise.name] = buildInitialSets(exercise, history);
          changed = true;
        }
      });

      Object.keys(currentLogs).forEach((exerciseName) => {
        if (!nextLogs[exerciseName]) changed = true;
      });

      return changed ? nextLogs : currentLogs;
    });
  }, [history, workout.exercises]);

  useEffect(() => {
    dispatch({ type: 'UPDATE_ACTIVE_WORKOUT_LOGS', payload: logs });
  }, [dispatch, logs]);

  const exerciseDB = useMemo(
    () => buildExerciseCatalog(customExercises),
    [customExercises]
  );

  const normalizedQuery = searchQuery.trim();
  const workoutFocus = useMemo(
    () => normalizeFocus(workout.focus || deriveFocusFromExercises(workout.exercises)),
    [workout.exercises, workout.focus]
  );

  const existingExerciseIds = useMemo(
    () => new Set(workout.exercises.map((exercise) => exercise.id)),
    [workout.exercises]
  );

  const coveredWorkoutMuscles = useMemo(
    () => new Set(workout.exercises.map((exercise) => exercise.muscle).filter(Boolean)),
    [workout.exercises]
  );

  const coveredWorkoutSubMuscles = useMemo(
    () => new Set(workout.exercises.map((exercise) => exercise.subMuscleId).filter(Boolean)),
    [workout.exercises]
  );

  const exerciseUsageMap = useMemo(() => {
    const byName = new Map(exerciseDB.map((exercise) => [exercise.name, exercise]));
    return (history || []).reduce((result, session) => {
      Object.keys(session.logs || {}).forEach((exerciseName) => {
        const exercise = byName.get(exerciseName);
        result[exerciseName] = (result[exerciseName] || 0) + 1;
        if (exercise?.id) result[exercise.id] = (result[exercise.id] || 0) + 1;
      });
      return result;
    }, {});
  }, [exerciseDB, history]);

  const hasMeaningfulFocus = workoutFocus.muscles.length > 0 || workoutFocus.subMuscles.length > 0;
  const activeEquipmentFilter = useMemo(
    () => Array.isArray(workout.equipmentFilter) ? workout.equipmentFilter.filter(Boolean) : [],
    [workout.equipmentFilter]
  );
  const hasEquipmentFilter = activeEquipmentFilter.length > 0;
  const equipmentFilterLabel = useMemo(
    () => activeEquipmentFilter.map((eqId) => EQUIPMENT_LABELS[eqId] || eqId).join(', '),
    [activeEquipmentFilter]
  );

  const availableExercises = useMemo(() => {
    const filtered = exerciseDB.filter((exercise) => !existingExerciseIds.has(exercise.id));
    const equipmentFiltered = hasEquipmentFilter
      ? filtered.filter((exercise) => activeEquipmentFilter.includes(exercise.equipment))
      : filtered;
    const typeFiltered = filterExercisesByType(equipmentFiltered, typeFilter);
    const searchFiltered = normalizedQuery
      ? typeFiltered.filter((exercise) => matchesExerciseSearch(exercise, normalizedQuery))
      : typeFiltered;
    return sortExercises(searchFiltered);
  }, [activeEquipmentFilter, exerciseDB, existingExerciseIds, hasEquipmentFilter, normalizedQuery, typeFilter]);

  const recommendedExercises = useMemo(() => {
    if (!hasMeaningfulFocus) return [];
    return getRecommendedExercises(availableExercises, workoutFocus, {}, {
      limit: 8,
      coveredMuscles: coveredWorkoutMuscles,
      coveredSubMuscles: coveredWorkoutSubMuscles,
      frequencyMap: exerciseUsageMap,
      skipCoveredFocus: true,
    });
  }, [availableExercises, coveredWorkoutMuscles, coveredWorkoutSubMuscles, exerciseUsageMap, hasMeaningfulFocus, workoutFocus]);

  const defaultBrowseExercises = useMemo(() => {
    if (hasMeaningfulFocus || normalizedQuery) return [];
    return availableExercises
      .slice()
      .sort((a, b) => {
        const usageDiff = Math.max(exerciseUsageMap[b.id] || 0, exerciseUsageMap[b.name] || 0) -
          Math.max(exerciseUsageMap[a.id] || 0, exerciseUsageMap[a.name] || 0);
        if (usageDiff !== 0) return usageDiff;
        return a.name.localeCompare(b.name);
      })
      .slice(0, 8);
  }, [availableExercises, exerciseUsageMap, hasMeaningfulFocus, normalizedQuery]);

  const highlightedExercises = hasMeaningfulFocus ? recommendedExercises : defaultBrowseExercises;

  const highlightedIds = useMemo(
    () => new Set(highlightedExercises.map((exercise) => exercise.id)),
    [highlightedExercises]
  );

  const { items: remainingExercises, hiddenCount: hiddenSearchResultCount } = useMemo(
    () => limitExerciseSearchResults({
      availableExercises,
      highlightedIds,
      highlightedCount: highlightedExercises.length,
      isSearching: Boolean(normalizedQuery),
    }),
    [availableExercises, highlightedExercises.length, highlightedIds, normalizedQuery]
  );

  const swapOptions = useMemo(() => {
    if (!swapTarget?.exercise) return [];

    const targetExercise = swapTarget.exercise;
    const currentIds = new Set(
      workout.exercises
        .filter((exercise, index) => index !== swapTarget.index)
        .map((exercise) => exercise.id)
    );
    return buildExerciseSwapOptions(targetExercise, exerciseDB, {
      equipmentFilter: activeEquipmentFilter,
      excludeIds: Array.from(currentIds),
      frequencyMap: exerciseUsageMap,
      limit: 10,
    });
  }, [activeEquipmentFilter, exerciseDB, exerciseUsageMap, swapTarget, workout.exercises]);

  const totalSets = Object.values(logs).reduce((acc, sets) => acc + sets.length, 0);
  const loggedSetCount = countLoggedSets(logs);
  const canFinishWorkout = loggedSetCount > 0;
  const sessionStartLabel = formatTimeOfDay(workout.startTime);
  const sessionSavedLabel = formatSavedAge(workout.updatedAt);
  const persistenceTitle = initialSavedLogCount > 0 ? 'Training wiederhergestellt' : 'Training bleibt erhalten';
  const persistenceText = initialSavedLogCount > 0
    ? `${initialSavedLogCount} ${initialSavedLogCount === 1 ? 'erfasster Satzwert wurde' : 'erfasste Satzwerte wurden'} aus der lokalen Sicherung geladen.`
    : 'Satzwerte werden automatisch lokal gespeichert, damit du später fortsetzen kannst.';
  const persistenceMeta = [
    sessionStartLabel ? `Start ${sessionStartLabel}` : 'Start gespeichert',
    sessionSavedLabel ? `Gespeichert ${sessionSavedLabel}` : 'Lokale Sicherung aktiv',
  ].join(' · ');

  const customSubOptions = useMemo(() => {
    const group = SUBMUSCLE_GROUPS.find((entry) => entry.muscle === customExerciseDraft.muscle);
    return group?.options || [];
  }, [customExerciseDraft.muscle]);

  const updateLog = (exerciseName, index, field, value) => {
    setLogs((currentLogs) => {
      const currentSets = currentLogs[exerciseName] || [createUnconfirmedSuggestion({ weight: '', reps: '', rir: '' })];
      const nextSets = [...currentSets];
      if (!nextSets[index]) nextSets[index] = createUnconfirmedSuggestion({ weight: '', reps: '', rir: '' });
      nextSets[index] = updateSessionSet(nextSets[index], field, value);
      return { ...currentLogs, [exerciseName]: nextSets };
    });
  };

  const confirmSet = (exerciseName, index) => {
    // Pausen-Timer startet mit dem Haken (Werte eintippen allein startet ihn nicht). Pro Satz nur einmal.
    const previousSet = (logs[exerciseName] || [])[index];
    const setKey = `${exerciseName}#${index}`;
    if (previousSet && hasReducerValidTrackingValue(previousSet) && workout.restTimer?.setKey !== setKey) {
      const exercise = workout.exercises.find((entry) => entry.name === exerciseName);
      dispatch({ type: 'SET_ACTIVE_REST_TIMER', payload: { ...createRestTimer({ exerciseName, rest: exercise?.rest }), setKey } });
    }
    setLogs((currentLogs) => {
      const currentSets = currentLogs[exerciseName] || [];
      if (!currentSets[index] || !hasReducerValidTrackingValue(currentSets[index])) return currentLogs;
      const nextSets = [...currentSets];
      nextSets[index] = confirmSessionSet(nextSets[index]);
      return { ...currentLogs, [exerciseName]: nextSets };
    });
  };

  const finishWorkout = () => {
    if (!canFinishWorkout) {
      setFinishAttempted(true);
      return;
    }
    dispatch({
      type: 'FINISH_WORKOUT',
      payload: { logs: getConfirmedWorkoutLogs(logs), duration: getElapsedSeconds(workout.startTime) },
    });
  };

  const addSet = (exercise) => {
    setLogs((currentLogs) => {
      const currentSets = currentLogs[exercise.name] || [];
      const lastSet = currentSets.length > 0 ? currentSets[currentSets.length - 1] : getLastLog(exercise.name, history);
      return {
        ...currentLogs,
        [exercise.name]: [...currentSets, createUnconfirmedSuggestion(lastSet)],
      };
    });
  };

  const removeSet = (exerciseName, index) => {
    setLogs((currentLogs) => {
      const currentSets = currentLogs[exerciseName] || [createUnconfirmedSuggestion({ weight: '', reps: '', rir: '' })];
      if (currentSets.length <= 1) return currentLogs;
      return {
        ...currentLogs,
        [exerciseName]: currentSets.filter((_, setIndex) => setIndex !== index),
      };
    });
  };

  const moveExercise = (fromIndex, direction) => {
    dispatch({
      type: 'MOVE_WORKOUT_EXERCISE',
      payload: { fromIndex, toIndex: fromIndex + direction },
    });
  };

  const removeExercise = (exercise, index, force = false) => {
    if (!exercise) return;
    const exerciseSets = logs[exercise.name] || [];
    if (!force && hasLoggedSets(exerciseSets)) {
      setRemoveExerciseTarget({ exercise, index });
      return;
    }

    dispatch({
      type: 'REMOVE_WORKOUT_EXERCISE',
      payload: { index },
    });
    setLogs((currentLogs) => {
      const nextLogs = { ...currentLogs };
      delete nextLogs[exercise.name];
      return nextLogs;
    });
    setRemoveExerciseTarget(null);
  };

  const confirmRemoveExercise = () => {
    if (!removeExerciseTarget) return;
    removeExercise(removeExerciseTarget.exercise, removeExerciseTarget.index, true);
  };

  const openSwapModal = (exercise, index) => {
    setSwapTarget({ exercise, index });
  };

  const closeSwapModal = () => {
    setSwapTarget(null);
    setSwapConfirmTarget(null);
  };

  const closeExerciseModal = () => {
    setExerciseModalVisible(false);
    setSearchQuery('');
    setTypeFilter('all');
  };

  const addExerciseToWorkout = (exercise) => {
    dispatch({ type: 'ADD_EXERCISE', payload: exercise });
    setLogs((currentLogs) => ({
      ...currentLogs,
      [exercise.name]: buildInitialSets(exercise, history),
    }));
    closeExerciseModal();
  };

  const applyWorkoutExerciseReplacement = (original, replacement, index, carryLoggedSets = false) => {
    if (!original || !replacement) return;

    const nextExercise = {
      ...replacement,
      sets: original.sets,
      reps: original.reps,
      rest: original.rest,
      swappedFromExerciseId: original.id,
      swappedFromExerciseName: original.name,
    };

    dispatch({
      type: 'REPLACE_WORKOUT_EXERCISE',
      payload: {
        index,
        exercise: nextExercise,
      },
    });

    setLogs((currentLogs) => {
      const originalSets = currentLogs[original.name] || [];
      const replacementSets = carryLoggedSets && hasLoggedSets(originalSets)
        ? originalSets
        : currentLogs[replacement.name] || buildInitialSets(nextExercise, history);
      const nextLogs = {
        ...currentLogs,
        [replacement.name]: replacementSets,
      };

      delete nextLogs[original.name];

      return nextLogs;
    });
    setSwapConfirmTarget(null);
    closeSwapModal();
  };

  const replaceWorkoutExercise = (replacement) => {
    if (!swapTarget?.exercise || !replacement) return;

    const original = swapTarget.exercise;
    const originalSets = logs[original.name] || [];
    if (hasLoggedSets(originalSets)) {
      setSwapConfirmTarget({ original, replacement, index: swapTarget.index });
      return;
    }

    applyWorkoutExerciseReplacement(original, replacement, swapTarget.index);
  };

  const confirmReplaceLoggedExercise = () => {
    if (!swapConfirmTarget) return;
    applyWorkoutExerciseReplacement(
      swapConfirmTarget.original,
      swapConfirmTarget.replacement,
      swapConfirmTarget.index,
      true
    );
  };

  const openExerciseDetail = (exercise, mode = 'view') => {
    setDetailExercise(exercise);
    setDetailMode(mode);
  };

  const closeExerciseDetail = () => {
    setDetailExercise(null);
    setDetailMode('view');
  };

  const savePreset = () => {
    if (!workout.exercises.length) return;

    dispatch({
      type: 'SAVE_WORKOUT_PRESET',
      payload: {
        name: presetName,
        exerciseIds: workout.exercises.map((exercise) => exercise.id),
        focus: normalizeFocus(workout.focus || deriveFocusFromExercises(workout.exercises)),
        equipmentFilter: activeEquipmentFilter,
      },
    });
    setPresetModalVisible(false);
  };

  const confirmCancelWorkout = () => {
    setCancelModalVisible(false);
    dispatch({ type: 'CANCEL_WORKOUT' });
  };

  const openCustomExerciseModal = () => {
    closeExerciseModal();
    setCustomExerciseDraft(createDefaultCustomExercise());
    setCustomModalVisible(true);
  };

  const pickCustomExerciseImage = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Fotos erlauben', 'Bitte erlaube den Zugriff auf deine Fotos, um ein Übungsbild auszuwählen.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.85,
      });

      if (result.canceled || !result.assets?.[0]?.uri) return;
      const imageUri = await persistCustomExerciseImage(result.assets[0].uri);
      setCustomExerciseDraft((current) => ({ ...current, customImageUrl: imageUri }));
    } catch (error) {
      Alert.alert('Bild konnte nicht geladen werden', 'Bitte versuche es noch einmal mit einem anderen Bild.');
    }
  };

  const saveCustomExercise = () => {
    const trimmedName = customExerciseDraft.name.trim();
    if (!trimmedName) return;

    const aliases = customExerciseDraft.aliasesText
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

    const exercise = {
      id: `custom-${Date.now()}`,
      name: trimmedName,
      muscle: customExerciseDraft.muscle,
      subMuscleId: customExerciseDraft.subMuscleId,
      type: customExerciseDraft.type,
      equipment: customExerciseDraft.equipment,
      trackingMode: customExerciseDraft.trackingMode,
      isBodyweight: customExerciseDraft.equipment === 'bodyweight',
      description: customExerciseDraft.description.trim() || `${trimmedName} als eigene Übung angelegt.`,
      tips: customExerciseDraft.tips.trim(),
      aliases,
      customImageUrl: customExerciseDraft.customImageUrl.trim(),
      isCustom: true,
    };

    dispatch({ type: 'SAVE_CUSTOM_EXERCISE', payload: exercise });
    dispatch({ type: 'ADD_EXERCISE', payload: exercise });
    setLogs((currentLogs) => ({
      ...currentLogs,
      [exercise.name]: buildInitialSets(exercise, history),
    }));
    setCustomModalVisible(false);
  };

  const renderExerciseOption = (exercise, isHighlighted = false) => {
    const subLabel = formatGermanText(SUBMUSCLE_ID_TO_LABEL[exercise.subMuscleId] || exercise.muscle);
    const eqLabel = EQUIPMENT_LABELS[exercise.equipment] || '';
    const trackingLabel = getExerciseTrackingShortLabel(exercise);
    const displayMeta = getExerciseDisplayMeta(exercise);

    return (
      <View
        key={exercise.id}
        style={[styles.exerciseCard, isHighlighted && styles.exerciseCardRecommended]}
      >
        <View style={styles.exerciseCardContent}>
          <TouchableOpacity
            onPress={() => openExerciseDetail(exercise, 'add')}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={`${displayMeta.title} Übungskarte öffnen`}
          >
            <Text style={styles.cardTitle}>{displayMeta.title}</Text>
            {displayMeta.secondaryTitle ? (
              <Text style={styles.cardSubtitle}>{displayMeta.secondaryTitle}</Text>
            ) : null}
          </TouchableOpacity>
          <View style={styles.exerciseMetaRow}>
            <Text style={styles.cardText}>{formatMuscleLabel(exercise.muscle)}</Text>
            <Text style={styles.exerciseMetaDot}>|</Text>
            <Text style={styles.cardText}>{subLabel}</Text>
            <Text style={styles.exerciseMetaDot}>|</Text>
            <Text style={styles.cardText}>{trackingLabel}</Text>
            {eqLabel ? (
              <>
                <Text style={styles.exerciseMetaDot}>|</Text>
                <Text style={styles.eqTag}>{eqLabel}</Text>
              </>
            ) : null}
            {exercise.isCustom ? (
              <>
                <Text style={styles.exerciseMetaDot}>|</Text>
                <Text style={styles.customTag}>Eigen</Text>
              </>
            ) : null}
            {isHighlighted ? (
              <>
                <Text style={styles.exerciseMetaDot}>|</Text>
                <Text style={styles.recommendedTag}>{hasMeaningfulFocus ? 'Empfohlen' : 'Direkt verfügbar'}</Text>
              </>
            ) : null}
          </View>
        </View>
        <View style={styles.exerciseCardActions}>
          <TouchableOpacity
            style={styles.infoIconBtn}
            onPress={() => openExerciseDetail(exercise, 'add')}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={`${displayMeta.title} Details anzeigen`}
            hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
          >
            <Feather name="info" size={16} color={COLORS.text} />
            <Text style={styles.iconBtnText}>Info</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.addExerciseIconBtn}
            onPress={() => addExerciseToWorkout(exercise)}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={`${displayMeta.title} zum Training hinzufügen`}
            hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
          >
            <Feather name="plus-circle" size={24} color={COLORS.primary} />
            <Text style={styles.addIconBtnText}>Hinzufügen</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const progressPercent = totalSets > 0 ? Math.round((loggedSetCount / totalSets) * 100) : 0;
  const summaryCard = (
    <Card style={styles.summaryCard}>
      <View style={styles.summaryTitleRow}>
        <Text style={styles.sessionTitle} numberOfLines={2} accessibilityRole="header">{workout.name}</Text>
        <TouchableOpacity
          onPress={() => setPresetModalVisible(true)}
          disabled={workout.exercises.length === 0}
          style={[styles.presetIconButton, workout.exercises.length === 0 && styles.presetIconButtonDisabled]}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Training als Vorlage speichern"
          accessibilityHint="Öffnet den Dialog zum Speichern dieses Trainings als wiederverwendbare Vorlage"
          accessibilityState={{ disabled: workout.exercises.length === 0 }}
        >
          <Feather name="bookmark" size={16} color={COLORS.text} />
          <Text style={styles.presetIconButtonText}>Vorlage</Text>
        </TouchableOpacity>
      </View>
      {totalSets > 0 ? (
        <View
          style={styles.sessionProgressBlock}
          accessible
          accessibilityLabel={`Satzfortschritt: ${loggedSetCount} von ${totalSets} Sätzen erfasst`}
        >
          <View style={styles.sessionProgressHeader}>
            <Text style={styles.sessionProgressText}>
              <Text style={styles.sessionProgressValue}>{loggedSetCount}/{totalSets}</Text> Sätze erfasst
            </Text>
            <Text style={styles.sessionProgressMeta}>
              {workout.exercises.length} {workout.exercises.length === 1 ? 'Übung' : 'Übungen'}
            </Text>
          </View>
          <View style={styles.sessionProgressTrack}>
            <GrowBarFill percent={progressPercent} duration={400} style={styles.sessionProgressFill} />
          </View>
        </View>
      ) : null}
      {!canFinishWorkout && (
        <Text style={styles.finishHintText}>Erfasse mindestens einen Satzwert, bevor du das Training fertigstellst.</Text>
      )}
      {finishAttempted && !canFinishWorkout ? (
        <Text style={styles.finishAttemptGuidance} accessibilityLiveRegion="polite">
          Bestätige mindestens einen Satz mit positiven Wiederholungen bzw. Sekunden. Gewicht oder Band allein wird nicht gespeichert.
        </Text>
      ) : null}
    </Card>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <View style={[styles.sessionHeader, compactViewport && styles.sessionHeaderCompact, wideRowStyle]}>
        <TouchableOpacity
          onPress={() => setCancelModalVisible(true)}
          style={styles.headerAction}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Training abbrechen"
          accessibilityHint="Öffnet eine Bestätigung, bevor das aktive Training verworfen wird"
          hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
        >
          <Feather name="x" size={18} color={COLORS.text} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerLabel}>Aktives Training</Text>
          <SessionTimer startTime={workout.startTime} compact={compactViewport} />
        </View>
        <Pressable onPress={finishWorkout} accessible={false}>
        <TouchableOpacity
          onPress={finishWorkout}
          style={[styles.finishAction, !canFinishWorkout && styles.finishActionDisabled]}
          activeOpacity={canFinishWorkout ? 0.8 : 1}
          disabled={!canFinishWorkout}
          accessibilityRole="button"
          accessibilityLabel="Training fertigstellen"
          accessibilityHint={canFinishWorkout ? 'Erstellt Trainingsreport, Verlauf, Bestleistungen und Belastungsübersicht aus den erfassten Sätzen' : 'Zeigt, was für einen gültigen Satz noch fehlt'}
          accessibilityState={{ disabled: !canFinishWorkout }}
        >
          {canFinishWorkout ? (
            <PopIn style={styles.finishActionInner}>
              <Feather name="check" size={15} color={COLORS.bg} />
              <Text style={styles.finishActionText}>Fertig</Text>
            </PopIn>
          ) : (
            <Text style={styles.finishActionText}>Fertig</Text>
          )}
        </TouchableOpacity>
        </Pressable>
      </View>

      <View
        style={[styles.resumeStatusBanner, compactViewport && styles.resumeStatusBannerCompact, wideRowStyle]}
        testID="session-save-status"
        accessible
        accessibilityLiveRegion="polite"
        accessibilityLabel={`${persistenceTitle}. ${persistenceText} ${persistenceMeta}`}
        aria-live="polite"
      >
        <Feather name="check-circle" size={14} color={COLORS.success} />
        <Text style={styles.resumeStatusLine} numberOfLines={initialSavedLogCount > 0 ? 2 : 1}>
          <Text style={styles.resumeStatusTitle}>{persistenceTitle}</Text>
          {initialSavedLogCount > 0 ? ` · ${persistenceText}` : ` · ${persistenceMeta}`}
        </Text>
      </View>

      <RestTimerBar
        timer={workout.restTimer}
        style={wideRowStyle}
        onExtend={() => dispatch({ type: 'SET_ACTIVE_REST_TIMER', payload: extendRestTimer(workout.restTimer, 15) })}
        onDismiss={() => dispatch({ type: 'SET_ACTIVE_REST_TIMER', payload: null })}
      />

      <ScrollView contentContainerStyle={[styles.content, narrowViewport && styles.contentNarrow, wideRowStyle]} testID="active-session-scroll">
        {!compactViewport ? summaryCard : null}

        {workout.exercises.map((exercise, exerciseIndex) => {
          const isBodyweight = exercise.isBodyweight === true;
          const bandExercise = isBandExercise(exercise);
          const trackingMode = getExerciseTrackingMode(exercise);
          const trackingHeader = getExerciseTrackingShortLabel(exercise);
          const trackingHint = trackingMode === 'time'
            ? 'Sekunden pro Satz erfassen.'
            : isBodyweight
              ? 'Wiederholungen pro Satz erfassen.'
              : bandExercise
                ? 'Band-Farbe oder Widerstandsstufe und Wiederholungen erfassen.'
                : 'Gewicht und Wiederholungen pro Satz erfassen.';
          const displayMeta = getExerciseDisplayMeta(exercise);
          const plannedSetCount = getPlannedSetCount(exercise);
          const hasPlanMeta = Boolean(exercise.sets || exercise.reps || exercise.rest);
          const lastSetLabel = formatLastSetValue(getLastLog(exercise.name, history), exercise);
          const hasLastSetLabel = Boolean(lastSetLabel);
          const exerciseLogs = logs[exercise.name] || [createUnconfirmedSuggestion({ weight: '', reps: '', rir: '' })];
          const canRemoveSet = exerciseLogs.length > 1;

          return (
            <Card key={exercise.id} style={[styles.sessionExercise, narrowViewport && styles.sessionExerciseNarrow]}>
              <View style={[styles.exerciseHeader, compactViewport && styles.exerciseHeaderCompact]}>
                <TouchableOpacity
                  onPress={() => openExerciseDetail(exercise, 'view')}
                  activeOpacity={0.8}
                  style={{ flex: 1 }}
                  accessibilityRole="button"
                  accessibilityLabel={`${displayMeta.title} Übungsdetails öffnen`}
                  accessibilityHint={trackingHint}
                >
                  <Text style={styles.cardTitle}>{displayMeta.title}</Text>
                  {displayMeta.secondaryTitle ? (
                    <Text style={styles.cardSubtitle}>{displayMeta.secondaryTitle}</Text>
                  ) : null}
                  {exercise.swappedFromExerciseName ? (
                    <Text style={styles.swappedSessionText}>
                      Ausgetauscht von {formatGermanText(exercise.swappedFromExerciseName)}
                    </Text>
                  ) : null}
                  <Text style={styles.exerciseMetaLine} numberOfLines={2}>
                    {[
                      formatMuscleLabel(exercise.muscle),
                      formatGermanText(SUBMUSCLE_ID_TO_LABEL[exercise.subMuscleId] || exercise.subMuscleId),
                      EQUIPMENT_LABELS[exercise.equipment] || exercise.equipment,
                    ].filter(Boolean).filter((value, index, list) => list.indexOf(value) === index).join(' · ')}
                  </Text>
                </TouchableOpacity>
              </View>

              {(hasPlanMeta || hasLastSetLabel || exercise.progression) && (
                <View style={[styles.planTargetRow, compactViewport && styles.planTargetRowCompact]}>
                  {hasPlanMeta ? (
                    <Text style={styles.planLine} accessibilityLabel={`Plan: ${plannedSetCount} Sätze${exercise.reps ? `, ${exercise.reps} ${trackingMode === 'time' ? 'Sekunden' : 'Wiederholungen'}` : ''}${exercise.rest ? `, Pause ${exercise.rest}` : ''}`}>
                      <Text style={styles.planLineStrong}>{plannedSetCount} Sätze</Text>
                      {exercise.reps ? ` · ${exercise.reps} ${trackingMode === 'time' ? 'Sek.' : 'Wdh.'}` : ''}
                      {exercise.rest ? ` · Pause ${exercise.rest}` : ''}
                    </Text>
                  ) : null}
                  {exercise.progression ? (
                    <View style={[styles.planTargetBadge, styles.progressionBadge, compactViewport && styles.planTargetBadgeCompact]}>
                      <Text style={styles.planTargetLabel}>Progression</Text>
                      <Text style={styles.progressionValue}>{exercise.progression.label}</Text>
                    </View>
                  ) : null}
                  {lastSetLabel ? (
                    <View style={[styles.planTargetBadge, styles.lastSetBadge, compactViewport && styles.planTargetBadgeCompact]}>
                      <Text style={styles.planTargetLabel}>Letzter Wert</Text>
                      <Text style={styles.lastSetValue}>{lastSetLabel}</Text>
                    </View>
                  ) : null}
                </View>
              )}

              <View style={styles.tableHeader}>
                <Text style={[styles.tableHeaderText, styles.setIndex, narrowViewport && styles.setIndexNarrow]}>#</Text>
                {!isBodyweight && <Text style={[styles.tableHeaderText, bandExercise && styles.tableHeaderTextWide, narrowViewport && styles.tableHeaderTextNarrow]}>{bandExercise ? 'Band' : 'kg'}</Text>}
                <Text style={[styles.tableHeaderText, narrowViewport && styles.tableHeaderTextNarrow]}>{trackingHeader}</Text>
                <Text style={[styles.tableHeaderText, styles.setActionsHeader, narrowViewport && styles.setActionsHeaderNarrow]}> </Text>
              </View>

              {exerciseLogs.map((set, index) => {
                const canConfirmSet = hasReducerValidTrackingValue(set);
                const setIsConfirmed = isConfirmedValidSet(set);
                return (
                <View key={`${exercise.name}-${index}`} style={styles.setRow}>
                  <Text style={[styles.setIndex, styles.setIndexText, narrowViewport && styles.setIndexNarrow]}>{index + 1}</Text>
                  {!isBodyweight && (
                    <TextInput
                      style={[styles.inputTable, bandExercise && styles.inputTableBand, narrowViewport && styles.inputTableNarrow]}
                      placeholder={bandExercise ? 'Farbe/Stufe' : 'kg'}
                      placeholderTextColor={COLORS.textMuted}
                      keyboardType={bandExercise ? 'default' : 'numeric'}
                      value={set.weight}
                      onChangeText={(text) => updateLog(exercise.name, index, 'weight', text)}
                      accessibilityLabel={`${displayMeta.title} Satz ${index + 1} ${bandExercise ? 'Bandwiderstand' : 'Gewicht'}`}
                    />
                  )}
                  <TextInput
                    style={[styles.inputTable, isBodyweight && styles.inputTableWide, narrowViewport && styles.inputTableNarrow, isBodyweight && narrowViewport && styles.inputTableBodyweightNarrow]}
                    placeholder={trackingHeader}
                    placeholderTextColor={COLORS.textMuted}
                    keyboardType="numeric"
                    value={set.reps}
                    onChangeText={(text) => updateLog(exercise.name, index, 'reps', text)}
                    accessibilityLabel={`${displayMeta.title} Satz ${index + 1} ${trackingMode === 'time' ? 'Zeit' : 'Wiederholungen'}`}
                  />
                  <View style={[styles.setActions, narrowViewport && styles.setActionsNarrow]}>
                    <TouchableOpacity
                      style={[
                        styles.confirmSetBtn,
                        setIsConfirmed && styles.confirmSetBtnActive,
                        !canConfirmSet && styles.setActionDisabled,
                      ]}
                      onPress={() => confirmSet(exercise.name, index)}
                      activeOpacity={canConfirmSet ? 0.85 : 1}
                      disabled={!canConfirmSet}
                      accessibilityRole="button"
                      accessibilityLabel={`${displayMeta.title} Satz ${index + 1} bestätigen`}
                      accessibilityHint={trackingMode === 'time' ? 'Bestätigt die eingegebenen Sekunden als erfassten Satz' : 'Bestätigt die eingegebenen Wiederholungen als erfassten Satz'}
                      accessibilityState={{ disabled: !canConfirmSet }}
                      aria-pressed={setIsConfirmed}
                      hitSlop={{ top: 6, right: 4, bottom: 6, left: 4 }}
                    >
                      <Feather
                        name={setIsConfirmed ? 'check' : 'check-circle'}
                        size={15}
                        color={setIsConfirmed ? COLORS.bg : canConfirmSet ? COLORS.primary : COLORS.textMuted}
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.removeSetBtn, !canRemoveSet && styles.removeSetBtnDisabled]}
                      onPress={() => removeSet(exercise.name, index)}
                      activeOpacity={canRemoveSet ? 0.85 : 1}
                      disabled={!canRemoveSet}
                      accessibilityRole="button"
                      accessibilityLabel={`${displayMeta.title} Satz ${index + 1} entfernen`}
                      accessibilityHint="Entfernt diesen Satz aus dem aktiven Training"
                      accessibilityState={{ disabled: !canRemoveSet }}
                      hitSlop={{ top: 6, right: 4, bottom: 6, left: 4 }}
                    >
                      <Feather name="trash-2" size={15} color={canRemoveSet ? COLORS.textSec : COLORS.textMuted} />
                    </TouchableOpacity>
                  </View>
                </View>
                );
              })}
              <View style={styles.exerciseFooterActions}>
                <View style={styles.reorderActions}>
                  <TouchableOpacity
                    onPress={() => exerciseIndex > 0 && moveExercise(exerciseIndex, -1)}
                    style={[styles.reorderButton, exerciseIndex === 0 && styles.reorderButtonDisabled]}
                    activeOpacity={exerciseIndex === 0 ? 1 : 0.85}
                    disabled={exerciseIndex === 0}
                    accessibilityRole="button"
                    accessibilityLabel={`${displayMeta.title} nach oben verschieben`}
                    accessibilityState={{ disabled: exerciseIndex === 0 }}
                    hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
                  >
                    <Feather name="arrow-up" size={14} color={exerciseIndex === 0 ? COLORS.textMuted : COLORS.text} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => exerciseIndex < workout.exercises.length - 1 && moveExercise(exerciseIndex, 1)}
                    style={[styles.reorderButton, exerciseIndex === workout.exercises.length - 1 && styles.reorderButtonDisabled]}
                    activeOpacity={exerciseIndex === workout.exercises.length - 1 ? 1 : 0.85}
                    disabled={exerciseIndex === workout.exercises.length - 1}
                    accessibilityRole="button"
                    accessibilityLabel={`${displayMeta.title} nach unten verschieben`}
                    accessibilityState={{ disabled: exerciseIndex === workout.exercises.length - 1 }}
                    hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
                  >
                    <Feather name="arrow-down" size={14} color={exerciseIndex === workout.exercises.length - 1 ? COLORS.textMuted : COLORS.text} />
                  </TouchableOpacity>
                </View>
                <TouchableOpacity
                  onPress={() => openExerciseDetail(exercise, 'view')}
                  style={styles.infoChipBtn}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel={`${displayMeta.title} Details anzeigen`}
                  hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
                >
                  <Feather name="info" size={14} color={COLORS.text} />
                  <Text style={styles.iconBtnText}>Info</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => openSwapModal(exercise, exerciseIndex)}
                  style={styles.swapExerciseBtn}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel={`${displayMeta.title} im Training tauschen`}
                  hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
                >
                  <Feather name="shuffle" size={14} color={COLORS.secondary} />
                  <Text style={styles.swapExerciseText}>Tauschen</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => removeExercise(exercise, exerciseIndex)}
                  style={styles.removeExerciseBtn}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel={`${displayMeta.title} aus Training entfernen`}
                  accessibilityHint="Entfernt diese Übung aus dem aktiven Training"
                  hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
                >
                  <Feather name="trash-2" size={14} color={COLORS.danger} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => addSet(exercise)}
                  style={styles.addSetBtn}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel={`Satz zu ${displayMeta.title} hinzufügen`}
                  hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
                >
                  <Feather name="plus" size={15} color={COLORS.secondary} />
                  <Text style={styles.addSetText}>Satz</Text>
                </TouchableOpacity>
              </View>
            </Card>
          );
        })}

        {compactViewport ? summaryCard : null}

        <Button
          label="Übung hinzufügen"
          icon="plus"
          variant="secondary"
          onPress={() => setExerciseModalVisible(true)}
          style={{ marginTop: 10 }}
        />
      </ScrollView>

      <Modal visible={exerciseModalVisible} animationType="slide" transparent onRequestClose={closeExerciseModal}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 12 : 0}
          style={[styles.modalContainer, styles.keyboardModalContainer]}
        >
          <View style={styles.modalContent} accessibilityViewIsModal>
            <View style={styles.modalTopRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle} accessibilityRole="header">Übung hinzufügen</Text>
                <Text style={styles.modalSubtitle}>
                  {hasMeaningfulFocus
                    ? `Oben stehen zuerst sinnvolle Vorschläge für ${workoutFocus.muscles.map(formatMuscleLabel).join(', ')}.`
                    : hasEquipmentFilter
                      ? `Es werden zuerst Übungen mit ${equipmentFilterLabel} angezeigt.`
                      : 'Du kannst direkt suchen, filtern oder eine eigene Übung anlegen.'}
                </Text>
                {hasEquipmentFilter && (
                  <View style={styles.activeFilterRow}>
                    <Feather name="filter" size={13} color={COLORS.secondary} />
                    <Text style={styles.activeFilterText}>Equipment: {equipmentFilterLabel}</Text>
                  </View>
                )}
              </View>
              <TouchableOpacity
                style={styles.createExerciseBtn}
                onPress={openCustomExerciseModal}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="Eigene Übung anlegen"
                accessibilityHint="Öffnet den Dialog zum Anlegen einer eigenen Übung"
              >
                <Feather name="edit-3" size={14} color={COLORS.bg} />
                <Text style={styles.createExerciseBtnText} numberOfLines={1}>Eigene Übung</Text>
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.searchInput}
              placeholder="Übung, Muskel oder Equipment suchen"
              placeholderTextColor={COLORS.textMuted}
              onChangeText={setSearchQuery}
              value={searchQuery}
              accessibilityLabel="Übung suchen"
              accessibilityHint="Filtert die Übungsauswahl nach Name, Muskel, Equipment oder Suchbegriff"
            />

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.filterScroll}
              contentContainerStyle={styles.filterRow}
              keyboardShouldPersistTaps="handled"
            >
              {EXERCISE_TYPE_OPTIONS.map((option) => {
                const active = typeFilter === option.id;
                return (
                  <Pressable
                    key={option.id}
                    style={[styles.filterChip, active && styles.filterChipActive]}
                    onPress={() => setTypeFilter(option.id)}
                    accessibilityRole="tab"
                    accessibilityLabel={`Übungstyp ${option.label} anzeigen`}
                    accessibilityState={{ selected: active }}
                    aria-selected={active}
                    hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
                  >
                    <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>{option.label}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <ScrollView style={styles.searchResults} keyboardShouldPersistTaps="handled">
              {highlightedExercises.length > 0 && (
                <>
                  <Text style={styles.listHeading}>{hasMeaningfulFocus ? 'Empfohlen für dieses Training' : 'Direkt verfügbar'}</Text>
                  {highlightedExercises.map((exercise) => renderExerciseOption(exercise, true))}
                </>
              )}

              {remainingExercises.length > 0 && (
                <>
                  <Text style={styles.listHeading}>
                    {highlightedExercises.length > 0 ? 'Weitere Übungen' : 'Alle passenden Übungen'}
                  </Text>
                  {remainingExercises.map((exercise) => renderExerciseOption(exercise))}
                </>
              )}

              {highlightedExercises.length === 0 && remainingExercises.length === 0 && (
                <Text style={styles.emptyStateText}>Keine passenden Übungen gefunden.</Text>
              )}
              {hiddenSearchResultCount > 0 ? (
                <Text style={styles.searchResultLimitHint} accessibilityLiveRegion="polite">
                  {hiddenSearchResultCount} weitere Treffer. Verfeinere deine Suche, um sie anzuzeigen.
                </Text>
              ) : null}
            </ScrollView>
            <Button
              label="Schließen"
              variant="secondary"
              accessibilityLabel="Übung-hinzufügen-Dialog schließen"
              accessibilityHint="Schließt die Übungsauswahl ohne eine Übung hinzuzufügen"
              onPress={closeExerciseModal}
              style={{ marginTop: 20 }}
            />
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={!!swapTarget} animationType="slide" transparent onRequestClose={closeSwapModal}>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent} accessibilityViewIsModal>
            <Text style={styles.modalTitle} accessibilityRole="header">Übung tauschen</Text>
            <Text style={styles.modalSubtitle}>
              {swapTarget?.exercise
                ? `Ersatz für ${getExerciseDisplayMeta(swapTarget.exercise).title}. Gleicher Zielbereich und dein Equipment werden bevorzugt.`
                : 'Wähle eine passende Alternative.'}
            </Text>

            {swapOptions.length === 0 ? (
              <Text style={styles.emptyStateText}>Keine passende Alternative gefunden. Du kannst stattdessen über Übung hinzufügen frei suchen.</Text>
            ) : (
              <ScrollView style={styles.searchResults}>
                {swapOptions.map((alternative) => {
                  const subLabel = formatGermanText(SUBMUSCLE_ID_TO_LABEL[alternative.subMuscleId] || alternative.muscle);
                  const eqLabel = EQUIPMENT_LABELS[alternative.equipment] || alternative.equipment;
                  const displayMeta = getExerciseDisplayMeta(alternative);
                  const reasonLabel = formatSwapReason(alternative);
                  return (
                    <View
                      key={alternative.id}
                      style={styles.swapOptionRow}
                    >
                      <View style={styles.exerciseCardContent}>
                        <Text style={styles.cardTitle}>{displayMeta.title}</Text>
                        {displayMeta.secondaryTitle ? (
                          <Text style={styles.cardSubtitle}>{displayMeta.secondaryTitle}</Text>
                        ) : null}
                        <Text style={styles.cardText}>{subLabel} · {eqLabel}</Text>
                        {alternative.swapReasonLabels?.length > 0 ? (
                          <View style={styles.swapReasonRow}>
                            {alternative.swapReasonLabels.map((label) => (
                              <Text key={label} style={styles.swapReasonChip}>{label}</Text>
                            ))}
                          </View>
                        ) : null}
                      </View>
                      <View style={styles.swapOptionActions}>
                        <TouchableOpacity
                          style={styles.swapIconButton}
                          onPress={() => openExerciseDetail(alternative, 'view')}
                          activeOpacity={0.85}
                          accessibilityRole="button"
                          accessibilityLabel={`${displayMeta.title} vor dem Tauschen ansehen`}
                          accessibilityHint="Öffnet Details, Bilder und Hinweise zu dieser Übung"
                          hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
                        >
                          <Feather name="info" size={16} color={COLORS.text} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.swapIconButton, styles.swapAcceptButton]}
                          onPress={() => replaceWorkoutExercise(alternative)}
                          activeOpacity={0.85}
                          accessibilityRole="button"
                          accessibilityLabel={`${displayMeta.title} als Ersatz übernehmen${reasonLabel ? `, ${reasonLabel}` : ''}`}
                          accessibilityHint="Tauscht die aktuelle Übung gegen diese Alternative"
                          hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
                        >
                          <Feather name="check-circle" size={20} color={COLORS.primary} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
              </ScrollView>
            )}

            <Button
              label="Abbrechen"
              variant="secondary"
              accessibilityLabel="Übungstausch abbrechen"
              accessibilityHint="Schließt den Tauschdialog ohne die aktive Übung zu ändern"
              onPress={closeSwapModal}
              style={{ marginTop: 14 }}
            />
          </View>
        </View>
      </Modal>

      <Modal visible={!!swapConfirmTarget} animationType="fade" transparent onRequestClose={() => setSwapConfirmTarget(null)}>
        <View style={styles.modalContainer}>
          <View style={styles.presetModal} accessibilityViewIsModal>
            {(() => {
              const originalTitle = swapConfirmTarget?.original
                ? getExerciseDisplayMeta(swapConfirmTarget.original).title
                : 'Übung';
              const replacementTitle = swapConfirmTarget?.replacement
                ? getExerciseDisplayMeta(swapConfirmTarget.replacement).title
                : 'Ersatzübung';
              return (
                <>
                  <Text style={styles.modalTitle} accessibilityRole="header">Satzwerte übernehmen?</Text>
                  <Text style={styles.modalSubtitle}>
                    Für {originalTitle} sind schon Satzwerte eingetragen. Beim Tausch werden sie zu {replacementTitle} übernommen, damit deine Satzwerte erhalten bleiben.
                  </Text>
                  <Button
                    label="Zur Ersatzliste zurück"
                    accessibilityLabel="Ersatzliste weiter anzeigen"
                    accessibilityHint="Schließt die Bestätigung und zeigt die Ersatzliste wieder"
                    variant="secondary"
                    onPress={() => setSwapConfirmTarget(null)}
                    style={{ marginTop: 16 }}
                  />
                  <Button
                    label="Satzwerte übernehmen"
                    accessibilityLabel={`${originalTitle} zu ${replacementTitle} tauschen und Satzwerte übernehmen`}
                    accessibilityHint="Übernimmt die eingetragenen Satzwerte für die Ersatzübung"
                    variant="primary"
                    onPress={confirmReplaceLoggedExercise}
                    style={{ marginTop: 10 }}
                  />
                </>
              );
            })()}
          </View>
        </View>
      </Modal>

      <Modal visible={customModalVisible} animationType="slide" transparent onRequestClose={() => setCustomModalVisible(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 12 : 0}
          style={[styles.modalContainer, styles.keyboardModalContainer]}
        >
          <View style={styles.modalContent} accessibilityViewIsModal>
            <Text style={styles.modalTitle} accessibilityRole="header">Eigene Übung anlegen</Text>
            <Text style={styles.modalSubtitle}>Gib Name, Zielbereich, Erfassung und Hinweise an. Suchbegriffe und Bild sind optional.</Text>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.customExerciseScrollContent}
            >
              <TextInput
                style={styles.searchInput}
                value={customExerciseDraft.name}
                onChangeText={(text) => setCustomExerciseDraft((current) => ({ ...current, name: text }))}
                placeholder="Übungsname"
                placeholderTextColor={COLORS.textMuted}
                accessibilityLabel="Name der eigenen Übung"
                accessibilityHint="Gib einen eindeutigen Namen ein, damit die Übung im Katalog und in der Datensicherung wiedergefunden wird"
              />

              <Text style={styles.formLabel}>Muskelgruppe</Text>
              <View style={styles.formChipRow}>
                {SUBMUSCLE_GROUPS.map((group) => {
                  const active = customExerciseDraft.muscle === group.muscle;
                  return (
                    <TouchableOpacity
                      key={group.muscle}
                      style={[styles.formChip, active && styles.formChipActive]}
                      onPress={() => setCustomExerciseDraft((current) => ({
                        ...current,
                        muscle: group.muscle,
                        subMuscleId: group.options[0]?.id || current.subMuscleId,
                      }))}
                      activeOpacity={0.85}
                      accessibilityRole="radio"
                      accessibilityLabel={`Muskelgruppe ${formatMuscleLabel(group.muscle)} auswählen`}
                      accessibilityState={{ checked: active }}
                      aria-checked={active}
                      hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
                    >
                      <Text style={[styles.formChipText, active && styles.formChipTextActive]}>{formatMuscleLabel(group.muscle)}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.formLabel}>Zielbereich</Text>
              <View style={styles.formChipRow}>
                {customSubOptions.map((option) => {
                  const active = customExerciseDraft.subMuscleId === option.id;
                  return (
                    <TouchableOpacity
                      key={option.id}
                      style={[styles.formChip, active && styles.formChipActive]}
                      onPress={() => setCustomExerciseDraft((current) => ({ ...current, subMuscleId: option.id }))}
                      activeOpacity={0.85}
                      accessibilityRole="radio"
                      accessibilityLabel={`Zielbereich ${formatGermanText(option.label)} auswählen`}
                      accessibilityState={{ checked: active }}
                      aria-checked={active}
                      hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
                    >
                      <Text style={[styles.formChipText, active && styles.formChipTextActive]}>{formatGermanText(option.label)}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.formLabel}>Übungstyp</Text>
              <View style={styles.formChipRow}>
                {EXERCISE_TYPE_OPTIONS.filter((option) => option.id !== 'all').map((option) => {
                  const active = customExerciseDraft.type === option.id;
                  return (
                    <TouchableOpacity
                      key={option.id}
                      style={[styles.formChip, active && styles.formChipActive]}
                      onPress={() => setCustomExerciseDraft((current) => ({ ...current, type: option.id }))}
                      activeOpacity={0.85}
                      accessibilityRole="radio"
                      accessibilityLabel={`Übungstyp ${option.label} auswählen`}
                      accessibilityState={{ checked: active }}
                      aria-checked={active}
                      hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
                    >
                      <Text style={[styles.formChipText, active && styles.formChipTextActive]}>{option.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.formLabel}>Erfassung</Text>
              <View style={styles.formChipRow}>
                {[
                  { id: 'reps', label: 'Wiederholungen' },
                  { id: 'time', label: 'Sekunden' },
                ].map((option) => {
                  const active = customExerciseDraft.trackingMode === option.id;
                  return (
                    <TouchableOpacity
                      key={option.id}
                      style={[styles.formChip, active && styles.formChipActive]}
                      onPress={() => setCustomExerciseDraft((current) => ({ ...current, trackingMode: option.id }))}
                      activeOpacity={0.85}
                      accessibilityRole="radio"
                      accessibilityLabel={`Erfassung ${option.label} auswählen`}
                      accessibilityState={{ checked: active }}
                      aria-checked={active}
                      hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
                    >
                      <Text style={[styles.formChipText, active && styles.formChipTextActive]}>{option.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.formLabel}>Equipment</Text>
              <View style={styles.formChipRow}>
                {EQUIPMENT_TYPES.map((option) => {
                  const active = customExerciseDraft.equipment === option.id;
                  return (
                    <TouchableOpacity
                      key={option.id}
                      style={[styles.formChip, active && styles.formChipActive]}
                      onPress={() => setCustomExerciseDraft((current) => ({ ...current, equipment: option.id }))}
                      activeOpacity={0.85}
                      accessibilityRole="radio"
                      accessibilityLabel={`Equipment ${option.label} auswählen`}
                      accessibilityState={{ checked: active }}
                      aria-checked={active}
                      hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
                    >
                      <Text style={[styles.formChipText, active && styles.formChipTextActive]}>{option.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.formLabel}>Suchbegriffe (optional)</Text>
              <TextInput
                style={styles.searchInput}
                value={customExerciseDraft.aliasesText}
                onChangeText={(text) => setCustomExerciseDraft((current) => ({ ...current, aliasesText: text }))}
                placeholder="z. B. Schrägbank, obere Brust, Druck"
                placeholderTextColor={COLORS.textMuted}
                accessibilityLabel="Suchbegriffe für eigene Übung"
                accessibilityHint="Trenne mehrere Suchbegriffe mit Kommas"
              />

              <Text style={styles.formLabel}>Eigenes Bild (optional)</Text>
              <View style={styles.imagePickerCard}>
                {customExerciseDraft.customImageUrl ? (
                  <Image
                    source={{ uri: customExerciseDraft.customImageUrl }}
                    style={styles.customImagePreview}
                    resizeMode="cover"
                    accessibilityLabel="Ausgewähltes eigenes Übungsbild"
                  />
                ) : (
                  <View style={styles.imagePlaceholder} accessible accessibilityLabel="Kein eigenes Übungsbild ausgewählt">
                    <Feather name="image" size={24} color={COLORS.textMuted} />
                    <Text style={styles.imagePlaceholderText}>Noch kein Bild ausgewählt</Text>
                  </View>
                )}
                <View style={styles.imageActionsRow}>
                  <TouchableOpacity
                    style={styles.imageActionButton}
                    onPress={pickCustomExerciseImage}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel={customExerciseDraft.customImageUrl ? 'Eigenes Übungsbild wechseln' : 'Eigenes Übungsbild auswählen'}
                    hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
                  >
                    <Feather name="upload" size={15} color={COLORS.bg} />
                    <Text style={styles.imageActionButtonText}>
                      {customExerciseDraft.customImageUrl ? 'Bild wechseln' : 'Bild auswählen'}
                    </Text>
                  </TouchableOpacity>
                  {customExerciseDraft.customImageUrl ? (
                    <TouchableOpacity
                      style={styles.imageRemoveButton}
                      onPress={() => setCustomExerciseDraft((current) => ({ ...current, customImageUrl: '' }))}
                      activeOpacity={0.85}
                      accessibilityRole="button"
                      accessibilityLabel="Eigenes Übungsbild entfernen"
                      hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
                    >
                      <Feather name="trash-2" size={15} color={COLORS.textSec} />
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>

              <Text style={styles.formLabel}>Kurzbeschreibung</Text>
              <TextInput
                style={[styles.searchInput, styles.multilineInput]}
                value={customExerciseDraft.description}
                onChangeText={(text) => setCustomExerciseDraft((current) => ({ ...current, description: text }))}
                placeholder="Was ist die Übung und wofür ist sie gut?"
                placeholderTextColor={COLORS.textMuted}
                accessibilityLabel="Kurzbeschreibung der eigenen Übung"
                accessibilityHint="Beschreibe kurz Ziel und Ausführung der Übung"
                multiline
              />

              <Text style={styles.formLabel}>Wichtige Hinweise</Text>
              <TextInput
                style={[styles.searchInput, styles.multilineInput]}
                value={customExerciseDraft.tips}
                onChangeText={(text) => setCustomExerciseDraft((current) => ({ ...current, tips: text }))}
                placeholder="Worauf sollte man achten?"
                placeholderTextColor={COLORS.textMuted}
                accessibilityLabel="Hinweise zur eigenen Übung"
                accessibilityHint="Notiere Technikhinweise oder typische Fehler"
                multiline
              />
            </ScrollView>

            <Button
              label="Eigene Übung speichern"
              accessibilityLabel="Eigene Übung speichern"
              accessibilityHint={customExerciseDraft.name.trim() ? 'Speichert die Übung und fügt sie zum aktuellen Training hinzu' : 'Gib zuerst einen Übungsnamen ein'}
              icon="save"
              onPress={saveCustomExercise}
              style={{ marginTop: 16 }}
              disabled={!customExerciseDraft.name.trim()}
            />
            <Button
              label="Abbrechen"
              accessibilityLabel="Eigene-Übung-Dialog abbrechen"
              accessibilityHint="Schließt den Eigene-Übung-Dialog ohne zu speichern"
              variant="secondary"
              onPress={() => setCustomModalVisible(false)}
              style={{ marginTop: 10 }}
            />
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={presetModalVisible} animationType="fade" transparent onRequestClose={() => setPresetModalVisible(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 12 : 0}
          style={styles.modalContainer}
        >
          <View style={styles.presetModal} accessibilityViewIsModal>
            <Text style={styles.modalTitle} accessibilityRole="header">Training als Vorlage speichern</Text>
            <Text style={styles.modalSubtitle}>Diese Vorlage bleibt gespeichert und kann später direkt im Planer gestartet werden.</Text>
            <TextInput
              style={styles.searchInput}
              value={presetName}
              onChangeText={setPresetName}
              placeholder="Vorlagenname"
              placeholderTextColor={COLORS.textMuted}
              accessibilityLabel="Name der Trainingsvorlage"
              accessibilityHint="Gib einen Namen ein, unter dem dieses Training im Planer wiederverwendet wird"
            />
            {workout.exercises.length === 0 && (
              <Text style={styles.emptyStateText}>Füge erst mindestens eine Übung hinzu, bevor du eine Vorlage speicherst.</Text>
            )}
            <Button
              label="Vorlage speichern"
              accessibilityLabel="Trainingsvorlage speichern"
              accessibilityHint={presetSaveHint}
              icon="save"
              onPress={savePreset}
              style={{ marginTop: 14 }}
              disabled={!canSavePreset}
            />
            <Button
              label="Abbrechen"
              accessibilityLabel="Vorlagen-Dialog abbrechen"
              accessibilityHint="Schließt den Vorlagen-Dialog ohne zu speichern"
              variant="secondary"
              onPress={() => setPresetModalVisible(false)}
              style={{ marginTop: 10 }}
            />
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={cancelModalVisible} animationType="fade" transparent onRequestClose={() => setCancelModalVisible(false)}>
        <View style={styles.modalContainer}>
          <View style={styles.presetModal} accessibilityViewIsModal>
            <Text style={styles.modalTitle} accessibilityRole="header">Training abbrechen?</Text>
            <Text style={styles.modalSubtitle}>
              Das aktive Training wird verworfen. Bereits eingetragene Satzwerte werden nicht in Verlauf, Bestleistungen oder Belastungsübersicht übernommen.
            </Text>
            <Button
              label="Training behalten"
              accessibilityLabel="Training fortsetzen"
              accessibilityHint="Schließt die Bestätigung und lässt das aktive Training weiterlaufen"
              variant="primary"
              onPress={() => setCancelModalVisible(false)}
              style={{ marginTop: 16 }}
            />
            <Button
              label="Training abbrechen"
              accessibilityLabel="Training abbrechen bestätigen"
              accessibilityHint="Verwirft das aktive Training ohne Trainingsreport"
              variant="secondary"
              onPress={confirmCancelWorkout}
              style={[styles.cancelWorkoutButton, { marginTop: 10 }]}
            />
          </View>
        </View>
      </Modal>

      <Modal visible={!!removeExerciseTarget} animationType="fade" transparent onRequestClose={() => setRemoveExerciseTarget(null)}>
        <View style={styles.modalContainer}>
          <View style={styles.presetModal} accessibilityViewIsModal>
            {(() => {
              const removeExerciseTitle = removeExerciseTarget?.exercise
                ? getExerciseDisplayMeta(removeExerciseTarget.exercise).title
                : 'Übung';
              return (
                <>
                  <Text style={styles.modalTitle} accessibilityRole="header">Übung entfernen?</Text>
                  <Text style={styles.modalSubtitle}>
                    Für {removeExerciseTitle} sind schon Satzwerte eingetragen. Entfernen löscht diese Werte nur aus dem aktiven Training.
                  </Text>
                  <Button
                    label="Übung behalten"
                    accessibilityLabel="Übung im Training behalten"
                    accessibilityHint="Schließt die Bestätigung und behält Übung sowie Satzwerte"
                    variant="primary"
                    onPress={() => setRemoveExerciseTarget(null)}
                    style={{ marginTop: 16 }}
                  />
                  <Button
                    label="Übung entfernen"
                    accessibilityLabel={`${removeExerciseTitle} aus Training entfernen bestätigen`}
                    accessibilityHint="Entfernt die Übung und ihre aktuellen Satzwerte aus diesem Training"
                    variant="secondary"
                    onPress={confirmRemoveExercise}
                    style={[styles.cancelWorkoutButton, { marginTop: 10 }]}
                  />
                </>
              );
            })()}
          </View>
        </View>
      </Modal>

      <ExerciseInfoModal
        visible={!!detailExercise}
        exercise={detailExercise}
        history={history}
        onClose={closeExerciseDetail}
        primaryActionLabel={detailMode === 'add' ? 'Zum Training hinzufügen' : undefined}
        onPrimaryAction={detailMode === 'add' && detailExercise ? () => {
          const exercise = detailExercise;
          closeExerciseDetail();
          addExerciseToWorkout(exercise);
        } : null}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  sessionHeader: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  sessionHeaderCompact: {
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  headerAction: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0,
  },
  timer: {
    color: COLORS.secondary,
    fontSize: 24,
    fontVariant: ['tabular-nums'],
    fontWeight: '900',
    marginTop: 4,
  },
  timerCompact: {
    fontSize: 18,
    marginTop: 1,
  },
  finishAction: {
    minWidth: 72,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
  },
  finishActionDisabled: {
    opacity: 0.48,
  },
  finishActionText: {
    color: COLORS.bg,
    fontWeight: '800',
  },
  finishActionInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
  },
  restBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 8,
    backgroundColor: COLORS.secondaryMuted,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    overflow: 'hidden',
  },
  restBarDone: {
    backgroundColor: COLORS.successMuted,
  },
  restBarTrack: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 3,
  },
  restBarFill: {
    height: 3,
    backgroundColor: COLORS.secondary,
  },
  restBarCopy: {
    flex: 1,
    minWidth: 0,
  },
  restBarTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  restBarMeta: {
    color: COLORS.textSec,
    fontSize: 12,
  },
  restBarButton: {
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: 12,
    borderRadius: DESIGN.buttonRadius,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  restBarButtonText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
  },
  resumeStatusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 7,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  resumeStatusBannerCompact: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  resumeStatusIcon: {
    width: 30,
    height: 30,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.secondary,
    marginRight: 10,
    marginTop: 1,
  },
  resumeStatusIconCompact: {
    width: 24,
    height: 24,
    borderRadius: 8,
    marginRight: 8,
  },
  resumeStatusCopy: {
    flex: 1,
  },
  resumeStatusTitle: {
    color: COLORS.text,
    fontWeight: '800',
  },
  resumeStatusLine: {
    flex: 1,
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '600',
  },
  resumeStatusText: {
    color: COLORS.textSec,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
  resumeStatusTextCompact: {
    fontSize: 11,
    lineHeight: 14,
    marginTop: 1,
  },
  resumeStatusMeta: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    marginTop: 5,
  },
  resumeStatusMetaCompact: {
    fontSize: 11,
    marginTop: 1,
  },
  sessionProgressBlock: {
    marginTop: 12,
  },
  sessionProgressText: {
    color: COLORS.textSec,
    fontSize: 13,
    fontWeight: '600',
  },
  sessionProgressMeta: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  sessionProgressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 7,
  },
  sessionProgressValue: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  sessionProgressTrack: {
    height: 7,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  sessionProgressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: COLORS.primary,
  },
  content: {
    padding: 20,
    paddingBottom: 120,
  },
  contentNarrow: {
    paddingHorizontal: 10,
    paddingTop: 8,
  },
  summaryCard: {
    backgroundColor: COLORS.surfaceRaised,
    paddingVertical: 14,
  },
  summaryTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  presetIconButton: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: DESIGN.buttonRadius,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surfaceAlt,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  presetIconButtonDisabled: {
    opacity: DESIGN.disabledOpacity,
  },
  presetIconButtonText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
  },
  exerciseMetaLine: {
    color: COLORS.textSec,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 3,
  },
  planLine: {
    color: COLORS.textSec,
    fontSize: 13,
    lineHeight: 18,
    flexBasis: '100%',
  },
  planLineStrong: {
    color: COLORS.text,
    fontWeight: '800',
  },
  sessionTitle: {
    flex: 1,
    color: COLORS.text,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '900',
  },
  sessionSubtitle: {
    color: COLORS.textSec,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
  },
  summaryRow: {
    flexDirection: 'row',
    marginTop: 18,
  },
  summaryBlock: {
    flex: 1,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginRight: 8,
  },
  finishHintText: {
    color: COLORS.textMuted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 10,
  },
  finishAttemptGuidance: {
    color: COLORS.warning,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 6,
  },
  summaryLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  summaryValue: {
    color: COLORS.primary,
    fontSize: 24,
    fontWeight: '900',
    marginTop: 8,
  },
  presetButton: {
    marginTop: 14,
  },
  sessionExercise: {
    backgroundColor: COLORS.surfaceRaised,
  },
  sessionExerciseNarrow: {
    padding: 10,
  },
  exerciseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  exerciseHeaderCompact: {
    marginBottom: 6,
  },
  exerciseFooterActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 14,
  },
  reorderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
  },
  reorderButton: {
    width: 48,
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 4,
  },
  reorderButtonDisabled: {
    opacity: 0.42,
  },
  cardTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 4,
  },
  cardText: {
    color: COLORS.textSec,
    fontSize: 12,
  },
  swappedSessionText: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    marginBottom: 5,
  },
  inlineMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 10,
  },
  inlineMetaRowCompact: {
    marginBottom: 4,
  },
  inlineMetaBadge: {
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginRight: 8,
    marginBottom: 8,
  },
  inlineMetaBadgeCompact: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    marginRight: 4,
    marginBottom: 4,
  },
  inlineMetaBadgeText: {
    color: COLORS.textSec,
    fontSize: 11,
    fontWeight: '700',
  },
  bodyweightMetaBadge: {
    borderColor: COLORS.secondary,
    backgroundColor: COLORS.secondaryMuted,
  },
  bodyweightMetaBadgeText: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '800',
  },
  planTargetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 10,
  },
  planTargetRowCompact: {
    marginBottom: 4,
  },
  planTargetBadge: {
    backgroundColor: COLORS.secondaryMuted,
    borderWidth: 1,
    borderColor: COLORS.secondary,
    borderRadius: 14,
    paddingHorizontal: 11,
    paddingVertical: 8,
    marginRight: 8,
    marginBottom: 8,
  },
  planTargetBadgeCompact: {
    paddingHorizontal: 7,
    paddingVertical: 4,
    marginRight: 4,
    marginBottom: 4,
  },
  progressionBadge: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryMuted,
  },
  planTargetLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  planTargetValue: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '800',
    marginTop: 2,
  },
  progressionValue: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '900',
    marginTop: 2,
  },
  lastSetBadge: {
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surfaceAlt,
  },
  lastSetValue: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '900',
    marginTop: 2,
  },
  infoChipBtn: {
    minWidth: 62,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
    paddingHorizontal: 9,
  },
  iconBtnText: {
    color: COLORS.textSec,
    fontSize: 11,
    fontWeight: '800',
    marginLeft: 5,
  },
  swapExerciseBtn: {
    minWidth: 76,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    backgroundColor: COLORS.secondaryMuted,
    borderWidth: 1,
    borderColor: COLORS.secondary,
    marginRight: 8,
    paddingHorizontal: 9,
  },
  swapExerciseText: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '900',
    marginLeft: 5,
  },
  removeExerciseBtn: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.danger,
    marginRight: 8,
  },
  addSetBtn: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  addSetText: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '800',
    marginLeft: 6,
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  tableHeaderText: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    width: 76,
  },
  tableHeaderTextWide: {
    width: 108,
  },
  tableHeaderTextNarrow: {
    width: 70,
  },
  setActionsHeader: {
    width: 100,
  },
  setActionsHeaderNarrow: {
    width: 100,
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  setIndex: {
    width: 34,
  },
  setIndexNarrow: {
    width: 22,
  },
  setIndexText: {
    color: COLORS.textSec,
    fontWeight: '700',
  },
  inputTable: {
    backgroundColor: COLORS.surfaceAlt,
    color: COLORS.text,
    width: 76,
    height: 48,
    borderRadius: 12,
    textAlign: 'center',
    marginRight: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    fontWeight: '700',
  },
  inputTableWide: {
    width: 100,
  },
  inputTableBand: {
    width: 108,
  },
  inputTableNarrow: {
    width: 64,
    marginRight: 6,
  },
  inputTableBodyweightNarrow: {
    width: 100,
  },
  setActions: {
    width: 100,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  setActionsNarrow: {
    width: 100,
  },
  confirmSetBtn: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmSetBtnActive: {
    backgroundColor: COLORS.primary,
  },
  setActionDisabled: {
    opacity: 0.45,
    borderColor: COLORS.border,
  },
  removeSetBtn: {
    width: 48,
    height: 48,
    marginLeft: 4,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeSetBtnDisabled: {
    opacity: 0.45,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'center',
    padding: 20,
  },
  keyboardModalContainer: {
    justifyContent: 'flex-end',
  },
  modalContent: {
    width: '100%',
    backgroundColor: COLORS.surface,
    padding: 24,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    maxHeight: '92%',
  },
  customExerciseScrollContent: {
    paddingBottom: 32,
  },
  presetModal: {
    backgroundColor: COLORS.surface,
    padding: 24,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  cancelWorkoutButton: {
    backgroundColor: COLORS.surfaceAlt,
    borderColor: COLORS.danger,
  },
  modalTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  createExerciseBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  createExerciseBtnText: {
    color: COLORS.bg,
    fontSize: 12,
    fontWeight: '800',
    marginLeft: 6,
  },
  modalTitle: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '900',
  },
  modalSubtitle: {
    color: COLORS.textSec,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  activeFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: COLORS.primaryMuted,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginTop: 10,
  },
  activeFilterText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '800',
    marginLeft: 6,
  },
  searchInput: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    color: COLORS.text,
    paddingHorizontal: 14,
    marginTop: 14,
  },
  multilineInput: {
    minHeight: 96,
    paddingTop: 14,
    textAlignVertical: 'top',
  },
  filterRow: {
    paddingVertical: 14,
    paddingRight: 10,
  },
  filterScroll: {
    minHeight: 52,
    maxHeight: 56,
    marginBottom: 4,
  },
  filterChip: {
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    marginRight: 8,
  },
  filterChipActive: {
    backgroundColor: COLORS.primaryMuted,
    borderColor: COLORS.primary,
  },
  filterChipText: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '700',
  },
  filterChipTextActive: {
    color: COLORS.primary,
  },
  searchResults: {
    marginTop: 2,
    flexGrow: 0,
    maxHeight: 360,
  },
  searchResultLimitHint: {
    color: COLORS.textMuted,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  swapOptionRow: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
  },
  swapOptionActions: {
    alignItems: 'center',
    marginLeft: 12,
  },
  swapIconButton: {
    width: 48,
    height: 48,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  swapAcceptButton: {
    marginBottom: 0,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryMuted,
  },
  swapReasonRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
  },
  swapReasonChip: {
    color: COLORS.secondary,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 6,
    marginBottom: 6,
    fontSize: 11,
    fontWeight: '800',
  },
  listHeading: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0,
    marginTop: 4,
    marginBottom: 10,
  },
  exerciseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceRaised,
    borderRadius: 18,
    padding: 14,
    marginBottom: 10,
  },
  exerciseCardRecommended: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryMuted,
  },
  exerciseCardContent: {
    flex: 1,
    paddingRight: 12,
  },
  exerciseCardActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  exerciseMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginTop: 6,
  },
  exerciseMetaDot: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginHorizontal: 6,
  },
  eqTag: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '700',
  },
  recommendedTag: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '800',
  },
  customTag: {
    color: COLORS.warning,
    fontSize: 11,
    fontWeight: '800',
  },
  cardSubtitle: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginBottom: 4,
  },
  infoIconBtn: {
    minWidth: 62,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
    paddingHorizontal: 9,
  },
  addExerciseIconBtn: {
    minWidth: 96,
    height: 48,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  addIconBtnText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '900',
    marginLeft: 5,
  },
  emptyStateText: {
    color: COLORS.textSec,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    paddingVertical: 20,
  },
  formLabel: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0,
    marginTop: 18,
    marginBottom: 10,
  },
  formChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  formChip: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    marginBottom: 8,
  },
  formChipActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryMuted,
  },
  formChipText: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '700',
  },
  formChipTextActive: {
    color: COLORS.primary,
  },
  imagePickerCard: {
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 12,
  },
  customImagePreview: {
    width: '100%',
    height: 180,
    borderRadius: 14,
    backgroundColor: COLORS.bg,
  },
  imagePlaceholder: {
    height: 140,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.bg,
  },
  imagePlaceholderText: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 8,
  },
  imageActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },
  imageActionButton: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageActionButtonText: {
    color: COLORS.bg,
    fontSize: 12,
    fontWeight: '900',
    marginLeft: 7,
  },
  imageRemoveButton: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginLeft: 10,
  },
});

export default ActiveSession;
