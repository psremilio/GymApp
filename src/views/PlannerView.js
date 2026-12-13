import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, TouchableOpacity, Modal, TextInput } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, DESIGN } from '../logic/theme';
import { EQUIPMENT_TYPES } from '../logic/database';
import { getAlternatives } from '../logic/helpers';
import {
  buildSuggestedPlan,
  getBodyweightFallbackExercises,
  getMissingFocusTargets,
} from '../logic/plannerEngine';
import { buildRecoveryGuidance, getRecoveryLoadState } from '../logic/recoveryAdvisor';
import {
  buildExerciseCatalog,
  buildExerciseSwapOptions,
  getExerciseDisplayMeta,
  matchesExerciseSearch,
} from '../logic/exerciseLibrary';
import { formatGermanText, formatMuscleLabel } from '../logic/displayLabels';
import { getTrainingExperienceOption, getTrainingFrequencyOption } from '../logic/userProfile';
import {
  SUBMUSCLE_GROUPS,
  SUBMUSCLE_ID_TO_LABEL,
  SUBMUSCLE_TO_PARENT,
} from '../logic/muscleMap';
import Card from '../components/Card';
import Button from '../components/Button';
import BodyModel from '../components/BodyModel';
import ExerciseInfoModal from '../components/ExerciseInfoModal';

const TYPE_LABELS = {
  compound: 'Verbundübung',
  isolation: 'Isolation',
};

const EQUIPMENT_LABELS = EQUIPMENT_TYPES.reduce((acc, eq) => {
  acc[eq.id] = eq.label;
  return acc;
}, {});

const sortExercises = (items) => [...items].sort((a, b) => {
  if (a.type !== b.type) return a.type === 'compound' ? -1 : 1;
  return a.name.localeCompare(b.name);
});

const unique = (items = []) => Array.from(new Set(items.filter(Boolean)));
const formatSwapReason = (exercise) => (
  Array.isArray(exercise?.swapReasonLabels) ? exercise.swapReasonLabels.join(', ') : ''
);

