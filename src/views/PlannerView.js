import React, { useState, useMemo } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  FlatList,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS } from '../logic/theme';
import { EXERCISE_DB, WORKOUT_TEMPLATES, MUSCLE_GROUPS } from '../logic/database';
import { getAlternatives } from '../logic/helpers';
import { DETAILED_MUSCLES, EXERCISE_MUSCLE_WEIGHTS, calculateMuscleHeatmap } from '../logic/muscleData';
import Card from '../components/Card';
import Button from '../components/Button';
import BodyModel, { InteractiveBodyModel } from '../components/BodyModel';
import { DetailedMuscleSelector } from '../components/DetailedMuscleSelector';
import { MuscleHeatmap } from '../components/AdvancedCharts';


// Übungsvorschlag-Komponente
const ExerciseSuggestions = ({ selectedMuscles, exercises, onStartExercise, onStartWorkout, prs }) => {
  const filteredExercises = useMemo(() => {
    if (selectedMuscles.length === 0) return [];
    return exercises.filter(ex =>
      selectedMuscles.includes(ex.muscle) ||
      (ex.secondaryMuscles && ex.secondaryMuscles.some(m => selectedMuscles.includes(m)))
    );
  }, [selectedMuscles, exercises]);

  // Gruppiere nach Muskel
  const groupedExercises = useMemo(() => {
    const groups = {};
    filteredExercises.forEach(ex => {
      if (!groups[ex.muscle]) groups[ex.muscle] = [];
      groups[ex.muscle].push(ex);
    });
    return groups;
  }, [filteredExercises]);

  if (selectedMuscles.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <MaterialCommunityIcons name="human-handsup" size={64} color={COLORS.surfaceLight} />
        <Text style={styles.emptyText}>Wähle Muskelgruppen aus dem Körpermodell</Text>
        <Text style={styles.emptySubtext}>oder starte mit einer Vorlage</Text>
      </View>
    );
  }

  return (
    <View>
      <View style={styles.suggestionHeader}>
        <Text style={styles.sectionTitle}>Übungen für {selectedMuscles.join(', ')}</Text>
        <Text style={styles.exerciseCount}>{filteredExercises.length} Übungen</Text>
      </View>

      {Object.entries(groupedExercises).map(([muscle, exs]) => (
        <View key={muscle}>
          <Text style={styles.muscleGroupLabel}>{muscle}</Text>
          {exs.map(ex => (
            <Card key={ex.id} style={styles.exerciseCard}>
              <View style={styles.exerciseInfo}>
                <View style={styles.exerciseHeader}>
                  <Text style={styles.exerciseName}>{ex.name}</Text>
                  <View style={[styles.difficultyBadge, styles[`difficulty${ex.difficulty}`]]}>
                    <Text style={styles.difficultyText}>{ex.difficulty}</Text>
                  </View>
                </View>
                <Text style={styles.exerciseDetails}>
                  {ex.type === 'compound' ? 'Verbund' : 'Isolation'} • {ex.equipment}
                </Text>
                {ex.description && (
                  <Text style={styles.exerciseDescription}>{ex.description}</Text>
                )}
                {ex.secondaryMuscles && ex.secondaryMuscles.length > 0 && (
                  <Text style={styles.secondaryMuscles}>
                    Auch: {ex.secondaryMuscles.join(', ')}
                  </Text>
                )}
                {prs[ex.name] && prs[ex.name].maxWeight > 0 && (
                  <View style={styles.prBadge}>
                    <MaterialCommunityIcons name="trophy" size={14} color={COLORS.success} />
                    <Text style={styles.prText}>PR: {prs[ex.name].maxWeight}kg</Text>
                  </View>
                )}
              </View>
              <TouchableOpacity
                style={styles.addExerciseBtn}
                onPress={() => onStartExercise(ex)}
              >
                <Feather name="plus-circle" size={28} color={COLORS.primary} />
              </TouchableOpacity>
            </Card>
          ))}
        </View>
      ))}

      {filteredExercises.length > 0 && (
        <Button
          label={`Workout starten (${filteredExercises.length} Übungen)`}
          icon="play"
          onPress={() => onStartWorkout(filteredExercises)}
          style={{ marginTop: 16, marginBottom: 20 }}
        />
      )}
    </View>
  );
};

