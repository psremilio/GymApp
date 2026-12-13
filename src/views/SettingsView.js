import React, { useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { COLORS, DESIGN, getThemePreference } from '../logic/theme';
import { reloadForTheme, saveThemePreference } from '../logic/themePreferenceStorage';
import { APP_FEATURE_OPTIONS } from '../logic/userProfile';
import { stringifyAppFeedbackExport } from '../logic/appBackup';
import { exportJsonTextToFile } from '../logic/jsonFileExport';
import Card from '../components/Card';
import DataBackupPanel from '../components/DataBackupPanel';

const FEATURE_LABELS = APP_FEATURE_OPTIONS.reduce((acc, feature) => {
  acc[feature.id] = feature.shortLabel || feature.label;
  return acc;
}, {});

const FEEDBACK_TYPE_LABELS = {
  idea: 'Idee',
  bug: 'Fehler',
  comment: 'Kommentar',
};

const FEEDBACK_AREA_LABELS = {
  general: 'Allgemein',
  home: 'Start',
  planner: 'Plan',
  cardio: 'Cardio',
  nutrition: 'Essen',
  stats: 'Daten',
  exercise: 'Übung',
  ui: 'UI',
};

const THEME_OPTIONS = [
  { id: 'light', label: 'Hell', icon: 'sun' },
  { id: 'dark', label: 'Dunkel', icon: 'moon' },
  { id: 'system', label: 'System', icon: 'smartphone' },
];

const formatFeedbackDate = (timestamp) => {
  if (!timestamp) return '';
  return new Date(timestamp).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
};

const buildFeedbackFileName = () => {
  const dateKey = new Date().toISOString().slice(0, 10);
  return `gymapp-build-ideen-${dateKey}.json`;
};

const SettingsView = ({
  state,
  dispatch,
  developerFeedbackMode = false,
  onOpenOnboarding,
  onOpenFeedback,
  onToggleDeveloperFeedbackMode,
}) => {
  const [feedbackExpanded, setFeedbackExpanded] = useState(false);
  const [feedbackNotice, setFeedbackNotice] = useState('');
  const [feedbackError, setFeedbackError] = useState('');
  const [themeNotice, setThemeNotice] = useState('');
  const profileActionLabel = state.user?.onboardingCompleted ? 'Profil bearbeiten öffnen' : 'Profil einrichten öffnen';
  const profileActionText = state.user?.onboardingCompleted ? 'Bearbeiten' : 'Einrichten';
  const enabledFeatureLabels = APP_FEATURE_OPTIONS
    .filter((feature) => state.user?.enabledFeatures?.[feature.id] === true)
    .map((feature) => feature.shortLabel || feature.label);
  const feedbackItems = (state.appFeedback || []).slice().reverse();
  const visibleFeedbackItems = feedbackExpanded ? feedbackItems : feedbackItems.slice(0, 5);
  const feedbackExportText = useMemo(() => stringifyAppFeedbackExport(state || {}), [state]);

  const exportFeedback = async () => {
    setFeedbackError('');

    try {
      const result = await exportJsonTextToFile({
        text: feedbackExportText,
        fileName: buildFeedbackFileName(),
        label: 'Build-Ideen',
      });
      setFeedbackNotice(result.action === 'download' ? 'Build-Ideen heruntergeladen.' : 'Build-Ideen als JSON-Datei vorbereitet.');
    } catch {
      setFeedbackError('Build-Ideen konnten nicht als Datei erstellt werden. Nutze alternativ die Datensicherung unten.');
    }
  };

  const activeThemePreference = getThemePreference();
  const selectTheme = async (preference) => {
    setThemeNotice('');
    if (preference === activeThemePreference) {
      setThemeNotice('Diese Darstellung ist bereits aktiv.');
      return;
    }
    try {
      await saveThemePreference(preference);
    } catch {
      setThemeNotice('Darstellung konnte nicht gespeichert werden.');
      return;
    }
    setThemeNotice('Gespeichert. Die App lädt kurz neu – deine Daten bleiben erhalten.');
    const reloaded = await reloadForTheme();
    if (!reloaded) setThemeNotice('Gespeichert. Wird beim nächsten App-Start aktiv.');
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.screenTitle} accessibilityRole="header">Einstellungen</Text>
        <Text style={styles.subtitle}>Profil, App-Daten und lokale Sicherung an einem ruhigen Ort.</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Card
          style={styles.profileCard}
          onPress={onOpenOnboarding}
          accessibilityRole="button"
          accessibilityLabel={profileActionLabel}
          accessibilityHint="Öffnet den Profil-Dialog für Ziele, Körperdaten, Equipment und Trainingsrhythmus"
        >
        <View style={styles.cardHeader}>
          <View style={styles.cardIcon}>
            <Feather name="user" size={18} color={COLORS.primary} />
          </View>
          <View style={styles.cardCopy}>
            <Text style={styles.cardTitle}>Profil & Ziele</Text>
            <Text style={styles.cardText}>Ziele, Körperdaten, Equipment und Trainingsrhythmus steuern Makros, Planer und Regenerationshinweise.</Text>
          </View>
          <View style={[styles.profileActionPill, styles.profileActionPillIndent]}>
            <Text style={styles.profileActionText}>{profileActionText}</Text>
            <Feather name="arrow-up-right" size={14} color={COLORS.bg} />
          </View>
        </View>
        <View style={styles.settingsGrid}>
          <View style={styles.settingStat}>
            <Text style={styles.settingStatValue}>{state.user?.goals?.kcal || 0}</Text>
            <Text style={styles.settingStatLabel}>kcal Ziel</Text>
          </View>
          <View style={styles.settingStat}>
            <Text style={styles.settingStatValue}>{state.user?.trainingDaysPerWeek || 0}x</Text>
            <Text style={styles.settingStatLabel}>Training</Text>
          </View>
        </View>
      </Card>

      <Card style={styles.appearanceCard}>
          <View style={styles.cardHeader}>
            <View style={[styles.cardIcon, styles.appearanceIcon]}>
              <Feather name="monitor" size={18} color={COLORS.primary} />
            </View>
            <View style={styles.cardCopy}>
              <Text style={styles.cardTitle}>Darstellung</Text>
              <Text style={styles.cardText}>Hell, dunkel oder wie dein Gerät. Gilt für die ganze App.</Text>
            </View>
          </View>

          <View style={styles.themeToggleRow}>
            {THEME_OPTIONS.map((option) => {
              const active = option.id === activeThemePreference;
              return (
                <Pressable
                  key={option.id}
                  style={[styles.themeOption, active && styles.themeOptionActive]}
                  onPress={() => selectTheme(option.id)}
                  accessibilityRole="radio"
                  accessibilityLabel={`Darstellung ${option.label} aktivieren`}
                  accessibilityState={{ selected: active, checked: active }}
                >
                  <Feather name={option.icon} size={16} color={active ? COLORS.bg : COLORS.textSec} />
                  <Text style={[styles.themeOptionText, active && styles.themeOptionTextActive]}>{option.label}</Text>
                </Pressable>
              );
            })}
          </View>

          {themeNotice ? (
            <Text style={styles.themeNotice} accessibilityLiveRegion="polite" aria-live="polite">{themeNotice}</Text>
          ) : null}
        </Card>

      <Card style={styles.feedbackCard}>
        <View style={styles.cardHeader}>
          <View style={[styles.cardIcon, styles.feedbackIcon]}>
            <Feather name="message-square" size={18} color={COLORS.primary} />
          </View>
          <View style={styles.cardCopy}>
            <Text style={styles.cardTitle}>Ideen & Build-Kommentare</Text>
            <Text style={styles.cardText}>Lokale Notizen für unterwegs, UI-Stellen und spätere Auswertung.</Text>
          </View>
        </View>
        <View style={styles.feedbackHeaderActions}>
          <Pressable
            style={styles.profileActionPill}
            onPress={exportFeedback}
            accessibilityRole="button"
            accessibilityLabel={Platform.OS === 'web' ? 'Build-Ideen herunterladen' : 'Build-Ideen speichern oder teilen'}
          >
            <Feather name={Platform.OS === 'web' ? 'download' : 'share-2'} size={14} color={COLORS.bg} />
            <Text style={[styles.profileActionText, styles.profileActionTextAfterIcon]}>Export</Text>
          </Pressable>
          <Pressable
            style={styles.profileActionPill}
            onPress={onOpenFeedback}
            accessibilityRole="button"
            accessibilityLabel="Neue Idee speichern"
          >
            <Text style={styles.profileActionText}>Neu</Text>
            <Feather name="plus" size={14} color={COLORS.bg} />
          </Pressable>
        </View>

        <View style={styles.settingsGrid}>
          <View style={styles.settingStat}>
            <Text style={styles.settingStatValue}>{state.appFeedback?.length || 0}</Text>
            <Text style={styles.settingStatLabel}>Notizen</Text>
          </View>
          <View style={styles.settingStat}>
            <Text style={styles.settingStatValue}>{enabledFeatureLabels.length}</Text>
            <Text style={styles.settingStatLabel}>Bereiche</Text>
          </View>
        </View>

        <View style={styles.featureSummary}>
          <Text style={styles.featureSummaryLabel}>Aktiv</Text>
          <Text style={styles.featureSummaryText}>
            {enabledFeatureLabels.length > 0 ? enabledFeatureLabels.join(', ') : 'Nur Training'}
          </Text>
        </View>

        <View style={styles.feedbackDeliveryBox}>
          <Text style={styles.featureSummaryLabel}>Weitergabe</Text>
          <Text style={styles.featureSummaryText}>
            Notizen bleiben lokal, erscheinen hier vollständig und lassen sich direkt als Build-Ideen exportieren.
          </Text>
        </View>

        {feedbackNotice ? (
          <View style={styles.feedbackNotice} accessible accessibilityLiveRegion="polite" aria-live="polite">
            <Feather name="check-circle" size={15} color={COLORS.success} />
            <Text style={styles.feedbackNoticeText}>{feedbackNotice}</Text>
          </View>
        ) : null}
        {feedbackError ? (
          <Text style={styles.feedbackError} accessibilityLiveRegion="polite" aria-live="polite">{feedbackError}</Text>
        ) : null}

        <View style={styles.developerModeRow}>
          <View style={styles.developerModeCopy}>
            <Text style={styles.developerModeTitle}>Entwickler-Modus</Text>
            <Text style={styles.developerModeText}>
              Aktivieren, dann Button, Karte oder Tab lang druecken. Der Kommentar wird mit Bereich und Element gespeichert.
            </Text>
          </View>
          <Switch
            value={developerFeedbackMode}
            onValueChange={onToggleDeveloperFeedbackMode}
            accessibilityRole="switch"
            accessibilityLabel="Entwickler-Modus fuer Element-Kommentare"
            accessibilityHint="Erlaubt Langdruck auf UI-Elemente, um dazu eine Build-Notiz zu speichern"
          />
        </View>

        {feedbackItems.length > 0 ? (
          <View style={styles.feedbackList}>
            {visibleFeedbackItems.map((item) => (
              <View key={item.id} style={styles.feedbackRow}>
                <View style={styles.feedbackRowCopy}>
                  <Text style={styles.feedbackTitle} numberOfLines={feedbackExpanded ? 2 : 1}>{item.title || item.comment}</Text>
                  <Text style={styles.feedbackMeta}>
                    {FEEDBACK_TYPE_LABELS[item.type] || 'Notiz'} · {FEEDBACK_AREA_LABELS[item.area] || FEATURE_LABELS[item.area] || item.area} · {formatFeedbackDate(item.createdAt)}
                  </Text>
                  {item.target ? (
                    <Text style={styles.feedbackTarget} numberOfLines={1}>
                      Element: {item.target.label} - {item.target.kind}
                    </Text>
                  ) : null}
                </View>
                <Pressable
                  style={styles.deleteFeedbackButton}
                  onPress={() => dispatch({ type: 'DELETE_APP_FEEDBACK', payload: item.id })}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.title || 'Notiz'} löschen`}
                  hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
                >
                  <Feather name="trash-2" size={14} color={COLORS.danger} />
                </Pressable>
              </View>
            ))}
            {feedbackItems.length > 5 ? (
              <Pressable
                style={styles.feedbackToggleButton}
                onPress={() => setFeedbackExpanded((current) => !current)}
                accessibilityRole="button"
                accessibilityLabel={feedbackExpanded ? 'Build-Kommentare einklappen' : `Alle ${feedbackItems.length} Build-Kommentare anzeigen`}
              >
                <Text style={styles.feedbackToggleText}>
                  {feedbackExpanded ? 'Einklappen' : `Alle ${feedbackItems.length} anzeigen`}
                </Text>
                <Feather name={feedbackExpanded ? 'chevron-up' : 'chevron-down'} size={16} color={COLORS.text} />
              </Pressable>
            ) : null}
          </View>
        ) : (
          <View style={styles.emptyFeedback}>
            <Text style={styles.emptyFeedbackText}>Noch keine Idee gespeichert.</Text>
          </View>
        )}
      </Card>

      <DataBackupPanel appState={state} dispatch={dispatch} />
    </ScrollView>
  </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    padding: 20,
  },
  header: {
    marginBottom: 16,
  },
  screenTitle: {
    color: COLORS.text,
    fontSize: 28,
    fontWeight: '900',
  },
  subtitle: {
    color: COLORS.textSec,
    marginTop: 4,
    fontSize: 13,
    lineHeight: 19,
  },
  content: {
    paddingBottom: 156,
  },
  profileCard: {
    backgroundColor: COLORS.surfaceRaised,
  },
  feedbackCard: {
    backgroundColor: COLORS.surfaceRaised,
  },
  appearanceCard: {
    backgroundColor: COLORS.surfaceRaised,
  },
  cardHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    rowGap: 10,
    marginBottom: 14,
  },
  cardIcon: {
    width: 38,
    height: 38,
    borderRadius: DESIGN.buttonRadius,
    backgroundColor: COLORS.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  feedbackIcon: {
    backgroundColor: COLORS.primaryMuted,
  },
  appearanceIcon: {
    backgroundColor: COLORS.primaryMuted,
  },
  cardCopy: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 180,
    minWidth: 0,
  },
  profileActionPill: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: DESIGN.buttonRadius,
    paddingHorizontal: 12,
    paddingVertical: 7,
    gap: 4,
    justifyContent: 'center',
  },
  profileActionPillIndent: {
    marginLeft: 50,
  },
  feedbackHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    gap: 8,
    marginLeft: 50,
    marginTop: -4,
    marginBottom: 12,
    alignSelf: 'stretch',
  },
  profileActionText: {
    color: COLORS.bg,
    fontSize: 11,
    fontWeight: '900',
    marginRight: 5,
  },
  profileActionTextAfterIcon: {
    marginLeft: 5,
    marginRight: 0,
  },
  cardTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 4,
  },
  cardText: {
    color: COLORS.textSec,
    fontSize: 13,
    lineHeight: 18,
  },
  themeToggleRow: {
    flexDirection: 'row',
    gap: 8,
  },
  themeOption: {
    minHeight: 44,
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  themeOptionActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary,
  },
  themeOptionText: {
    color: COLORS.textSec,
    fontSize: 13,
    fontWeight: '900',
    marginLeft: 7,
  },
  themeOptionTextActive: {
    color: COLORS.bg,
  },
  themeNotice: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '800',
    lineHeight: 17,
    marginTop: 10,
  },
  settingsGrid: {
    flexDirection: 'row',
    marginTop: 2,
  },
  settingStat: {
    flex: 1,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 12,
    marginRight: 8,
  },
  settingStatValue: {
    color: COLORS.primary,
    fontSize: 22,
    fontWeight: '900',
  },
  settingStatLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    marginTop: 4,
  },
  featureSummary: {
    minHeight: 42,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 10,
  },
  feedbackDeliveryBox: {
    minHeight: 42,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 10,
  },
  featureSummaryLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  featureSummaryText: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '800',
  },
  feedbackNotice: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.success,
    backgroundColor: COLORS.successMuted,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginTop: 10,
  },
  feedbackNoticeText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
    marginLeft: 8,
  },
  feedbackError: {
    color: COLORS.warning,
    fontSize: 12,
    fontWeight: '800',
    lineHeight: 18,
    marginTop: 8,
  },
  developerModeRow: {
    minHeight: 66,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surfaceAlt,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  developerModeCopy: {
    flex: 1,
    marginRight: 12,
  },
  developerModeTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
    marginBottom: 4,
  },
  developerModeText: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '800',
    lineHeight: 17,
  },
  feedbackList: {
    marginTop: 12,
  },
  feedbackRow: {
    minHeight: 56,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  feedbackRowCopy: {
    flex: 1,
    marginRight: 10,
  },
  feedbackTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
    marginBottom: 4,
  },
  feedbackMeta: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
  },
  feedbackTarget: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '900',
    marginTop: 3,
  },
  deleteFeedbackButton: {
    width: 32,
    height: 32,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.danger,
    backgroundColor: COLORS.dangerMuted,
  },
  feedbackToggleButton: {
    minHeight: 42,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surfaceAlt,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    marginTop: 2,
  },
  feedbackToggleText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '900',
    marginRight: 6,
    textTransform: 'uppercase',
  },
  emptyFeedback: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    padding: 12,
    marginTop: 12,
  },
  emptyFeedbackText: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '800',
  },
});

export default SettingsView;