const getLocalDateKey = (timestamp = Date.now()) => {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatPresetSavedDate = (timestamp) => {
  if (!timestamp) return 'ohne Datum';
  if (getLocalDateKey(timestamp) === getLocalDateKey()) return 'heute gespeichert';
  return `gespeichert am ${new Date(timestamp).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })}`;
};

const formatPresetStartedDate = (timestamp) => {
  if (!timestamp) return null;
  if (getLocalDateKey(timestamp) === getLocalDateKey()) return 'zuletzt heute';
  return `zuletzt am ${new Date(timestamp).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })}`;
};

const getPresetExercises = (preset = {}, exerciseById = new Map()) => (
  (preset.exerciseIds || [])
    .map((exerciseId) => exerciseById.get(exerciseId))
    .filter(Boolean)
);

const getPresetExerciseCount = (preset = {}, exerciseById = new Map()) => {
  const exerciseIds = preset.exerciseIds || [];
  const availableCount = exerciseIds.filter((exerciseId) => exerciseById.has(exerciseId)).length;
  return availableCount || exerciseIds.length;
};

const getPlannedSetCount = (exercise = {}) => {
  const parsed = Number.parseInt(exercise.sets, 10);
  return Number.isFinite(parsed) ? parsed : 0;
};

const buildPlanBalanceInsight = (suggestedPlan = [], parentMuscles = []) => {
  const muscles = unique(parentMuscles);
  if (muscles.length < 2 || !suggestedPlan.length) return null;

  const rows = muscles.map((muscle) => {
    const exercises = suggestedPlan.filter((exercise) => exercise.muscle === muscle);
    return {
      muscle,
      label: formatMuscleLabel(muscle),
      exerciseCount: exercises.length,
      setCount: exercises.reduce((sum, exercise) => sum + getPlannedSetCount(exercise), 0),
    };
  });
  const coveredRows = rows.filter((row) => row.exerciseCount > 0);
  if (coveredRows.length < 2) return null;

  const detailParts = rows.map((row) => (
    row.exerciseCount > 0
      ? `${row.label}: ${row.exerciseCount} ${row.exerciseCount === 1 ? 'Üb.' : 'Üb.'}, ${row.setCount} Sätze`
      : `${row.label}: keine Übung`
  ));

  return {
    title: `Verteilt auf ${coveredRows.length} Zielbereiche`,
    text: detailParts.join(' · '),
    accessibilityLabel: `Trainingsvorschlag Verteilung: ${detailParts.join('. ')}.`,
  };
};

const getPresetEquipmentIds = (preset = {}, exerciseById = new Map()) => {
  const savedEquipment = unique(Array.isArray(preset.equipmentFilter) ? preset.equipmentFilter : []);
  if (savedEquipment.length > 0) return savedEquipment;
  return unique(getPresetExercises(preset, exerciseById).map((exercise) => exercise.equipment));
};

const formatPresetFocus = (preset = {}, exerciseById = new Map()) => {
  const focus = preset.focus || {};
  const focusMuscles = unique([
    ...(focus.muscles || []),
    ...(focus.subMuscles || []).map((subMuscleId) => SUBMUSCLE_TO_PARENT[subMuscleId]).filter(Boolean),
  ]);
  const fallbackMuscles = getPresetExercises(preset, exerciseById).map((exercise) => exercise.muscle);
  const muscles = unique(focusMuscles.length > 0 ? focusMuscles : fallbackMuscles);
  if (!muscles.length) return null;

  const visibleLabels = muscles.slice(0, 2).map(formatMuscleLabel);
  const extraCount = Math.max(0, muscles.length - visibleLabels.length);
  return `Fokus: ${visibleLabels.join(', ')}${extraCount > 0 ? ` +${extraCount}` : ''}`;
};

const formatPresetEquipment = (preset = {}, exerciseById = new Map()) => {
  const equipmentIds = getPresetEquipmentIds(preset, exerciseById);
  if (!equipmentIds.length) return null;

  const visibleLabels = equipmentIds
    .slice(0, 2)
    .map((eqId) => formatGermanText(EQUIPMENT_LABELS[eqId] || eqId));
  const extraCount = Math.max(0, equipmentIds.length - visibleLabels.length);
  return `Equipment: ${visibleLabels.join(', ')}${extraCount > 0 ? ` +${extraCount}` : ''}`;
};

const formatPresetMeta = (preset = {}, exerciseById = new Map()) => {
  const exerciseCount = getPresetExerciseCount(preset, exerciseById);
  const exerciseLabel = exerciseCount === 1 ? '1 Übung' : `${exerciseCount} Übungen`;
  return `${exerciseLabel} · ${formatPresetSavedDate(preset.updatedAt)}`;
};

const formatPresetUsage = (preset = {}) => {
  const startedCount = Math.max(0, Number.parseInt(preset.startedCount, 10) || 0);
  const usageCount = startedCount || (preset.lastStartedAt ? 1 : 0);
  const startedDate = formatPresetStartedDate(preset.lastStartedAt);
  if (!usageCount || !startedDate) return null;

  const countLabel = usageCount === 1 ? '1x gestartet' : `${usageCount}x gestartet`;
  return `${countLabel} · ${startedDate}`;
};

const RECOVERY_TONE_COLORS = {
  danger: COLORS.danger,
  warning: COLORS.warning,
  success: COLORS.success,
  neutral: COLORS.textSec,
};

const RECOVERY_TONE_BACKGROUNDS = {
  danger: COLORS.surfaceAlt,
  warning: COLORS.surfaceAlt,
  success: COLORS.surfaceAlt,
  neutral: COLORS.surfaceAlt,
};

const getLoadState = (intensity = 0) => {
  const state = getRecoveryLoadState(intensity);
  return {
    ...state,
    color: RECOVERY_TONE_COLORS[state.tone] || COLORS.textSec,
  };
};

const PlannerView = ({ state, dispatch, onStart }) => {
  const profileEquipment = useMemo(
    () => (Array.isArray(state.user?.equipment) ? state.user.equipment : []),
    [state.user?.equipment]
  );
  const trainingFrequency = useMemo(
    () => getTrainingFrequencyOption(state.user?.trainingDaysPerWeek),
    [state.user?.trainingDaysPerWeek]
  );
  const trainingExperience = useMemo(
    () => getTrainingExperienceOption(state.user?.trainingExperience),
    [state.user?.trainingExperience]
  );
  const [selectedSubMuscles, setSelectedSubMuscles] = useState([]);
  const [selectedWholeMuscles, setSelectedWholeMuscles] = useState([]);
  const [selectedEquipment, setSelectedEquipment] = useState(() => profileEquipment);
  const [equipmentTouched, setEquipmentTouched] = useState(false);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerMuscle, setPickerMuscle] = useState(null);
  const [pickerDraftWholeSelected, setPickerDraftWholeSelected] = useState(false);
  const [pickerDraftSubMuscles, setPickerDraftSubMuscles] = useState([]);
  const [alternatives, setAlternatives] = useState([]);
  const [swapTargetExercise, setSwapTargetExercise] = useState(null);
  const [suggestionOverrides, setSuggestionOverrides] = useState({});
  const [excludedSuggestionIds, setExcludedSuggestionIds] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [detailExercise, setDetailExercise] = useState(null);
  const [pendingPresetDeleteId, setPendingPresetDeleteId] = useState(null);
  const scrollRef = useRef(null);
  const stepOffsets = useRef({ target: 0, equipment: 0, suggestion: 0 });

  const rememberStepOffset = (key) => (event) => {
    stepOffsets.current[key] = event.nativeEvent.layout.y;
  };

  const scrollToStep = (key) => {
    const offset = Math.max((stepOffsets.current[key] || 0) - 12, 0);
    scrollRef.current?.scrollTo({ y: offset, animated: true });
  };

  const muscleGroupMap = useMemo(
    () => SUBMUSCLE_GROUPS.reduce((acc, group) => {
      acc[group.muscle] = group.options;
      return acc;
    }, {}),
    []
  );

  const exerciseDB = useMemo(
    () => buildExerciseCatalog(state.customExercises || []),
    [state.customExercises]
  );
  const exerciseById = useMemo(
    () => new Map(exerciseDB.map((exercise) => [exercise.id, exercise])),
    [exerciseDB]
  );

  const activeParentMuscles = useMemo(() => (
    Array.from(new Set([
      ...selectedWholeMuscles,
      ...selectedSubMuscles.map((subId) => SUBMUSCLE_TO_PARENT[subId]).filter(Boolean),
    ]))
  ), [selectedSubMuscles, selectedWholeMuscles]);

  const currentFocus = useMemo(() => ({
    muscles: activeParentMuscles,
    subMuscles: selectedSubMuscles,
  }), [activeParentMuscles, selectedSubMuscles]);

  const plannerMuscles = useMemo(() => SUBMUSCLE_GROUPS.map((group) => group.muscle), []);

  const recoveryGuidance = useMemo(() => (
    buildRecoveryGuidance({
      muscleIntensity: state.muscleIntensity || {},
      focus: currentFocus,
      availableMuscles: plannerMuscles,
      profile: state.user,
    })
  ), [currentFocus, plannerMuscles, state.muscleIntensity, state.user]);

  const activeFocusItems = useMemo(() => {
    const wholeMuscleItems = selectedWholeMuscles.map((muscle) => ({
      id: muscle,
      label: `${formatMuscleLabel(muscle)} gesamt`,
      type: 'whole',
    }));

    const subMuscleItems = selectedSubMuscles
      .map((subMuscleId) => ({
        id: subMuscleId,
        label: formatGermanText(SUBMUSCLE_ID_TO_LABEL[subMuscleId] || ''),
        type: 'sub',
      }))
      .filter((entry) => entry.label);

    return [...wholeMuscleItems, ...subMuscleItems];
  }, [selectedSubMuscles, selectedWholeMuscles]);

  const focusExercisePool = useMemo(() => {
    if (!selectedWholeMuscles.length && !selectedSubMuscles.length) return [];
    return sortExercises(exerciseDB.filter((exercise) => (
      selectedSubMuscles.includes(exercise.subMuscleId) ||
      selectedWholeMuscles.includes(exercise.muscle)
    )));
  }, [exerciseDB, selectedSubMuscles, selectedWholeMuscles]);

  const exercisePool = useMemo(() => {
    let pool = focusExercisePool;
    if (selectedEquipment.length > 0) {
      pool = pool.filter((exercise) => selectedEquipment.includes(exercise.equipment));
    }
    return sortExercises(pool);
  }, [focusExercisePool, selectedEquipment]);

  const bodyweightFallbackExercises = useMemo(() => {
    if (!selectedEquipment.length || selectedEquipment.includes('bodyweight')) return [];
    return sortExercises(
      getBodyweightFallbackExercises(exerciseDB, currentFocus, exercisePool, { limit: 8 })
    );
  }, [currentFocus, exerciseDB, exercisePool, selectedEquipment]);

  const displayExercisePool = useMemo(() => {
    const merged = [...exercisePool, ...bodyweightFallbackExercises];
    return sortExercises(unique(merged.map((exercise) => exercise.id))
      .map((exerciseId) => merged.find((exercise) => exercise.id === exerciseId))
      .filter(Boolean));
  }, [bodyweightFallbackExercises, exercisePool]);

  const fallbackTargets = useMemo(() => (
    selectedEquipment.length > 0
      ? getMissingFocusTargets(exercisePool, currentFocus)
      : { muscles: [], subMuscles: [] }
  ), [currentFocus, exercisePool, selectedEquipment]);

  const fallbackTargetLabel = useMemo(() => {
    const subTargetLabels = fallbackTargets.subMuscles
      .map((subMuscleId) => formatGermanText(SUBMUSCLE_ID_TO_LABEL[subMuscleId] || ''))
      .filter(Boolean);
    const muscleLabels = fallbackTargets.muscles.filter((muscle) => (
      !fallbackTargets.subMuscles.some((subMuscleId) => SUBMUSCLE_TO_PARENT[subMuscleId] === muscle)
    ));
    return unique([...subTargetLabels, ...muscleLabels.map(formatMuscleLabel)]).join(', ');
  }, [fallbackTargets]);

  const equipmentFilterLabel = useMemo(
    () => selectedEquipment.map((eqId) => EQUIPMENT_LABELS[eqId] || eqId).join(', '),
    [selectedEquipment]
  );

  const profileEquipmentLabel = useMemo(
    () => profileEquipment.map((eqId) => EQUIPMENT_LABELS[eqId] || eqId).join(', '),
    [profileEquipment]
  );

  const baseSuggestedPlan = useMemo(
    () => buildSuggestedPlan(displayExercisePool, currentFocus, state.muscleIntensity || {}, {
      trainingExperience: trainingExperience.id,
    }),
    [currentFocus, displayExercisePool, state.muscleIntensity, trainingExperience.id]
  );

  const experiencePlanNote = useMemo(() => {
    if (!state.user?.onboardingCompleted) return '';
    if (trainingExperience.id === 'beginner') {
      return 'Einsteiger-Profil: etwas weniger Volumen und klare Technik-Wiederholungen.';
    }
    if (trainingExperience.id === 'advanced') {
      return 'Fortgeschritten-Profil: bei frischer Muskulatur ist etwas mehr Arbeitsvolumen eingeplant.';
    }
    return '';
  }, [state.user?.onboardingCompleted, trainingExperience.id]);

  const suggestedPlan = useMemo(() => (
    baseSuggestedPlan.filter((exercise) => !excludedSuggestionIds.includes(exercise.id)).map((exercise) => {
      const replacementId = suggestionOverrides[exercise.id];
      const replacement = replacementId
        ? displayExercisePool.find((entry) => entry.id === replacementId)
        : null;

      return replacement
        ? {
          ...replacement,
          sets: exercise.sets,
          reps: exercise.reps,
          rest: exercise.rest,
          replacedExerciseId: exercise.id,
        }
        : exercise;
    })
  ), [baseSuggestedPlan, displayExercisePool, excludedSuggestionIds, suggestionOverrides]);
  const planBalanceInsight = useMemo(
    () => buildPlanBalanceInsight(suggestedPlan, activeParentMuscles),
    [activeParentMuscles, suggestedPlan]
  );

  useEffect(() => {
    setSuggestionOverrides({});
    setSwapTargetExercise(null);
  }, [selectedEquipment, selectedSubMuscles, selectedWholeMuscles]);

  useEffect(() => {
    if (equipmentTouched || selectedEquipment.length > 0 || profileEquipment.length === 0) return;
    setSelectedEquipment(profileEquipment);
  }, [equipmentTouched, profileEquipment, selectedEquipment.length]);

  const swapOptions = useMemo(() => {
    if (!swapTargetExercise) return [];
    const currentPlanIds = new Set(suggestedPlan.map((exercise) => exercise.id));
    return buildExerciseSwapOptions(swapTargetExercise, displayExercisePool, {
      equipmentFilter: selectedEquipment,
      excludeIds: Array.from(currentPlanIds),
      limit: 10,
    });
  }, [displayExercisePool, selectedEquipment, suggestedPlan, swapTargetExercise]);

  const filteredExercises = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    if (!normalizedQuery) return [];

    let results = exerciseDB.filter((exercise) => matchesExerciseSearch(exercise, normalizedQuery));
    if (selectedEquipment.length > 0) {
      results = results.filter((exercise) => selectedEquipment.includes(exercise.equipment));
    }
    return results.sort((a, b) => a.name.localeCompare(b.name));
  }, [exerciseDB, searchQuery, selectedEquipment]);

  const pickerSubOptions = useMemo(
    () => (pickerMuscle ? muscleGroupMap[pickerMuscle] || [] : []),
    [muscleGroupMap, pickerMuscle]
  );

  const pickerHasMultipleOptions = pickerSubOptions.length > 1;
  const pickerWholeSelected = pickerMuscle ? pickerDraftWholeSelected : false;
  const hasFocusedSelection = activeFocusItems.length > 0;
  const focusLabel = activeFocusItems.map((item) => item.label).join(' + ');
  const hasSuggestedPlan = suggestedPlan.length > 0;

  const toggleEquipment = (eqId) => {
    setEquipmentTouched(true);
    setSelectedEquipment((prev) =>
      prev.includes(eqId) ? prev.filter((e) => e !== eqId) : [...prev, eqId]
    );
  };

  const clearEquipmentFilter = () => {
    setEquipmentTouched(true);
    setSelectedEquipment([]);
  };

  const clearAllFilters = () => {
    setSelectedSubMuscles([]);
    setSelectedWholeMuscles([]);
  };

  const closeMusclePicker = () => {
    setPickerVisible(false);
    setPickerMuscle(null);
    setPickerDraftWholeSelected(false);
    setPickerDraftSubMuscles([]);
  };

  const openMusclePicker = (muscle) => {
    const options = muscleGroupMap[muscle] || [];
    const hasWholeSelection = selectedWholeMuscles.includes(muscle);
    const currentSubSelection = selectedSubMuscles.filter((subId) => SUBMUSCLE_TO_PARENT[subId] === muscle);

    if (options.length <= 1) {
      setSelectedSubMuscles((prev) => prev.filter((subId) => SUBMUSCLE_TO_PARENT[subId] !== muscle));
      setSelectedWholeMuscles((prev) => (
        prev.includes(muscle) ? prev.filter((entry) => entry !== muscle) : [...prev, muscle]
      ));
      closeMusclePicker();
      return;
    }

    setPickerDraftWholeSelected(hasWholeSelection);
    setPickerDraftSubMuscles(currentSubSelection);
    setPickerMuscle(muscle);
    setPickerVisible(true);
  };

  const toggleSubMuscle = (subMuscleId) => {
    setPickerDraftWholeSelected(false);
    setPickerDraftSubMuscles((prev) => (
      prev.includes(subMuscleId)
        ? prev.filter((entry) => entry !== subMuscleId)
        : [...prev, subMuscleId]
    ));
  };

  const toggleWholeMuscleForPicker = () => {
    if (!pickerMuscle) return;
    setPickerDraftSubMuscles([]);
    setPickerDraftWholeSelected((prev) => !prev);
  };

  const selectAllSubgroupsForPicker = () => {
    if (!pickerMuscle) return;
    const allIds = (muscleGroupMap[pickerMuscle] || []).map((option) => option.id);
    setPickerDraftWholeSelected(false);
    setPickerDraftSubMuscles(allIds);
  };

  const resetPickerMuscleSelection = () => {
    if (!pickerMuscle) return;
    setPickerDraftWholeSelected(false);
    setPickerDraftSubMuscles([]);
  };

  const applyMusclePickerSelection = () => {
    if (!pickerMuscle) return;
    setSelectedWholeMuscles((prev) => {
      const withoutCurrent = prev.filter((entry) => entry !== pickerMuscle);
      return pickerDraftWholeSelected ? [...withoutCurrent, pickerMuscle] : withoutCurrent;
    });
    setSelectedSubMuscles((prev) => {
      const withoutCurrent = prev.filter((subId) => SUBMUSCLE_TO_PARENT[subId] !== pickerMuscle);
      return [...withoutCurrent, ...pickerDraftSubMuscles];
    });
    closeMusclePicker();
  };

  const removeWholeMuscle = (muscle) => {
    setSelectedWholeMuscles((prev) => prev.filter((entry) => entry !== muscle));
  };

  const removeSubMuscle = (subMuscleId) => {
    setSelectedSubMuscles((prev) => prev.filter((entry) => entry !== subMuscleId));
  };

  const startSingleExercise = (exercise) => {
    onStart({
      name: `${exercise.name} Training`,
      exercises: [exercise],
      focus: { muscles: [exercise.muscle], subMuscles: [exercise.subMuscleId] },
    });
  };

  const startPreset = (preset) => {
    const presetExercises = (preset.exerciseIds || [])
      .map((exerciseId) => exerciseDB.find((exercise) => exercise.id === exerciseId))
      .filter(Boolean);

    if (!presetExercises.length) return;

    dispatch({ type: 'MARK_WORKOUT_PRESET_STARTED', payload: preset.id });
    onStart({
      name: preset.name,
      exercises: presetExercises,
      focus: preset.focus || {
        muscles: Array.from(new Set(presetExercises.map((exercise) => exercise.muscle))),
        subMuscles: Array.from(new Set(presetExercises.map((exercise) => exercise.subMuscleId))),
      },
      equipmentFilter: getPresetEquipmentIds(preset, exerciseById),
    });
  };

  const replaceSuggestedExercise = (replacement) => {
    if (!swapTargetExercise || !replacement) return;
    const originalId = swapTargetExercise.replacedExerciseId || swapTargetExercise.id;
    setSuggestionOverrides((current) => ({
      ...current,
      [originalId]: replacement.id,
    }));
    setSwapTargetExercise(null);
  };

  const removeSuggestedExercise = (exercise) => {
    const originalId = exercise.replacedExerciseId || exercise.id;
    setExcludedSuggestionIds((current) => (
      current.includes(originalId) ? current : [...current, originalId]
    ));
  };

  const startProminentWorkout = () => {
    if (hasSuggestedPlan) {
      onStart({
        name: `${focusLabel} Fokus`,
        exercises: suggestedPlan,
        focus: currentFocus,
        equipmentFilter: selectedEquipment,
      });
      return;
    }

    onStart({
      name: hasFocusedSelection
        ? `${focusLabel} Training`
        : selectedEquipment.length > 0
          ? `${equipmentFilterLabel} Training`
          : 'Freies Training',
      exercises: [],
      focus: hasFocusedSelection ? currentFocus : { muscles: [], subMuscles: [] },
      equipmentFilter: selectedEquipment,
    });
  };

  const confirmPresetDelete = (presetId) => {
    dispatch({ type: 'DELETE_WORKOUT_PRESET', payload: presetId });
    setPendingPresetDeleteId(null);
  };

  const renderExerciseCard = (exercise, options = {}) => {
    const { showAlternatives = true, showPR = true, showStart = true } = options;
    const subLabel = formatGermanText(SUBMUSCLE_ID_TO_LABEL[exercise.subMuscleId] || exercise.muscle);
    const eqLabel = EQUIPMENT_LABELS[exercise.equipment] || exercise.equipment;
    const displayMeta = getExerciseDisplayMeta(exercise);

    return (
      <Card key={exercise.id} style={styles.exerciseCard}>
        <TouchableOpacity
          style={styles.exerciseContent}
          onPress={() => setDetailExercise(exercise)}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={`${displayMeta.title} Übungskarte öffnen`}
        >
          <Text style={styles.cardTitle}>{displayMeta.title}</Text>
          {displayMeta.secondaryTitle ? (
            <Text style={styles.cardSubtitle}>{displayMeta.secondaryTitle}</Text>
          ) : null}
          <View style={styles.inlineMetaRow}>
            <View style={styles.metaBadge}>
              <Text style={styles.metaBadgeText}>{formatMuscleLabel(exercise.muscle)}</Text>
            </View>
            <View style={styles.metaBadge}>
              <Text style={styles.metaBadgeText}>{subLabel}</Text>
            </View>
            <View style={[styles.metaBadge, styles.eqBadge]}>
              <Text style={styles.eqBadgeText}>{eqLabel}</Text>
            </View>
            <View style={styles.metaBadge}>
              <Text style={styles.metaBadgeText}>{TYPE_LABELS[exercise.type]}</Text>
            </View>
          </View>
          {showPR && state.prs[exercise.name] && state.prs[exercise.name].maxWeight > 0 && (
            <Text style={styles.prText}>Bestleistung: {state.prs[exercise.name].maxWeight} kg</Text>
          )}
        </TouchableOpacity>
        <View style={styles.exerciseActions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => setDetailExercise(exercise)}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={`${displayMeta.title} Details anzeigen`}
            hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
          >
            <Feather name="info" size={16} color={COLORS.text} />
            <Text style={styles.actionButtonText}>Info</Text>
          </TouchableOpacity>
          {showAlternatives && (
          <TouchableOpacity
              style={styles.actionButton}
              onPress={() => setAlternatives(getAlternatives(exercise, exerciseDB))}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={`${displayMeta.title} Alternativen anzeigen`}
              hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
            >
              <MaterialCommunityIcons name="swap-horizontal-bold" size={20} color={COLORS.secondary} />
              <Text style={styles.actionButtonText}>Alternativen</Text>
            </TouchableOpacity>
          )}
          {showStart && (
            <TouchableOpacity
              style={[styles.actionButton, styles.startActionButton]}
              onPress={() => startSingleExercise(exercise)}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={`${displayMeta.title} als Training starten`}
              hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
            >
              <Feather name="play" size={15} color={COLORS.bg} />
              <Text style={styles.startActionButtonText}>Start</Text>
            </TouchableOpacity>
          )}
        </View>
      </Card>
    );
  };

  const renderRecoveryGuidance = () => {
    const toneColor = RECOVERY_TONE_COLORS[recoveryGuidance.tone] || COLORS.textSec;
    const toneBackground = RECOVERY_TONE_BACKGROUNDS[recoveryGuidance.tone] || COLORS.surfaceAlt;

    return (
      <Card style={styles.recoveryAdvisorCard}>
        <View style={styles.recoveryAdvisorHeader}>
          <View style={[styles.recoveryAdvisorIcon, { borderColor: toneColor, backgroundColor: toneBackground }]}>
            <Feather name={recoveryGuidance.icon || 'activity'} size={16} color={toneColor} />
          </View>
          <View style={styles.recoveryAdvisorCopy}>
            <Text style={styles.recoveryAdvisorTitle}>Regenerationshinweis</Text>
            <Text style={styles.recoveryAdvisorPrimary}>{formatGermanText(recoveryGuidance.primaryText)}</Text>
          </View>
        </View>

        <Text style={styles.recoveryAdvisorSecondary}>{formatGermanText(recoveryGuidance.secondaryText)}</Text>

        {recoveryGuidance.items.length > 0 && (
          <View style={styles.recoveryAdvisorChips}>
            {recoveryGuidance.items.map((item) => {
              const loadState = getLoadState(item.intensity);
              return (
                <View key={item.muscle} style={styles.recoveryAdvisorChip}>
                  <View style={[styles.recoveryAdvisorDot, { backgroundColor: loadState.color }]} />
                  <Text style={styles.recoveryAdvisorChipText}>{formatMuscleLabel(item.muscle)}</Text>
                  <Text style={[styles.recoveryAdvisorChipState, { color: loadState.color }]}>{loadState.label}</Text>
                </View>
              );
            })}
          </View>
        )}
      </Card>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.screenTitle} accessibilityRole="header">Planer</Text>
        <Text style={styles.subtitle}>Equipment wählen, Muskel antippen, passende Übungen bekommen.</Text>
      </View>

      <View style={styles.searchContainer}>
          <Feather name="search" size={20} color={COLORS.textSec} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Übung, Muskel oder Equipment suchen"
          placeholderTextColor={COLORS.textSec}
          value={searchQuery}
          onChangeText={setSearchQuery}
          accessibilityLabel="Übung im Planer suchen"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity
            onPress={() => setSearchQuery('')}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Übungssuche leeren"
            hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
          >
            <Feather name="x" size={20} color={COLORS.textSec} />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView ref={scrollRef} contentContainerStyle={styles.scrollContent}>
        <Card style={styles.plannerFlowCard}>
          <View style={styles.flowHeader}>
            <View style={styles.flowHeaderCopy}>
              <Text style={styles.flowEyebrow}>Trainingsaufbau</Text>
              <Text style={styles.flowTitle}>In drei Schritten zum Plan</Text>
            </View>
            <Text style={styles.flowMeta}>{suggestedPlan.length} Übungen</Text>
          </View>

          <Button
            label={hasFocusedSelection ? 'Auswahl anpassen' : 'Muskel wählen'}
            icon="target"
            onPress={() => scrollToStep('target')}
            style={styles.flowPrimaryAction}
            accessibilityLabel={hasFocusedSelection ? `Muskelauswahl anpassen: ${focusLabel}` : 'Muskelauswahl starten'}
            accessibilityHint="Springt direkt zur Muskelauswahl im Planer"
          />

          <View style={styles.flowSteps}>
            <TouchableOpacity
              style={[styles.flowStep, hasFocusedSelection && styles.flowStepActive]}
              onPress={() => scrollToStep('target')}
              activeOpacity={0.84}
              accessibilityRole="button"
              accessibilityLabel="Zu Schritt 1 Ziel springen"
              accessibilityHint="Springt zur Muskelauswahl im Planer"
            >
              <Text style={styles.flowStepNumber}>1</Text>
              <Text style={styles.flowStepLabel}>Ziel</Text>
              <Text style={styles.flowStepValue} numberOfLines={1}>{hasFocusedSelection ? focusLabel : 'Muskel wählen'}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.flowStep, selectedEquipment.length > 0 && styles.flowStepActive]}
              onPress={() => scrollToStep('equipment')}
              activeOpacity={0.84}
              accessibilityRole="button"
              accessibilityLabel="Zu Schritt 2 Equipment springen"
              accessibilityHint="Springt zum Equipment-Filter im Planer"
            >
              <Text style={styles.flowStepNumber}>2</Text>
              <Text style={styles.flowStepLabel}>Equipment</Text>
              <Text style={styles.flowStepValue} numberOfLines={1}>{selectedEquipment.length > 0 ? equipmentFilterLabel : 'Alles offen'}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.flowStep, suggestedPlan.length > 0 && styles.flowStepActive]}
              onPress={() => scrollToStep(hasFocusedSelection ? 'suggestion' : 'target')}
              activeOpacity={0.84}
              accessibilityRole="button"
              accessibilityLabel="Zu Schritt 3 Vorschlag springen"
              accessibilityHint="Springt zum Trainingsvorschlag oder zuerst zur Zielauswahl"
            >
              <Text style={styles.flowStepNumber}>3</Text>
              <Text style={styles.flowStepLabel}>Vorschlag</Text>
              <Text style={styles.flowStepValue}>{suggestedPlan.length > 0 ? `${suggestedPlan.length} Übungen` : 'bereit'}</Text>
            </TouchableOpacity>
          </View>

          <Button
            label={hasSuggestedPlan ? 'Empfohlenes Training starten' : 'Leeres Training manuell zusammenstellen'}
            icon={hasSuggestedPlan ? 'play' : 'plus'}
            onPress={startProminentWorkout}
            variant={hasSuggestedPlan ? 'primary' : 'secondary'}
            style={styles.flowStartButton}
            accessibilityLabel={hasSuggestedPlan
              ? `Empfohlenes Training mit ${suggestedPlan.length} Übungen starten`
              : 'Leeres Training manuell zusammenstellen'}
            accessibilityHint={hasSuggestedPlan
              ? 'Startet den aktuell angezeigten Trainingsvorschlag'
              : 'Öffnet ein leeres Training zur manuellen Einrichtung'}
          />
        </Card>

        {searchQuery.length === 0 ? renderRecoveryGuidance() : null}

        <Card style={styles.equipmentCard} onLayout={rememberStepOffset('equipment')}>
          <View style={styles.equipmentHeaderRow}>
            <View style={styles.equipmentHeaderCopy}>
              <Text style={styles.equipmentTitle}>Equipment-Filter</Text>
              <Text style={styles.cardText}>Für Vorschläge und neue Trainings.</Text>
            </View>
            {selectedEquipment.length > 0 && (
              <TouchableOpacity
                onPress={clearEquipmentFilter}
                style={styles.clearEquipment}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="Equipment-Filter löschen"
              >
                <Feather name="x-circle" size={14} color={COLORS.textSec} />
                <Text style={styles.clearEquipmentText}>Löschen</Text>
              </TouchableOpacity>
            )}
          </View>
          <View style={styles.profileHintRow}>
            {profileEquipment.length > 0 && (
              <View style={styles.profileEquipmentHint}>
                <Feather name="user-check" size={13} color={COLORS.primary} />
                <Text style={styles.profileEquipmentHintText}>Profil: {profileEquipmentLabel}</Text>
              </View>
            )}
            {state.user?.onboardingCompleted && (
              <View style={styles.profileEquipmentHint}>
                <Feather name="activity" size={13} color={COLORS.secondary} />
                <Text style={styles.profileEquipmentHintText}>Profil: {trainingFrequency.shortLabel}</Text>
              </View>
            )}
            {state.user?.onboardingCompleted && (
              <View style={styles.profileEquipmentHint}>
                <Feather name="sliders" size={13} color={COLORS.primary} />
                <Text style={styles.profileEquipmentHintText}>Niveau: {formatGermanText(trainingExperience.shortLabel)}</Text>
              </View>
            )}
          </View>
          <View style={styles.equipmentRow}>
            {EQUIPMENT_TYPES.map((eq) => {
              const active = selectedEquipment.includes(eq.id);
              return (
                <TouchableOpacity
                  key={eq.id}
                  style={[styles.equipmentChip, active && styles.equipmentChipActive]}
                  onPress={() => toggleEquipment(eq.id)}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel={`${eq.label} im Equipment-Filter ${active ? 'entfernen' : 'auswählen'}`}
                  accessibilityState={{ selected: active }}
                >
                  <Text style={[styles.equipmentChipText, active && styles.equipmentChipTextActive]}>{eq.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Card>

        {state.workoutPresets.length > 0 && (
          <Card style={styles.presetCard}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardTitle}>Gespeicherte Vorlagen</Text>
              <Text style={styles.cardText}>{state.workoutPresets.length} verfügbar</Text>
            </View>

            {state.workoutPresets.map((preset) => {
              const presetFocusLabel = formatPresetFocus(preset, exerciseById);
              const presetEquipmentLabel = formatPresetEquipment(preset, exerciseById);
              const presetUsageLabel = formatPresetUsage(preset);
              const deletePending = pendingPresetDeleteId === preset.id;

              return (
                <View key={preset.id} style={styles.presetRow}>
                  <View style={styles.exerciseContent}>
                    <Text style={styles.cardTitle}>{preset.name}</Text>
                    {presetFocusLabel ? <Text style={styles.cardText}>{presetFocusLabel}</Text> : null}
                    {presetEquipmentLabel ? <Text style={styles.cardText}>{presetEquipmentLabel}</Text> : null}
                    <Text style={styles.cardText}>{formatPresetMeta(preset, exerciseById)}</Text>
                    {presetUsageLabel ? <Text style={styles.cardText}>{presetUsageLabel}</Text> : null}
                  </View>
                  {deletePending ? (
                    <View style={styles.presetDeleteConfirmation} accessibilityLiveRegion="polite">
                      <TouchableOpacity
                        style={styles.presetDeleteCancel}
                        onPress={() => setPendingPresetDeleteId(null)}
                        activeOpacity={0.85}
                        accessibilityRole="button"
                        accessibilityLabel={`Löschen der Vorlage ${preset.name} abbrechen`}
                      >
                        <Feather name="x" size={18} color={COLORS.textSec} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.presetDelete, styles.presetDeleteConfirm]}
                        onPress={() => confirmPresetDelete(preset.id)}
                        activeOpacity={0.85}
                        accessibilityRole="button"
                        accessibilityLabel={`Vorlage ${preset.name} endgültig löschen`}
                      >
                        <Feather name="trash-2" size={16} color={COLORS.danger} />
                        <Text style={styles.presetDeleteConfirmText}>Löschen</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <>
                      <TouchableOpacity
                        style={styles.presetDelete}
                        onPress={() => setPendingPresetDeleteId(preset.id)}
                        activeOpacity={0.85}
                        accessibilityRole="button"
                        accessibilityLabel={`Vorlage ${preset.name} löschen`}
                        accessibilityHint="Zeigt eine Sicherheitsabfrage vor dem Löschen"
                      >
                        <Feather name="trash-2" size={16} color={COLORS.textSec} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.presetStart}
                        onPress={() => startPreset(preset)}
                        activeOpacity={0.85}
                        accessibilityRole="button"
                        accessibilityLabel={`Vorlage ${preset.name} starten`}
                      >
                        <Feather name="play" size={16} color={COLORS.bg} />
                        <Text style={styles.presetStartText}>Start</Text>
                      </TouchableOpacity>
                    </>
                  )}
                </View>
              );
            })}
          </Card>
        )}

        {searchQuery.length > 0 ? (
          <View>
            <Text style={styles.sectionTitle}>Suchergebnisse</Text>
            {filteredExercises.length === 0 ? (
              <Card outlined>
                <Text style={styles.emptyText}>Keine Übungen gefunden.</Text>
              </Card>
            ) : (
              filteredExercises.map((exercise) => renderExerciseCard(exercise, { showAlternatives: false }))
            )}
          </View>
        ) : (
          <>
            <Card style={styles.bodyCard} onLayout={rememberStepOffset('target')}>
              <View style={styles.cardHeaderRow}>
                <Text style={styles.cardTitle}>Muskel auswählen</Text>
                {hasFocusedSelection && (
                  <TouchableOpacity
                    onPress={clearAllFilters}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel="Muskel-Auswahl zurücksetzen"
                  >
                    <Text style={styles.resetText}>Zurücksetzen</Text>
                  </TouchableOpacity>
                )}
              </View>

              <Text style={styles.cardText}>Tippe auf eine Muskelgruppe oder nutze die Chips. Danach erscheinen passende Übungen und ein schneller Trainingsvorschlag.</Text>

              <View style={styles.quickRow}>
                {SUBMUSCLE_GROUPS.map((group) => {
                  const active = activeParentMuscles.includes(group.muscle);
                  return (
                    <TouchableOpacity
                      key={group.muscle}
                      style={[styles.quickChip, active && styles.quickChipActive]}
                      onPress={() => openMusclePicker(group.muscle)}
                      activeOpacity={0.85}
                      accessibilityRole="button"
                      accessibilityLabel={`Muskelgruppe ${formatMuscleLabel(group.muscle)} auswählen`}
                      accessibilityState={{ selected: active }}
                    >
                      <Text style={[styles.quickChipText, active && styles.quickChipTextActive]}>{formatMuscleLabel(group.muscle)}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <BodyModel
                selectedMuscles={selectedWholeMuscles}
                selectedSubMuscleIds={selectedSubMuscles}
                onSelectMuscle={openMusclePicker}
                muscleIntensity={state.muscleIntensity}
                showLegend={false}
                showHoverBadge
              />

              {hasFocusedSelection ? (
                <>
                  <Text style={styles.selectionSummaryText} testID="planner-selection-summary">
                    <Text style={styles.selectionSummaryStrong}>{displayExercisePool.length}</Text> passende Übungen
                    {suggestedPlan.length > 0 ? <> · <Text style={styles.selectionSummaryStrong}>{suggestedPlan.length}</Text> im Vorschlag</> : null}
                  </Text>

                  <View style={styles.selectedChipRow}>
                    {activeFocusItems.map((item) => (
                      <TouchableOpacity
                        key={`${item.type}-${item.id}`}
                        style={styles.selectedChip}
                        onPress={() => (item.type === 'whole' ? removeWholeMuscle(item.id) : removeSubMuscle(item.id))}
                        activeOpacity={0.8}
                        accessibilityRole="button"
                        accessibilityLabel={`${item.label} aus Auswahl entfernen`}
                      >
                        <Text style={styles.selectedChipText}>{item.label}</Text>
                        <Feather name="x" size={13} color={COLORS.text} />
                      </TouchableOpacity>
                    ))}
                  </View>
                </>
              ) : (
                <Text style={styles.emptyText}>Wähle Muskelgruppen aus oder starte ein leeres Training mit deinem Equipment-Filter.</Text>
              )}
            </Card>

            {hasFocusedSelection && (
              <View>
                <Card style={styles.planCard} onLayout={rememberStepOffset('suggestion')}>
                  <Text style={styles.planTitle}>Trainingsvorschlag</Text>
                  <Text style={styles.cardText}>Fokus: {focusLabel}</Text>
                  {bodyweightFallbackExercises.length > 0 && (
                    <View style={styles.inlineHint}>
                      <Feather name="alert-circle" size={14} color={COLORS.secondary} />
                      <Text style={styles.inlineHintText}>
                        Keine passende {equipmentFilterLabel}-Übung für {fallbackTargetLabel || 'alle Zielbereiche'} gefunden.
                        Darunter werden passende Körpergewichtsübungen ergänzt.
                      </Text>
                    </View>
                  )}

                  <View style={styles.loadGrid}>
                    {activeParentMuscles.map((muscle) => {
                      const loadState = getLoadState(state.muscleIntensity?.[muscle] || 0);
                      return (
                        <View key={muscle} style={styles.loadChip}>
                          <Text style={styles.loadMuscle}>{formatMuscleLabel(muscle)}</Text>
                          <Text style={[styles.loadState, { color: loadState.color }]}>{loadState.label}</Text>
                        </View>
                      );
                    })}
                  </View>

                  {planBalanceInsight ? (
                    <View
                      style={styles.planBalanceNote}
                      accessibilityLabel={planBalanceInsight.accessibilityLabel}
                    >
                      <Feather name="git-branch" size={14} color={COLORS.secondary} />
                      <View style={styles.planBalanceContent}>
                        <Text style={styles.planBalanceTitle}>{planBalanceInsight.title}</Text>
                        <Text style={styles.planBalanceText}>{planBalanceInsight.text}</Text>
                      </View>
                    </View>
                  ) : null}

                  {recoveryGuidance.planNote ? (
                    <View style={styles.recoveryPlanNote}>
                      <Feather
                        name="activity"
                        size={13}
                        color={RECOVERY_TONE_COLORS[recoveryGuidance.tone] || COLORS.textSec}
                      />
                      <Text
                        style={[
                          styles.recoveryPlanNoteText,
                          { color: RECOVERY_TONE_COLORS[recoveryGuidance.tone] || COLORS.textSec },
                        ]}
                      >
                        {formatGermanText(recoveryGuidance.planNote)}
                      </Text>
                    </View>
                  ) : null}

                  {experiencePlanNote ? (
                    <View style={styles.recoveryPlanNote}>
                      <Feather name="sliders" size={13} color={COLORS.primary} />
                      <Text style={[styles.recoveryPlanNoteText, { color: COLORS.primary }]}>
                        {formatGermanText(experiencePlanNote)}
                      </Text>
                    </View>
                  ) : null}

                  {suggestedPlan.length === 0 ? (
                    <Text style={styles.emptyText}>
                      Keine passende Übungskombi für diese Auswahl. Passe den Equipment-Filter an oder wähle einen anderen Zielbereich.
                    </Text>
                  ) : (
                    <>
                      {suggestedPlan.map((exercise, index) => {
                        const subLabel = formatGermanText(SUBMUSCLE_ID_TO_LABEL[exercise.subMuscleId] || exercise.muscle);
                        const eqLabel = EQUIPMENT_LABELS[exercise.equipment] || '';
                        const displayMeta = getExerciseDisplayMeta(exercise);
                        return (
                          <View key={`${exercise.replacedExerciseId || exercise.id}-${exercise.id}`} style={[styles.planRow, index === suggestedPlan.length - 1 && styles.planRowLast]}>
                            <TouchableOpacity
                              style={styles.exerciseContent}
                              onPress={() => setDetailExercise(exercise)}
                              activeOpacity={0.8}
                              accessibilityRole="button"
                              accessibilityLabel={`${displayMeta.title} Vorschlagskarte öffnen`}
                            >
                              <Text style={styles.cardTitle}>{displayMeta.title}</Text>
                              {exercise.replacedExerciseId ? (
                                <Text style={styles.swappedText}>Ausgetauscht</Text>
                              ) : null}
                              {displayMeta.secondaryTitle ? (
                                <Text style={styles.cardSubtitle}>{displayMeta.secondaryTitle}</Text>
                              ) : null}
                              <View style={styles.inlineMetaRow}>
                                <View style={styles.metaBadge}>
                                  <Text style={styles.metaBadgeText}>{formatMuscleLabel(exercise.muscle)}</Text>
                                </View>
                                <View style={styles.metaBadge}>
                                  <Text style={styles.metaBadgeText}>{subLabel}</Text>
                                </View>
                                {eqLabel ? (
                                  <View style={[styles.metaBadge, styles.eqBadge]}>
                                    <Text style={styles.eqBadgeText}>{eqLabel}</Text>
                                  </View>
                                ) : null}
                              </View>
                            </TouchableOpacity>
                            <View style={styles.planMeta}>
                              <Text style={styles.planMetaText}>{exercise.sets} Sätze</Text>
                              <Text style={styles.planMetaText}>{exercise.reps}</Text>
                              <Text style={styles.planMetaText}>{exercise.rest}</Text>
                              <TouchableOpacity
                                style={styles.planIconButton}
                                onPress={() => setDetailExercise(exercise)}
                                activeOpacity={0.85}
                                accessibilityRole="button"
                                accessibilityLabel={`${displayMeta.title} im Vorschlag ansehen`}
                                accessibilityHint="Öffnet Details, Bilder und Hinweise zu dieser Übung"
                                hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
                              >
                                <Feather name="info" size={15} color={COLORS.text} />
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.swapPlanButton}
                                onPress={() => setSwapTargetExercise(exercise)}
                                activeOpacity={0.85}
                                accessibilityRole="button"
                                accessibilityLabel={`${displayMeta.title} im Vorschlag austauschen`}
                                hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
                              >
                                <MaterialCommunityIcons name="swap-horizontal-bold" size={16} color={COLORS.secondary} />
                                <Text style={styles.swapPlanButtonText}>Tauschen</Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={[styles.planIconButton, styles.removePlanButton]}
                                onPress={() => removeSuggestedExercise(exercise)}
                                activeOpacity={0.85}
                                accessibilityRole="button"
                                accessibilityLabel={`${displayMeta.title} aus vorgeschlagenem Trainingsplan entfernen`}
                                accessibilityHint="Entfernt diese Übung aus dem aktuellen Vorschlag"
                                hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
                              >
                                <Feather name="trash-2" size={15} color={COLORS.primary} />
                              </TouchableOpacity>
                            </View>
                          </View>
                        );
                      })}

                      <Button
                        label="Empfohlenes Training starten"
                        icon="play"
                        style={styles.planButton}
                        onPress={() => onStart({
                          name: `${focusLabel} Fokus`,
                          exercises: suggestedPlan,
                          focus: currentFocus,
                          equipmentFilter: selectedEquipment,
                        })}
                      />
                    </>
                  )}
                </Card>

                <Text style={styles.sectionTitle}>Passende Übungen</Text>
                {exercisePool.length > 0 && (
                  <>
                    <Text style={styles.listSubheading}>
                      {selectedEquipment.length > 0 ? 'Passend zu deinem Filter' : 'Direkte Treffer'}
                    </Text>
                    {exercisePool.map((exercise) => renderExerciseCard(exercise))}
                  </>
                )}
                {bodyweightFallbackExercises.length > 0 && (
                  <>
                    <View style={styles.fallbackDividerRow}>
                      <View style={styles.fallbackDivider} />
                      <Text style={styles.fallbackDividerText}>Körpergewichtsübungen</Text>
                      <View style={styles.fallbackDivider} />
                    </View>
                    {bodyweightFallbackExercises.map((exercise) => renderExerciseCard(exercise))}
                  </>
                )}
                {exercisePool.length === 0 && bodyweightFallbackExercises.length === 0 && (
                  <Card outlined>
                    <Text style={styles.emptyText}>Keine passenden Übungen für die Auswahl.</Text>
                  </Card>
                )}
              </View>
            )}
          </>
        )}
      </ScrollView>

      {/* Muscle Picker Modal */}
      <Modal visible={pickerVisible} animationType="fade" transparent onRequestClose={closeMusclePicker}>
        <View style={styles.modalContainer}>
          <View style={styles.pickerCard} accessibilityViewIsModal>
            <Text style={styles.modalTitle} accessibilityRole="header">{formatMuscleLabel(pickerMuscle || 'Muskel')} auswählen</Text>
            <Text style={styles.cardText}>Wähle Gesamt oder einzelne Bereiche. Die Auswahl wird erst mit Anwenden übernommen.</Text>

            {pickerHasMultipleOptions && (
              <>
                <View style={styles.pickerActionRow}>
                  <TouchableOpacity
                    style={styles.inlineActionBtn}
                    onPress={selectAllSubgroupsForPicker}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel={`${formatMuscleLabel(pickerMuscle || 'Muskel')} alle Bereiche auswählen`}
                  >
                    <Text style={styles.inlineActionText}>Alle Bereiche</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.inlineActionBtn, pickerWholeSelected && styles.inlineActionBtnActive]}
                    onPress={toggleWholeMuscleForPicker}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel={`${formatMuscleLabel(pickerMuscle || 'Muskel')} gesamt auswählen`}
                    accessibilityState={{ selected: pickerWholeSelected }}
                  >
                    <Text style={[styles.inlineActionText, pickerWholeSelected && styles.inlineActionTextActive]}>Gesamt</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.inlineActionBtn}
                    onPress={resetPickerMuscleSelection}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel={`${formatMuscleLabel(pickerMuscle || 'Muskel')} Auswahl leeren`}
                  >
                    <Text style={styles.inlineActionText}>Leeren</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.subOptionGrid}>
                  {pickerSubOptions.map((option) => {
                    const active = pickerDraftSubMuscles.includes(option.id);
                    return (
                      <TouchableOpacity
                        key={option.id}
                        style={[styles.subOptionChip, active && styles.subOptionChipActive]}
                        onPress={() => toggleSubMuscle(option.id)}
                        activeOpacity={0.85}
                        accessibilityRole="button"
                        accessibilityLabel={`${formatGermanText(option.label)} auswählen`}
                        accessibilityState={{ selected: active }}
                      >
                        <Text style={[styles.subOptionText, active && styles.subOptionTextActive]}>{formatGermanText(option.label)}</Text>
                        <Feather name={active ? 'check-circle' : 'circle'} size={14} color={active ? COLORS.primary : COLORS.textSec} />
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            )}

            <Button
              label="Auswahl anwenden"
              onPress={applyMusclePickerSelection}
              style={{ marginTop: 10 }}
              accessibilityHint="Übernimmt die aktuelle Muskelbereich-Auswahl in den Planer"
            />
            <Button
              label="Abbrechen"
              variant="secondary"
              onPress={closeMusclePicker}
              style={{ marginTop: 10 }}
              accessibilityLabel="Muskel-Auswahl abbrechen"
              accessibilityHint="Schließt den Muskelpicker ohne die Auswahl zu ändern"
            />
          </View>
        </View>
      </Modal>

      {/* Alternatives Modal */}
      <Modal visible={alternatives.length > 0} animationType="slide" transparent onRequestClose={() => setAlternatives([])}>
        <View style={styles.modalContainer}>
          <ScrollView
            style={styles.modalScroll}
            contentContainerStyle={styles.modalScrollContent}
            bounces={false}
            accessibilityViewIsModal
          >
            <Text style={styles.modalTitle} accessibilityRole="header">Alternativen</Text>
            {alternatives.map((alternative) => {
              const subLabel = formatGermanText(SUBMUSCLE_ID_TO_LABEL[alternative.subMuscleId] || alternative.muscle);
              const displayMeta = getExerciseDisplayMeta(alternative);
              return (
                <Card
                  key={alternative.id}
                  style={{ marginBottom: 8 }}
                  accessible
                  accessibilityLabel={`${displayMeta.title} Alternative, ${subLabel}, ${TYPE_LABELS[alternative.type]}`}
                >
                  <Text style={styles.cardTitle}>{displayMeta.title}</Text>
                  {displayMeta.secondaryTitle ? (
                    <Text style={styles.cardSubtitle}>{displayMeta.secondaryTitle}</Text>
                  ) : null}
                  <Text style={styles.cardText}>{subLabel} - {TYPE_LABELS[alternative.type]}</Text>
                </Card>
              );
            })}
            <Button
              label="Alternativen schließen"
              variant="secondary"
              onPress={() => setAlternatives([])}
              style={{ marginTop: 10 }}
              accessibilityHint="Schließt die Alternativenliste"
            />
          </ScrollView>
        </View>
      </Modal>

      <Modal visible={!!swapTargetExercise} animationType="slide" transparent onRequestClose={() => setSwapTargetExercise(null)}>
        <View style={styles.modalContainer}>
          <ScrollView
            style={styles.modalScroll}
            contentContainerStyle={styles.modalScrollContent}
            bounces={false}
            accessibilityViewIsModal
          >
            <Text style={styles.modalTitle} accessibilityRole="header">Übung tauschen</Text>
            <Text style={styles.cardText}>
              {swapTargetExercise
                ? `Ähnliche Übungen für ${formatGermanText(SUBMUSCLE_ID_TO_LABEL[swapTargetExercise.subMuscleId] || swapTargetExercise.muscle)}. Gleicher Bereich und dein Equipment stehen oben.`
                : 'Ähnliche Übungen.'}
            </Text>

            {swapOptions.length === 0 ? (
              <Text style={styles.emptyText}>Keine passende Alternative mit deiner aktuellen Auswahl gefunden.</Text>
            ) : (
              swapOptions.map((alternative) => {
                const subLabel = formatGermanText(SUBMUSCLE_ID_TO_LABEL[alternative.subMuscleId] || alternative.muscle);
                const displayMeta = getExerciseDisplayMeta(alternative);
                const eqLabel = EQUIPMENT_LABELS[alternative.equipment] || alternative.equipment;
                const reasonLabel = formatSwapReason(alternative);
                return (
                  <View
                    key={alternative.id}
                    style={styles.swapOptionRow}
                  >
                    <View style={styles.exerciseContent}>
                      <Text style={styles.cardTitle}>{displayMeta.title}</Text>
                      {displayMeta.secondaryTitle ? (
                        <Text style={styles.cardSubtitle}>{displayMeta.secondaryTitle}</Text>
                      ) : null}
                      <Text style={styles.cardText}>{subLabel} - {eqLabel}</Text>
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
                        onPress={() => setDetailExercise(alternative)}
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
                        onPress={() => replaceSuggestedExercise(alternative)}
                        activeOpacity={0.85}
                        accessibilityRole="button"
                        accessibilityLabel={`${displayMeta.title} als Alternative übernehmen${reasonLabel ? `, ${reasonLabel}` : ''}`}
                        hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
                      >
                        <Feather name="check-circle" size={20} color={COLORS.primary} />
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })
            )}

            <Button
              label="Tausch abbrechen"
              variant="secondary"
              onPress={() => setSwapTargetExercise(null)}
              style={{ marginTop: 10 }}
              accessibilityHint="Schließt den Tauschdialog ohne den Vorschlag zu ändern"
            />
          </ScrollView>
        </View>
      </Modal>

      <ExerciseInfoModal
        visible={!!detailExercise}
        exercise={detailExercise}
        history={state.history}
        onClose={() => setDetailExercise(null)}
        primaryActionLabel="Übung starten"
        onPrimaryAction={detailExercise ? () => {
          startSingleExercise(detailExercise);
          setDetailExercise(null);
        } : null}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, padding: 20 },
  header: { marginBottom: 16 },
  screenTitle: { color: COLORS.text, fontSize: 28, fontWeight: '900' },
  subtitle: { color: COLORS.textSec, marginTop: 4, fontSize: 13, lineHeight: 19, maxWidth: '92%' },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceRaised,
    borderRadius: 18,
    paddingHorizontal: 14,
    height: 54,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchIcon: { marginRight: 10 },
  searchInput: { flex: 1, color: COLORS.text, fontSize: 16, height: '100%' },
  scrollContent: { paddingBottom: 156 },
  plannerFlowCard: {
    backgroundColor: COLORS.surfaceRaised,
    borderColor: COLORS.borderStrong,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
    marginBottom: 12,
    overflow: 'hidden',
  },
  flowHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 14,
  },
  flowHeaderCopy: {
    flexShrink: 1,
    minWidth: 0,
  },
  flowEyebrow: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0,
    marginBottom: 4,
  },
  flowTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '900',
  },
  flowMeta: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '900',
    flexShrink: 0,
    paddingTop: 2,
  },
  flowSteps: {
    flexDirection: 'column',
    borderLeftWidth: 2,
    borderLeftColor: COLORS.borderStrong,
    paddingLeft: 12,
    marginBottom: 14,
  },
  flowPrimaryAction: {
    width: '100%',
    marginBottom: 12,
  },
  flowStep: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: DESIGN.buttonRadius,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    padding: 11,
    marginBottom: 8,
  },
  flowStepActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryMuted,
  },
  flowStepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.bg,
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'center',
    paddingTop: 6,
    marginRight: 10,
  },
  flowStepLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    width: 78,
    marginRight: 8,
  },
  flowStepValue: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
    lineHeight: 16,
    flex: 1,
  },
  flowStartButton: {
    width: '100%',
  },

  // Equipment filter
  equipmentCard: { backgroundColor: COLORS.surfaceRaised, marginBottom: 10, padding: 12 },
  equipmentHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  equipmentHeaderCopy: {
    flex: 1,
    marginRight: 10,
  },
  equipmentTitle: { color: COLORS.text, fontSize: 14, fontWeight: '800', marginBottom: 2 },
  profileHintRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
  },
  profileEquipmentHint: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: COLORS.primaryMuted,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 5,
    marginRight: 6,
    marginBottom: 6,
  },
  profileEquipmentHintText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '900',
    marginLeft: 5,
  },
  equipmentRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 },
  equipmentChip: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 6,
    marginRight: 6,
    marginBottom: 6,
    justifyContent: 'center',
  },
  equipmentChipActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryMuted },
  equipmentChipText: { color: COLORS.textSec, fontSize: 11, fontWeight: '800' },
  equipmentChipTextActive: { color: COLORS.primary },
  clearEquipment: {
    minHeight: 32,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    paddingHorizontal: 8,
  },
  clearEquipmentText: { color: COLORS.textSec, fontSize: 11, fontWeight: '700', marginLeft: 6 },

  topActionCard: { backgroundColor: COLORS.surfaceRaised },
  recoveryAdvisorCard: {
    marginTop: 10,
    marginBottom: 10,
    backgroundColor: COLORS.surfaceRaised,
    borderColor: COLORS.borderStrong,
  },
  recoveryAdvisorHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  recoveryAdvisorIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  recoveryAdvisorCopy: { flex: 1 },
  recoveryAdvisorTitle: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0,
    marginBottom: 4,
  },
  recoveryAdvisorPrimary: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
    lineHeight: 19,
  },
  recoveryAdvisorSecondary: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 18,
    marginTop: 10,
  },
  recoveryAdvisorChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 10,
  },
  recoveryAdvisorChip: {
    minHeight: 32,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 9,
    marginRight: 7,
    marginBottom: 7,
  },
  recoveryAdvisorDot: {
    width: 7,
    height: 7,
    borderRadius: 999,
    marginRight: 6,
  },
  recoveryAdvisorChipText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '900',
    marginRight: 5,
  },
  recoveryAdvisorChipState: {
    fontSize: 11,
    fontWeight: '900',
  },
  presetCard: { marginTop: 14, backgroundColor: COLORS.surfaceRaised },
  presetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 12,
    marginTop: 12,
  },
  presetDelete: {
    minWidth: 48,
    minHeight: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  presetDeleteConfirmation: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  presetDeleteCancel: {
    minWidth: 48,
    minHeight: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  presetDeleteConfirm: {
    flexDirection: 'row',
    borderColor: COLORS.danger,
    backgroundColor: COLORS.surfaceAlt,
    paddingHorizontal: 10,
  },
  presetDeleteConfirmText: {
    color: COLORS.danger,
    fontSize: 11,
    fontWeight: '900',
    marginLeft: 5,
  },
  presetStart: {
    minWidth: 76,
    height: 38,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
  },
  presetStartText: {
    color: COLORS.bg,
    fontSize: 12,
    fontWeight: '800',
    marginLeft: 6,
  },
  savedPlansCard: { marginTop: 14, backgroundColor: COLORS.surfaceRaised },
  savedPlanRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 12,
    marginTop: 12,
  },
  savedPlanRowLoaded: {
    borderTopColor: COLORS.primary,
  },
  savedPlanMeta: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '800',
    marginTop: 2,
  },
  savedPlanActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 10,
  },
  iconOnlyButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginLeft: 6,
  },
  loadPlanButton: {
    minWidth: 86,
    height: 38,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    marginLeft: 6,
  },
  loadPlanButtonActive: {
    backgroundColor: COLORS.primaryMuted,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  loadPlanButtonText: {
    color: COLORS.bg,
    fontSize: 12,
    fontWeight: '900',
    marginLeft: 6,
  },
  loadPlanButtonTextActive: {
    color: COLORS.primary,
  },
  renameInput: {
    minHeight: 38,
    color: COLORS.text,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 12,
    paddingHorizontal: 10,
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 4,
  },
  weekPlanCard: { marginTop: 14, marginBottom: 14, backgroundColor: COLORS.surfaceRaised },
  weekPlanScore: {
    minWidth: 70,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surfaceAlt,
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: 'center',
    marginLeft: 12,
  },
  weekPlanScoreValue: { color: COLORS.secondary, fontSize: 24, fontWeight: '900' },
  weekPlanScoreLabel: { color: COLORS.textMuted, fontSize: 11, fontWeight: '800', textTransform: 'uppercase' },
  weekStatsRow: { flexDirection: 'row', marginTop: 14 },
  weekStatPill: {
    flex: 1,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 10,
    marginRight: 8,
  },
  weekStatLabel: { color: COLORS.textMuted, fontSize: 11, fontWeight: '800', textTransform: 'uppercase' },
  weekStatValue: { color: COLORS.text, fontSize: 13, fontWeight: '900', marginTop: 4 },
  loadedPlanBanner: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryMuted,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 14,
  },
  loadedPlanText: {
    flex: 1,
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
    marginLeft: 8,
    marginRight: 8,
  },
  loadedPlanActionText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '900',
  },
  planSaveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
  },
  planNameInputWrap: {
    flex: 1,
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 12,
    marginRight: 8,
  },
  planNameInput: {
    flex: 1,
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
    minHeight: 38,
    marginLeft: 8,
  },
  planSaveButton: {
    minHeight: 42,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  planSaveButtonText: {
    color: COLORS.bg,
    fontSize: 12,
    fontWeight: '900',
    marginLeft: 6,
  },
  volumeCard: {
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 12,
    marginTop: 14,
  },
  volumeGrid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 },
  volumePill: {
    width: '48%',
    minHeight: 86,
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 10,
    marginRight: 8,
    marginBottom: 8,
  },
  volumePillOk: {
    borderColor: COLORS.success,
    backgroundColor: COLORS.surfaceAlt,
  },
  volumePillHigh: {
    borderColor: COLORS.warning,
    backgroundColor: COLORS.surfaceAlt,
  },
  volumePillRecovery: {
    borderColor: COLORS.danger,
    backgroundColor: COLORS.surfaceAlt,
  },
  volumePillHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  volumeMuscle: { color: COLORS.text, fontSize: 12, fontWeight: '900', flex: 1, marginRight: 6 },
  volumeStatus: { color: COLORS.textMuted, fontSize: 11, fontWeight: '900', textTransform: 'uppercase' },
  volumeStatusOk: { color: COLORS.success },
  volumeStatusWarn: { color: COLORS.warning },
  volumeSets: { color: COLORS.text, fontSize: 18, fontWeight: '900', marginTop: 8 },
  volumeTarget: { color: COLORS.textSec, fontSize: 11, fontWeight: '800', marginTop: 3 },
  recoveryList: { marginTop: 4 },
  recoveryWarning: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.warning,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 9,
    marginTop: 8,
  },
  recoveryWarningText: {
    color: COLORS.warning,
    fontSize: 12,
    fontWeight: '800',
    lineHeight: 18,
    marginLeft: 8,
    flex: 1,
  },
  recoveryOk: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.success,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 9,
    marginTop: 6,
  },
  recoveryOkText: {
    color: COLORS.success,
    fontSize: 12,
    fontWeight: '800',
    marginLeft: 8,
    flex: 1,
  },
  deloadBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.warning,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 9,
    marginTop: 8,
  },
  deloadText: {
    color: COLORS.warning,
    fontSize: 12,
    fontWeight: '800',
    lineHeight: 18,
    marginLeft: 8,
    flex: 1,
  },
  controlLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0,
    marginTop: 14,
    marginBottom: 8,
  },
  segmentRow: { flexDirection: 'row', flexWrap: 'wrap' },
  segmentChip: {
    minWidth: 42,
    minHeight: 38,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    marginRight: 8,
    marginBottom: 8,
  },
  splitChip: {
    minHeight: 38,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    marginRight: 8,
    marginBottom: 8,
  },
  segmentChipActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryMuted },
  segmentChipText: { color: COLORS.textSec, fontSize: 12, fontWeight: '800' },
  segmentChipTextActive: { color: COLORS.primary },
  weekdayControlRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  weekdayToggle: {
    minHeight: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  weekdayToggleActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryMuted,
  },
  weekdayToggleText: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '900',
    marginLeft: 7,
  },
  weekdayToggleTextActive: { color: COLORS.primary },
  weekdayChip: {
    minWidth: 42,
    minHeight: 38,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    marginRight: 8,
    marginBottom: 8,
  },
  weekDayList: { marginTop: 4 },
  weekDayBlock: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 12,
    marginTop: 12,
  },
  weekDayHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  weekDayEyebrow: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0,
    marginBottom: 3,
  },
  weekDayTitle: { color: COLORS.text, fontSize: 16, fontWeight: '900', marginBottom: 3 },
  weekDayTitleRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  completedBadge: {
    minHeight: 24,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.success,
    borderRadius: 999,
    paddingHorizontal: 8,
    marginLeft: 8,
    marginBottom: 3,
  },
  completedBadgeText: {
    color: COLORS.success,
    fontSize: 11,
    fontWeight: '900',
    marginLeft: 4,
  },
  weekDayStart: {
    minWidth: 76,
    height: 38,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    marginLeft: 12,
  },
  weekDayStartDisabled: { backgroundColor: COLORS.surfaceAlt, borderWidth: 1, borderColor: COLORS.border },
  weekDayStartText: { color: COLORS.bg, fontSize: 12, fontWeight: '900', marginLeft: 6 },
  weekDayStartTextDisabled: { color: COLORS.textMuted },
  weekExerciseList: { marginTop: 10 },
  weekExerciseRow: {
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 8,
  },
  weekExerciseDot: {
    width: 7,
    height: 7,
    borderRadius: 999,
    backgroundColor: COLORS.secondary,
    marginRight: 9,
  },
  weekExerciseCopy: { flex: 1, marginRight: 8 },
  weekExerciseName: { color: COLORS.text, fontSize: 12, fontWeight: '800' },
  weekExerciseProgression: { color: COLORS.primary, fontSize: 11, fontWeight: '900', marginTop: 3 },
  weekExerciseMeta: { color: COLORS.secondary, fontSize: 11, fontWeight: '900' },
  weekMoreText: { color: COLORS.textMuted, fontSize: 12, fontWeight: '700', marginTop: 2 },
  bodyCard: { marginTop: 16 },
  cardHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardTitle: { color: COLORS.text, fontSize: 16, fontWeight: '800', marginBottom: 4 },
  cardSubtitle: { color: COLORS.textMuted, fontSize: 12, marginBottom: 4 },
  cardText: { color: COLORS.textSec, fontSize: 13, lineHeight: 19 },
  resetText: { color: COLORS.secondary, fontSize: 12, fontWeight: '700' },
  emptyText: { color: COLORS.textSec, textAlign: 'center', marginTop: 10 },
  quickRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 12, marginBottom: 8 },
  quickChip: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    marginBottom: 8,
    justifyContent: 'center',
  },
  quickChipActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryMuted },
  quickChipText: { color: COLORS.textSec, fontSize: 12, fontWeight: '700' },
  quickChipTextActive: { color: COLORS.text },
  summaryRow: { flexDirection: 'row', marginTop: 14 },
  selectionSummaryText: { color: COLORS.textSec, fontSize: 14, marginTop: 14, textAlign: 'center' },
  selectionSummaryStrong: { color: COLORS.text, fontWeight: '800' },
  summaryCard: {
    flex: 1,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 12,
    paddingHorizontal: 12,
    marginRight: 8,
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
    fontSize: 24,
    fontWeight: '900',
    marginTop: 6,
  },
  selectedChipRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: 6 },
  selectedChip: {
    backgroundColor: COLORS.primaryMuted,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 8,
    margin: 4,
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectedChipText: { color: COLORS.text, fontWeight: '700', fontSize: 12, marginRight: 8 },
  sectionTitle: { color: COLORS.text, fontSize: 18, fontWeight: 'bold', marginBottom: 12, marginTop: 10 },
  exerciseCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  exerciseContent: { flex: 1 },
  exerciseActions: {
    alignItems: 'stretch',
    marginLeft: 12,
  },
  inlineMetaRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 },
  metaBadge: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 9,
    paddingVertical: 5,
    marginRight: 6,
    marginBottom: 6,
  },
  metaBadgeText: { color: COLORS.textSec, fontSize: 11, fontWeight: '700' },
  eqBadge: { borderColor: COLORS.borderStrong, backgroundColor: COLORS.surfaceAlt },
  eqBadgeText: { color: COLORS.secondary, fontSize: 11, fontWeight: '700' },
  actionButton: {
    minWidth: 92,
    minHeight: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 6,
    paddingHorizontal: 9,
  },
  actionButtonText: {
    color: COLORS.textSec,
    fontSize: 11,
    fontWeight: '800',
    marginLeft: 5,
  },
  startActionButton: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
    marginBottom: 0,
  },
  startActionButtonText: {
    color: COLORS.bg,
    fontSize: 11,
    fontWeight: '900',
    marginLeft: 5,
  },
  prText: { color: COLORS.success, fontSize: 12, marginTop: 3 },
  planCard: { marginBottom: 14, backgroundColor: COLORS.surfaceRaised },
  planTitle: { color: COLORS.text, fontSize: 18, fontWeight: '800', marginBottom: 6 },
  inlineHint: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 12,
  },
  inlineHintText: {
    color: COLORS.secondary,
    fontSize: 12,
    lineHeight: 18,
    marginLeft: 8,
    flex: 1,
    fontWeight: '700',
  },
  loadGrid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 12, marginBottom: 12 },
  loadChip: { backgroundColor: COLORS.surfaceAlt, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8, marginRight: 8, marginBottom: 8 },
  loadMuscle: { color: COLORS.text, fontSize: 12, fontWeight: '700' },
  loadState: { fontSize: 11, fontWeight: '700', marginTop: 2 },
  planBalanceNote: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 8,
  },
  planBalanceContent: { flex: 1, marginLeft: 8 },
  planBalanceTitle: { color: COLORS.secondary, fontSize: 11, fontWeight: '900', lineHeight: 16 },
  planBalanceText: { color: COLORS.textSec, fontSize: 11, fontWeight: '700', lineHeight: 16, marginTop: 2 },
  recoveryPlanNote: {
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 8,
  },
  recoveryPlanNoteText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '800',
    lineHeight: 16,
    marginLeft: 7,
  },
  planRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  planRowLast: { borderBottomWidth: 0 },
  planMeta: { alignItems: 'flex-end', marginLeft: 12 },
  planMetaText: { color: COLORS.secondary, fontSize: 12, fontWeight: '700' },
  planIconButton: {
    width: 34,
    height: 34,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 7,
  },
  removePlanButton: {
    borderColor: COLORS.danger,
    backgroundColor: COLORS.surfaceAlt,
  },
  swappedText: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  swapPlanButton: {
    minHeight: 30,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surfaceAlt,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    marginTop: 7,
  },
  swapPlanButtonText: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '900',
    marginLeft: 5,
  },
  planButton: { marginTop: 14 },
  listSubheading: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0,
    marginBottom: 8,
  },
  fallbackDividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 10,
  },
  fallbackDivider: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.borderStrong,
  },
  fallbackDividerText: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0,
    paddingHorizontal: 10,
  },
  modalContainer: { flex: 1, backgroundColor: COLORS.overlay, justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: COLORS.surface, padding: 24, borderRadius: 24, borderWidth: 1, borderColor: COLORS.borderStrong },
  modalScroll: {
    maxHeight: '90%',
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  modalScrollContent: { padding: 24 },
  pickerCard: { backgroundColor: COLORS.surface, padding: 18, borderRadius: 22, borderWidth: 1, borderColor: COLORS.borderStrong },
  modalTitle: { color: COLORS.text, fontSize: 20, fontWeight: '800', marginBottom: 12, textAlign: 'center' },
  pickerActionRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8, marginBottom: 8 },
  inlineActionBtn: {
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surfaceRaised,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginHorizontal: 3,
    flex: 1,
    alignItems: 'center',
  },
  inlineActionBtnActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryMuted },
  inlineActionText: { color: COLORS.secondary, fontSize: 11, fontWeight: '700' },
  inlineActionTextActive: { color: COLORS.primary },
  subOptionGrid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 },
  subOptionChip: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginRight: 8,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  subOptionChipActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryMuted },
  subOptionText: { color: COLORS.textSec, fontSize: 12, fontWeight: '700', marginRight: 6 },
  subOptionTextActive: { color: COLORS.text },
  swapOptionRow: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 14,
    marginTop: 10,
  },
  swapOptionActions: {
    alignItems: 'center',
    marginLeft: 12,
  },
  swapIconButton: {
    width: 38,
    height: 38,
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

  // Exercise Detail Modal
  detailModal: {
    backgroundColor: COLORS.surface,
    padding: 22,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    maxHeight: '85%',
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  detailTitle: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '900',
    flex: 1,
    marginRight: 12,
  },
  detailCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  detailBadgeRow: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  detailBadge: {
    flex: 1,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 12,
    marginRight: 8,
  },
  eqDetailBadge: {
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surfaceAlt,
  },
  detailBadgeLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0,
  },
  detailBadgeValue: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
    marginTop: 4,
  },
  bodyweightBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 14,
  },
  bodyweightBannerText: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 10,
    flex: 1,
  },
  detailSection: {
    marginBottom: 16,
  },
  detailSectionTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 8,
  },
  detailText: {
    color: COLORS.textSec,
    fontSize: 14,
    lineHeight: 22,
  },
  tipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  detailTipText: {
    color: COLORS.primary,
    fontSize: 13,
    lineHeight: 21,
    backgroundColor: COLORS.primaryMuted,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.primary,
    overflow: 'hidden',
  },
  detailPR: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.success,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 8,
  },
  detailPRText: {
    color: COLORS.success,
    fontSize: 14,
    fontWeight: '800',
    marginLeft: 10,
  },
});

export default PlannerView;
