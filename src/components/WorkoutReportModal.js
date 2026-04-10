import React from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { COLORS } from '../logic/theme';
import BodyModel from './BodyModel';
import Card from './Card';
import Button from './Button';

const HEAT_SCALE = [
  { label: '100%', note: 'staerkste Zone', color: '#FF5A36' },
  { label: '75%', note: 'sehr hoch', color: '#D93A24' },
  { label: '50%', note: 'moderat', color: '#9E1F14' },
  { label: '25%', note: 'leicht', color: '#5B1512' },
  { label: '0%', note: 'kaum Last', color: '#171717' },
];

const formatDuration = (seconds = 0) => {
  const mins = Math.max(0, Math.round(seconds / 60));
  if (mins < 60) return `${mins} min`;
  const hours = Math.floor(mins / 60);
  const rest = mins % 60;
  return rest > 0 ? `${hours}h ${rest}m` : `${hours}h`;
};

const WorkoutReportModal = ({ visible, report, onClose }) => {
  if (!report) return null;

  const topTargets = report.topTargets.slice(0, 8);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalContainer}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.headerContent}>
              <Text style={styles.eyebrow}>Workout report</Text>
              <Text style={styles.title}>{report.workoutName}</Text>
              <Text style={styles.subtitle}>
                Gewichtete Heatmap nach deinen geloggten Saetzen. Dauer: {formatDuration(report.duration)}
              </Text>
            </View>
            <TouchableOpacity style={styles.closeButton} onPress={onClose} activeOpacity={0.85}>
              <Feather name="x" size={18} color={COLORS.text} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.content}>
            <Card style={styles.heroCard}>
              <View style={styles.kpiRow}>
                <View style={styles.kpiCard}>
                  <Text style={styles.kpiLabel}>Load</Text>
                  <Text style={styles.kpiValue}>{report.totalLoad}</Text>
                </View>
                <View style={styles.kpiCard}>
                  <Text style={styles.kpiLabel}>Targets</Text>
                  <Text style={[styles.kpiValue, { color: COLORS.secondary }]}>{report.topTargets.length}</Text>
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
                100% bedeutet die staerkste Zone dieses Workouts. Die Verteilung basiert auf Satzanzahl, reps und einem leichten Gewichtsfaktor pro Uebung.
              </Text>
            </Card>

            <View style={styles.sectionRow}>
              <Text style={styles.sectionTitle}>Top Zielmuskeln</Text>
            </View>
            <Card style={styles.listCard}>
              {topTargets.length === 0 ? (
                <Text style={styles.emptyText}>Noch keine Daten fuer diese Session.</Text>
              ) : (
                topTargets.map((target, index) => (
                  <View key={target.subMuscleId} style={[styles.targetRow, index === topTargets.length - 1 && styles.targetRowLast]}>
                    <View style={styles.targetLeft}>
                      <View style={[styles.targetDot, { opacity: Math.max(0.25, target.intensity) }]} />
                      <View>
                        <Text style={styles.targetLabel}>{target.label}</Text>
                        <Text style={styles.targetMeta}>{target.muscle}</Text>
                      </View>
                    </View>
                    <View style={styles.targetRight}>
                      <Text style={styles.targetValue}>{Math.round(target.intensity * 100)}% Heat</Text>
                      <Text style={styles.targetShare}>{Math.round(target.shareOfWorkout * 100)}% Anteil</Text>
                    </View>
                  </View>
                ))
              )}
            </Card>

            <View style={styles.sectionRow}>
              <Text style={styles.sectionTitle}>Uebungsbeitrag</Text>
            </View>
            {report.exerciseReports.map((exercise) => (
              <Card key={exercise.id} style={styles.exerciseCard}>
                <View style={styles.exerciseHeader}>
                  <View style={styles.exerciseTitleWrap}>
                    <Text style={styles.exerciseTitle}>{exercise.name}</Text>
                    <Text style={styles.exerciseLoad}>{exercise.totalLoad} Load - {exercise.validSets} gueltige Saetze</Text>
                  </View>
                </View>
                <View style={styles.exerciseChips}>
                  {exercise.topTargets.slice(0, 4).map((target) => (
                    <View key={`${exercise.id}-${target.subMuscleId}`} style={styles.exerciseChip}>
                      <Text style={styles.exerciseChipText}>
                        {target.label} {Math.round(target.share * 100)}%
                      </Text>
                    </View>
                  ))}
                </View>
              </Card>
            ))}

            <Button label="Report schliessen" onPress={onClose} style={{ marginTop: 8 }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '92%',
    backgroundColor: COLORS.bg,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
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
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  title: {
    color: COLORS.text,
    fontSize: 26,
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
  content: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  heroCard: {
    backgroundColor: COLORS.surfaceRaised,
  },
  kpiRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 14,
    marginRight: 8,
  },
  kpiLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  kpiValue: {
    color: COLORS.primary,
    fontSize: 26,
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
  listCard: {
    backgroundColor: COLORS.surfaceRaised,
  },
  targetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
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
    backgroundColor: '#FF4D3A',
    marginRight: 12,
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
    fontSize: 15,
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
