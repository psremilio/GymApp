import React, { useState, useEffect } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View, TouchableOpacity, TextInput, Modal } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { COLORS } from '../logic/theme';
import { EXERCISE_DB } from '../logic/database';
import { getAllExercises } from '../logic/reducer';

import { getLastLog } from '../logic/helpers';
import { calculateMuscleHeatmap, normalizeHeatmap } from '../logic/muscleData';
import Button from '../components/Button';
import VisualHeatmapBody from '../components/VisualHeatmapBody';
import ExerciseSelectorModal from '../components/ExerciseSelectorModal';

const ActiveSession = ({ workout, dispatch, history, state }) => {
  const [elapsed, setElapsed] = useState(0);
  const [modalVisible, setModalVisible] = useState(false);
  const [heatmapVisible, setHeatmapVisible] = useState(false);
  const [showBack, setShowBack] = useState(false);

  const [logs, setLogs] = useState(() => {
    const initialLogs = {};
    workout.exercises.forEach(ex => {
      initialLogs[ex.name] = [getLastLog(ex.name, history)];
    });
    return initialLogs;
  });

  useEffect(() => { const t = setInterval(() => setElapsed(e => e + 1), 1000); return () => clearInterval(t); }, []);

  const updateLog = (exName, index, field, value) => {
    const currentSets = logs[exName] || [{ weight: '', reps: '' }];
    const newSets = [...currentSets];
    if (!newSets[index]) newSets[index] = { weight: '', reps: '' };
    newSets[index] = { ...newSets[index], [field]: value };
    setLogs({ ...logs, [exName]: newSets });
  };

  const addSet = (exName) => {
    const currentSets = logs[exName] || [];
    const lastSet = currentSets.length > 0 ? currentSets[currentSets.length - 1] : getLastLog(exName, history);
    setLogs({ ...logs, [exName]: [...currentSets, { ...lastSet }] });
  };

  const getLiveHeatmapData = () => {
    const formattedLogs = {};
    Object.keys(logs).forEach(exName => {
      formattedLogs[exName] = logs[exName].map(set => ({
        weight: parseFloat(set.weight) || 0,
        reps: parseFloat(set.reps) || 0
      }));
    });
    const rawHeatmap = calculateMuscleHeatmap(formattedLogs);
    return normalizeHeatmap(rawHeatmap);
  };

  const handleAddCustomExercise = (newEx) => {
    dispatch({ type: 'ADD_CUSTOM_EXERCISE', payload: newEx });
    dispatch({ type: 'ADD_EXERCISE', payload: newEx });
    setModalVisible(false);
  };

  const exercises = state ? getAllExercises(state) : EXERCISE_DB;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.sessionHeader}>
        <TouchableOpacity onPress={() => dispatch({ type: 'CANCEL_WORKOUT' })}><Feather name="x" size={24} color={COLORS.textSec} /></TouchableOpacity>
        <Text style={styles.timer}>{Math.floor(elapsed / 60)}:{elapsed % 60 < 10 ? '0' : ''}{elapsed % 60}</Text>
        <TouchableOpacity onPress={() => dispatch({ type: 'FINISH_WORKOUT', payload: { logs, duration: elapsed } })}><Text style={{ color: COLORS.primary }}>Fertig</Text></TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 100 }}>
        <Text style={styles.sessionTitle}>{workout.name}</Text>
        {workout.exercises.map((ex) => (
          <View key={ex.id || ex.name} style={styles.sessionExercise}>
            <Text style={styles.cardTitle}>{ex.name}</Text>

            <View style={{ flexDirection: 'row', marginBottom: 8, paddingHorizontal: 4 }}>
              <Text style={{ color: COLORS.textSec, flex: 0.5, fontSize: 12 }}>#</Text>
              <Text style={{ color: COLORS.textSec, flex: 1, fontSize: 12, textAlign: 'center' }}>KG</Text>
              <Text style={{ color: COLORS.textSec, flex: 1, fontSize: 12, textAlign: 'center' }}>Reps</Text>
            </View>

            {(logs[ex.name] || [{ weight: '', reps: '' }]).map((set, i) => (
              <View key={i} style={styles.setRow}>
                <Text style={{ color: COLORS.textSec, width: 20, flex: 0.5 }}>{i + 1}</Text>
                <TextInput
                  style={styles.inputTable}
                  placeholder="kg"
                  placeholderTextColor="#555"
                  keyboardType="numeric"
                  value={set.weight}
                  onChangeText={(t) => updateLog(ex.name, i, 'weight', t)}
                />
                <TextInput
                  style={styles.inputTable}
                  placeholder="reps"
                  placeholderTextColor="#555"
                  keyboardType="numeric"
                  value={set.reps}
                  onChangeText={(t) => updateLog(ex.name, i, 'reps', t)}
                />
              </View>
            ))}
            <TouchableOpacity onPress={() => addSet(ex.name)} style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center' }}>
              <Feather name="plus-circle" size={16} color={COLORS.secondary} />
              <Text style={{ color: COLORS.secondary, fontSize: 12, marginLeft: 6 }}>Satz hinzufügen</Text>
            </TouchableOpacity>
          </View>
        ))}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 20 }}>
          <Button
            label="Übung +"
            icon="plus"
            variant="secondary"
            onPress={() => setModalVisible(true)}
            style={{ flex: 1 }}
          />
          <Button
            label="Heatmap"
            icon="activity"
            variant="secondary"
            onPress={() => setHeatmapVisible(true)}
            style={{ flex: 1 }}
          />
        </View>
      </ScrollView>

      {/* Heatmap Modal */}
      <Modal visible={heatmapVisible} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <Text style={styles.modalTitle}>Aktive Muskeln</Text>
              <TouchableOpacity onPress={() => setHeatmapVisible(false)}>
                <Feather name="x" size={24} color={COLORS.textSec} />
              </TouchableOpacity>
            </View>

            <View style={styles.toggleContainer}>
              <TouchableOpacity onPress={() => setShowBack(false)} style={[styles.toggleBtn, !showBack && styles.toggleBtnActive]}>
                <Text style={[styles.toggleText, !showBack && styles.toggleTextActive]}>Vorne</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setShowBack(true)} style={[styles.toggleBtn, showBack && styles.toggleBtnActive]}>
                <Text style={[styles.toggleText, showBack && styles.toggleTextActive]}>Hinten</Text>
              </TouchableOpacity>
            </View>

            <VisualHeatmapBody intensityData={getLiveHeatmapData()} showBack={showBack} />
          </View>
        </View>
      </Modal>

      {/* Selector Modal */}
      <ExerciseSelectorModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        exercises={exercises}
        onSelect={(ex) => {
          dispatch({ type: 'ADD_EXERCISE', payload: ex });
          setModalVisible(false);
        }}
        onAddCustom={handleAddCustomExercise}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  sessionHeader: { padding: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: COLORS.surfaceLight },
  sessionTitle: { color: COLORS.text, fontSize: 18, fontWeight: 'bold' },
  timer: { color: COLORS.secondary, fontSize: 24, fontVariant: ['tabular-nums'], fontWeight: 'bold' },
  sessionExercise: { backgroundColor: COLORS.surface, padding: 16, borderRadius: 16, marginBottom: 16 },
  cardTitle: { color: COLORS.text, fontSize: 16, fontWeight: 'bold', marginBottom: 12 },
  setRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  inputTable: {
    backgroundColor: COLORS.bg,
    color: COLORS.text,
    flex: 1,
    height: 40,
    borderRadius: 8,
    textAlign: 'center',
    marginRight: 8,
    borderWidth: 1,
    borderColor: COLORS.surfaceLight
  },
  modalContainer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: COLORS.surface, padding: 24, borderRadius: 24, borderWidth: 1, borderColor: COLORS.surfaceLight, maxHeight: '90%' },
  modalTitle: { color: COLORS.text, fontSize: 20, fontWeight: 'bold', textAlign: 'center' },
  toggleContainer: { flexDirection: 'row', justifyContent: 'center', marginVertical: 16, backgroundColor: COLORS.surfaceLight, borderRadius: 10, padding: 4, alignSelf: 'center' },
  toggleBtn: { paddingVertical: 8, paddingHorizontal: 24, borderRadius: 8 },
  toggleBtnActive: { backgroundColor: COLORS.primary },
  toggleText: { color: COLORS.textSec, fontWeight: '600' },
  toggleTextActive: { color: COLORS.bg },
});

export default ActiveSession;
