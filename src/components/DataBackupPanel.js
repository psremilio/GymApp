import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { COLORS, DESIGN } from '../logic/theme';
import {
  confirmPreparedAppBackupImport,
  prepareAppBackupImport,
  stringifyAppBackup,
  stringifyAppFeedbackExport,
} from '../logic/appBackup';
import { exportJsonTextToFile } from '../logic/jsonFileExport';
import { getBackupStatus, requestPersistentStorage } from '../logic/backupStatus';
import Card from './Card';
import Button from './Button';

const buildBackupFileName = () => {
  const dateKey = new Date().toISOString().slice(0, 10);
  return `gymapp-backup-${dateKey}.json`;
};

const buildFeedbackFileName = () => {
  const dateKey = new Date().toISOString().slice(0, 10);
  return `gymapp-build-ideen-${dateKey}.json`;
};

const formatBackupImportError = (error) => {
  const code = error?.code;
  const details = error?.details || {};

  if (code === 'malformed-json') {
    return 'Der JSON-Text ist unvollständig oder beschädigt. Kopiere die Datensicherung erneut vollständig.';
  }
  if (code === 'foreign-schema') {
    return 'Diese Datei ist keine vollständige GymApp-Datensicherung. Wähle einen Export mit dem Schema „gym-app-backup“.';
  }
  if (code === 'unsupported-version') {
    return `Diese Datensicherung nutzt Version ${details.version}. Aktualisiere zuerst die App; unterstützt wird derzeit Version ${details.supportedVersion}.`;
  }
  if (code === 'invalid-version') {
    return 'Die Datensicherung enthält keine gültige Versionsnummer. Erstelle den Export erneut mit der GymApp.';
  }
  if (code === 'invalid-field-type') {
    return `Das Feld „${details.field || 'unbekannt'}“ hat ein ungültiges Format. Import abgebrochen; lokale Daten wurden nicht verändert.`;
  }
  if (code === 'incomplete-backup') {
    return 'Die GymApp-Datensicherung ist unvollständig. Verwende den vollständigen JSON-Export aus „Datensicherung exportieren“.';
  }
  if (code === 'empty-backup') {
    return 'Der JSON-Text enthält keine erkennbaren GymApp-Daten. Import abgebrochen; lokale Daten wurden nicht verändert.';
  }

  return 'Diese Datensicherung ist ungültig. Verwende einen vollständigen GymApp-JSON-Export; lokale Daten wurden nicht verändert.';
};

const buildBackupImportSuccess = (preview) => (
  `Datensicherung bestätigt und importiert: ${preview.workouts} Trainings, ` +
  `${preview.cardioSessions} Cardio-Einheiten und ${preview.nutritionLogs} Ernährungslogs.`
);

