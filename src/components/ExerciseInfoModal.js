import React, { useEffect, useMemo, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, DESIGN } from '../logic/theme';
import { EQUIPMENT_TYPES } from '../logic/database';
import { SUBMUSCLE_ID_TO_LABEL } from '../logic/muscleMap';
import { EXERCISE_MEDIA_MAP } from '../logic/exerciseMediaMap';
import { getGeneratedExerciseFrameSet } from '../logic/exerciseFrameAssets';
import { getExerciseDisplayMeta, getExerciseTrackingLabel } from '../logic/exerciseLibrary';
import { formatGermanText, formatMuscleLabel } from '../logic/displayLabels';
import { getExerciseGlossaryEntries } from '../logic/glossary';
import Button from './Button';
import ExerciseProgressChart from './ExerciseProgressChart';
import { buildExerciseProgress } from '../logic/exerciseProgress';
import { useReducedMotion } from './motion';

const TYPE_LABELS = {
  compound: 'Verbundübung',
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
const FRAME_LABELS = ['Start', 'Mitte', 'Ende'];
const FRAME_CYCLE_INTERVAL_MS = 1100;

const getTextParts = (text = '') => text
  .replace(/\s+/g, ' ')
  .split(/[.!?]/)
  .map((part) => part.trim())
  .filter(Boolean);

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

const buildGuideSteps = (exercise, labels) => {
  const descriptionParts = getTextParts(formatGermanText(exercise.description));
  const tipParts = getTextParts(formatGermanText(exercise.tips));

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
          ? 'Die Bewegung kontrolliert über die volle Range ausführen.'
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
  const tipParts = getTextParts(formatGermanText(exercise.tips));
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

const getFrameLabel = (index, total) => {
  if (total === 2) return index === 0 ? 'Start' : 'Ende';
  return FRAME_LABELS[index] || `Frame ${index + 1}`;
};

const usePreviewAutoCycle = ({ itemCount, resetToken, visible }) => {
  const reduceMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoCycleEnabled, setAutoCycleEnabled] = useState(() => !reduceMotion);

  useEffect(() => {
    setActiveIndex(0);
  }, [resetToken]);

  useEffect(() => {
    if (reduceMotion) setAutoCycleEnabled(false);
  }, [reduceMotion]);

  useEffect(() => {
    if (!visible || reduceMotion || !autoCycleEnabled || itemCount <= 1) return undefined;
    const timer = setInterval(() => {
      setActiveIndex((current) => (current + 1) % itemCount);
    }, FRAME_CYCLE_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [autoCycleEnabled, itemCount, reduceMotion, visible]);

  return {
    activeIndex,
    isAutoCycling: visible && !reduceMotion && autoCycleEnabled && itemCount > 1,
    reduceMotion,
    setActiveIndex,
    toggleAutoCycle: () => {
      if (!reduceMotion && itemCount > 1) setAutoCycleEnabled((enabled) => !enabled);
    },
  };
};

const AutoCycleControl = ({ isAutoCycling, onToggle, reduceMotion }) => {
  const actionLabel = isAutoCycling ? 'Pausieren' : 'Abspielen';
  const stateLabel = reduceMotion
    ? 'Pausiert, da Bewegung reduzieren aktiv ist'
    : isAutoCycling
      ? 'Automatischer Bildwechsel läuft'
      : 'Automatischer Bildwechsel pausiert';

  return (
    <View style={styles.motionPlaybackRow}>
      <Pressable
        style={({ pressed }) => [
          styles.motionPlaybackButton,
          pressed && !reduceMotion && styles.motionPlaybackButtonPressed,
          reduceMotion && styles.motionPlaybackButtonDisabled,
        ]}
        onPress={onToggle}
        disabled={reduceMotion}
        accessibilityRole="button"
        accessibilityLabel={`Automatischer Bildwechsel: ${stateLabel}. ${actionLabel}`}
        accessibilityHint={reduceMotion ? 'Die Systemeinstellung verhindert automatisches Abspielen' : `Aktivieren, um den Bildwechsel zu ${isAutoCycling ? 'pausieren' : 'starten'}`}
        accessibilityState={{ disabled: reduceMotion, selected: isAutoCycling }}
        aria-pressed={isAutoCycling}
      >
        <Feather name={isAutoCycling ? 'pause' : 'play'} size={18} color={COLORS.primary} />
        <Text style={styles.motionPlaybackButtonText}>{actionLabel}</Text>
      </Pressable>
      <Text
        style={styles.motionPlaybackStatus}
        accessibilityLiveRegion="polite"
        aria-live="polite"
      >
        {stateLabel}
      </Text>
    </View>
  );
};

const ExerciseMotionPreview = ({ imageUrls, visible }) => {
  const {
    activeIndex,
    isAutoCycling,
    reduceMotion,
    setActiveIndex,
    toggleAutoCycle,
  } = usePreviewAutoCycle({
    itemCount: imageUrls.length,
    resetToken: imageUrls,
    visible,
  });

  const activeImage = imageUrls[activeIndex];

  return (
    <View style={styles.motionPreview}>
      <View style={styles.motionImageWrap}>
        <Image
          source={{ uri: activeImage }}
          style={styles.motionImage}
          resizeMode="contain"
        />
        <View style={styles.motionBadge}>
          <Text style={styles.motionBadgeText}>{getFrameLabel(activeIndex, imageUrls.length)}</Text>
        </View>
      </View>
      {imageUrls.length > 1 ? (
        <>
          <AutoCycleControl
            isAutoCycling={isAutoCycling}
            onToggle={toggleAutoCycle}
            reduceMotion={reduceMotion}
          />
          <View style={styles.motionFrameRow}>
            {imageUrls.map((imageUrl, index) => {
              const active = index === activeIndex;
              const frameLabel = getFrameLabel(index, imageUrls.length);
              return (
                <Pressable
                  key={`${imageUrl}-${index}`}
                  style={[styles.motionFrameChip, active && styles.motionFrameChipActive]}
                  onPress={() => setActiveIndex(index)}
                  accessibilityRole="tab"
                  accessibilityLabel={`Bewegungsframe ${frameLabel} anzeigen`}
                  accessibilityState={{ selected: active }}
                  aria-selected={active}
                  hitSlop={{ top: 4, right: 4, bottom: 4, left: 4 }}
                >
                  <Text style={[styles.motionFrameText, active && styles.motionFrameTextActive]}>
                    {frameLabel}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </>
      ) : null}
    </View>
  );
};

const ExerciseFrameStripPreview = ({ frameSet, visible }) => {
  const [containerWidth, setContainerWidth] = useState(0);
  const frameCount = Math.max(1, frameSet.frameCount || 3);
  const labels = frameSet.labels || FRAME_LABELS;
  const frameAspectRatio = frameSet.frameAspectRatio || 0.667;
  const viewportWidth = containerWidth > 0
    ? Math.min(containerWidth - 20, 260)
    : 220;
  const viewportHeight = Math.round(viewportWidth / frameAspectRatio);
  const {
    activeIndex,
    isAutoCycling,
    reduceMotion,
    setActiveIndex,
    toggleAutoCycle,
  } = usePreviewAutoCycle({
    itemCount: frameCount,
    resetToken: frameSet,
    visible,
  });

  return (
    <View
      style={styles.motionPreview}
      onLayout={(event) => setContainerWidth(event.nativeEvent.layout.width)}
    >
      <View style={styles.stripStage}>
        <View style={[styles.stripViewport, { width: viewportWidth, height: viewportHeight }]}>
          <Image
            source={frameSet.source}
            resizeMode="stretch"
            style={[
              styles.stripImage,
              {
                width: viewportWidth * frameCount,
                height: viewportHeight,
                transform: [{ translateX: -activeIndex * viewportWidth }],
              },
            ]}
          />
          <View style={styles.motionBadge}>
            <Text style={styles.motionBadgeText}>{labels[activeIndex] || getFrameLabel(activeIndex, frameCount)}</Text>
          </View>
        </View>
      </View>
      <View style={styles.motionFrameRow}>
        {Array.from({ length: frameCount }).map((_, index) => {
          const active = index === activeIndex;
          const frameLabel = labels[index] || getFrameLabel(index, frameCount);
          return (
            <Pressable
              key={`${frameSet.type}-${index}`}
              style={[styles.motionFrameChip, active && styles.motionFrameChipActive]}
              onPress={() => setActiveIndex(index)}
              accessibilityRole="tab"
              accessibilityLabel={`Bewegungsframe ${frameLabel} anzeigen`}
              accessibilityState={{ selected: active }}
              aria-selected={active}
              hitSlop={{ top: 4, right: 4, bottom: 4, left: 4 }}
            >
              <Text style={[styles.motionFrameText, active && styles.motionFrameTextActive]}>
                {frameLabel}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {frameCount > 1 ? (
        <AutoCycleControl
          isAutoCycling={isAutoCycling}
          onToggle={toggleAutoCycle}
          reduceMotion={reduceMotion}
        />
      ) : null}
    </View>
  );
};

const GlossaryDetailModal = ({ entry, onClose }) => {
  const reduceMotion = useReducedMotion();

  return (
    <Modal visible={!!entry} animationType={reduceMotion ? 'none' : 'fade'} transparent onRequestClose={onClose}>
      <View style={styles.glossaryModalContainer}>
        <View style={styles.glossaryModal} accessibilityViewIsModal>
          <View style={styles.glossaryHeader}>
            <View style={styles.glossaryTitleWrap}>
              <Text style={styles.glossaryEyebrow}>Begriff</Text>
              <Text style={styles.glossaryTitle} accessibilityRole="header">{formatGermanText(entry?.label || '')}</Text>
            </View>
            <Pressable
              style={styles.detailCloseBtn}
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Begriffserklärung schließen"
              accessibilityHint="Schließt die aktuelle Begriffserklärung"
              hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
            >
              <Feather name="x" size={18} color={COLORS.text} />
            </Pressable>
          </View>

          <Text style={styles.glossaryShort}>{formatGermanText(entry?.short || '')}</Text>
          <Text style={styles.glossaryBody}>{formatGermanText(entry?.body || '')}</Text>
          {entry?.example ? (
            <View style={styles.glossaryExample}>
              <Text style={styles.glossaryExampleLabel}>Beispiel</Text>
              <Text style={styles.glossaryExampleText}>{formatGermanText(entry.example)}</Text>
            </View>
          ) : null}

          <Button
            label="Verstanden"
            variant="secondary"
            onPress={onClose}
            style={{ marginTop: 16 }}
            accessibilityLabel="Begriffserklärung verstanden"
            accessibilityHint="Schließt die aktuelle Begriffserklärung"
          />
        </View>
      </View>
    </Modal>
  );
};

const ExerciseInfoModal = ({
  visible,
  exercise,
  onClose,
  primaryActionLabel,
  onPrimaryAction,
  history,
}) => {
  const reduceMotion = useReducedMotion();
  const [selectedGlossaryEntry, setSelectedGlossaryEntry] = useState(null);

  useEffect(() => {
    setSelectedGlossaryEntry(null);
  }, [exercise?.id, visible]);

  const labels = useMemo(() => {
    if (!exercise) return null;

    return {
      muscleLabel: formatMuscleLabel(exercise.muscle),
      subLabel: formatGermanText(SUBMUSCLE_ID_TO_LABEL[exercise.subMuscleId] || exercise.subMuscleId),
      eqLabel: EQUIPMENT_LABELS[exercise.equipment] || exercise.equipment,
      typeLabel: TYPE_LABELS[exercise.type] || exercise.type,
      trackingLabel: getExerciseTrackingLabel(exercise),
    };
  }, [exercise]);

  const progress = useMemo(
    () => (exercise && Array.isArray(history) ? buildExerciseProgress(exercise.name, history) : null),
    [exercise, history]
  );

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

  const generatedFrameSet = useMemo(
    () => (exercise ? getGeneratedExerciseFrameSet(exercise.id) : null),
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
      { id: 'tracking', label: 'Erfassung', value: labels.trackingLabel },
    ];
  }, [exercise, labels]);

  const glossaryTerms = useMemo(
    () => (exercise ? getExerciseGlossaryEntries(exercise) : []),
    [exercise]
  );

  if (!exercise || !labels) return null;

  return (
    <Modal visible={visible} animationType={reduceMotion ? 'none' : 'slide'} transparent onRequestClose={onClose}>
      <View style={styles.modalContainer}>
        <View style={styles.detailModal} accessibilityViewIsModal>
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.detailHeader}>
              <View style={styles.detailHeaderCopy}>
                <Text style={styles.detailTitle} accessibilityRole="header">{displayMeta.title}</Text>
                {displayMeta.secondaryTitle ? (
                  <Text style={styles.detailSubtitle}>{displayMeta.secondaryTitle}</Text>
                ) : null}
              </View>
              <Pressable
                style={styles.detailCloseBtn}
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel="Übungsdetails schließen"
                accessibilityHint="Schließt die Übungsdetails"
                hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
              >
                <Feather name="x" size={18} color={COLORS.text} />
              </Pressable>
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

            {glossaryTerms.length > 0 ? (
              <View style={styles.detailSection}>
                <Text style={styles.detailSectionTitle}>Begriffe</Text>
                <View style={styles.glossaryChipGrid}>
                  {glossaryTerms.map((entry) => (
                    <Pressable
                      key={entry.id}
                      style={styles.glossaryChip}
                      onPress={() => setSelectedGlossaryEntry(entry)}
                      accessibilityRole="button"
                      accessibilityLabel={`${formatGermanText(entry.label)} Begriff erklären`}
                      hitSlop={{ top: 4, right: 4, bottom: 4, left: 4 }}
                    >
                      <Text style={styles.glossaryChipText}>{formatGermanText(entry.label)}</Text>
                      <Feather name="help-circle" size={14} color={COLORS.secondary} />
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : null}

            {exercise.isBodyweight ? (
              <View style={styles.bodyweightBanner}>
                <Feather name="zap" size={16} color={COLORS.secondary} />
                <Text style={styles.bodyweightBannerText}>
                  Körpergewichtsübung. Du kannst sie jederzeit auch ohne zusätzliches Equipment einbauen.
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

            {generatedFrameSet ? (
              <View style={styles.detailSection}>
                <Text style={styles.detailSectionTitle}>Bewegungsablauf</Text>
                <ExerciseFrameStripPreview frameSet={generatedFrameSet} visible={visible} />
              </View>
            ) : null}

            {!generatedFrameSet ? (
              <View style={styles.detailSection}>
                <Text style={styles.detailSectionTitle}>Referenzbilder</Text>
                {mediaImages.length > 0 ? (
                  <>
                    <ExerciseMotionPreview imageUrls={mediaImages} visible={visible} />
                    {mediaImages.length > 1 ? (
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.mediaScrollContent}
                      >
                        {mediaImages.map((imageUrl, index) => (
                          <ExerciseMediaCard key={`${exercise.id}-image-${index}`} imageUrl={imageUrl} />
                        ))}
                      </ScrollView>
                    ) : null}
                  </>
                ) : (
                  <View style={styles.mediaEmptyCard}>
                    <Feather name="image" size={18} color={COLORS.textMuted} />
                    <Text style={styles.mediaEmptyText}>
                      Für diese Übung liegt aktuell noch kein passendes Bild in der Übungsdatenbank vor.
                    </Text>
                  </View>
                )}
              </View>
            ) : null}

            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>Kurz erklärt</Text>
              <Text style={styles.detailText}>
                {formatGermanText(exercise.description || 'Keine Beschreibung verfügbar.')}
              </Text>
            </View>

            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>So führst du sie aus</Text>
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
                <Text style={styles.detailText}>{formatGermanText(exercise.tips)}</Text>
              </View>
            ) : null}

            {progress ? (
              <View style={styles.detailSection} testID="exercise-info-progress">
                <View style={styles.tipHeader}>
                  <Feather name="trending-up" size={16} color={COLORS.primary} />
                  <Text style={styles.detailSectionTitleInline}>Dein Fortschritt</Text>
                </View>
                <ExerciseProgressChart progress={progress} />
              </View>
            ) : null}

            {onPrimaryAction ? (
              <Button
                label={primaryActionLabel || 'Übernehmen'}
                icon="play"
                onPress={onPrimaryAction}
                style={{ marginTop: 8 }}
                accessibilityHint={primaryActionLabel === 'Übung starten' ? 'Startet ein Training mit dieser Übung' : 'Fügt diese Übung zum aktuellen Training hinzu'}
              />
            ) : null}
            <Button
              label="Schließen"
              variant="secondary"
              onPress={onClose}
              style={{ marginTop: 10 }}
              accessibilityLabel="Übungsdetails schließen"
              accessibilityHint="Schließt die Übungsdetails"
            />
          </ScrollView>
        </View>
        <GlossaryDetailModal
          entry={selectedGlossaryEntry}
          onClose={() => setSelectedGlossaryEntry(null)}
        />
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
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0,
  },
  factValue: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
    marginTop: 4,
  },
  glossaryChipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  glossaryChip: {
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#2A3E2A',
    backgroundColor: '#101E10',
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    marginBottom: 8,
  },
  glossaryChipText: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '900',
    marginRight: 7,
  },
  glossaryModalContainer: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'center',
    padding: 22,
  },
  glossaryModal: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 24,
    padding: 22,
  },
  glossaryHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  glossaryTitleWrap: {
    flex: 1,
    marginRight: 12,
  },
  glossaryEyebrow: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0,
    marginBottom: 4,
  },
  glossaryTitle: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '900',
  },
  glossaryShort: {
    color: COLORS.primary,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '900',
    marginBottom: 10,
  },
  glossaryBody: {
    color: COLORS.textSec,
    fontSize: 14,
    lineHeight: 22,
  },
  glossaryExample: {
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 14,
    marginTop: 14,
  },
  glossaryExampleLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0,
    marginBottom: 5,
  },
  glossaryExampleText: {
    color: COLORS.text,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '800',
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
  motionPreview: {
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 10,
    marginBottom: 12,
  },
  motionImageWrap: {
    height: 230,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  motionImage: {
    width: '100%',
    height: '100%',
  },
  stripStage: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  stripViewport: {
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  stripImage: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  motionBadge: {
    position: 'absolute',
    left: 10,
    top: 10,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  motionBadgeText: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  motionPlaybackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  motionPlaybackButton: {
    minWidth: DESIGN.controlHeight,
    minHeight: DESIGN.controlHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primaryMuted,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: DESIGN.buttonRadius,
    paddingHorizontal: 14,
  },
  motionPlaybackButtonPressed: {
    opacity: DESIGN.pressOpacity,
  },
  motionPlaybackButtonDisabled: {
    opacity: DESIGN.disabledOpacity,
  },
  motionPlaybackButtonText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '800',
    marginLeft: 8,
  },
  motionPlaybackStatus: {
    color: COLORS.textMuted,
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
    marginLeft: 10,
  },
  motionFrameRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 10,
  },
  motionFrameChip: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    marginBottom: 4,
  },
  motionFrameChipActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryMuted,
  },
  motionFrameText: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '800',
  },
  motionFrameTextActive: {
    color: COLORS.primary,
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
