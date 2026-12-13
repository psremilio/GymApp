import { chromium } from 'playwright';

const APP_URL = process.env.GYMAPP_URL || process.env.GYM_APP_URL || 'http://localhost:8090';
const CHANNEL = process.env.PLAYWRIGHT_CHANNEL || 'chrome';

const CUSTOM_NAME = 'Codex Testübung';
const CUSTOM_ALIAS = 'codex persistenz';
const CUSTOM_DESCRIPTION = 'Eigene Testübung für Persistenz und Datensicherung.';
const CUSTOM_TIP = 'Kontrolliert bewegen und sauber loggen.';
const EXERCISE_SEARCH_PLACEHOLDER = 'Übung, Muskel oder Equipment suchen';

const fail = (message) => {
  throw new Error(message);
};

const expectVisible = async (locator, label, timeout = 5000) => {
  try {
    await locator.waitFor({ state: 'visible', timeout });
  } catch {
    fail(`${label} ist nicht sichtbar.`);
  }
};

const expectHidden = async (locator, label, timeout = 5000) => {
  try {
    await locator.waitFor({ state: 'hidden', timeout });
  } catch {
    fail(`${label} sollte nicht sichtbar sein.`);
  }
};

const closeFirstLaunchOnboarding = async (page, label = 'First-launch') => {
  await expectVisible(page.getByText('Ziele einrichten', { exact: true }), `${label} Onboarding`);
  await expectVisible(page.getByLabel('Profil einrichten, Schritt 1 von 3: Profil & Ziel', { exact: true }), `${label} Onboarding Schrittanzeige`);
  await page.getByRole('button', { name: 'Profil-Dialog schließen' }).click();
  await expectHidden(page.getByText('Ziele einrichten', { exact: true }), `${label} Onboarding nach Schließen`);
};

const fillInputLikeUser = async (locator, value, label) => {
  await locator.click();
  await locator.fill('');
  await locator.pressSequentially(value, { delay: 8 });
  const currentValue = await locator.inputValue();
  if (currentValue !== value) {
    fail(`${label} wurde nicht korrekt eingegeben. Erwartet: ${value}, erhalten: ${currentValue}`);
  }
};

const startEmptyWorkout = async (page) => {
  await page.getByRole('tab', { name: 'Plan öffnen' }).click();
  await expectVisible(page.getByText('Muskel auswählen'), 'Muskel-Auswahl');
  await page.getByRole('button', { name: 'Leeres Training manuell zusammenstellen', exact: true }).click();
  await expectVisible(page.getByText('Aktives Training', { exact: true }), 'Aktives Training');
};

const openExercisePicker = async (page) => {
  const addExerciseButton = page.getByText('Übung hinzufügen', { exact: true }).last();
  await addExerciseButton.scrollIntoViewIfNeeded();
  await addExerciseButton.click();
  await expectVisible(page.getByPlaceholder(EXERCISE_SEARCH_PLACEHOLDER), 'Übungssuche im Hinzufügen-Dialog');
};

const waitForCustomExerciseStorage = async (page) => {
  try {
    await page.waitForFunction(
      (name) => Object.values(window.localStorage).some((value) => String(value || '').includes(name)),
      CUSTOM_NAME,
      { timeout: 5000 }
    );
  } catch {
    fail('Eigene Übung wurde nicht in den lokalen Persistenzdaten gefunden.');
  }
};

const readBackup = async (page) => {
  await page.getByRole('tab', { name: 'Einstellungen öffnen' }).click();
  await expectVisible(page.getByRole('heading', { name: 'Einstellungen', exact: true }), 'Einstellungen');
  await expectVisible(page.getByText('Datensicherung', { exact: true }), 'Datensicherung');
  await page.getByText('Datensicherung exportieren', { exact: true }).click();
  await expectVisible(page.getByRole('heading', { name: 'Datensicherung exportieren', exact: true }), 'Datensicherung exportieren');

  const backupJson = await page.getByLabel('Datensicherungs-JSON', { exact: true }).inputValue();
  let backup;
  try {
    backup = JSON.parse(backupJson);
  } catch {
    fail('Datensicherungs-JSON konnte nicht geparst werden.');
  }

  await page.getByText('Schließen', { exact: true }).last().click();
  await expectHidden(page.getByRole('heading', { name: 'Datensicherung exportieren', exact: true }), 'Datensicherung exportieren');

  return backup;
};

const findCustomExercise = (backup) => (
  backup?.data?.customExercises || []
).find((exercise) => exercise.name === CUSTOM_NAME);