// Workout-Vorlage Komponente
const WorkoutTemplateCard = ({ template, exercises, onStart }) => {
  const templateExercises = useMemo(() =>
    template.exercises.map(id => exercises.find(ex => ex.id === id)).filter(Boolean),
    [template, exercises]
  );

  return (
    <Card style={styles.templateCard} onPress={() => onStart(template, templateExercises)}>
      <View style={styles.templateHeader}>
        <View>
          <Text style={styles.templateName}>{template.name}</Text>
          <Text style={styles.templateDescription}>{template.description}</Text>
        </View>
        <View style={styles.templateMeta}>
          <View style={styles.templateMetaItem}>
            <Feather name="clock" size={14} color={COLORS.textSec} />
            <Text style={styles.templateMetaText}>{template.estimatedTime}min</Text>
          </View>
          <View style={[styles.difficultyBadge, styles[`difficulty${template.difficulty}`]]}>
            <Text style={styles.difficultyText}>{template.difficulty}</Text>
          </View>
        </View>
      </View>
      <View style={styles.templateExercises}>
        {templateExercises.slice(0, 4).map((ex, i) => (
          <Text key={i} style={styles.templateExercise}>• {ex.name}</Text>
        ))}
        {templateExercises.length > 4 && (
          <Text style={styles.templateMore}>+{templateExercises.length - 4} weitere</Text>
        )}
      </View>
      <View style={styles.templateFooter}>
        <Button
          label="Starten"
          icon="play"
          variant="primary"
          onPress={() => onStart(template, templateExercises)}
          style={{ paddingVertical: 10 }}
        />
      </View>
    </Card>
  );
};

