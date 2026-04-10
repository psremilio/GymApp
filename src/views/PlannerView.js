import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, TouchableOpacity, Modal, TextInput } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS } from '../logic/theme';
import { EQUIPMENT_TYPES } from '../logic/database';
import { getAlternatives } from '../logic/helpers';
import {
  buildSuggestedPlan,
  getBodyweightFallbackExercises,
  getMissingFocusTargets,
} from '../logic/plannerEngine';
import { buildExerciseCatalog, getExerciseDisplayMeta, matchesExerciseSearch } from '../logic/exerciseLibrary';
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
  compound: 'Verbunduebung',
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

const getLoadState = (intensity = 0) => {
  if (intensity > 0.72) return { label: 'hoch belastet', color: COLORS.danger };
  if (intensity > 0.42) return { label: 'moderat belastet', color: COLORS.secondary };
  return { label: 'frisch', color: COLORS.success };
};

const PlannerView = ({ state, dispatch, onStart }) => {
  const [selectedSubMuscles, setSelectedSubMuscles] = useState([]);
  const [selectedWholeMuscles, setSelectedWholeMuscles] = useState([]);
  const [selectedEquipment, setSelectedEquipment] = useState([]);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerMuscle, setPickerMuscle] = useState(null);
  const [alternatives, setAlternatives] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [detailExercise, setDetailExercise] = useState(null);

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

  const activeFocusItems = useMemo(() => {
    const wholeMuscleItems = selectedWholeMuscles.map((muscle) => ({
      id: muscle,
      label: `${muscle} gesamt`,
      type: 'whole',
    }));

    const subMuscleItems = selectedSubMuscles
      .map((subMuscleId) => ({
        id: subMuscleId,
        label: SUBMUSCLE_ID_TO_LABEL[subMuscleId],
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
      .map((subMuscleId) => SUBMUSCLE_ID_TO_LABEL[subMuscleId])
      .filter(Boolean);
    const muscleLabels = fallbackTargets.muscles.filter((muscle) => (
      !fallbackTargets.subMuscles.some((subMuscleId) => SUBMUSCLE_TO_PARENT[subMuscleId] === muscle)
    ));
    return unique([...subTargetLabels, ...muscleLabels]).join(', ');
  }, [fallbackTargets]);

  const equipmentFilterLabel = useMemo(
    () => selectedEquipment.map((eqId) => EQUIPMENT_LABELS[eqId] || eqId).join(', '),
    [selectedEquipment]
  );

  const suggestedPlan = useMemo(
    () => buildSuggestedPlan(displayExercisePool, currentFocus, state.muscleIntensity || {}),
    [currentFocus, displayExercisePool, state.muscleIntensity]
  );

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
  const pickerWholeSelected = pickerMuscle ? selectedWholeMuscles.includes(pickerMuscle) : false;
  const hasFocusedSelection = activeFocusItems.length > 0;
  const focusLabel = activeFocusItems.map((item) => item.label).join(' + ');

  const toggleEquipment = (eqId) => {
    setSelectedEquipment((prev) =>
      prev.includes(eqId) ? prev.filter((e) => e !== eqId) : [...prev, eqId]
    );
  };

  const clearAllFilters = () => {
    setSelectedSubMuscles([]);
    setSelectedWholeMuscles([]);
  };

  const closeMusclePicker = () => {
    setPickerVisible(false);
    setPickerMuscle(null);
  };

  const openMusclePicker = (muscle) => {
    const options = muscleGroupMap[muscle] || [];
    const hasWholeSelection = selectedWholeMuscles.includes(muscle);
    const hasSubSelection = selectedSubMuscles.some((subId) => SUBMUSCLE_TO_PARENT[subId] === muscle);

    if (options.length <= 1) {
      setSelectedSubMuscles((prev) => prev.filter((subId) => SUBMUSCLE_TO_PARENT[subId] !== muscle));
      setSelectedWholeMuscles((prev) => (
        prev.includes(muscle) ? prev.filter((entry) => entry !== muscle) : [...prev, muscle]
      ));
      closeMusclePicker();
      return;
    }

    if (!hasWholeSelection && !hasSubSelection) {
      setSelectedWholeMuscles((prev) => [...prev, muscle]);
    }

    setPickerMuscle(muscle);
    setPickerVisible(true);
  };

  const toggleSubMuscle = (subMuscleId) => {
    const parentMuscle = SUBMUSCLE_TO_PARENT[subMuscleId];
    setSelectedWholeMuscles((prev) => prev.filter((muscle) => muscle !== parentMuscle));
    setSelectedSubMuscles((prev) => (
      prev.includes(subMuscleId)
        ? prev.filter((entry) => entry !== subMuscleId)
        : [...prev, subMuscleId]
    ));
  };

  const toggleWholeMuscleForPicker = () => {
    if (!pickerMuscle) return;
    setSelectedSubMuscles((prev) => prev.filter((subId) => SUBMUSCLE_TO_PARENT[subId] !== pickerMuscle));
    setSelectedWholeMuscles((prev) => (
      prev.includes(pickerMuscle)
        ? prev.filter((entry) => entry !== pickerMuscle)
        : [...prev, pickerMuscle]
    ));
  };

  const selectAllSubgroupsForPicker = () => {
    if (!pickerMuscle) return;
    const allIds = (muscleGroupMap[pickerMuscle] || []).map((option) => option.id);
    setSelectedWholeMuscles((prev) => prev.filter((entry) => entry !== pickerMuscle));
    setSelectedSubMuscles((prev) => {
      const filtered = prev.filter((subId) => SUBMUSCLE_TO_PARENT[subId] !== pickerMuscle);
      return [...filtered, ...allIds];
    });
  };

  const resetPickerMuscleSelection = () => {
    if (!pickerMuscle) return;
    setSelectedWholeMuscles((prev) => prev.filter((entry) => entry !== pickerMuscle));
    setSelectedSubMuscles((prev) => prev.filter((subId) => SUBMUSCLE_TO_PARENT[subId] !== pickerMuscle));
  };

  const removeWholeMuscle = (muscle) => {
    setSelectedWholeMuscles((prev) => prev.filter((entry) => entry !== muscle));
  };

  const removeSubMuscle = (subMuscleId) => {
    setSelectedSubMuscles((prev) => prev.filter((entry) => entry !== subMuscleId));
  };

  const startSingleExercise = (exercise) => {
    onStart({
      name: `${exercise.name} Session`,
      exercises: [exercise],
      focus: { muscles: [exercise.muscle], subMuscles: [exercise.subMuscleId] },
    });
  };

  const startPreset = (preset) => {
    const presetExercises = (preset.exerciseIds || [])
      .map((exerciseId) => exerciseDB.find((exercise) => exercise.id === exerciseId))
      .filter(Boolean);

    if (!presetExercises.length) return;

    onStart({
      name: preset.name,
      exercises: presetExercises,
      focus: preset.focus || {
        muscles: Array.from(new Set(presetExercises.map((exercise) => exercise.muscle))),
        subMuscles: Array.from(new Set(presetExercises.map((exercise) => exercise.subMuscleId))),
      },
    });
  };

  const renderExerciseCard = (exercise, options = {}) => {
    const { showAlternatives = true, showPR = true, showStart = true } = options;
    const subLabel = SUBMUSCLE_ID_TO_LABEL[exercise.subMuscleId] || exercise.muscle;
    const eqLabel = EQUIPMENT_LABELS[exercise.equipment] || exercise.equipment;
    const displayMeta = getExerciseDisplayMeta(exercise);

    return (
      <Card key={exercise.id} style={styles.exerciseCard}>
        <TouchableOpacity style={styles.exerciseContent} onPress={() => setDetailExercise(exercise)} activeOpacity={0.8}>
          <Text style={styles.cardTitle}>{displayMeta.title}</Text>
          {displayMeta.secondaryTitle ? (
            <Text style={styles.cardSubtitle}>{displayMeta.secondaryTitle}</Text>
          ) : null}
          <View style={styles.inlineMetaRow}>
            <View style={styles.metaBadge}>
              <Text style={styles.metaBadgeText}>{exercise.muscle}</Text>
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
            <Text style={styles.prText}>PR: {state.prs[exercise.name].maxWeight}kg</Text>
          )}
        </TouchableOpacity>
        <View style={styles.exerciseActions}>
          <TouchableOpacity style={styles.infoButton} onPress={() => setDetailExercise(exercise)} activeOpacity={0.8}>
            <Feather name="info" size={16} color={COLORS.text} />
          </TouchableOpacity>
          {showAlternatives && (
          <TouchableOpacity
              style={styles.infoButton}
              onPress={() => setAlternatives(getAlternatives(exercise, exerciseDB))}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons name="swap-horizontal-bold" size={20} color={COLORS.secondary} />
            </TouchableOpacity>
          )}
          {showStart && (
            <TouchableOpacity style={styles.startButton} onPress={() => startSingleExercise(exercise)} activeOpacity={0.8}>
              <Feather name="plus-circle" size={22} color={COLORS.primary} />
            </TouchableOpacity>
          )}
        </View>
      </Card>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.screenTitle}>Planer</Text>
        <Text style={styles.subtitle}>Muskel tippen, Equipment filtern und direkt einen sinnvollen Plan bauen.</Text>
      </View>

      <View style={styles.searchContainer}>
        <Feather name="search" size={20} color={COLORS.textSec} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Uebung suchen..."
          placeholderTextColor={COLORS.textSec}
          value={searchQuery}
          onChangeText={(text) => {
            setSearchQuery(text);
            if (text) clearAllFilters();
          }}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Feather name="x" size={20} color={COLORS.textSec} />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Equipment Filter */}
        <Card style={styles.equipmentCard}>
          <Text style={styles.equipmentTitle}>Equipment Filter</Text>
          <Text style={styles.cardText}>Nur Uebungen mit bestimmtem Equipment anzeigen.</Text>
          <View style={styles.equipmentRow}>
            {EQUIPMENT_TYPES.map((eq) => {
              const active = selectedEquipment.includes(eq.id);
              return (
                <TouchableOpacity
                  key={eq.id}
                  style={[styles.equipmentChip, active && styles.equipmentChipActive]}
                  onPress={() => toggleEquipment(eq.id)}
                >
                  <Text style={[styles.equipmentChipText, active && styles.equipmentChipTextActive]}>{eq.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {selectedEquipment.length > 0 && (
            <TouchableOpacity onPress={() => setSelectedEquipment([])} style={styles.clearEquipment}>
              <Feather name="x-circle" size={14} color={COLORS.textSec} />
              <Text style={styles.clearEquipmentText}>Filter loeschen</Text>
            </TouchableOpacity>
          )}
        </Card>

        <Card style={styles.topActionCard}>
          <Button
            label="Leeres Workout starten"
            icon="plus"
            onPress={() => onStart({ name: 'Freies Training', exercises: [], focus: { muscles: [], subMuscles: [] } })}
            variant="secondary"
          />
        </Card>

        {state.workoutPresets.length > 0 && (
          <Card style={styles.presetCard}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardTitle}>Gespeicherte Presets</Text>
              <Text style={styles.cardText}>{state.workoutPresets.length} verfuegbar</Text>
            </View>

            {state.workoutPresets.map((preset) => (
              <View key={preset.id} style={styles.presetRow}>
                <View style={styles.exerciseContent}>
                  <Text style={styles.cardTitle}>{preset.name}</Text>
                  <Text style={styles.cardText}>{(preset.exerciseIds || []).length} Uebungen gespeichert</Text>
                </View>
                <TouchableOpacity
                  style={styles.presetDelete}
                  onPress={() => dispatch({ type: 'DELETE_WORKOUT_PRESET', payload: preset.id })}
                >
                  <Feather name="trash-2" size={16} color={COLORS.textSec} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.presetStart} onPress={() => startPreset(preset)}>
                  <Feather name="play" size={16} color={COLORS.bg} />
                  <Text style={styles.presetStartText}>Start</Text>
                </TouchableOpacity>
              </View>
            ))}
          </Card>
        )}

        {searchQuery.length > 0 ? (
          <View>
            <Text style={styles.sectionTitle}>Suchergebnisse</Text>
            {filteredExercises.length === 0 ? (
              <Card outlined>
                <Text style={styles.emptyText}>Keine Uebungen gefunden.</Text>
              </Card>
            ) : (
              filteredExercises.map((exercise) => renderExerciseCard(exercise, { showAlternatives: false }))
            )}
          </View>
        ) : (
          <>
            <Card style={styles.bodyCard}>
              <View style={styles.cardHeaderRow}>
                <Text style={styles.cardTitle}>Interaktives Muskelmodell</Text>
                {hasFocusedSelection && (
                  <TouchableOpacity onPress={clearAllFilters}>
                    <Text style={styles.resetText}>Reset</Text>
                  </TouchableOpacity>
                )}
              </View>

              <Text style={styles.cardText}>Tippe auf einen Muskel. Grosse Gruppen oeffnen die Feinauswahl, einfache Bereiche wie Nacken bleiben direkt simpel.</Text>

              <View style={styles.quickRow}>
                {SUBMUSCLE_GROUPS.map((group) => {
                  const active = activeParentMuscles.includes(group.muscle);
                  return (
                    <TouchableOpacity
                      key={group.muscle}
                      style={[styles.quickChip, active && styles.quickChipActive]}
                      onPress={() => openMusclePicker(group.muscle)}
                    >
                      <Text style={[styles.quickChipText, active && styles.quickChipTextActive]}>{group.muscle}</Text>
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
                showHoverBadge={false}
              />

              {hasFocusedSelection ? (
                <>
                  <View style={styles.summaryRow}>
                    <View style={styles.summaryCard}>
                      <Text style={styles.summaryLabel}>Fokus</Text>
                      <Text style={styles.summaryValue}>{activeFocusItems.length}</Text>
                    </View>
                    <View style={styles.summaryCard}>
                      <Text style={styles.summaryLabel}>Uebungen</Text>
                      <Text style={styles.summaryValue}>{displayExercisePool.length}</Text>
                    </View>
                    <View style={styles.summaryCard}>
                      <Text style={styles.summaryLabel}>Plan</Text>
                      <Text style={[styles.summaryValue, { color: COLORS.secondary }]}>{suggestedPlan.length}</Text>
                    </View>
                  </View>

                  <View style={styles.selectedChipRow}>
                    {activeFocusItems.map((item) => (
                      <TouchableOpacity
                        key={`${item.type}-${item.id}`}
                        style={styles.selectedChip}
                        onPress={() => (item.type === 'whole' ? removeWholeMuscle(item.id) : removeSubMuscle(item.id))}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.selectedChipText}>{item.label}</Text>
                        <Feather name="x" size={13} color={COLORS.text} />
                      </TouchableOpacity>
                    ))}
                  </View>
                </>
              ) : (
                <Text style={styles.emptyText}>Waehle Muskelgruppen aus, damit ein sinnvoller Trainingsplan berechnet werden kann.</Text>
              )}
            </Card>

            {hasFocusedSelection && (
              <View>
                <Card style={styles.planCard}>
                  <Text style={styles.planTitle}>Empfohlener Trainingsplan</Text>
                  <Text style={styles.cardText}>Fokus: {focusLabel}</Text>
                  {bodyweightFallbackExercises.length > 0 && (
                    <View style={styles.inlineHint}>
                      <Feather name="alert-circle" size={14} color={COLORS.secondary} />
                      <Text style={styles.inlineHintText}>
                        Keine passende {equipmentFilterLabel}-Uebung fuer {fallbackTargetLabel || 'alle Zielbereiche'} gefunden.
                        Darunter werden passende Koerpergewichtsuebungen ergaenzt.
                      </Text>
                    </View>
                  )}

                  <View style={styles.loadGrid}>
                    {activeParentMuscles.map((muscle) => {
                      const loadState = getLoadState(state.muscleIntensity?.[muscle] || 0);
                      return (
                        <View key={muscle} style={styles.loadChip}>
                          <Text style={styles.loadMuscle}>{muscle}</Text>
                          <Text style={[styles.loadState, { color: loadState.color }]}>{loadState.label}</Text>
                        </View>
                      );
                    })}
                  </View>

                  {suggestedPlan.length === 0 ? (
                    <Text style={styles.emptyText}>Keine passenden Uebungen fuer die Auswahl.</Text>
                  ) : (
                    suggestedPlan.map((exercise, index) => {
                      const subLabel = SUBMUSCLE_ID_TO_LABEL[exercise.subMuscleId] || exercise.muscle;
                      const eqLabel = EQUIPMENT_LABELS[exercise.equipment] || '';
                      const displayMeta = getExerciseDisplayMeta(exercise);
                      return (
                        <TouchableOpacity key={exercise.id} style={[styles.planRow, index === suggestedPlan.length - 1 && styles.planRowLast]} onPress={() => setDetailExercise(exercise)} activeOpacity={0.8}>
                          <View style={styles.exerciseContent}>
                            <Text style={styles.cardTitle}>{displayMeta.title}</Text>
                            {displayMeta.secondaryTitle ? (
                              <Text style={styles.cardSubtitle}>{displayMeta.secondaryTitle}</Text>
                            ) : null}
                            <View style={styles.inlineMetaRow}>
                              <View style={styles.metaBadge}>
                                <Text style={styles.metaBadgeText}>{exercise.muscle}</Text>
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
                          </View>
                          <View style={styles.planMeta}>
                            <Text style={styles.planMetaText}>{exercise.sets} Saetze</Text>
                            <Text style={styles.planMetaText}>{exercise.reps}</Text>
                            <Text style={styles.planMetaText}>{exercise.rest}</Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })
                  )}

                  <Button
                    label="Empfohlenes Workout starten"
                    icon="play"
                    style={styles.planButton}
                    disabled={suggestedPlan.length === 0}
                    onPress={() => onStart({
                      name: `${focusLabel} Fokus`,
                      exercises: suggestedPlan,
                      focus: currentFocus,
                    })}
                  />
                </Card>

                <Text style={styles.sectionTitle}>Passende Uebungen</Text>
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
                      <Text style={styles.fallbackDividerText}>Koerpergewichtsuebungen</Text>
                      <View style={styles.fallbackDivider} />
                    </View>
                    {bodyweightFallbackExercises.map((exercise) => renderExerciseCard(exercise))}
                  </>
                )}
                {exercisePool.length === 0 && bodyweightFallbackExercises.length === 0 && (
                  <Card outlined>
                    <Text style={styles.emptyText}>Keine passenden Uebungen fuer die Auswahl.</Text>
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
          <View style={styles.pickerCard}>
            <Text style={styles.modalTitle}>{pickerMuscle || 'Muskel'} auswaehlen</Text>
            <Text style={styles.cardText}>Mehrfachauswahl bleibt erhalten. Unten aktualisieren sich Plan und passende Uebungen direkt.</Text>

            {pickerHasMultipleOptions && (
              <>
                <View style={styles.pickerActionRow}>
                  <TouchableOpacity style={styles.inlineActionBtn} onPress={selectAllSubgroupsForPicker}>
                    <Text style={styles.inlineActionText}>Alle Bereiche</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.inlineActionBtn, pickerWholeSelected && styles.inlineActionBtnActive]} onPress={toggleWholeMuscleForPicker}>
                    <Text style={[styles.inlineActionText, pickerWholeSelected && styles.inlineActionTextActive]}>Gesamt</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.inlineActionBtn} onPress={resetPickerMuscleSelection}>
                    <Text style={styles.inlineActionText}>Leeren</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.subOptionGrid}>
                  {pickerSubOptions.map((option) => {
                    const active = selectedSubMuscles.includes(option.id);
                    return (
                      <TouchableOpacity
                        key={option.id}
                        style={[styles.subOptionChip, active && styles.subOptionChipActive]}
                        onPress={() => toggleSubMuscle(option.id)}
                      >
                        <Text style={[styles.subOptionText, active && styles.subOptionTextActive]}>{option.label}</Text>
                        <Feather name={active ? 'check-circle' : 'circle'} size={14} color={active ? COLORS.primary : COLORS.textSec} />
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            )}

            <Button label="Fertig" onPress={closeMusclePicker} style={{ marginTop: 10 }} />
          </View>
        </View>
      </Modal>

      {/* Alternatives Modal */}
      <Modal visible={alternatives.length > 0} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Alternativen</Text>
            {alternatives.map((alternative) => {
              const subLabel = SUBMUSCLE_ID_TO_LABEL[alternative.subMuscleId] || alternative.muscle;
              const displayMeta = getExerciseDisplayMeta(alternative);
              return (
                <Card key={alternative.id} style={{ marginBottom: 8 }}>
                  <Text style={styles.cardTitle}>{displayMeta.title}</Text>
                  {displayMeta.secondaryTitle ? (
                    <Text style={styles.cardSubtitle}>{displayMeta.secondaryTitle}</Text>
                  ) : null}
                  <Text style={styles.cardText}>{subLabel} - {TYPE_LABELS[alternative.type]}</Text>
                </Card>
              );
            })}
            <Button label="Schliessen" variant="secondary" onPress={() => setAlternatives([])} style={{ marginTop: 10 }} />
          </View>
        </View>
      </Modal>

      <ExerciseInfoModal
        visible={!!detailExercise}
        exercise={detailExercise}
        onClose={() => setDetailExercise(null)}
        primaryActionLabel="Uebung starten"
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
  screenTitle: { color: COLORS.text, fontSize: 30, fontWeight: '900' },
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
  scrollContent: { paddingBottom: 100 },

  // Equipment filter
  equipmentCard: { backgroundColor: COLORS.surfaceRaised, marginBottom: 10 },
  equipmentTitle: { color: COLORS.text, fontSize: 14, fontWeight: '800', marginBottom: 4 },
  equipmentRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 },
  equipmentChip: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    marginBottom: 8,
  },
  equipmentChipActive: { borderColor: COLORS.secondary, backgroundColor: '#1A2E1A' },
  equipmentChipText: { color: COLORS.textSec, fontSize: 12, fontWeight: '700' },
  equipmentChipTextActive: { color: COLORS.secondary },
  clearEquipment: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  clearEquipmentText: { color: COLORS.textSec, fontSize: 11, fontWeight: '700', marginLeft: 6 },

  topActionCard: { backgroundColor: COLORS.surfaceRaised },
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
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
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
  bodyCard: { marginTop: 16 },
  cardHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardTitle: { color: COLORS.text, fontSize: 16, fontWeight: '800', marginBottom: 4 },
  cardSubtitle: { color: COLORS.textMuted, fontSize: 12, marginBottom: 4 },
  cardText: { color: COLORS.textSec, fontSize: 13, lineHeight: 19 },
  resetText: { color: COLORS.secondary, fontSize: 12, fontWeight: '700' },
  emptyText: { color: COLORS.textSec, textAlign: 'center', marginTop: 10 },
  quickRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 12, marginBottom: 8 },
  quickChip: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    marginBottom: 8,
  },
  quickChipActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryMuted },
  quickChipText: { color: COLORS.textSec, fontSize: 12, fontWeight: '700' },
  quickChipTextActive: { color: COLORS.text },
  summaryRow: { flexDirection: 'row', marginTop: 14 },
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
    letterSpacing: 0.5,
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
    flexDirection: 'row',
    alignItems: 'center',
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
  eqBadge: { borderColor: '#2A3E2A', backgroundColor: '#101E10' },
  eqBadgeText: { color: COLORS.secondary, fontSize: 11, fontWeight: '700' },
  infoButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginLeft: 8,
  },
  startButton: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  prText: { color: COLORS.success, fontSize: 12, marginTop: 3 },
  planCard: { marginBottom: 14, backgroundColor: COLORS.surfaceRaised },
  planTitle: { color: COLORS.text, fontSize: 19, fontWeight: '800', marginBottom: 6 },
  inlineHint: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#101E10',
    borderWidth: 1,
    borderColor: '#2A3E2A',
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
  planRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  planRowLast: { borderBottomWidth: 0 },
  planMeta: { alignItems: 'flex-end', marginLeft: 12 },
  planMetaText: { color: COLORS.secondary, fontSize: 12, fontWeight: '700' },
  planButton: { marginTop: 14 },
  listSubheading: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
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
    letterSpacing: 0.8,
    paddingHorizontal: 10,
  },
  modalContainer: { flex: 1, backgroundColor: COLORS.overlay, justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: COLORS.surface, padding: 24, borderRadius: 24, borderWidth: 1, borderColor: COLORS.borderStrong },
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
    borderColor: '#2A3E2A',
    backgroundColor: '#101E10',
  },
  detailBadgeLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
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
    backgroundColor: '#1A2E1A',
    borderWidth: 1,
    borderColor: '#2A4E2A',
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
    backgroundColor: '#0F1E0F',
    borderWidth: 1,
    borderColor: '#1E3E1E',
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
