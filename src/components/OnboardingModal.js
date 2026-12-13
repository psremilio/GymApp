import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  findNodeHandle,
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
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, DESIGN } from '../logic/theme';
import { EQUIPMENT_TYPES } from '../logic/database';
import {
  ACTIVITY_OPTIONS,
  APP_FEATURE_OPTIONS,
  FITNESS_GOAL_OPTIONS,
  TRAINING_EXPERIENCE_OPTIONS,
  TRAINING_FREQUENCY_OPTIONS,
  calculatePersonalGoals,
  getTrainingExperienceOption,
  getTrainingFrequencyOption,
  normalizeUserPreferences,
} from '../logic/userProfile';
import { formatGermanText } from '../logic/displayLabels';
import Button from './Button';

const FIELD_LIMITS = {
  weight: { min: 35, max: 220 },
  height: { min: 120, max: 230 },
  age: { min: 12, max: 90 },
};

const ONBOARDING_STAGES = [
  {
    id: 'essentials',
    eyebrow: 'Grundlagen',
    title: 'Profil & Ziel',
    description: 'Lege Ziel und Körperdaten fest. Alle Werte lassen sich später in den Einstellungen ändern.',
  },
  {
    id: 'training',
    eyebrow: 'Training',
    title: 'Dein Trainingssetup',
    description: 'Rhythmus, Erfahrung und verfügbares Equipment machen Vorschläge passender.',
  },
  {
    id: 'preferences',
    eyebrow: 'Optional',
    title: 'App-Bereiche & Tagesziele',
    description: 'Übernimm die aktuellen Bereiche oder passe sie an. Danach kannst du direkt speichern.',
  },
];

const LAST_STAGE_INDEX = ONBOARDING_STAGES.length - 1;

const clampField = (key, value) => {
  const limits = FIELD_LIMITS[key];
  if (!limits) return value;
  const parsed = Number.parseFloat(String(value || '').replace(',', '.'));
  if (!Number.isFinite(parsed)) return '';
  return String(Math.max(limits.min, Math.min(limits.max, parsed)));
};

const formatOnboardingGramValue = (value = 0) => `${Number(value) || 0} g`;