// Trainingsplan Modal
const TrainingPlanModal = ({ visible, onClose, trainingPlan, templates, exercises, onSetPlan }) => {
  const DAYS = [
    { key: 'monday', label: 'Montag' },
    { key: 'tuesday', label: 'Dienstag' },
    { key: 'wednesday', label: 'Mittwoch' },
    { key: 'thursday', label: 'Donnerstag' },
    { key: 'friday', label: 'Freitag' },
    { key: 'saturday', label: 'Samstag' },
    { key: 'sunday', label: 'Sonntag' },
  ];

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Wochenplan</Text>
            <TouchableOpacity onPress={onClose}>
              <Feather name="x" size={24} color={COLORS.textSec} />
            </TouchableOpacity>
          </View>

          <ScrollView style={{ maxHeight: 500 }}>
            {DAYS.map(day => {
              const currentWorkout = trainingPlan[day.key];
              const template = templates.find(t => t.id === currentWorkout);

              return (
                <View key={day.key} style={styles.planDay}>
                  <Text style={styles.planDayLabel}>{day.label}</Text>
                  <View style={styles.planDayContent}>
                    {template ? (
                      <View style={styles.planDayWorkout}>
                        <Text style={styles.planDayWorkoutName}>{template.name}</Text>
                        <TouchableOpacity onPress={() => onSetPlan(day.key, null)}>
                          <Feather name="x" size={18} color={COLORS.danger} />
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                        <View style={styles.planDayOptions}>
                          <TouchableOpacity
                            style={styles.restDayBtn}
                            onPress={() => onSetPlan(day.key, 'rest')}
                          >
                            <Text style={styles.restDayText}>Ruhetag</Text>
                          </TouchableOpacity>
                          {templates.map(t => (
                            <TouchableOpacity
                              key={t.id}
                              style={styles.planOptionBtn}
                              onPress={() => onSetPlan(day.key, t.id)}
                            >
                              <Text style={styles.planOptionText}>{t.name}</Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                      </ScrollView>
                    )}
                  </View>
                </View>
              );
            })}
          </ScrollView>

          <Button label="Fertig" onPress={onClose} style={{ marginTop: 16 }} />
        </View>
      </View>
    </Modal>
  );
};

// Übungs-Alternativen Modal
const AlternativesModal = ({ visible, onClose, exercise, alternatives, onSelect }) => {
  if (!exercise) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Alternativen zu {exercise.name}</Text>
            <TouchableOpacity onPress={onClose}>
              <Feather name="x" size={24} color={COLORS.textSec} />
            </TouchableOpacity>
          </View>

          {alternatives.length === 0 ? (
            <Text style={styles.emptyText}>Keine Alternativen gefunden.</Text>
          ) : (
            <FlatList
              data={alternatives}
              keyExtractor={item => item.id}
              renderItem={({ item }) => (
                <Card style={styles.alternativeCard} onPress={() => onSelect(item)}>
                  <View style={styles.alternativeInfo}>
                    <Text style={styles.alternativeName}>{item.name}</Text>
                    <Text style={styles.alternativeDetails}>
                      {item.type === 'compound' ? 'Verbund' : 'Isolation'} • {item.equipment}
                    </Text>
                  </View>
                  <Feather name="plus-circle" size={24} color={COLORS.primary} />
                </Card>
              )}
              style={{ maxHeight: 400 }}
            />
          )}

          <Button label="Schließen" variant="secondary" onPress={onClose} style={{ marginTop: 16 }} />
        </View>
      </View>
    </Modal>
  );
};

// Hauptkomponente
const PlannerView = ({ state, dispatch, onStart }) => {
  const [selectedMuscleMap, setSelectedMuscleMap] = useState({});
  const selectedMuscles = useMemo(() => Object.keys(selectedMuscleMap), [selectedMuscleMap]);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('body'); // 'body', 'templates', 'search'
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [alternativesModal, setAlternativesModal] = useState({ visible: false, exercise: null, alternatives: [] });

  // Gefilterte Übungen für Suche
  const filteredExercises = useMemo(() => {
    if (!searchQuery) return [];
    return EXERCISE_DB.filter(ex =>
      ex.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ex.muscle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ex.equipment?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [searchQuery]);

  const handleStartExercise = (exercise) => {
    onStart({
      name: `${exercise.name} Session`,
      exercises: [exercise]
    });
  };

  const handleStartWorkout = (exercises) => {
    const muscleNames = [...new Set(exercises.map(ex => ex.muscle))];
    onStart({
      name: `${muscleNames.join(' & ')} Training`,
      exercises
    });
  };

  const handleStartTemplate = (template, exercises) => {
    onStart({
      name: template.name,
      exercises,
      templateId: template.id,
    });
  };

  const handleShowAlternatives = (exercise) => {
    const alts = getAlternatives(exercise, EXERCISE_DB);
    setAlternativesModal({ visible: true, exercise, alternatives: alts });
  };

  const handleSetTrainingPlan = (day, workoutId) => {
    // Dispatch action to update training plan
    if (dispatch) {
      dispatch({ type: 'SET_TRAINING_PLAN', payload: { day, workoutId } });
    }
  };

  // Heutiger Workout-Vorschlag
  const todayWorkout = useMemo(() => {
    const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const today = dayNames[new Date().getDay()];
    const plannedId = state.trainingPlan?.[today];
    if (plannedId && plannedId !== 'rest') {
      return WORKOUT_TEMPLATES.find(t => t.id === plannedId);
    }
    return null;
  }, [state.trainingPlan]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.screenTitle}>Planer</Text>
        <TouchableOpacity
          style={styles.planBtn}
          onPress={() => setPlanModalOpen(true)}
        >
          <Feather name="calendar" size={20} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {/* Suche */}
      <View style={styles.searchContainer}>
        <Feather name="search" size={20} color={COLORS.textSec} />
        <TextInput
          style={styles.searchInput}
          placeholder="Übung, Muskel oder Gerät suchen..."
          placeholderTextColor={COLORS.textSec}
          value={searchQuery}
          onChangeText={(text) => {
            setSearchQuery(text);
            if (text) setViewMode('search');
            else if (selectedMuscles.length > 0) setViewMode('body');
          }}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => { setSearchQuery(''); setViewMode('body'); }}>
            <Feather name="x" size={20} color={COLORS.textSec} />
          </TouchableOpacity>
        )}
      </View>

      {/* View Mode Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, viewMode === 'body' && styles.tabActive]}
          onPress={() => { setViewMode('body'); setSearchQuery(''); }}
        >
          <Feather name="user" size={18} color={viewMode === 'body' ? COLORS.bg : COLORS.textSec} />
          <Text style={[styles.tabText, viewMode === 'body' && styles.tabTextActive]}>Körper</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, viewMode === 'templates' && styles.tabActive]}
          onPress={() => { setViewMode('templates'); setSearchQuery(''); }}
        >
          <Feather name="layers" size={18} color={viewMode === 'templates' ? COLORS.bg : COLORS.textSec} />
          <Text style={[styles.tabText, viewMode === 'templates' && styles.tabTextActive]}>Vorlagen</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>

        {/* Heutiger Vorschlag */}
        {todayWorkout && viewMode !== 'search' && (
          <Card style={styles.todayCard}>
            <View style={styles.todayHeader}>
              <MaterialCommunityIcons name="calendar-today" size={20} color={COLORS.secondary} />
              <Text style={styles.todayLabel}>Heute geplant</Text>
            </View>
            <Text style={styles.todayName}>{todayWorkout.name}</Text>
            <Text style={styles.todayDescription}>{todayWorkout.description}</Text>
            <Button
              label="Jetzt starten"
              icon="play"
              onPress={() => handleStartTemplate(
                todayWorkout,
                todayWorkout.exercises.map(id => EXERCISE_DB.find(ex => ex.id === id)).filter(Boolean)
              )}
              style={{ marginTop: 12 }}
            />
          </Card>
        )}

        {/* Suchergebnisse */}
        {viewMode === 'search' && (
          <>
            <Text style={styles.sectionTitle}>Suchergebnisse</Text>
            {filteredExercises.length === 0 ? (
              <Text style={styles.emptyText}>Keine Übungen gefunden.</Text>
            ) : (
              filteredExercises.map(ex => (
                <Card key={ex.id} style={styles.exerciseCard}>
                  <View style={styles.exerciseInfo}>
                    <View style={styles.exerciseHeader}>
                      <Text style={styles.exerciseName}>{ex.name}</Text>
                      <View style={[styles.difficultyBadge, styles[`difficulty${ex.difficulty}`]]}>
                        <Text style={styles.difficultyText}>{ex.difficulty}</Text>
                      </View>
                    </View>
                    <Text style={styles.exerciseDetails}>
                      {ex.muscle} • {ex.type === 'compound' ? 'Verbund' : 'Isolation'} • {ex.equipment}
                    </Text>
                    {state.prs[ex.name] && state.prs[ex.name].maxWeight > 0 && (
                      <View style={styles.prBadge}>
                        <MaterialCommunityIcons name="trophy" size={14} color={COLORS.success} />
                        <Text style={styles.prText}>PR: {state.prs[ex.name].maxWeight}kg</Text>
                      </View>
                    )}
                  </View>
                  <View style={styles.exerciseActions}>
                    <TouchableOpacity
                      style={styles.actionBtn}
                      onPress={() => handleShowAlternatives(ex)}
                    >
                      <MaterialCommunityIcons name="swap-horizontal" size={22} color={COLORS.secondary} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.actionBtn}
                      onPress={() => handleStartExercise(ex)}
                    >
                      <Feather name="plus-circle" size={24} color={COLORS.primary} />
                    </TouchableOpacity>
                  </View>
                </Card>
              ))
            )}
          </>
        )}

        {/* Körper-Ansicht */}
        {viewMode === 'body' && (
          <>
            {/* Quick Start */}
            <Card style={styles.quickStartCard}>
              <Button
                label="Leeres Workout starten"
                icon="plus"
                onPress={() => onStart({ name: 'Freies Training', exercises: [] })}
                variant="secondary"
              />
            </Card>

            {/* Interaktives Body Model */}
            <Card>
              <Text style={styles.cardTitle}>Wähle Muskelgruppen</Text>
              <Text style={styles.cardSubtitle}>Wähle detaillierte Bereiche aus</Text>
              <DetailedMuscleSelector
                selectedMuscles={selectedMuscleMap}
                onSelectionChange={setSelectedMuscleMap}
                muscleIntensity={state.muscleIntensity}
              />
            </Card>

            {/* Übungsvorschläge */}
            <ExerciseSuggestions
              selectedMuscles={selectedMuscles}
              exercises={EXERCISE_DB}
              onStartExercise={handleStartExercise}
              onStartWorkout={handleStartWorkout}
              prs={state.prs}
            />
          </>
        )}

        {/* Vorlagen */}
        {viewMode === 'templates' && (
          <>
            <Text style={styles.sectionTitle}>Workout-Vorlagen</Text>
            {WORKOUT_TEMPLATES.map(template => (
              <WorkoutTemplateCard
                key={template.id}
                template={template}
                exercises={EXERCISE_DB}
                onStart={handleStartTemplate}
              />
            ))}
          </>
        )}

      </ScrollView>

      {/* Modals */}
      <TrainingPlanModal
        visible={planModalOpen}
        onClose={() => setPlanModalOpen(false)}
        trainingPlan={state.trainingPlan || {}}
        templates={WORKOUT_TEMPLATES}
        exercises={EXERCISE_DB}
        onSetPlan={handleSetTrainingPlan}
      />

      <AlternativesModal
        visible={alternativesModal.visible}
        onClose={() => setAlternativesModal({ visible: false, exercise: null, alternatives: [] })}
        exercise={alternativesModal.exercise}
        alternatives={alternativesModal.alternatives}
        onSelect={(alt) => {
          handleStartExercise(alt);
          setAlternativesModal({ visible: false, exercise: null, alternatives: [] });
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, padding: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  screenTitle: { color: COLORS.text, fontSize: 28, fontWeight: 'bold' },
  planBtn: {
    backgroundColor: COLORS.surface,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.surfaceLight,
  },

  // Search
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 50,
    marginBottom: 16,
  },
  searchInput: { flex: 1, color: COLORS.text, fontSize: 15, marginLeft: 10 },

  // Tabs
  tabContainer: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
  },
  tabActive: { backgroundColor: COLORS.primary },
  tabText: { color: COLORS.textSec, fontWeight: '600', fontSize: 14 },
  tabTextActive: { color: COLORS.bg },

  // Cards
  cardTitle: { color: COLORS.text, fontSize: 16, fontWeight: 'bold', marginBottom: 4 },
  cardSubtitle: { color: COLORS.textSec, fontSize: 13, marginBottom: 12 },

  // Quick Start
  quickStartCard: { marginBottom: 8 },

  // Today Card
  todayCard: {
    borderWidth: 1,
    borderColor: COLORS.secondary,
    borderLeftWidth: 4,
    marginBottom: 16,
  },
  todayHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  todayLabel: { color: COLORS.secondary, fontWeight: '600', marginLeft: 8 },
  todayName: { color: COLORS.text, fontSize: 18, fontWeight: 'bold' },
  todayDescription: { color: COLORS.textSec, marginTop: 4 },

  // Section
  sectionTitle: { color: COLORS.text, fontSize: 18, fontWeight: 'bold', marginBottom: 12, marginTop: 10 },

  // Suggestion Header
  suggestionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 12,
  },
  exerciseCount: { color: COLORS.textSec, fontSize: 13 },
  muscleGroupLabel: {
    color: COLORS.secondary,
    fontSize: 14,
    fontWeight: '600',
    marginTop: 12,
    marginBottom: 8,
    textTransform: 'uppercase',
  },

  // Exercise Card
  exerciseCard: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, paddingVertical: 14 },
  exerciseInfo: { flex: 1 },
  exerciseHeader: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  exerciseName: { color: COLORS.text, fontSize: 15, fontWeight: 'bold' },
  exerciseDetails: { color: COLORS.textSec, fontSize: 12, marginTop: 4 },
  exerciseDescription: { color: COLORS.textSec, fontSize: 12, marginTop: 4, fontStyle: 'italic' },
  secondaryMuscles: { color: COLORS.secondary, fontSize: 11, marginTop: 4 },
  exerciseActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  actionBtn: { padding: 4 },
  addExerciseBtn: { padding: 4 },

  // Difficulty Badge
  difficultyBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  difficultyleicht: { backgroundColor: 'rgba(0,255,148,0.15)' },
  difficultymittel: { backgroundColor: 'rgba(255,184,0,0.15)' },
  difficultyschwer: { backgroundColor: 'rgba(255,51,102,0.15)' },
  difficultyText: { fontSize: 10, fontWeight: '600', color: COLORS.text },

  // PR Badge
  prBadge: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  prText: { color: COLORS.success, fontSize: 12, fontWeight: '600', marginLeft: 4 },

  // Template Card
  templateCard: { marginBottom: 12 },
  templateHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  templateName: { color: COLORS.text, fontSize: 17, fontWeight: 'bold' },
  templateDescription: { color: COLORS.textSec, fontSize: 13, marginTop: 2 },
  templateMeta: { alignItems: 'flex-end' },
  templateMetaItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  templateMetaText: { color: COLORS.textSec, fontSize: 12, marginLeft: 4 },
  templateExercises: { marginTop: 12, marginBottom: 12 },
  templateExercise: { color: COLORS.text, fontSize: 13, lineHeight: 22 },
  templateMore: { color: COLORS.textSec, fontSize: 12, marginTop: 4 },
  templateFooter: { borderTopWidth: 1, borderTopColor: COLORS.surfaceLight, paddingTop: 12 },

  // Empty State
  emptyContainer: { alignItems: 'center', paddingVertical: 40 },
  emptyText: { color: COLORS.textSec, textAlign: 'center', marginTop: 16 },
  emptySubtext: { color: COLORS.textSec, fontSize: 12, marginTop: 4 },

  // Modal
  modalContainer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'flex-end' },
  modalContent: {
    backgroundColor: COLORS.surface,
    padding: 24,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { color: COLORS.text, fontSize: 20, fontWeight: 'bold' },

  // Plan Modal
  planDay: { marginBottom: 16 },
  planDayLabel: { color: COLORS.text, fontWeight: '600', marginBottom: 8 },
  planDayContent: { minHeight: 44 },
  planDayWorkout: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceLight,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
  },
  planDayWorkoutName: { color: COLORS.primary, fontWeight: '600' },
  planDayOptions: { flexDirection: 'row', gap: 8 },
  restDayBtn: {
    backgroundColor: COLORS.surfaceLight,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.textSec,
  },
  restDayText: { color: COLORS.textSec, fontSize: 13 },
  planOptionBtn: {
    backgroundColor: COLORS.surfaceLight,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10
  },
  planOptionText: { color: COLORS.text, fontSize: 13 },

  // Alternatives
  alternativeCard: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  alternativeInfo: { flex: 1 },
  alternativeName: { color: COLORS.text, fontSize: 15, fontWeight: '500' },
  alternativeDetails: { color: COLORS.textSec, fontSize: 12, marginTop: 2 },
});

export default PlannerView;
