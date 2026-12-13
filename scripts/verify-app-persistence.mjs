import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const appPath = path.join(root, 'App.js');
const persistencePath = path.join(root, 'src', 'logic', 'appPersistence.js');
const appBackupPath = path.join(root, 'src', 'logic', 'appBackup.js');
const feedbackModalPath = path.join(root, 'src', 'components', 'FeedbackModal.js');
const buttonPath = path.join(root, 'src', 'components', 'Button.js');
const cardPath = path.join(root, 'src', 'components', 'Card.js');
const settingsPath = path.join(root, 'src', 'views', 'SettingsView.js');
const dataBackupPanelPath = path.join(root, 'src', 'components', 'DataBackupPanel.js');
const jsonFileExportPath = path.join(root, 'src', 'logic', 'jsonFileExport.js');
const cardioStoragePath = path.join(root, 'src', 'logic', 'cardioStorage.js');
const reducerPath = path.join(root, 'src', 'logic', 'reducer.js');
const trainingHistoryStoragePath = path.join(root, 'src', 'logic', 'trainingHistoryStorage.js');
const activeWorkoutNotificationsPath = path.join(root, 'src', 'logic', 'activeWorkoutNotifications.js');
const appJsonPath = path.join(root, 'app.json');
const androidManifestPath = path.join(root, 'android', 'app', 'src', 'main', 'AndroidManifest.xml');

const fail = (message) => {
  throw new Error(message);
};

const appSource = fs.readFileSync(appPath, 'utf8');
const persistenceSource = fs.readFileSync(persistencePath, 'utf8');
const appBackupSource = fs.readFileSync(appBackupPath, 'utf8');
const feedbackModalSource = fs.readFileSync(feedbackModalPath, 'utf8');
const buttonSource = fs.readFileSync(buttonPath, 'utf8');
const cardSource = fs.readFileSync(cardPath, 'utf8');
const settingsSource = fs.readFileSync(settingsPath, 'utf8');
const dataBackupPanelSource = fs.readFileSync(dataBackupPanelPath, 'utf8');
const jsonFileExportSource = fs.readFileSync(jsonFileExportPath, 'utf8');
const cardioStorageSource = fs.readFileSync(cardioStoragePath, 'utf8');
const reducerSource = fs.readFileSync(reducerPath, 'utf8');
const trainingHistoryStorageSource = fs.readFileSync(trainingHistoryStoragePath, 'utf8');
const activeWorkoutNotificationsSource = fs.readFileSync(activeWorkoutNotificationsPath, 'utf8');
const appJsonSource = fs.readFileSync(appJsonPath, 'utf8');
// android/ ist generiert (gitignored). Fehlt der Ordner, wird nur die Manifest-Pruefung uebersprungen; app.json bleibt geprueft.
const androidManifestAvailable = fs.existsSync(androidManifestPath);
const androidManifestSource = androidManifestAvailable ? fs.readFileSync(androidManifestPath, 'utf8') : null;
if (!androidManifestAvailable) console.log('Hinweis: android/ fehlt – AndroidManifest-Pruefung uebersprungen.');

const requiredWiring = [
  ['HYDRATE_USER_PREFERENCES', 'loadUserPreferences', 'saveUserPreferences'],
  ['HYDRATE_NUTRITION', 'loadNutritionState', 'saveNutritionState'],
  ['HYDRATE_WORKOUT_PRESETS', 'loadWorkoutPresets', 'saveWorkoutPresets'],
  ['HYDRATE_CUSTOM_EXERCISES', 'loadCustomExercises', 'saveCustomExercises'],
  ['HYDRATE_TRAINING_PLANS', 'loadTrainingPlans', 'saveTrainingPlans'],
  ['HYDRATE_TRAINING_HISTORY', 'loadTrainingHistoryState', 'saveTrainingHistoryState'],
  ['HYDRATE_CARDIO_SESSIONS', 'loadCardioSessions', 'saveCardioSessions'],
  ['HYDRATE_APP_FEEDBACK', 'loadAppFeedback', 'saveAppFeedback'],
];

requiredWiring.forEach(([hydrateAction, loadFn, saveFn]) => {
  if (!persistenceSource.includes(hydrateAction)) {
    fail(`Persistenz-Hydration fehlt: ${hydrateAction}`);
  }
  if (!persistenceSource.includes(loadFn)) {
    fail(`Persistenz-Loader fehlt: ${loadFn}`);
  }
  if (!persistenceSource.includes(saveFn)) {
    fail(`Persistenz-Saver fehlt: ${saveFn}`);
  }
});

if (!appSource.includes('usePersistedAppState(state, dispatch, { includeStatus: true })')) {
  fail('App.js nutzt den zentralen Persistenz-Hook nicht.');
}

[
  'hydrated,',
  'failedSlices,',
  'retryHydration,',
  'const appReady = hydrated && failedSlices.length === 0',
  'initialOnboardingChecked',
  "if (!state.user?.onboardingCompleted) {",
  'setOnboardingVisible(true)',
].forEach((term) => {
  if (!appSource.includes(term)) {
    fail(`Automatisches Erststart-Onboarding fehlt oder ist nicht an Hydration gekoppelt: ${term}`);
  }
});

const oldHydrationFlags = [
  'presetsHydrated',
  'customExercisesHydrated',
  'trainingPlansHydrated',
  'trainingHistoryHydrated',
  'nutritionHydrated',
  'userHydrated',
];