const OnboardingModal = ({ visible, user, onClose, onSave }) => {
  const [draft, setDraft] = useState(() => normalizeUserPreferences(user));
  const [stageIndex, setStageIndex] = useState(0);
  const scrollRef = useRef(null);
  const stageHeadingRef = useRef(null);
  const weightInputRef = useRef(null);
  const heightInputRef = useRef(null);
  const ageInputRef = useRef(null);

  useEffect(() => {
    if (!visible) return;
    setDraft(normalizeUserPreferences(user));
    setStageIndex(0);
  }, [user, visible]);

  const goals = useMemo(() => calculatePersonalGoals(draft), [draft]);
  const trainingFrequency = useMemo(
    () => getTrainingFrequencyOption(draft.trainingDaysPerWeek),
    [draft.trainingDaysPerWeek]
  );
  const trainingExperience = useMemo(
    () => getTrainingExperienceOption(draft.trainingExperience),
    [draft.trainingExperience]
  );
  const selectedEquipment = Array.isArray(draft.equipment) ? draft.equipment : [];
  const enabledFeatures = draft.enabledFeatures || {};
  const currentStage = ONBOARDING_STAGES[stageIndex];
  const isLastStage = stageIndex === LAST_STAGE_INDEX;

  const focusStageHeading = () => {
    const heading = stageHeadingRef.current;
    if (!heading) return;

    if (Platform.OS === 'web') {
      heading.focus?.();
      return;
    }

    const nodeHandle = findNodeHandle(heading);
    if (nodeHandle) AccessibilityInfo.setAccessibilityFocus?.(nodeHandle);
  };

  useEffect(() => {
    if (!visible) return undefined;
    const timer = setTimeout(() => {
      scrollRef.current?.scrollTo?.({ y: 0, animated: false });
      focusStageHeading();
    }, 80);
    return () => clearTimeout(timer);
  }, [stageIndex, visible]);

  const updateField = (field, value) => {
    setDraft((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const toggleEquipment = (equipmentId) => {
    setDraft((current) => {
      const currentEquipment = Array.isArray(current.equipment) ? current.equipment : [];
      const nextEquipment = currentEquipment.includes(equipmentId)
        ? currentEquipment.filter((id) => id !== equipmentId)
        : [...currentEquipment, equipmentId];
      return {
        ...current,
        equipment: nextEquipment,
      };
    });
  };

  const toggleFeature = (featureId) => {
    setDraft((current) => ({
      ...current,
      enabledFeatures: {
        ...(current.enabledFeatures || {}),
        [featureId]: !current.enabledFeatures?.[featureId],
      },
    }));
  };

  const saveProfile = () => {
    onSave(normalizeUserPreferences({
      ...draft,
      weight: clampField('weight', draft.weight),
      height: clampField('height', draft.height),
      age: clampField('age', draft.age),
      onboardingCompleted: true,
      goals,
    }));
  };

  const goToPreviousStage = () => {
    setStageIndex((current) => Math.max(0, current - 1));
  };

  const goToNextStage = () => {
    setStageIndex((current) => Math.min(LAST_STAGE_INDEX, current + 1));
  };

  const renderEssentialStage = () => (
    <>
      <View style={styles.introPanel}>
        <View style={styles.iconShell}>
          <Feather name="target" size={22} color={COLORS.primary} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.cardTitle}>{formatGermanText('Das fließt direkt in die App ein')}</Text>
          <Text style={styles.cardText}>
            {formatGermanText('Ernährung nutzt deine Makroziele. Der Planer berücksichtigt Equipment und Trainingsrhythmus direkt.')}
          </Text>
        </View>
      </View>

      <Text style={styles.sectionTitle} accessibilityRole="header">Trainingsziel</Text>
      <View style={styles.optionGrid} accessibilityRole="radiogroup">
        {FITNESS_GOAL_OPTIONS.map((goal) => {
          const active = draft.fitnessGoal === goal.id;
          const goalLabel = formatGermanText(goal.label);
          return (
            <Pressable
              key={goal.id}
              style={[styles.goalCard, active && styles.goalCardActive]}
              onPress={() => updateField('fitnessGoal', goal.id)}
              accessibilityRole="radio"
              accessibilityLabel={`Trainingsziel ${goalLabel} auswählen`}
              accessibilityState={{ checked: active }}
              aria-checked={active}
            >
              <Text style={[styles.goalLabel, active && styles.activeText]}>{goalLabel}</Text>
              <Text style={styles.goalDescription}>{formatGermanText(goal.description)}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.sectionTitle} accessibilityRole="header">Körperdaten</Text>
      <View style={styles.inputGrid}>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Name</Text>
          <TextInput
            style={styles.input}
            placeholder="Dein Name"
            placeholderTextColor={COLORS.textMuted}
            accessibilityLabel="Profilname"
            accessibilityHint="Wird für Begrüßung und gespeicherte Profilansicht genutzt"
            value={String(draft.name || '')}
            onChangeText={(value) => updateField('name', value)}
            returnKeyType="next"
            onSubmitEditing={() => weightInputRef.current?.focus?.()}
          />
        </View>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Gewicht</Text>
          <TextInput
            ref={weightInputRef}
            style={styles.input}
            placeholder="Gewicht in kg"
            placeholderTextColor={COLORS.textMuted}
            accessibilityLabel="Gewicht in Kilogramm"
            accessibilityHint="Wird zwischen 35 und 220 Kilogramm begrenzt und für Kalorienziele genutzt"
            keyboardType="numeric"
            value={String(draft.weight ?? '')}
            onChangeText={(value) => updateField('weight', value)}
            onEndEditing={() => updateField('weight', clampField('weight', draft.weight))}
            returnKeyType="next"
            onSubmitEditing={() => heightInputRef.current?.focus?.()}
          />
        </View>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Größe</Text>
          <TextInput
            ref={heightInputRef}
            style={styles.input}
            placeholder="Größe in cm"
            placeholderTextColor={COLORS.textMuted}
            accessibilityLabel="Größe in Zentimetern"
            accessibilityHint="Wird zwischen 120 und 230 Zentimetern begrenzt und für Kalorienziele genutzt"
            keyboardType="numeric"
            value={String(draft.height ?? '')}
            onChangeText={(value) => updateField('height', value)}
            onEndEditing={() => updateField('height', clampField('height', draft.height))}
            returnKeyType="next"
            onSubmitEditing={() => ageInputRef.current?.focus?.()}
          />
        </View>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Alter</Text>
          <TextInput
            ref={ageInputRef}
            style={styles.input}
            placeholder="Alter in Jahren"
            placeholderTextColor={COLORS.textMuted}
            accessibilityLabel="Alter"
            accessibilityHint="Wird zwischen 12 und 90 Jahren begrenzt und für Kalorienziele genutzt"
            keyboardType="numeric"
            value={String(draft.age ?? '')}
            onChangeText={(value) => updateField('age', value)}
            onEndEditing={() => updateField('age', clampField('age', draft.age))}
            returnKeyType="done"
            onSubmitEditing={() => ageInputRef.current?.blur?.()}
          />
        </View>
      </View>

      <Text style={styles.sectionTitle} accessibilityRole="header">Geschlecht</Text>
      <View style={styles.segmentRow} accessibilityRole="radiogroup">
        <Pressable
          style={[styles.segment, draft.gender === 'male' && styles.segmentActive]}
          onPress={() => updateField('gender', 'male')}
          accessibilityRole="radio"
          accessibilityLabel="Geschlecht Männlich auswählen"
          accessibilityState={{ checked: draft.gender === 'male' }}
          aria-checked={draft.gender === 'male'}
        >
          <Text style={[styles.segmentText, draft.gender === 'male' && styles.activeText]}>{formatGermanText('Männlich')}</Text>
        </Pressable>
        <Pressable
          style={[styles.segment, draft.gender === 'female' && styles.segmentActive]}
          onPress={() => updateField('gender', 'female')}
          accessibilityRole="radio"
          accessibilityLabel="Geschlecht Weiblich auswählen"
          accessibilityState={{ checked: draft.gender === 'female' }}
          aria-checked={draft.gender === 'female'}
        >
          <Text style={[styles.segmentText, draft.gender === 'female' && styles.activeText]}>Weiblich</Text>
        </Pressable>
      </View>

      <Text style={styles.sectionTitle} accessibilityRole="header">{formatGermanText('Aktivität')}</Text>
      <View style={styles.activityList} accessibilityRole="radiogroup">
        {ACTIVITY_OPTIONS.map((activity) => {
          const active = draft.activityLevel === activity.id;
          const activityLabel = formatGermanText(activity.label);
          return (
            <Pressable
              key={activity.id}
              style={[styles.activityRow, active && styles.activityRowActive]}
              onPress={() => updateField('activityLevel', activity.id)}
              accessibilityRole="radio"
              accessibilityLabel={`Aktivität ${activityLabel} auswählen`}
              accessibilityState={{ checked: active }}
              aria-checked={active}
            >
              <View style={styles.optionCopy}>
                <Text style={[styles.activityTitle, active && styles.activeText]}>{activityLabel}</Text>
                <Text style={styles.activityDescription}>{formatGermanText(activity.description)}</Text>
              </View>
              {active && <Feather name="check" size={18} color={COLORS.primary} />}
            </Pressable>
          );
        })}
      </View>
    </>
  );

  const renderTrainingStage = () => (
    <>
      <Text style={styles.sectionTitleFirst} accessibilityRole="header">Trainingshäufigkeit</Text>
      <View style={styles.frequencyGrid} accessibilityRole="radiogroup">
        {TRAINING_FREQUENCY_OPTIONS.map((option) => {
          const active = Number(draft.trainingDaysPerWeek) === option.id;
          const frequencyLabel = formatGermanText(option.label);
          return (
            <Pressable
              key={option.id}
              style={[styles.frequencyChip, active && styles.frequencyChipActive]}
              onPress={() => updateField('trainingDaysPerWeek', option.id)}
              accessibilityRole="radio"
              accessibilityLabel={`Trainingshäufigkeit ${frequencyLabel} auswählen`}
              accessibilityState={{ checked: active }}
              aria-checked={active}
            >
              <Text style={[styles.frequencyLabel, active && styles.frequencyLabelActive]}>{frequencyLabel}</Text>
              <Text style={styles.frequencyDescription}>{formatGermanText(option.description)}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.sectionTitle} accessibilityRole="header">Trainingserfahrung</Text>
      <View style={styles.experienceGrid} accessibilityRole="radiogroup">
        {TRAINING_EXPERIENCE_OPTIONS.map((option) => {
          const active = draft.trainingExperience === option.id;
          const experienceLabel = formatGermanText(option.label);
          return (
            <Pressable
              key={option.id}
              style={[styles.experienceCard, active && styles.experienceCardActive]}
              onPress={() => updateField('trainingExperience', option.id)}
              accessibilityRole="radio"
              accessibilityLabel={`Trainingserfahrung ${experienceLabel} auswählen`}
              accessibilityState={{ checked: active }}
              aria-checked={active}
            >
              <Text style={[styles.experienceLabel, active && styles.activeText]}>{experienceLabel}</Text>
              <Text style={styles.experienceDescription}>{formatGermanText(option.description)}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.sectionTitle} accessibilityRole="header">Equipment</Text>
      <Text style={styles.sectionDescription}>Wähle alles aus, das dir normalerweise zur Verfügung steht. Eine leere Auswahl bleibt möglich.</Text>
      <View style={styles.equipmentGrid}>
        {EQUIPMENT_TYPES.map((equipment) => {
          const active = selectedEquipment.includes(equipment.id);
          const equipmentLabel = formatGermanText(equipment.label);
          return (
            <Pressable
              key={equipment.id}
              style={[styles.equipmentChip, active && styles.equipmentChipActive]}
              onPress={() => toggleEquipment(equipment.id)}
              accessibilityRole="checkbox"
              accessibilityLabel={`Equipment ${equipmentLabel} ${active ? 'entfernen' : 'auswählen'}`}
              accessibilityState={{ checked: active }}
              aria-checked={active}
            >
              <MaterialCommunityIcons
                name={equipment.icon}
                size={17}
                color={active ? COLORS.bg : COLORS.textSec}
              />
              <Text style={[styles.equipmentChipText, active && styles.equipmentChipTextActive]}>
                {equipmentLabel}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </>
  );

  const renderPreferencesStage = () => (
    <>
      <View style={styles.optionalPanel}>
        <Feather name="check-circle" size={19} color={COLORS.secondary} />
        <Text style={styles.optionalText}>Dieser Schritt ist optional. Du kannst die aktuellen Einstellungen direkt speichern.</Text>
      </View>

      <Text style={styles.sectionTitle} accessibilityRole="header">App-Bereiche</Text>
      <View style={styles.featureGrid}>
        {APP_FEATURE_OPTIONS.map((feature) => {
          const active = enabledFeatures[feature.id] === true;
          return (
            <Pressable
              key={feature.id}
              style={[styles.featureCard, active && styles.featureCardActive]}
              onPress={() => toggleFeature(feature.id)}
              accessibilityRole="checkbox"
              accessibilityLabel={`App-Bereich ${formatGermanText(feature.label)} ${active ? 'ausblenden' : 'einblenden'}`}
              accessibilityState={{ checked: active }}
              aria-checked={active}
            >
              <View style={styles.featureTopRow}>
                <Text style={[styles.featureLabel, active && styles.activeText]}>
                  {formatGermanText(feature.label)}
                </Text>
                <Feather
                  name={active ? 'check-circle' : 'circle'}
                  size={17}
                  color={active ? COLORS.primary : COLORS.textMuted}
                />
              </View>
              <Text style={styles.featureDescription}>{formatGermanText(feature.description)}</Text>
            </Pressable>
          );
        })}
      </View>

      <View
        style={styles.previewPanel}
        accessible
        accessibilityLiveRegion="polite"
        accessibilityLabel={`Tagesziele: ${goals.kcal} kcal, Protein ${goals.p} Gramm, Kohlenhydrate ${goals.c} Gramm, Fett ${goals.f} Gramm. Regeneration rechnet mit ${trainingFrequency.shortLabel}. Planer nutzt ${formatGermanText(trainingExperience.shortLabel)}.`}
        aria-live="polite"
      >
        <View style={styles.previewHeader}>
          <Text style={styles.previewTitle}>Deine Tagesziele</Text>
          <Text style={styles.previewMeta}>{goals.kcal} kcal</Text>
        </View>
        <View style={styles.macroRow}>
          <View style={styles.macroPill}>
            <Text style={styles.macroValue}>{formatOnboardingGramValue(goals.p)}</Text>
            <Text style={styles.macroLabel}>Protein</Text>
          </View>
          <View style={styles.macroPill}>
            <Text style={styles.macroValue}>{formatOnboardingGramValue(goals.c)}</Text>
            <Text style={styles.macroLabel}>Kohlenhydrate</Text>
          </View>
          <View style={styles.macroPill}>
            <Text style={styles.macroValue}>{formatOnboardingGramValue(goals.f)}</Text>
            <Text style={styles.macroLabel}>Fett</Text>
          </View>
        </View>
        <View style={styles.recoveryPreview}>
          <Feather name="activity" size={14} color={COLORS.secondary} />
          <Text style={styles.recoveryPreviewText}>
            Regeneration rechnet mit {trainingFrequency.shortLabel}
          </Text>
        </View>
        <View style={styles.recoveryPreview}>
          <Feather name="sliders" size={14} color={COLORS.primary} />
          <Text style={styles.recoveryPreviewText}>
            Planer nutzt {formatGermanText(trainingExperience.shortLabel)}
          </Text>
        </View>
      </View>
    </>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
      onShow={focusStageHeading}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 18 : 0}
      >
        <View
          style={styles.sheet}
          accessibilityViewIsModal
          onAccessibilityEscape={onClose}
        >
          <View style={styles.header}>
            <View style={styles.headerCopy}>
              <Text style={styles.eyebrow}>Profil</Text>
              <Text style={styles.title} accessibilityRole="header">Ziele einrichten</Text>
            </View>
            <Pressable
              style={styles.closeButton}
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Profil-Dialog schließen"
              accessibilityHint="Schließt den Profil-Dialog ohne zu speichern"
            >
              <Feather name="x" size={19} color={COLORS.text} />
            </Pressable>
          </View>

          <View
            style={styles.progressPanel}
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={`Profil einrichten, Schritt ${stageIndex + 1} von ${ONBOARDING_STAGES.length}: ${currentStage.title}`}
            accessibilityValue={{ min: 1, max: ONBOARDING_STAGES.length, now: stageIndex + 1 }}
          >
            <View style={styles.progressTopRow}>
              <Text style={styles.progressLabel}>Schritt {stageIndex + 1} von {ONBOARDING_STAGES.length}</Text>
              <Text style={styles.progressStage}>{currentStage.eyebrow}</Text>
            </View>
            <View
              style={styles.progressTrack}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            >
              {ONBOARDING_STAGES.map((stage, index) => (
                <View
                  key={stage.id}
                  style={[
                    styles.progressSegment,
                    index <= stageIndex && styles.progressSegmentActive,
                  ]}
                />
              ))}
            </View>
          </View>

          <View style={styles.stageHeader}>
            <Text
              ref={stageHeadingRef}
              style={styles.stageTitle}
              accessibilityRole="header"
              focusable
              tabIndex={Platform.OS === 'web' ? -1 : undefined}
              onAccessibilityEscape={onClose}
            >
              {currentStage.title}
            </Text>
            <Text style={styles.stageDescription}>{currentStage.description}</Text>
          </View>

          <ScrollView
            ref={scrollRef}
            style={styles.scrollArea}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.content}
          >
            {stageIndex === 0 && renderEssentialStage()}
            {stageIndex === 1 && renderTrainingStage()}
            {stageIndex === 2 && renderPreferencesStage()}
          </ScrollView>

          <View style={styles.footer}>
            <Text style={styles.footerHint}>
              {isLastStage ? 'Speichern übernimmt alle drei Schritte.' : 'Deine Eingaben bleiben beim Wechsel zwischen den Schritten erhalten.'}
            </Text>
            <View style={styles.navigationRow}>
              <Button
                label="Zurück"
                icon="arrow-left"
                variant="secondary"
                onPress={goToPreviousStage}
                disabled={stageIndex === 0}
                style={styles.navigationButton}
                accessibilityLabel="Zum vorherigen Profil-Schritt"
                accessibilityHint={stageIndex === 0 ? 'Du bist bereits beim ersten Schritt' : `Öffnet Schritt ${stageIndex} von ${ONBOARDING_STAGES.length}`}
              />
              <Button
                label={isLastStage ? 'Profil speichern' : 'Weiter'}
                icon={isLastStage ? 'check' : 'arrow-right'}
                onPress={isLastStage ? saveProfile : goToNextStage}
                style={styles.navigationButton}
                accessibilityLabel={isLastStage ? 'Profil speichern' : 'Zum nächsten Profil-Schritt'}
                accessibilityHint={isLastStage
                  ? 'Speichert Profil, Tagesziele, Equipment, App-Bereiche und Trainingsrhythmus'
                  : `Öffnet Schritt ${stageIndex + 2} von ${ONBOARDING_STAGES.length}`}
              />
            </View>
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
    alignItems: 'center',
    paddingTop: DESIGN.screenPaddingCompact,
  },
  sheet: {
    width: '100%',
    maxWidth: DESIGN.appMaxWidth,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: COLORS.borderStrong,
    borderTopLeftRadius: DESIGN.heroRadius,
    borderTopRightRadius: DESIGN.heroRadius,
    maxHeight: '96%',
    padding: DESIGN.cardPadding,
    paddingBottom: DESIGN.cardPadding + 8,
  },
  scrollArea: {
    flexShrink: 1,
    minHeight: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  headerCopy: {
    flex: 1,
    paddingRight: 12,
  },
  eyebrow: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  title: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '900',
  },
  closeButton: {
    width: DESIGN.controlHeight,
    height: DESIGN.controlHeight,
    borderRadius: DESIGN.buttonRadius,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  progressPanel: {
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: DESIGN.tileRadius,
    padding: 10,
    marginBottom: 10,
  },
  progressTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
  },
  progressLabel: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '900',
  },
  progressStage: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  progressTrack: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 8,
  },
  progressSegment: {
    flex: 1,
    minHeight: 5,
    borderRadius: DESIGN.badgeRadius,
    backgroundColor: COLORS.borderStrong,
  },
  progressSegmentActive: {
    backgroundColor: COLORS.primary,
  },
  stageHeader: {
    marginBottom: 8,
  },
  stageTitle: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '900',
    // Programmatischer Fokus fuer Screenreader (tabIndex -1): kein sichtbarer Browser-Rahmen.
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
  },
  stageDescription: {
    color: COLORS.textSec,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  content: {
    paddingBottom: 16,
  },
  introPanel: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: DESIGN.tileRadius,
    padding: 12,
    marginBottom: 12,
  },
  optionalPanel: {
    minHeight: DESIGN.controlHeight,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.secondaryMuted,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: DESIGN.tileRadius,
    padding: 12,
  },
  optionalText: {
    flex: 1,
    color: COLORS.text,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
    marginLeft: 10,
  },
  iconShell: {
    width: DESIGN.controlHeight,
    height: DESIGN.controlHeight,
    borderRadius: DESIGN.buttonRadius,
    backgroundColor: COLORS.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  flex: {
    flex: 1,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
    marginTop: 14,
    marginBottom: 9,
  },
  sectionTitleFirst: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
    marginBottom: 9,
  },
  sectionDescription: {
    color: COLORS.textSec,
    fontSize: 12,
    lineHeight: 18,
    marginTop: -4,
    marginBottom: 10,
  },
  optionGrid: {
    gap: DESIGN.listGap,
  },
  featureGrid: {
    gap: DESIGN.listGap,
  },
  featureCard: {
    minHeight: 72,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: DESIGN.tileRadius,
    padding: 12,
  },
  featureCardActive: {
    backgroundColor: COLORS.primaryMuted,
    borderColor: COLORS.primary,
  },
  featureTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
    gap: 8,
  },
  featureLabel: {
    flex: 1,
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
  },
  featureDescription: {
    color: COLORS.textSec,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '700',
  },
  goalCard: {
    minHeight: 64,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: DESIGN.tileRadius,
    padding: 12,
  },
  goalCardActive: {
    backgroundColor: COLORS.primaryMuted,
    borderColor: COLORS.primary,
  },
  goalLabel: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
    marginBottom: 4,
  },
  goalDescription: {
    color: COLORS.textSec,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '700',
  },
  activeText: {
    color: COLORS.primary,
  },
  inputGrid: {
    gap: DESIGN.listGap,
  },
  inputGroup: {
    width: '100%',
  },
  inputLabel: {
    color: COLORS.textSec,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  input: {
    minHeight: DESIGN.controlHeight,
    color: COLORS.text,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: DESIGN.inputRadius,
    paddingHorizontal: 13,
    paddingVertical: 10,
    fontSize: 16,
    fontWeight: '800',
  },
  segmentRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: DESIGN.tileRadius,
    padding: 4,
  },
  segment: {
    flexGrow: 1,
    flexBasis: '46%',
    minHeight: DESIGN.controlHeight,
    borderRadius: DESIGN.buttonRadius,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  segmentActive: {
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  segmentText: {
    color: COLORS.textSec,
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
  },
  activityList: {
    gap: DESIGN.listGap,
  },
  activityRow: {
    minHeight: 64,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: DESIGN.tileRadius,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  activityRowActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryMuted,
  },
  optionCopy: {
    flex: 1,
  },
  activityTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
    marginBottom: 3,
  },
  activityDescription: {
    color: COLORS.textSec,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '700',
  },
  frequencyGrid: {
    gap: DESIGN.listGap,
  },
  frequencyChip: {
    minHeight: 58,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: DESIGN.tileRadius,
    padding: 12,
  },
  frequencyChipActive: {
    borderColor: COLORS.secondary,
    backgroundColor: COLORS.secondaryMuted,
  },
  frequencyLabel: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
    marginBottom: 3,
  },
  frequencyLabelActive: {
    color: COLORS.secondary,
  },
  frequencyDescription: {
    color: COLORS.textSec,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '700',
  },
  experienceGrid: {
    gap: DESIGN.listGap,
  },
  experienceCard: {
    minHeight: 58,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: DESIGN.tileRadius,
    padding: 12,
  },
  experienceCardActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryMuted,
  },
  experienceLabel: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
    marginBottom: 3,
  },
  experienceDescription: {
    color: COLORS.textSec,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '700',
  },
  equipmentGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: DESIGN.listGap,
  },
  equipmentChip: {
    minHeight: DESIGN.controlHeight,
    borderRadius: DESIGN.buttonRadius,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
  },
  equipmentChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  equipmentChipText: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '900',
    marginLeft: 7,
  },
  equipmentChipTextActive: {
    color: COLORS.bg,
  },
  previewPanel: {
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: DESIGN.tileRadius,
    padding: 14,
    marginTop: 16,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  previewTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
  },
  previewMeta: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  macroRow: {
    gap: DESIGN.listGap,
  },
  macroPill: {
    minHeight: 58,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: DESIGN.inputRadius,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  macroValue: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  macroLabel: {
    color: COLORS.textSec,
    fontSize: 11,
    fontWeight: '800',
    marginTop: 3,
    textAlign: 'center',
  },
  recoveryPreview: {
    marginTop: 10,
    minHeight: DESIGN.controlHeight,
    borderRadius: DESIGN.buttonRadius,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  recoveryPreviewText: {
    flex: 1,
    color: COLORS.textSec,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '800',
    marginLeft: 7,
  },
  footer: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  footerHint: {
    color: COLORS.textSec,
    fontSize: 11,
    lineHeight: 16,
    marginBottom: 8,
  },
  navigationRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: DESIGN.listGap,
  },
  navigationButton: {
    flex: 1,
    minHeight: DESIGN.controlHeight,
  },
  cardTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
    marginBottom: 4,
  },
  cardText: {
    color: COLORS.textSec,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '700',
  },
});

export default OnboardingModal;
