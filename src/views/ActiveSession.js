import React, { useEffect, useMemo, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  TextInput,
  Modal,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { COLORS } from '../logic/theme';
import { EQUIPMENT_TYPES } from '../logic/database';
import { getLastLog } from '../logic/helpers';
import {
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
import Button from '../components/Button';
import Card from '../components/Card';
import ExerciseInfoModal from '../components/ExerciseInfoModal';

const EQUIPMENT_LABELS = EQUIPMENT_TYPES.reduce((acc, eq) => {
  acc[eq.id] = eq.label;
  return acc;
}, {});

const sortExercises = (items = []) => items
  .slice()
  .sort((a, b) => {
    if (a.type !== b.type) return a.type === 'compound' ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

const formatTimer = (elapsed) => {
  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
};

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

const ActiveSession = ({ workout, dispatch, history, customExercises = [] }) => {
  const [elapsed, setElapsed] = useState(0);
  const [exerciseModalVisible, setExerciseModalVisible] = useState(false);
  const [presetModalVisible, setPresetModalVisible] = useState(false);
  const [customModalVisible, setCustomModalVisible] = useState(false);
  const [detailExercise, setDetailExercise] = useState(null);
  const [detailMode, setDetailMode] = useState('view');
  const [searchQuery, setSearchQuery] = useState('');
  const [presetName, setPresetName] = useState(workout.name || 'Workout Preset');
  const [typeFilter, setTypeFilter] = useState('all');
  const [customExerciseDraft, setCustomExerciseDraft] = useState(createDefaultCustomExercise);

  const [logs, setLogs] = useState(() => {
    const initialLogs = {};
    workout.exercises.forEach((exercise) => {
      initialLogs[exercise.name] = [getLastLog(exercise.name, history)];
    });
    return initialLogs;
  });

  useEffect(() => {
    const timer = setInterval(() => setElapsed((current) => current + 1), 1000);
    return () => clearInterval(timer);
  }, []);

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

  const hasMeaningfulFocus = workoutFocus.muscles.length > 0 || workoutFocus.subMuscles.length > 0;

  const availableExercises = useMemo(() => {
    const filtered = exerciseDB.filter((exercise) => !existingExerciseIds.has(exercise.id));
    const typeFiltered = filterExercisesByType(filtered, typeFilter);
    const searchFiltered = normalizedQuery
      ? typeFiltered.filter((exercise) => matchesExerciseSearch(exercise, normalizedQuery))
      : typeFiltered;
    return sortExercises(searchFiltered);
  }, [exerciseDB, existingExerciseIds, normalizedQuery, typeFilter]);

  const recommendedExercises = useMemo(() => {
    if (!hasMeaningfulFocus) return [];
    return getRecommendedExercises(availableExercises, workoutFocus, {}, { limit: 8 });
  }, [availableExercises, hasMeaningfulFocus, workoutFocus]);

  const defaultBrowseExercises = useMemo(
    () => (!hasMeaningfulFocus && !normalizedQuery ? availableExercises.slice(0, 8) : []),
    [availableExercises, hasMeaningfulFocus, normalizedQuery]
  );

  const highlightedExercises = hasMeaningfulFocus ? recommendedExercises : defaultBrowseExercises;

  const highlightedIds = useMemo(
    () => new Set(highlightedExercises.map((exercise) => exercise.id)),
    [highlightedExercises]
  );

  const remainingExercises = useMemo(() => {
    const base = availableExercises.filter((exercise) => !highlightedIds.has(exercise.id));
    return normalizedQuery ? base : base.slice(0, 28);
  }, [availableExercises, highlightedIds, normalizedQuery]);

  const totalSets = Object.values(logs).reduce((acc, sets) => acc + sets.length, 0);

  const customSubOptions = useMemo(() => {
    const group = SUBMUSCLE_GROUPS.find((entry) => entry.muscle === customExerciseDraft.muscle);
    return group?.options || [];
  }, [customExerciseDraft.muscle]);

  const updateLog = (exerciseName, index, field, value) => {
    setLogs((currentLogs) => {
      const currentSets = currentLogs[exerciseName] || [{ weight: '', reps: '' }];
      const nextSets = [...currentSets];
      if (!nextSets[index]) nextSets[index] = { weight: '', reps: '' };
      nextSets[index] = { ...nextSets[index], [field]: value };
      return { ...currentLogs, [exerciseName]: nextSets };
    });
  };

  const addSet = (exercise) => {
    setLogs((currentLogs) => {
      const currentSets = currentLogs[exercise.name] || [];
      const lastSet = currentSets.length > 0 ? currentSets[currentSets.length - 1] : getLastLog(exercise.name, history);
      return {
        ...currentLogs,
        [exercise.name]: [...currentSets, { ...lastSet }],
      };
    });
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
      [exercise.name]: [getLastLog(exercise.name, history)],
    }));
    closeExerciseModal();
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
    dispatch({
      type: 'SAVE_WORKOUT_PRESET',
      payload: {
        name: presetName,
        exerciseIds: workout.exercises.map((exercise) => exercise.id),
        focus: normalizeFocus(workout.focus || deriveFocusFromExercises(workout.exercises)),
      },
    });
    setPresetModalVisible(false);
  };

  const openCustomExerciseModal = () => {
    closeExerciseModal();
    setCustomExerciseDraft(createDefaultCustomExercise());
    setCustomModalVisible(true);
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
      description: customExerciseDraft.description.trim() || `${trimmedName} als eigene Uebung angelegt.`,
      tips: customExerciseDraft.tips.trim(),
      aliases,
      customImageUrl: customExerciseDraft.customImageUrl.trim(),
      isCustom: true,
    };

    dispatch({ type: 'SAVE_CUSTOM_EXERCISE', payload: exercise });
    dispatch({ type: 'ADD_EXERCISE', payload: exercise });
    setLogs((currentLogs) => ({
      ...currentLogs,
      [exercise.name]: [getLastLog(exercise.name, history)],
    }));
    setCustomModalVisible(false);
  };

  const renderExerciseOption = (exercise, isHighlighted = false) => {
    const subLabel = SUBMUSCLE_ID_TO_LABEL[exercise.subMuscleId] || exercise.muscle;
    const eqLabel = EQUIPMENT_LABELS[exercise.equipment] || '';
    const trackingLabel = getExerciseTrackingShortLabel(exercise);
    const displayMeta = getExerciseDisplayMeta(exercise);

    return (
      <View
        key={exercise.id}
        style={[styles.exerciseCard, isHighlighted && styles.exerciseCardRecommended]}
      >
        <View style={styles.exerciseCardContent}>
          <TouchableOpacity onPress={() => openExerciseDetail(exercise, 'add')} activeOpacity={0.85}>
            <Text style={styles.cardTitle}>{displayMeta.title}</Text>
            {displayMeta.secondaryTitle ? (
              <Text style={styles.cardSubtitle}>{displayMeta.secondaryTitle}</Text>
            ) : null}
          </TouchableOpacity>
          <View style={styles.exerciseMetaRow}>
            <Text style={styles.cardText}>{exercise.muscle}</Text>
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
                <Text style={styles.recommendedTag}>{hasMeaningfulFocus ? 'Empfohlen' : 'Direkt verfuegbar'}</Text>
              </>
            ) : null}
          </View>
        </View>
        <View style={styles.exerciseCardActions}>
          <TouchableOpacity
            style={styles.infoIconBtn}
            onPress={() => openExerciseDetail(exercise, 'add')}
            activeOpacity={0.8}
          >
            <Feather name="info" size={16} color={COLORS.text} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.addExerciseIconBtn}
            onPress={() => addExerciseToWorkout(exercise)}
            activeOpacity={0.8}
          >
            <Feather name="plus-circle" size={24} color={COLORS.primary} />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.sessionHeader}>
        <TouchableOpacity onPress={() => dispatch({ type: 'CANCEL_WORKOUT' })} style={styles.headerAction} activeOpacity={0.8}>
          <Feather name="x" size={18} color={COLORS.text} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerLabel}>Aktive Session</Text>
          <Text style={styles.timer}>{formatTimer(elapsed)}</Text>
        </View>
        <TouchableOpacity onPress={() => dispatch({ type: 'FINISH_WORKOUT', payload: { logs, duration: elapsed } })} style={styles.finishAction} activeOpacity={0.8}>
          <Text style={styles.finishActionText}>Fertig</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.summaryCard}>
          <Text style={styles.sessionTitle}>{workout.name}</Text>
          <Text style={styles.sessionSubtitle}>Saetze sauber loggen, dann werden Verlauf, Heatmap und PRs korrekt aktualisiert.</Text>
          <View style={styles.summaryRow}>
            <View style={styles.summaryBlock}>
              <Text style={styles.summaryLabel}>Uebungen</Text>
              <Text style={styles.summaryValue}>{workout.exercises.length}</Text>
            </View>
            <View style={styles.summaryBlock}>
              <Text style={styles.summaryLabel}>Saetze</Text>
              <Text style={[styles.summaryValue, { color: COLORS.secondary }]}>{totalSets}</Text>
            </View>
          </View>
          <Button
            label="Als Preset speichern"
            icon="save"
            variant="secondary"
            onPress={() => setPresetModalVisible(true)}
            style={styles.presetButton}
          />
        </Card>

        {workout.exercises.map((exercise) => {
          const isBodyweight = exercise.isBodyweight === true;
          const trackingMode = getExerciseTrackingMode(exercise);
          const trackingHeader = getExerciseTrackingShortLabel(exercise);
          const trackingHint = trackingMode === 'time' ? 'Sekunden pro Satz erfassen.' : 'Gewicht und Reps pro Satz erfassen.';
          const displayMeta = getExerciseDisplayMeta(exercise);

          return (
            <Card key={exercise.id} style={styles.sessionExercise}>
              <View style={styles.exerciseHeader}>
                <TouchableOpacity onPress={() => openExerciseDetail(exercise, 'view')} activeOpacity={0.8} style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{displayMeta.title}</Text>
                  {displayMeta.secondaryTitle ? (
                    <Text style={styles.cardSubtitle}>{displayMeta.secondaryTitle}</Text>
                  ) : null}
                  <Text style={styles.cardText}>{trackingHint}</Text>
                </TouchableOpacity>
                <View style={styles.exerciseHeaderActions}>
                  <TouchableOpacity onPress={() => openExerciseDetail(exercise, 'view')} style={styles.infoChipBtn} activeOpacity={0.85}>
                    <Feather name="info" size={14} color={COLORS.text} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => addSet(exercise)} style={styles.addSetBtn} activeOpacity={0.85}>
                    <Feather name="plus" size={15} color={COLORS.secondary} />
                    <Text style={styles.addSetText}>Satz</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.inlineMetaRow}>
                <View style={styles.inlineMetaBadge}>
                  <Text style={styles.inlineMetaBadgeText}>{exercise.muscle}</Text>
                </View>
                <View style={styles.inlineMetaBadge}>
                  <Text style={styles.inlineMetaBadgeText}>{SUBMUSCLE_ID_TO_LABEL[exercise.subMuscleId] || exercise.subMuscleId}</Text>
                </View>
                <View style={styles.inlineMetaBadge}>
                  <Text style={styles.inlineMetaBadgeText}>{EQUIPMENT_LABELS[exercise.equipment] || exercise.equipment}</Text>
                </View>
                <View style={styles.inlineMetaBadge}>
                  <Text style={styles.inlineMetaBadgeText}>{trackingHeader}</Text>
                </View>
                {isBodyweight ? (
                  <View style={[styles.inlineMetaBadge, styles.bodyweightMetaBadge]}>
                    <Text style={styles.bodyweightMetaBadgeText}>Koerpergewicht</Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.tableHeader}>
                <Text style={[styles.tableHeaderText, styles.setIndex]}>#</Text>
                {!isBodyweight && <Text style={styles.tableHeaderText}>kg</Text>}
                <Text style={styles.tableHeaderText}>{trackingHeader}</Text>
              </View>

              {(logs[exercise.name] || [{ weight: '', reps: '' }]).map((set, index) => (
                <View key={`${exercise.name}-${index}`} style={styles.setRow}>
                  <Text style={[styles.setIndex, styles.setIndexText]}>{index + 1}</Text>
                  {!isBodyweight && (
                    <TextInput
                      style={styles.inputTable}
                      placeholder="kg"
                      placeholderTextColor="#555"
                      keyboardType="numeric"
                      value={set.weight}
                      onChangeText={(text) => updateLog(exercise.name, index, 'weight', text)}
                    />
                  )}
                  <TextInput
                    style={[styles.inputTable, isBodyweight && styles.inputTableWide]}
                    placeholder={trackingHeader}
                    placeholderTextColor="#555"
                    keyboardType="numeric"
                    value={set.reps}
                    onChangeText={(text) => updateLog(exercise.name, index, 'reps', text)}
                  />
                </View>
              ))}
            </Card>
          );
        })}

        <Button
          label="Uebung hinzufuegen"
          icon="plus"
          variant="secondary"
          onPress={() => setExerciseModalVisible(true)}
          style={{ marginTop: 10 }}
        />
      </ScrollView>

      <Modal visible={exerciseModalVisible} animationType="slide" transparent onRequestClose={closeExerciseModal}>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalTopRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>Uebung hinzufuegen</Text>
                <Text style={styles.modalSubtitle}>
                  {hasMeaningfulFocus
                    ? `Oben stehen zuerst sinnvolle Vorschlaege fuer ${workoutFocus.muscles.join(', ')}.`
                    : 'Du kannst direkt browsen, filtern oder eine eigene Uebung anlegen.'}
                </Text>
              </View>
              <TouchableOpacity style={styles.createExerciseBtn} onPress={openCustomExerciseModal} activeOpacity={0.85}>
                <Feather name="edit-3" size={14} color={COLORS.bg} />
                <Text style={styles.createExerciseBtnText}>Eigen</Text>
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.searchInput}
              placeholder="Suche auf Deutsch oder Englisch..."
              placeholderTextColor="#777"
              onChangeText={setSearchQuery}
              value={searchQuery}
            />

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
              {EXERCISE_TYPE_OPTIONS.map((option) => {
                const active = typeFilter === option.id;
                return (
                  <TouchableOpacity
                    key={option.id}
                    style={[styles.filterChip, active && styles.filterChipActive]}
                    onPress={() => setTypeFilter(option.id)}
                    activeOpacity={0.85}
                  >
                    <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>{option.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <ScrollView style={styles.searchResults}>
              {highlightedExercises.length > 0 && (
                <>
                  <Text style={styles.listHeading}>{hasMeaningfulFocus ? 'Empfohlen fuer dieses Workout' : 'Direkt verfuegbar'}</Text>
                  {highlightedExercises.map((exercise) => renderExerciseOption(exercise, true))}
                </>
              )}

              {remainingExercises.length > 0 && (
                <>
                  <Text style={styles.listHeading}>
                    {highlightedExercises.length > 0 ? 'Weitere Uebungen' : 'Alle passenden Uebungen'}
                  </Text>
                  {remainingExercises.map((exercise) => renderExerciseOption(exercise))}
                </>
              )}

              {highlightedExercises.length === 0 && remainingExercises.length === 0 && (
                <Text style={styles.emptyStateText}>Keine passenden Uebungen gefunden.</Text>
              )}
            </ScrollView>
            <Button label="Schliessen" variant="secondary" onPress={closeExerciseModal} style={{ marginTop: 20 }} />
          </View>
        </View>
      </Modal>

      <Modal visible={customModalVisible} animationType="slide" transparent onRequestClose={() => setCustomModalVisible(false)}>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Eigene Uebung anlegen</Text>
            <Text style={styles.modalSubtitle}>Name, Muskel, Typ und optional ein eigenes Bild hinterlegen.</Text>

            <ScrollView showsVerticalScrollIndicator={false}>
              <TextInput
                style={styles.searchInput}
                value={customExerciseDraft.name}
                onChangeText={(text) => setCustomExerciseDraft((current) => ({ ...current, name: text }))}
                placeholder="Uebungsname"
                placeholderTextColor="#777"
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
                    >
                      <Text style={[styles.formChipText, active && styles.formChipTextActive]}>{group.muscle}</Text>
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
                    >
                      <Text style={[styles.formChipText, active && styles.formChipTextActive]}>{option.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.formLabel}>Uebungstyp</Text>
              <View style={styles.formChipRow}>
                {EXERCISE_TYPE_OPTIONS.filter((option) => option.id !== 'all').map((option) => {
                  const active = customExerciseDraft.type === option.id;
                  return (
                    <TouchableOpacity
                      key={option.id}
                      style={[styles.formChip, active && styles.formChipActive]}
                      onPress={() => setCustomExerciseDraft((current) => ({ ...current, type: option.id }))}
                    >
                      <Text style={[styles.formChipText, active && styles.formChipTextActive]}>{option.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.formLabel}>Tracking</Text>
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
                    >
                      <Text style={[styles.formChipText, active && styles.formChipTextActive]}>{option.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.formLabel}>Suchbegriffe optional</Text>
              <TextInput
                style={styles.searchInput}
                value={customExerciseDraft.aliasesText}
                onChangeText={(text) => setCustomExerciseDraft((current) => ({ ...current, aliasesText: text }))}
                placeholder="z. B. Schraegbank, incline, upper chest"
                placeholderTextColor="#777"
              />

              <Text style={styles.formLabel}>Bild-Link optional</Text>
              <TextInput
                style={styles.searchInput}
                value={customExerciseDraft.customImageUrl}
                onChangeText={(text) => setCustomExerciseDraft((current) => ({ ...current, customImageUrl: text }))}
                placeholder="https://... (oder spaeter eigenes Bild)"
                placeholderTextColor="#777"
              />

              <Text style={styles.formLabel}>Kurzbeschreibung</Text>
              <TextInput
                style={[styles.searchInput, styles.multilineInput]}
                value={customExerciseDraft.description}
                onChangeText={(text) => setCustomExerciseDraft((current) => ({ ...current, description: text }))}
                placeholder="Was ist die Uebung und wofuer ist sie gut?"
                placeholderTextColor="#777"
                multiline
              />

              <Text style={styles.formLabel}>Wichtige Hinweise</Text>
              <TextInput
                style={[styles.searchInput, styles.multilineInput]}
                value={customExerciseDraft.tips}
                onChangeText={(text) => setCustomExerciseDraft((current) => ({ ...current, tips: text }))}
                placeholder="Worauf sollte man achten?"
                placeholderTextColor="#777"
                multiline
              />
            </ScrollView>

            <Button
              label="Eigene Uebung speichern"
              icon="save"
              onPress={saveCustomExercise}
              style={{ marginTop: 16 }}
              disabled={!customExerciseDraft.name.trim()}
            />
            <Button label="Abbrechen" variant="secondary" onPress={() => setCustomModalVisible(false)} style={{ marginTop: 10 }} />
          </View>
        </View>
      </Modal>

      <Modal visible={presetModalVisible} animationType="fade" transparent onRequestClose={() => setPresetModalVisible(false)}>
        <View style={styles.modalContainer}>
          <View style={styles.presetModal}>
            <Text style={styles.modalTitle}>Workout als Preset speichern</Text>
            <Text style={styles.modalSubtitle}>Dieses Preset bleibt gespeichert und kann spaeter direkt im Planer gestartet werden.</Text>
            <TextInput
              style={styles.searchInput}
              value={presetName}
              onChangeText={setPresetName}
              placeholder="Preset-Name"
              placeholderTextColor="#777"
            />
            <Button label="Preset speichern" icon="save" onPress={savePreset} style={{ marginTop: 14 }} />
            <Button label="Abbrechen" variant="secondary" onPress={() => setPresetModalVisible(false)} style={{ marginTop: 10 }} />
          </View>
        </View>
      </Modal>

      <ExerciseInfoModal
        visible={!!detailExercise}
        exercise={detailExercise}
        onClose={closeExerciseDetail}
        primaryActionLabel={detailMode === 'add' ? 'Zur Session hinzufuegen' : undefined}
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
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  headerAction: {
    width: 40,
    height: 40,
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
    letterSpacing: 0.7,
  },
  timer: {
    color: COLORS.secondary,
    fontSize: 24,
    fontVariant: ['tabular-nums'],
    fontWeight: '900',
    marginTop: 4,
  },
  finishAction: {
    minWidth: 64,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
  },
  finishActionText: {
    color: COLORS.bg,
    fontWeight: '800',
  },
  content: {
    padding: 20,
    paddingBottom: 120,
  },
  summaryCard: {
    backgroundColor: COLORS.surfaceRaised,
  },
  sessionTitle: {
    color: COLORS.text,
    fontSize: 24,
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
  summaryLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  summaryValue: {
    color: COLORS.primary,
    fontSize: 26,
    fontWeight: '900',
    marginTop: 8,
  },
  presetButton: {
    marginTop: 14,
  },
  sessionExercise: {
    backgroundColor: COLORS.surfaceRaised,
  },
  exerciseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  exerciseHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 12,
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
  inlineMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 10,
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
  inlineMetaBadgeText: {
    color: COLORS.textSec,
    fontSize: 11,
    fontWeight: '700',
  },
  bodyweightMetaBadge: {
    borderColor: '#2A3E2A',
    backgroundColor: '#101E10',
  },
  bodyweightMetaBadgeText: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '800',
  },
  infoChipBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  addSetBtn: {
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
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  setIndex: {
    width: 34,
  },
  setIndexText: {
    color: COLORS.textSec,
    fontWeight: '700',
  },
  inputTable: {
    backgroundColor: COLORS.surfaceAlt,
    color: COLORS.text,
    width: 76,
    height: 46,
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
  modalContainer: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: COLORS.surface,
    padding: 24,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    maxHeight: '88%',
  },
  presetModal: {
    backgroundColor: COLORS.surface,
    padding: 24,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  modalTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  createExerciseBtn: {
    height: 40,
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
  filterChip: {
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
  },
  listHeading: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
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
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  addExerciseIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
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
    letterSpacing: 0.5,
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
});

export default ActiveSession;