oldHydrationFlags.forEach((flag) => {
  if (appSource.includes(flag)) {
    fail(`Alte einzelne Hydration-Flag ist noch in App.js vorhanden: ${flag}`);
  }
});

[
  [appSource, 'FeedbackCaptureContext.Provider', 'Feedback-Capture-Provider'],
  [appSource, 'developerFeedbackMode', 'Entwickler-Modus App-State'],
  [appSource, 'selectedTarget={feedbackTarget}', 'FeedbackModal Zieluebergabe'],
  [appSource, "kind: 'tab'", 'Tab-Langdruck-Ziel'],
  [buttonSource, 'useFeedbackCapture', 'Button-Langdruck-Capture'],
  [cardSource, 'useFeedbackCapture', 'Card-Langdruck-Capture'],
  [feedbackModalSource, 'selectedTarget = null', 'FeedbackModal Zielkontext'],
  [feedbackModalSource, 'Ausgewaehltes Element', 'FeedbackModal Elementanzeige'],
  [settingsSource, 'Entwickler-Modus', 'Settings Entwickler-Modus Toggle'],
  [settingsSource, 'direkt als Build-Ideen exportieren', 'Settings Feedback-Weitergabe'],
  [settingsSource, 'visibleFeedbackItems', 'Settings alle Feedback-Notizen Umschalter'],
  [settingsSource, 'exportFeedback', 'Direkter Feedback Export in Settings'],
  [dataBackupPanelSource, "dispatch({ type: 'HYDRATE_APP_FEEDBACK', payload: data.appFeedback });", 'Feedback Backup Import'],
  [dataBackupPanelSource, "dispatch({ type: 'HYDRATE_CARDIO_SESSIONS', payload: data.cardioSessions });", 'Cardio Backup Import'],
  [dataBackupPanelSource, 'Build-Ideen exportieren', 'Separater Feedback Export Button'],
  [jsonFileExportSource, 'Sharing.shareAsync', 'Nativer JSON Datei-Export'],
  [appBackupSource, 'appFeedback: asArray(state.appFeedback)', 'Feedback Backup Export'],
  [appBackupSource, 'cardioSessions: asArray(state.cardioSessions)', 'Cardio Backup Export'],
  [appBackupSource, 'cardioSessions: asArray(data.cardioSessions)', 'Cardio Backup Parse'],
  [cardioStorageSource, 'gym-app:cardio-sessions:v1', 'Cardio AsyncStorage Key'],
  [appBackupSource, 'appFeedback: asArray(data.appFeedback)', 'Feedback Backup Parse'],
  [appBackupSource, 'stringifyAppFeedbackExport', 'Separater Feedback Export Serializer'],
  [persistenceSource, 'activeWorkout: state.activeWorkout', 'Aktives Training Persistenz Saver'],
  [trainingHistoryStorageSource, 'normalizeActiveWorkout', 'Aktives Training Storage Normalisierung'],
  [trainingHistoryStorageSource, 'activeWorkout: normalizeActiveWorkout(parsed?.activeWorkout)', 'Aktives Training Storage Loader'],
  [reducerSource, "case 'UPDATE_ACTIVE_WORKOUT_LOGS'", 'Aktive Trainingslogs Reducer'],
  [reducerSource, 'activeWorkout: trainingState.activeWorkout', 'Aktives Training Hydration Reducer'],
  [appBackupSource, 'activeWorkout: state.activeWorkout || null', 'Aktives Training Backup Export'],
  [dataBackupPanelSource, 'activeWorkout: data.activeWorkout', 'Aktives Training Backup Import'],
  [appSource, 'showActiveWorkoutNotification(state.activeWorkout)', 'Aktives Training Benachrichtigung Start'],
  [appSource, 'dismissActiveWorkoutNotification()', 'Aktives Training Benachrichtigung Ende'],
  [activeWorkoutNotificationsSource, 'expo-notifications', 'Expo Notifications Modul'],
  [activeWorkoutNotificationsSource, 'sticky: true', 'Android Sticky Training Notification'],
  [activeWorkoutNotificationsSource, 'gymAppAction', 'Training Notification Datenpayload'],
  [appJsonSource, 'expo-notifications', 'Expo Notifications Plugin'],
  [appJsonSource, 'android.permission.POST_NOTIFICATIONS', 'Android Notification Permission App Config'],
  [androidManifestSource, 'android.permission.POST_NOTIFICATIONS', 'Android Notification Permission Manifest'],
].forEach(([sourceText, term, label]) => {
  if (sourceText === null) return;
  if (!sourceText.includes(term)) {
    fail(`${label} fehlt: ${term}`);
  }
});

console.log(JSON.stringify({
  ok: true,
  checked: [
    'central-persistence-hook',
    'user-preferences-persistence',
    'nutrition-persistence',
    'workout-presets-persistence',
    'custom-exercises-persistence',
    'training-plans-persistence',
    'training-history-persistence',
    'cardio-persistence',
    'app-feedback-persistence',
    'app-feedback-backup-export',
    'app-feedback-only-export',
    'native-json-file-share',
    'developer-feedback-long-press-capture',
    'first-launch-onboarding-after-hydration',
    'active-workout-session-persistence',
    'active-workout-notification-wiring',
  ],
}, null, 2));
