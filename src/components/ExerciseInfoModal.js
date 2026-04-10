import React, { useEffect, useMemo, useState } from 'react';
import { Image, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS } from '../logic/theme';
import { EQUIPMENT_TYPES } from '../logic/database';
import { SUBMUSCLE_ID_TO_LABEL } from '../logic/muscleMap';
import { EXERCISE_MEDIA_MAP } from '../logic/exerciseMediaMap';
import { getExerciseDisplayMeta, getExerciseTrackingLabel } from '../logic/exerciseLibrary';
import Button from './Button';

const TYPE_LABELS = {
  compound: 'Verbunduebung',
  isolation: 'Isolation',
};

const EQUIPMENT_LABELS = EQUIPMENT_TYPES.reduce((acc, item) => {
  acc[item.id] = item.label;
  return acc;
}, {});

const EQUIPMENT_ICONS = {
  bodyweight: 'human-handsup',
  dumbbell: 'dumbbell',
  barbell: 'weight-lifter',
  cable: 'source-branch',
  machine: 'cog-outline',
  band: 'sine-wave',
};

const MEDIA_HEIGHT = 220;
const MEDIA_MIN_WIDTH = 168;
const MEDIA_MAX_WIDTH = 360;

const getTextParts = (text = '') => text
  .replace(/\s+/g, ' ')
  .split(/[.!?]/)
  .map((part) => part.trim())
  .filter(Boolean);

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

const buildGuideSteps = (exercise, labels) => {
  const descriptionParts = getTextParts(exercise.description);
  const tipParts = getTextParts(exercise.tips);

  return [
    {
      id: 'setup',
      title: 'Setup',
      icon: 'sliders',
      text: descriptionParts[0] || `${labels.eqLabel} vorbereiten und stabil ausrichten.`,
    },
    {
      id: 'move',
      title: 'Bewegung',
      icon: 'repeat',
      text: descriptionParts[1]
        || tipParts[0]
        || (exercise.type === 'compound'
          ? 'Die Bewegung kontrolliert ueber die volle Range ausfuehren.'
          : 'Den Zielmuskel sauber isolieren und ohne Schwung arbeiten.'),
    },
    {
      id: 'target',
      title: 'Fokus',
      icon: 'target',
      text: tipParts[1]
        || `${labels.subLabel} bewusst ansteuern und die Spannung bis zum Satzende halten.`,
    },
  ];
};

const buildChecklist = (exercise, labels) => {
  const tipParts = getTextParts(exercise.tips);
  const items = tipParts.slice(0, 3);
  if (items.length > 0) return items;

  return [
    `${labels.subLabel} bewusst ansteuern.`,
    exercise.type === 'compound'
      ? 'Rumpf stabil halten und die Bewegung kontrollieren.'
      : 'Ohne Schwung arbeiten und die Endposition kurz halten.',
  ];
};

const ExerciseMediaCard = ({ imageUrl }) => {
  const [cardWidth, setCardWidth] = useState(210);

  useEffect(() => {
    let active = true;

    Image.getSize(
      imageUrl,
      (width, height) => {
        if (!active || !width || !height) return;
        const nextWidth = clamp(Math.round((width / height) * MEDIA_HEIGHT), MEDIA_MIN_WIDTH, MEDIA_MAX_WIDTH);
        setCardWidth(nextWidth);
      },
      () => {
        if (active) setCardWidth(210);
      }
    );

    return () => {
      active = false;
    };
  }, [imageUrl]);

  return (
    <View style={[styles.mediaCard, { width: cardWidth, height: MEDIA_HEIGHT }]}>
      <Image
        source={{ uri: imageUrl }}
        style={styles.mediaImage}
        resizeMode="contain"
      />
    </View>
  );
};

