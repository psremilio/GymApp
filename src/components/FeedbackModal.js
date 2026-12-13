import React, { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { COLORS, DESIGN } from '../logic/theme';
import Button from './Button';

const FEEDBACK_TYPES = [
  { id: 'idea', label: 'Idee', icon: 'edit-3' },
  { id: 'bug', label: 'Fehler', icon: 'alert-triangle' },
  { id: 'comment', label: 'Kommentar', icon: 'message-square' },
];

const FEEDBACK_AREAS = [
  { id: 'general', label: 'Allgemein' },
  { id: 'home', label: 'Start' },
  { id: 'planner', label: 'Plan' },
  { id: 'cardio', label: 'Cardio' },
  { id: 'nutrition', label: 'Essen' },
  { id: 'stats', label: 'Daten' },
  { id: 'exercise', label: 'Übung' },
  { id: 'ui', label: 'UI' },
];

const FeedbackModal = ({ visible, currentView = 'general', selectedTarget = null, onClose, onSave }) => {
  const defaultArea = useMemo(
    () => FEEDBACK_AREAS.some((area) => area.id === currentView) ? currentView : 'general',
    [currentView]
  );
  const selectedTargetArea = FEEDBACK_AREAS.some((area) => area.id === selectedTarget?.screen)
    ? selectedTarget.screen
    : defaultArea;
  const [draft, setDraft] = useState({
    type: 'idea',
    area: defaultArea,
    title: '',
    comment: '',
  });

  useEffect(() => {
    if (!visible) return;
    setDraft({
      type: selectedTarget ? 'comment' : 'idea',
      area: selectedTargetArea,
      title: '',
      comment: '',
    });
  }, [selectedTarget, selectedTargetArea, visible]);

  const canSave = draft.title.trim().length > 0 || draft.comment.trim().length > 0;

  const saveFeedback = () => {
    if (!canSave) return;
    onSave({
      ...draft,
      title: draft.title.trim(),
      comment: draft.comment.trim(),
      source: selectedTarget ? 'developer-long-press' : 'manual',
      target: selectedTarget,
    });
  };

  const updateDraft = (field, value) => {
    setDraft((current) => ({
      ...current,
      [field]: value,
    }));
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 18 : 0}
      >
        <View style={styles.sheet} accessibilityViewIsModal>
          <View style={styles.header}>
            <View style={styles.headerCopy}>
              <Text style={styles.eyebrow}>Build-Notiz</Text>
              <Text style={styles.title} accessibilityRole="header">Idee festhalten</Text>
            </View>
            <Pressable
              style={styles.closeButton}
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Ideen-Dialog schließen"
              hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
            >
              <Feather name="x" size={18} color={COLORS.text} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            {selectedTarget ? (
              <View style={styles.targetBox}>
                <View style={styles.targetIcon}>
                  <Feather name="crosshair" size={14} color={COLORS.secondary} />
                </View>
                <View style={styles.targetCopy}>
                  <Text style={styles.targetEyebrow}>Ausgewaehltes Element</Text>
                  <Text style={styles.targetTitle} numberOfLines={1}>{selectedTarget.label}</Text>
                  <Text style={styles.targetMeta} numberOfLines={1}>
                    {selectedTarget.kind || 'Element'} · {selectedTarget.screen || defaultArea}
                  </Text>
                </View>
              </View>
            ) : null}

            <Text style={styles.sectionTitle}>Art</Text>
            <View style={styles.typeRow}>
              {FEEDBACK_TYPES.map((type) => {
                const active = draft.type === type.id;
                return (
                  <Pressable
                    key={type.id}
                    style={[styles.typeChip, active && styles.typeChipActive]}
                    onPress={() => updateDraft('type', type.id)}
                    accessibilityRole="radio"
                    accessibilityLabel={`${type.label} auswählen`}
                    accessibilityState={{ checked: active }}
                  >
                    <Feather name={type.icon} size={15} color={active ? COLORS.bg : COLORS.textSec} />
                    <Text style={[styles.typeChipText, active && styles.typeChipTextActive]}>
                      {type.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.sectionTitle}>Bereich</Text>
            <View style={styles.areaGrid}>
              {FEEDBACK_AREAS.map((area) => {
                const active = draft.area === area.id;
                return (
                  <Pressable
                    key={area.id}
                    style={[styles.areaChip, active && styles.areaChipActive]}
                    onPress={() => updateDraft('area', area.id)}
                    accessibilityRole="radio"
                    accessibilityLabel={`Bereich ${area.label} auswählen`}
                    accessibilityState={{ checked: active }}
                  >
                    <Text style={[styles.areaChipText, active && styles.areaChipTextActive]}>
                      {area.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Kurzfassung</Text>
              <TextInput
                style={styles.input}
                placeholder="Was ist dir aufgefallen?"
                placeholderTextColor={COLORS.textMuted}
                value={draft.title}
                onChangeText={(value) => updateDraft('title', value)}
                accessibilityLabel="Ideen-Kurzfassung"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Kommentar</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder={selectedTarget ? 'Was ist an diesem Element falsch, unklar oder verbesserbar?' : 'Kontext, gewuenschtes Verhalten oder spaetere Auswertung notieren.'}
                placeholderTextColor={COLORS.textMuted}
                value={draft.comment}
                onChangeText={(value) => updateDraft('comment', value)}
                multiline
                textAlignVertical="top"
                accessibilityLabel="Ideen-Kommentar"
              />
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <Button
              label="Speichern"
              icon="check"
              onPress={saveFeedback}
              disabled={!canSave}
              accessibilityHint={canSave ? 'Speichert die Notiz lokal und gibt sie in der Datensicherung mit' : 'Gib zuerst eine Kurzfassung oder einen Kommentar ein'}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'flex-end',
    padding: 16,
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 24,
    maxHeight: '94%',
    padding: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  headerCopy: {
    flex: 1,
    marginRight: 12,
  },
  eyebrow: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  title: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '900',
  },
  closeButton: {
    width: 38,
    height: 38,
    borderRadius: DESIGN.buttonRadius,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  content: {
    paddingBottom: 18,
  },
  targetBox: {
    minHeight: 66,
    borderRadius: DESIGN.cardRadius,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surfaceAlt,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  targetIcon: {
    width: 34,
    height: 34,
    borderRadius: 13,
    backgroundColor: COLORS.secondaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  targetCopy: {
    flex: 1,
  },
  targetEyebrow: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    marginBottom: 3,
  },
  targetTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
    marginBottom: 3,
  },
  targetMeta: {
    color: COLORS.textSec,
    fontSize: 11,
    fontWeight: '800',
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
    marginTop: 10,
    marginBottom: 9,
  },
  typeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  typeChip: {
    flex: 1,
    minHeight: 42,
    borderRadius: DESIGN.buttonRadius,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  typeChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  typeChipText: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '900',
    marginLeft: 6,
  },
  typeChipTextActive: {
    color: COLORS.bg,
  },
  areaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  areaChip: {
    minHeight: 36,
    borderRadius: DESIGN.badgeRadius,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 11,
  },
  areaChipActive: {
    borderColor: COLORS.secondary,
    backgroundColor: COLORS.secondaryMuted,
  },
  areaChipText: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '900',
  },
  areaChipTextActive: {
    color: COLORS.secondary,
  },
  inputGroup: {
    marginTop: 14,
  },
  inputLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  input: {
    minHeight: 48,
    color: COLORS.text,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: DESIGN.buttonRadius,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14,
    fontWeight: '800',
  },
  textArea: {
    minHeight: 116,
    maxHeight: 180,
    lineHeight: 20,
  },
  footer: {
    paddingTop: 12,
  },
});

export default FeedbackModal;