const DataBackupPanel = ({ appState = null, dispatch = null }) => {
  const [backupModalMode, setBackupModalMode] = useState(null);
  const [importText, setImportText] = useState('');
  const [preparedImport, setPreparedImport] = useState(null);
  const [backupNotice, setBackupNotice] = useState('');
  const [backupError, setBackupError] = useState('');

  const backupText = useMemo(() => stringifyAppBackup(appState || {}), [appState]);
  const feedbackText = useMemo(() => stringifyAppFeedbackExport(appState || {}), [appState]);
  const backupStats = useMemo(() => ({
    workouts: (appState?.history || []).length,
    cardio: (appState?.cardioSessions || []).length,
    foods: (appState?.foodLog || []).length,
    presets: (appState?.workoutPresets || []).length,
    customExercises: (appState?.customExercises || []).length,
    feedback: (appState?.appFeedback || []).length,
  }), [appState]);
  const isExportMode = backupModalMode === 'export' || backupModalMode === 'feedback-export';
  const isFeedbackExport = backupModalMode === 'feedback-export';
  const exportText = isFeedbackExport ? feedbackText : backupText;
  const exportFileName = isFeedbackExport ? buildFeedbackFileName() : buildBackupFileName();
  const exportLabel = isFeedbackExport ? 'Build-Ideen' : 'Datensicherung';
  const exportActionLabel = Platform.OS === 'web' ? `${exportLabel} herunterladen` : `${exportLabel} speichern/teilen`;
  const backupModalTitle = isExportMode
    ? (isFeedbackExport ? 'Build-Ideen exportieren' : 'Datensicherung exportieren')
    : 'Datensicherung importieren';
  const storedDataCount = backupStats.workouts + backupStats.cardio + backupStats.foods + backupStats.presets + backupStats.customExercises;
  const hasLocalData = storedDataCount > 0;
  const backupTrustTitle = hasLocalData ? 'Nur lokal gespeichert' : 'Lokale Sicherung bereit';
  const backupTrustText = hasLocalData
    ? 'Deine Trainings, Ernährung und Vorlagen liegen nur auf diesem Gerät. Exportiere regelmäßig eine JSON-Datei, bevor Browserdaten gelöscht werden.'
    : 'Sobald du Trainings, Ernährung oder Vorlagen erfasst, kannst du hier eine JSON-Datensicherung erstellen.';

  const backupStatus = getBackupStatus(appState?.user, (appState?.history || []).length);
  const [storagePersistence, setStoragePersistence] = useState(null);
  useEffect(() => {
    let cancelled = false;
    requestPersistentStorage().then((result) => { if (!cancelled) setStoragePersistence(result); });
    return () => { cancelled = true; };
  }, []);
  const storageLabel = !storagePersistence
    ? null
    : storagePersistence.persisted
      ? 'Browser-Speicher: dauerhaft freigegeben'
      : storagePersistence.supported
        ? 'Browser-Speicher: kann bei Speichermangel gelöscht werden – regelmäßig sichern'
        : null;

  const openBackupModal = (mode) => {
    setBackupModalMode(mode);
    setBackupError('');
    setImportText('');
    setPreparedImport(null);
  };

  const closeBackupModal = () => {
    setBackupModalMode(null);
    setBackupError('');
    setPreparedImport(null);
  };

  const exportJsonFile = async () => {
    setBackupError('');

    try {
      const result = await exportJsonTextToFile({
        text: exportText,
        fileName: exportFileName,
        label: exportLabel,
      });

      if (!isFeedbackExport && dispatch) dispatch({ type: 'MARK_BACKUP_EXPORTED' });
      if (result.action === 'download') {
        setBackupNotice(isFeedbackExport ? `${exportLabel} heruntergeladen.` : 'Datensicherungsdatei heruntergeladen.');
        return;
      }

      if (result.action === 'saved') {
        setBackupNotice(`${exportLabel} gespeichert: ${result.fileUri}`);
        return;
      }

      setBackupNotice(`${exportLabel} als JSON-Datei vorbereitet.`);
    } catch {
      setBackupError(`${exportLabel} konnte nicht als Datei erstellt werden. Der JSON-Text kann weiter manuell kopiert werden.`);
    }
  };

  const prepareImportBackup = () => {
    try {
      const nextPreparedImport = prepareAppBackupImport(importText);
      setPreparedImport(nextPreparedImport);
      setBackupError('');
    } catch (error) {
      setPreparedImport(null);
      setBackupError(formatBackupImportError(error));
    }
  };

  const confirmImportBackup = () => {
    if (!dispatch || !preparedImport) return;

    try {
      confirmPreparedAppBackupImport(preparedImport, (data) => {
        dispatch({ type: 'HYDRATE_USER_PREFERENCES', payload: data.user });
        dispatch({ type: 'HYDRATE_NUTRITION', payload: { foodLog: data.foodLog, foodDB: data.foodDB } });
        dispatch({ type: 'HYDRATE_WORKOUT_PRESETS', payload: data.workoutPresets });
        dispatch({ type: 'HYDRATE_TRAINING_PLANS', payload: data.trainingPlans });
        dispatch({ type: 'HYDRATE_CUSTOM_EXERCISES', payload: data.customExercises });
        dispatch({ type: 'HYDRATE_CARDIO_SESSIONS', payload: data.cardioSessions });
        dispatch({ type: 'HYDRATE_APP_FEEDBACK', payload: data.appFeedback });
        dispatch({
          type: 'HYDRATE_TRAINING_HISTORY',
          payload: {
            history: data.history,
            prs: data.prs,
            muscleIntensity: data.muscleIntensity,
            lastWorkoutReport: data.lastWorkoutReport,
            activeWorkout: data.activeWorkout,
          },
        });
      });
      setBackupNotice(buildBackupImportSuccess(preparedImport.preview));
      setImportText('');
      setPreparedImport(null);
      setBackupModalMode(null);
    } catch (error) {
      setBackupError(formatBackupImportError(error));
    }
  };

  return (
    <>
      <Card style={styles.backupCard}>
        <View style={styles.backupHeader}>
          <View style={styles.backupIcon}>
            <Feather name="shield" size={18} color={COLORS.primary} />
          </View>
          <View style={styles.backupCopy}>
            <Text style={styles.cardTitle}>Datensicherung</Text>
            <Text style={styles.cardText}>Exportiere deine lokalen App-Daten als JSON oder spiele eine Datensicherung wieder ein.</Text>
          </View>
        </View>
        <View
          style={styles.backupTrustPanel}
          accessible
          accessibilityLabel={`${backupTrustTitle}: ${backupTrustText}`}
        >
          <View style={styles.backupTrustIcon}>
            <Feather name={hasLocalData ? 'hard-drive' : 'shield'} size={15} color={COLORS.secondary} />
          </View>
          <View style={styles.backupTrustCopy}>
            <Text style={styles.backupTrustTitle}>{backupTrustTitle}</Text>
            <Text style={styles.backupTrustText}>{backupTrustText}</Text>
            <Text style={[styles.backupTrustText, styles.backupStatusLine]} testID="backup-last-status">{backupStatus.label}</Text>
            {storageLabel ? <Text style={[styles.backupTrustText, styles.backupStatusLine]}>{storageLabel}</Text> : null}
          </View>
        </View>
        <View style={styles.backupStatsRow}>
          <View style={styles.backupStat}>
            <Text style={styles.backupStatValue}>{backupStats.workouts}</Text>
            <Text style={styles.backupStatLabel}>Trainings</Text>
          </View>
          <View style={styles.backupStat}>
            <Text style={styles.backupStatValue}>{backupStats.cardio}</Text>
            <Text style={styles.backupStatLabel}>Cardio</Text>
          </View>
          <View style={styles.backupStat}>
            <Text style={styles.backupStatValue}>{backupStats.foods}</Text>
            <Text style={styles.backupStatLabel}>Ernährungslogs</Text>
          </View>
          <View style={styles.backupStat}>
            <Text style={styles.backupStatValue}>{backupStats.presets}</Text>
            <Text style={styles.backupStatLabel}>Vorlagen</Text>
          </View>
          <View style={styles.backupStat}>
            <Text style={styles.backupStatValue}>{backupStats.customExercises}</Text>
            <Text style={styles.backupStatLabel}>Eigene</Text>
          </View>
          <View style={styles.backupStat}>
            <Text style={styles.backupStatValue}>{backupStats.feedback}</Text>
            <Text style={styles.backupStatLabel}>Notizen</Text>
          </View>
        </View>
        {backupNotice ? (
          <View
            style={styles.backupNotice}
            accessible
            accessibilityLiveRegion="polite"
            accessibilityLabel={`Datensicherung: ${backupNotice}`}
            aria-live="polite"
          >
            <Feather name="check-circle" size={16} color={COLORS.success} />
            <Text style={styles.backupNoticeText}>{backupNotice}</Text>
          </View>
        ) : null}
        <View style={styles.backupActions}>
          <Button
            label="Datensicherung exportieren"
            icon="download"
            onPress={() => openBackupModal('export')}
            style={styles.backupActionButton}
            accessibilityHint="Öffnet die Datensicherung als kopierbaren JSON-Text und Datei-Export"
          />
          <Button
            label="Build-Ideen exportieren"
            icon="message-square"
            variant="secondary"
            onPress={() => openBackupModal('feedback-export')}
            style={styles.backupActionButton}
            accessibilityHint="Exportiert nur gespeicherte Ideen, Fehler und Build-Kommentare ohne Trainings- oder Ernährungsdaten"
          />
          <Button
            label="Datensicherung importieren"
            icon="upload"
            variant="secondary"
            onPress={() => openBackupModal('import')}
            style={styles.backupActionButton}
            accessibilityHint="Öffnet den Import für eine vollständige GymApp-Datensicherung"
          />
        </View>
      </Card>

      <Modal visible={!!backupModalMode} animationType={Platform.OS === 'web' ? 'none' : 'slide'} transparent onRequestClose={closeBackupModal}>
        <View style={styles.backupModalOverlay}>
          <View style={styles.backupModal} accessibilityViewIsModal>
            <View style={styles.backupModalHeader}>
              <View style={styles.backupModalTitleWrap}>
                <Text style={styles.backupModalEyebrow}>{isFeedbackExport ? 'Build-Ideen' : 'Datensicherung'}</Text>
                <Text style={styles.backupModalTitle} accessibilityRole="header">{backupModalTitle}</Text>
              </View>
              <TouchableOpacity
                style={styles.backupCloseButton}
                onPress={closeBackupModal}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel={`${isFeedbackExport ? 'Build-Ideen' : 'Datensicherung'} schließen`}
                accessibilityHint="Schließt den Export- oder Importdialog"
                hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
              >
                <Feather name="x" size={18} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            {isExportMode ? (
              <>
                <Text style={styles.cardText}>
                  {isFeedbackExport
                    ? 'Dieser Export enthält nur deine gespeicherten Ideen, Fehler und Build-Kommentare.'
                    : 'Diese Datensicherung enthält Profil, Training, Cardio, Ernährungslog, Vorlagen, Pläne und eigene Übungen.'}
                </Text>
                <Text style={[styles.cardText, styles.backupFinePrint]}>
                  {isFeedbackExport
                    ? 'Damit kannst du Kritik weitergeben, ohne Trainings- oder Ernährungsdaten mitzuschicken.'
                    : 'Build-Notizen und Entwickler-Kommentare werden im JSON unter appFeedback mitgesichert.'}
                </Text>
                {!isFeedbackExport ? (
                  <Text style={styles.backupPortabilityWarning}>
                    Lokale Bilddateien eigener Übungen werden nicht in das JSON eingebettet. Die Sicherung enthält nur Pfad-Verweise; auf einem anderen Gerät müssen diese Bilder neu ausgewählt werden.
                  </Text>
                ) : null}
                <TextInput
                  style={styles.backupTextArea}
                  value={exportText}
                  editable={false}
                  multiline
                  selectTextOnFocus
                  accessibilityLabel={isFeedbackExport ? 'Build-Ideen-JSON' : 'Datensicherungs-JSON'}
                  accessibilityHint={`Kopierbarer JSON-Text für ${exportLabel}`}
                />
                {backupError ? (
                  <Text style={styles.backupError} accessibilityLiveRegion="polite" aria-live="polite">{backupError}</Text>
                ) : null}
                <Button
                  label={exportActionLabel}
                  icon={Platform.OS === 'web' ? 'download' : 'share-2'}
                  onPress={exportJsonFile}
                  style={{ marginBottom: 10 }}
                  accessibilityHint={`Erstellt ${exportLabel} als JSON-Datei`}
                />
                <Button
                  label="Schließen"
                  variant="secondary"
                  onPress={closeBackupModal}
                  accessibilityLabel={isFeedbackExport ? `Export ${exportLabel} schließen` : 'Export der Datensicherung schließen'}
                  accessibilityHint="Schließt den Exportdialog"
                />
              </>
            ) : (
              <>
                <Text style={styles.cardText}>Füge eine vollständige GymApp-Datensicherung ein. Der Import ersetzt die lokalen App-Daten mit dem Inhalt der Datensicherung.</Text>
                <TextInput
                  style={[styles.backupTextArea, preparedImport && styles.backupTextAreaPrepared]}
                  value={importText}
                  onChangeText={(text) => {
                    setImportText(text);
                    setPreparedImport(null);
                    setBackupError('');
                  }}
                  multiline
                  placeholder="Datensicherungs-JSON hier einfügen"
                  placeholderTextColor="#777"
                  accessibilityLabel="Datensicherungs-JSON einfügen"
                  accessibilityHint="Füge hier den kompletten JSON-Text aus einer GymApp-Datensicherung ein"
                />
                {backupError ? (
                  <Text style={styles.backupError} accessibilityLiveRegion="polite" aria-live="polite">{backupError}</Text>
                ) : null}
                {preparedImport ? (
                  <View style={styles.importPreview} accessible accessibilityLabel="Vorschau der geprüften Datensicherung">
                    <Text style={styles.importPreviewTitle}>Geprüfte Importvorschau</Text>
                    <Text style={styles.importPreviewText}>
                      Profil: {preparedImport.preview.profiles} · Trainings: {preparedImport.preview.workouts} · Aktives Training: {preparedImport.preview.activeWorkouts}
                    </Text>
                    <Text style={styles.importPreviewText}>
                      Cardio: {preparedImport.preview.cardioSessions} · Ernährungslogs: {preparedImport.preview.nutritionLogs} · Lebensmittel: {preparedImport.preview.savedFoods}
                    </Text>
                    <Text style={styles.importPreviewText}>
                      Vorlagen: {preparedImport.preview.workoutPresets} · Pläne: {preparedImport.preview.trainingPlans} · Eigene Übungen: {preparedImport.preview.customExercises} · Notizen: {preparedImport.preview.feedbackNotes}
                    </Text>
                    {preparedImport.preview.localImageReferences > 0 ? (
                      <Text style={styles.backupPortabilityWarning}>
                        {preparedImport.preview.localImageReferences} lokale Bildverweise werden importiert, aber nicht übertragen. Wähle die Bilder auf diesem Gerät anschließend neu aus.
                      </Text>
                    ) : null}
                    <Text style={styles.importReplaceWarning}>Die Bestätigung ersetzt jetzt die entsprechenden lokalen App-Daten.</Text>
                    <Button
                      label="Import jetzt bestätigen"
                      icon="check-circle"
                      onPress={confirmImportBackup}
                      accessibilityHint="Bestätigt die Vorschau und ersetzt erst jetzt die lokalen App-Daten"
                    />
                  </View>
                ) : (
                  <Button
                    label="Datensicherung prüfen"
                    icon="search"
                    onPress={prepareImportBackup}
                    disabled={!importText.trim()}
                    accessibilityHint={importText.trim() ? 'Prüft die Datensicherung und zeigt vor dem Import eine Vorschau' : 'Füge zuerst den kompletten JSON-Text der Datensicherung ein'}
                  />
                )}
                <Button
                  label="Abbrechen"
                  variant="secondary"
                  onPress={closeBackupModal}
                  style={{ marginTop: 10 }}
                  accessibilityLabel="Import der Datensicherung abbrechen"
                  accessibilityHint="Schließt den Importdialog ohne Daten zu ändern"
                />
              </>
            )}
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  backupStatusLine: {
    marginTop: 6,
    color: COLORS.text,
    fontWeight: '700',
  },
  backupCard: {
    backgroundColor: COLORS.surfaceRaised,
  },
  backupHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  backupIcon: {
    width: 38,
    height: 38,
    borderRadius: DESIGN.buttonRadius,
    backgroundColor: COLORS.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  backupCopy: {
    flex: 1,
  },
  backupTrustPanel: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 12,
    marginBottom: 14,
  },
  backupTrustIcon: {
    width: 30,
    height: 30,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 10,
  },
  backupTrustCopy: {
    flex: 1,
  },
  backupTrustTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
  },
  backupTrustText: {
    color: COLORS.textSec,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 3,
  },
  backupStatsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
  },
  backupStat: {
    width: '25%',
    minHeight: 58,
    paddingRight: 8,
  },
  backupStatValue: {
    color: COLORS.primary,
    fontSize: 20,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  backupStatLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    marginTop: 5,
  },
  backupNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#08271C',
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 148, 0.28)',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  backupNoticeText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
    marginLeft: 8,
  },
  backupActions: {
    gap: 10,
  },
  backupActionButton: {
    width: '100%',
  },
  backupModalOverlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'center',
    padding: 20,
    ...Platform.select({
      web: {
        position: 'fixed',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        minHeight: '100vh',
        zIndex: 1000,
      },
      default: {},
    }),
  },
  backupModal: {
    maxHeight: '88%',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 24,
    padding: 22,
  },
  backupModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  backupModalTitleWrap: {
    flex: 1,
    marginRight: 12,
  },
  backupModalEyebrow: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0,
    marginBottom: 4,
  },
  backupModalTitle: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '900',
  },
  backupCloseButton: {
    width: 36,
    height: 36,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  backupTextArea: {
    minHeight: 220,
    maxHeight: 320,
    backgroundColor: COLORS.surfaceRaised,
    color: COLORS.text,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 14,
    marginTop: 14,
    marginBottom: 14,
    fontSize: 12,
    lineHeight: 17,
    textAlignVertical: 'top',
    fontFamily: 'monospace',
  },
  backupTextAreaPrepared: {
    minHeight: 96,
    maxHeight: 140,
  },
  backupError: {
    color: COLORS.warning,
    fontSize: 12,
    fontWeight: '800',
    lineHeight: 18,
    marginBottom: 12,
  },
  importPreview: {
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 16,
    padding: 14,
  },
  importPreviewTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
    marginBottom: 8,
  },
  importPreviewText: {
    color: COLORS.textSec,
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 4,
  },
  importReplaceWarning: {
    color: COLORS.warning,
    fontSize: 12,
    fontWeight: '800',
    lineHeight: 18,
    marginTop: 8,
    marginBottom: 12,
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
  backupFinePrint: {
    marginTop: 8,
    marginBottom: 2,
  },
  backupPortabilityWarning: {
    color: COLORS.warning,
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 18,
    marginTop: 8,
    marginBottom: 4,
  },
});

export default DataBackupPanel;