const main = async () => {
  const browser = await chromium.launch({ channel: CHANNEL, headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const logs = [];

  page.on('console', (message) => {
    if (['error', 'warning', 'warn'].includes(message.type())) {
      logs.push({ type: message.type(), text: message.text() });
    }
  });

  try {
    await page.goto(APP_URL, { waitUntil: 'networkidle' });
    await page.evaluate(() => window.localStorage.clear());
    await page.reload({ waitUntil: 'networkidle' });
    await closeFirstLaunchOnboarding(page);
    await expectVisible(page.getByRole('tab', { name: 'Start öffnen', selected: true }), 'Home');

    await startEmptyWorkout(page);
    await openExercisePicker(page);
    await expectVisible(page.getByText('Eigene Übung', { exact: true }), 'Eigene-Übung Anlegen-Button Copy');
    await expectHidden(page.getByText('Eigen', { exact: true }), 'alte Eigene-Übung Button-Kurzcopy');
    await page.getByLabel('Eigene Übung anlegen', { exact: true }).click();
    await expectVisible(page.getByLabel('Name der eigenen Übung', { exact: true }), 'Eigene-Übung-Dialog');
    await expectVisible(page.getByRole('heading', { name: 'Eigene Übung anlegen', exact: true }), 'Eigene-Übung-Dialog Überschrift');
    await expectVisible(page.getByText('Gib Name, Zielbereich, Erfassung und Hinweise an. Suchbegriffe und Bild sind optional.', { exact: true }), 'Eigene-Übung Dialog-Hilfetext');
    await expectVisible(page.getByText('Suchbegriffe (optional)', { exact: true }), 'Eigene-Übung Suchbegriffe optional Label');
    await expectVisible(page.getByText('Eigenes Bild (optional)', { exact: true }), 'Eigene-Übung Bild optional Label');
    await expectHidden(page.getByText('Suchbegriffe optional', { exact: true }), 'alte Suchbegriffe-optional-Copy');
    await expectHidden(page.getByText('Eigenes Bild optional', { exact: true }), 'alte Bild-optional-Copy');
    await expectVisible(page.getByLabel('Kein eigenes Übungsbild ausgewählt', { exact: true }), 'Eigene-Übung Bild-Leerzustand');
    await expectVisible(page.getByLabel('Eigenes Übungsbild auswählen', { exact: true }), 'Eigener-Bild-Button');
    const customSaveButton = page.getByRole('button', { name: 'Eigene Übung speichern', exact: true });
    await expectVisible(customSaveButton, 'Eigene-Übung Speichern-Button');
    if (!(await customSaveButton.isDisabled())) {
      fail('Eigene-Übung Speichern-Button sollte ohne Namen deaktiviert sein.');
    }
    await expectVisible(page.getByRole('radio', { name: 'Muskelgruppe Brust auswählen', checked: true }), 'Eigene-Uebung Muskelgruppe checked');
    await expectVisible(page.getByRole('radio', { name: 'Zielbereich Obere Brust auswählen', checked: true }), 'Eigene-Uebung Zielbereich checked');
    await expectVisible(page.getByRole('radio', { name: 'Übungstyp Verbund auswählen', checked: true }), 'Eigene-Uebung Typ checked');
    await expectVisible(page.getByRole('radio', { name: 'Erfassung Wiederholungen auswählen', checked: true }), 'Eigene-Uebung Erfassung checked');
    await expectVisible(page.getByRole('radio', { name: 'Equipment Körpergewicht auswählen', checked: true }), 'Eigene-Uebung Equipment checked');

    await fillInputLikeUser(page.getByLabel('Name der eigenen Übung', { exact: true }), CUSTOM_NAME, 'Übungsname');
    if (await customSaveButton.isDisabled()) {
      fail('Eigene-Übung Speichern-Button sollte nach einem Namen aktiv sein.');
    }
    await fillInputLikeUser(page.getByLabel('Suchbegriffe für eigene Übung', { exact: true }), CUSTOM_ALIAS, 'Suchbegriffe');
    await fillInputLikeUser(page.getByLabel('Kurzbeschreibung der eigenen Übung', { exact: true }), CUSTOM_DESCRIPTION, 'Kurzbeschreibung');
    await fillInputLikeUser(page.getByLabel('Hinweise zur eigenen Übung', { exact: true }), CUSTOM_TIP, 'Wichtige Hinweise');
    await customSaveButton.click();

    await expectHidden(page.getByLabel('Name der eigenen Übung', { exact: true }), 'Eigene-Übung-Dialog');
    await expectVisible(page.getByText(CUSTOM_NAME, { exact: true }).first(), 'Eigene Übung in aktiver Session');
    await page.getByLabel(`${CUSTOM_NAME} Details anzeigen`, { exact: true }).click();
    await expectVisible(page.getByText('Kurz erklärt', { exact: true }), 'Kurz erklärt');
    await expectVisible(page.getByText('Erfassung', { exact: true }), 'Eigene Übungsdetails Erfassung');
    await expectHidden(page.getByText('Tracking', { exact: true }), 'alte Tracking-Copy in Übungsdetails');
    await expectVisible(page.getByText('Für diese Übung liegt aktuell noch kein passendes Bild in der Übungsdatenbank vor.', { exact: true }), 'Eigene Übungsdetails Bild-Leerzustand');
    await expectHidden(page.getByText('Library', { exact: false }), 'alte Library-Copy in Übungsdetails');
    await expectVisible(page.getByText(CUSTOM_DESCRIPTION, { exact: true }), 'Eigene Übungsbeschreibung');
    await expectVisible(page.getByText(CUSTOM_TIP, { exact: true }).last(), 'Eigene Übungshinweise');
    await page.getByText('Schließen', { exact: true }).last().click();

    await waitForCustomExerciseStorage(page);
    await page.reload({ waitUntil: 'networkidle' });
    await closeFirstLaunchOnboarding(page, 'Reload');
    await expectVisible(page.getByText('Aktives Training', { exact: true }), 'aktive Session nach Reload');
    await expectVisible(page.getByText(CUSTOM_NAME, { exact: true }).first(), 'persistierte eigene Übung in aktiver Session');
    await page.getByLabel('Training abbrechen', { exact: true }).click();
    await expectVisible(page.getByRole('heading', { name: 'Training abbrechen?', exact: true }), 'Abbruchbestätigung');
    await page.getByRole('button', { name: 'Training abbrechen bestätigen', exact: true }).click();
    await expectVisible(page.getByRole('tab', { name: 'Start öffnen', selected: true }), 'Home nach Reload');

    const backup = await readBackup(page);
    if (backup?.schema !== 'gym-app-backup') {
      fail(`Backup-Schema ist unerwartet: ${backup?.schema}`);
    }

    const customExercise = findCustomExercise(backup);
    if (!customExercise) {
      fail('Eigene Übung fehlt im Backup.');
    }
    if (!customExercise.isCustom || customExercise.equipment !== 'bodyweight' || customExercise.trackingMode !== 'reps') {
      fail(`Eigene Übung hat unerwartete Metadaten: ${JSON.stringify(customExercise, null, 2)}`);
    }
    if (!customExercise.aliases?.includes(CUSTOM_ALIAS) || customExercise.description !== CUSTOM_DESCRIPTION || customExercise.tips !== CUSTOM_TIP) {
      fail('Eigene Übung wurde im Backup nicht vollständig gespeichert.');
    }

    await startEmptyWorkout(page);
    await openExercisePicker(page);
    await page.getByPlaceholder(EXERCISE_SEARCH_PLACEHOLDER).fill(CUSTOM_ALIAS);
    await expectVisible(page.getByText(CUSTOM_NAME, { exact: true }), 'persistierte eigene Übung im Katalog');
    await expectVisible(page.getByText('Eigen', { exact: true }).last(), 'Eigen-Tag im Katalog');
    await page.getByLabel(`${CUSTOM_NAME} zum Training hinzufügen`, { exact: true }).click();
    await expectVisible(page.getByText(CUSTOM_NAME, { exact: true }).first(), 'persistierte eigene Übung wieder hinzugefügt');

    const noisyLogs = logs.filter((entry) => (
      !entry.text.includes('props.pointerEvents is deprecated')
    ));
    if (noisyLogs.length > 0) {
      fail(`Console enthaelt Warnungen/Fehler: ${JSON.stringify(noisyLogs, null, 2)}`);
    }

    console.log(JSON.stringify({
      ok: true,
      url: APP_URL,
      checked: [
        'custom-exercise-create-via-ui',
        'custom-exercise-modal-accessibility-polish',
        'custom-exercise-create-button-copy-polish',
        'custom-exercise-optional-field-copy-polish',
        'custom-exercise-choice-accessibility',
        'custom-exercise-erfassung-wording',
        'custom-exercise-detail-german-image-empty-copy',
        'custom-exercise-session-details',
        'custom-exercise-persists-after-reload',
        'custom-exercise-in-backup',
        'custom-exercise-catalog-search',
        'exercise-search-placeholder-polish',
        'custom-exercise-add-after-reload',
        'console-clean',
      ],
    }, null, 2));
  } finally {
    await browser.close();
  }
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