const ExerciseInfoModal = ({
  visible,
  exercise,
  onClose,
  primaryActionLabel,
  onPrimaryAction,
}) => {
  const labels = useMemo(() => {
    if (!exercise) return null;

    return {
      muscleLabel: exercise.muscle,
      subLabel: SUBMUSCLE_ID_TO_LABEL[exercise.subMuscleId] || exercise.subMuscleId,
      eqLabel: EQUIPMENT_LABELS[exercise.equipment] || exercise.equipment,
      typeLabel: TYPE_LABELS[exercise.type] || exercise.type,
      trackingLabel: getExerciseTrackingLabel(exercise),
    };
  }, [exercise]);

  const displayMeta = useMemo(
    () => (exercise ? getExerciseDisplayMeta(exercise) : { title: '', secondaryTitle: '' }),
    [exercise]
  );

  const guideSteps = useMemo(
    () => (exercise && labels ? buildGuideSteps(exercise, labels) : []),
    [exercise, labels]
  );

  const checklist = useMemo(
    () => (exercise && labels ? buildChecklist(exercise, labels) : []),
    [exercise, labels]
  );

  const mediaEntry = useMemo(
    () => (exercise ? EXERCISE_MEDIA_MAP[exercise.id] || null : null),
    [exercise]
  );

  const mediaImages = useMemo(() => {
    if (!exercise) return [];
    const items = [exercise.customImageUrl, ...(mediaEntry?.images || [])].filter(Boolean);
    return Array.from(new Set(items));
  }, [exercise, mediaEntry]);

  const quickFacts = useMemo(() => {
    if (!labels || !exercise) return [];
    return [
      { id: 'target', label: 'Zielbereich', value: labels.subLabel },
      { id: 'type', label: 'Typ', value: labels.typeLabel },
      { id: 'equipment', label: 'Equipment', value: labels.eqLabel },
      { id: 'tracking', label: 'Tracking', value: labels.trackingLabel },
    ];
  }, [exercise, labels]);

  if (!exercise || !labels) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalContainer}>
        <View style={styles.detailModal}>
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.detailHeader}>
              <View style={styles.detailHeaderCopy}>
                <Text style={styles.detailTitle}>{displayMeta.title}</Text>
                {displayMeta.secondaryTitle ? (
                  <Text style={styles.detailSubtitle}>{displayMeta.secondaryTitle}</Text>
                ) : null}
              </View>
              <TouchableOpacity style={styles.detailCloseBtn} onPress={onClose} activeOpacity={0.8}>
                <Feather name="x" size={18} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.heroCard}>
              <View style={styles.heroIconWrap}>
                <MaterialCommunityIcons
                  name={EQUIPMENT_ICONS[exercise.equipment] || 'arm-flex-outline'}
                  size={30}
                  color={COLORS.secondary}
                />
              </View>
              <View style={styles.heroCopy}>
                <Text style={styles.heroLabel}>Auf einen Blick</Text>
                <Text style={styles.heroText}>
                  {labels.subLabel} mit {labels.eqLabel}. {labels.trackingLabel} sauber erfassen und die Spannung kontrolliert halten.
                </Text>
              </View>
            </View>

            <View style={styles.factsGrid}>
              {quickFacts.map((fact) => (
                <View key={fact.id} style={styles.factCard}>
                  <Text style={styles.factLabel}>{fact.label}</Text>
                  <Text style={styles.factValue}>{fact.value}</Text>
                </View>
              ))}
            </View>

            {exercise.isBodyweight ? (
              <View style={styles.bodyweightBanner}>
                <Feather name="zap" size={16} color={COLORS.secondary} />
                <Text style={styles.bodyweightBannerText}>
                  Koerpergewichtsuebung. Du kannst sie jederzeit auch ohne zusaetzliches Equipment einbauen.
                </Text>
              </View>
            ) : null}

            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>Schnellcheck</Text>
              <View style={styles.checklistWrap}>
                {checklist.map((item, index) => (
                  <View key={`${exercise.id}-hint-${index}`} style={styles.checklistItem}>
                    <Feather name="check-circle" size={14} color={COLORS.success} />
                    <Text style={styles.checklistText}>{item}</Text>
                  </View>
                ))}
              </View>
            </View>

            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>Uebungsbilder</Text>
              {mediaImages.length > 0 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.mediaScrollContent}
                >
                  {mediaImages.map((imageUrl, index) => (
                    <ExerciseMediaCard key={`${exercise.id}-image-${index}`} imageUrl={imageUrl} />
                  ))}
                </ScrollView>
              ) : (
                <View style={styles.mediaEmptyCard}>
                  <Feather name="image" size={18} color={COLORS.textMuted} />
                  <Text style={styles.mediaEmptyText}>
                    Fuer diese Uebung liegt aktuell noch kein passendes Bild in der Library vor.
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>Kurz erklaert</Text>
              <Text style={styles.detailText}>
                {exercise.description || 'Keine Beschreibung verfuegbar.'}
              </Text>
            </View>

            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>So fuehrst du sie aus</Text>
              {guideSteps.map((step, index) => (
                <View key={step.id} style={styles.guideStep}>
                  <View style={styles.guideIconWrap}>
                    <Feather name={step.icon} size={16} color={COLORS.primary} />
                  </View>
                  <View style={styles.guideCopy}>
                    <Text style={styles.guideStepTitle}>{index + 1}. {step.title}</Text>
                    <Text style={styles.guideStepText}>{step.text}</Text>
                  </View>
                </View>
              ))}
            </View>

            {exercise.tips ? (
              <View style={styles.detailSection}>
                <View style={styles.tipHeader}>
                  <Feather name="info" size={16} color={COLORS.primary} />
                  <Text style={styles.detailSectionTitleInline}>Mehr Details</Text>
                </View>
                <Text style={styles.detailText}>{exercise.tips}</Text>
              </View>
            ) : null}

            {onPrimaryAction ? (
              <Button
                label={primaryActionLabel || 'Uebernehmen'}
                icon="play"
                onPress={onPrimaryAction}
                style={{ marginTop: 8 }}
              />
            ) : null}
            <Button label="Schliessen" variant="secondary" onPress={onClose} style={{ marginTop: 10 }} />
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
    justifyContent: 'center',
    padding: 20,
  },
  detailModal: {
    backgroundColor: COLORS.surface,
    padding: 22,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    maxHeight: '88%',
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  detailHeaderCopy: {
    flex: 1,
    marginRight: 12,
  },
  detailTitle: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '900',
  },
  detailSubtitle: {
    color: COLORS.textMuted,
    fontSize: 13,
    marginTop: 4,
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
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceRaised,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginBottom: 14,
  },
  heroIconWrap: {
    width: 54,
    height: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#101E10',
    borderWidth: 1,
    borderColor: '#2A3E2A',
    marginRight: 14,
  },
  heroCopy: {
    flex: 1,
  },
  heroLabel: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
  },
  heroText: {
    color: COLORS.textSec,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 4,
  },
  factsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  factCard: {
    width: '48.5%',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
  },
  factLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  factValue: {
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
    marginBottom: 10,
  },
  detailSectionTitleInline: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
    marginLeft: 8,
  },
  detailText: {
    color: COLORS.textSec,
    fontSize: 14,
    lineHeight: 22,
  },
  mediaScrollContent: {
    paddingRight: 8,
  },
  mediaCard: {
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
  },
  mediaImage: {
    width: '100%',
    height: '100%',
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 12,
  },
  mediaEmptyCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 14,
  },
  mediaEmptyText: {
    color: COLORS.textSec,
    fontSize: 12,
    lineHeight: 19,
    marginLeft: 10,
    flex: 1,
  },
  guideStep: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
  },
  guideIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primaryMuted,
    borderWidth: 1,
    borderColor: COLORS.primary,
    marginRight: 12,
  },
  guideCopy: {
    flex: 1,
  },
  guideStepTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 4,
  },
  guideStepText: {
    color: COLORS.textSec,
    fontSize: 13,
    lineHeight: 20,
  },
  tipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  checklistWrap: {
    backgroundColor: COLORS.primaryMuted,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.primary,
    padding: 14,
  },
  checklistItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  checklistText: {
    color: COLORS.primary,
    fontSize: 13,
    lineHeight: 20,
    marginLeft: 10,
    flex: 1,
    fontWeight: '700',
  },
});

export default ExerciseInfoModal;
