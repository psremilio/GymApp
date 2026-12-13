import { chromium } from 'playwright';

const APP_URL = process.env.GYMAPP_URL || process.env.GYM_APP_URL || 'http://localhost:8090';
const CHANNEL = process.env.PLAYWRIGHT_CHANNEL || 'chrome';
const VIEWPORT = { width: 360, height: 780 };
const CARDIO_NOTE = 'Recovery-Test Cardio exakt';
const CARDIO_CALORIES = 321;
const ACTIVE_EXERCISE = 'Dips';
const ACTIVE_REPS = '13';
const EXERCISE_SEARCH_PLACEHOLDER = 'Übung, Muskel oder Equipment suchen';

const fail = (message) => {
  throw new Error(message);
};

const expectVisible = async (locator, label, timeout = 10_000) => {
  try {
    await locator.waitFor({ state: 'visible', timeout });
  } catch {
    fail(`${label} ist nicht sichtbar.`);
  }
};

const expectHidden = async (locator, label, timeout = 5_000) => {
  try {
    await locator.waitFor({ state: 'hidden', timeout });
  } catch {
    fail(`${label} sollte nicht sichtbar sein.`);
  }
};

const expectNoHorizontalOverflow = async (page, label) => {
  const overflow = await page.evaluate(() => Math.max(
    document.documentElement.scrollWidth - document.documentElement.clientWidth,
    document.body.scrollWidth - document.body.clientWidth
  ));
  if (overflow > 2) fail(`${label} hat horizontalen Overflow: ${overflow}px.`);
};

const closeFirstLaunchOnboarding = async (page, label) => {
  await expectVisible(page.getByText('Ziele einrichten', { exact: true }), `${label} Onboarding`);
  await expectVisible(
    page.getByLabel('Profil einrichten, Schritt 1 von 3: Profil & Ziel', { exact: true }),
    `${label} Onboarding Schrittanzeige`
  );
  await page.getByRole('button', { name: 'Profil-Dialog schließen' }).click();
  await expectHidden(page.getByText('Ziele einrichten', { exact: true }), `${label} Onboarding geschlossen`);
};

const readStoredJsonValues = async (page) => page.evaluate(() => Object.values(window.localStorage)
  .map((value) => {
    try {
      return JSON.parse(value);
    } catch {
      return null;
    }
  })
  .filter(Boolean));

const waitForStorage = async (page, predicateDescription, kind, argument) => {
  try {
    await page.waitForFunction(
      ({ storageKind, value }) => {
        const entries = Object.values(window.localStorage)
          .map((item) => {
            try {
              return JSON.parse(item);
            } catch {
              return null;
            }
          })
          .filter(Boolean);
        if (storageKind === 'cardio') {
          return entries.some((entry) => Array.isArray(entry?.cardioSessions)
            && entry.cardioSessions.some((item) => item?.notes === value));
        }
        if (storageKind === 'active-session') {
          return entries.some((entry) => entry?.activeWorkout?.sessionLogs?.Dips?.some(
            (set) => String(set.reps) === value && set.confirmed === true
          ));
        }
        return false;
      },
      { storageKind: kind, value: argument },
      { timeout: 10_000 }
    );
  } catch {
    const stored = await readStoredJsonValues(page);
    fail(`${predicateDescription} wurde nicht persistent gefunden. Storage: ${JSON.stringify(stored).slice(0, 1600)}`);
  }
};

const openSettings = async (page) => {
  await page.getByRole('tab', { name: 'Einstellungen öffnen' }).click();
  await expectVisible(page.getByRole('heading', { name: 'Einstellungen', exact: true }), 'Einstellungen');
  await expectVisible(page.getByText('Datensicherung', { exact: true }), 'Datensicherung');
};

const exportBackup = async (page) => {
  await openSettings(page);
  await page.getByRole('button', { name: 'Datensicherung exportieren', exact: true }).click();
  await expectVisible(page.getByRole('heading', { name: 'Datensicherung exportieren', exact: true }), 'Datensicherung Export');
  const backupText = await page.getByLabel('Datensicherungs-JSON', { exact: true }).inputValue();
  await page.getByRole('button', { name: 'Export der Datensicherung schließen' }).click();
  await expectHidden(page.getByRole('heading', { name: 'Datensicherung exportieren', exact: true }), 'Datensicherung Export geschlossen');
  return backupText;
};

const openBackupImport = async (page) => {
  await openSettings(page);
  await page.getByRole('button', { name: 'Datensicherung importieren', exact: true }).click();
  await expectVisible(page.getByRole('heading', { name: 'Datensicherung importieren', exact: true }), 'Datensicherung Import');
  return page.getByLabel('Datensicherungs-JSON einfügen', { exact: true });
};

const assertCardioEntry = async (page, label) => {
  await page.getByRole('tab', { name: 'Cardio öffnen' }).click();
  await expectVisible(page.getByRole('heading', { name: 'Cardio', exact: true }), `${label} Cardio`);
  await expectVisible(page.getByText(CARDIO_NOTE, { exact: true }), `${label} Cardio-Notiz`);
  await expectVisible(page.getByText(`${CARDIO_CALORIES} kcal`, { exact: true }).last(), `${label} Cardio-Kalorien`);
};

const createCardioEntry = async (page) => {
  await page.getByRole('tab', { name: 'Cardio öffnen' }).click();
  await expectVisible(page.getByRole('heading', { name: 'Cardio', exact: true }), 'Cardio');
  await page.getByRole('radio', { name: 'Gehen auswählen' }).click();
  await page.getByLabel('Distanz in Kilometern', { exact: true }).fill('5,25');
  await page.getByLabel('Dauer in Minuten', { exact: true }).fill('45');
  await page.getByLabel('Kalorien optional', { exact: true }).fill(String(CARDIO_CALORIES));
  await page.getByLabel('Notiz zur Cardio-Einheit', { exact: true }).fill(CARDIO_NOTE);
  await page.getByRole('button', { name: 'Cardio speichern', exact: true }).click();
  await expectVisible(page.getByText('Gehen gespeichert.', { exact: true }), 'Cardio gespeichert');
  await assertCardioEntry(page, 'Gespeicherter');
  await waitForStorage(
    page,
    'Cardio-Eintrag',
    'cardio',
    CARDIO_NOTE
  );
};

const proveInvalidBackupIsNonDestructive = async (page) => {
  const importInput = await openBackupImport(page);
  await importInput.fill(JSON.stringify({ schema: 'foreign-app', version: 1, data: {} }));
  await page.getByRole('button', { name: 'Datensicherung prüfen', exact: true }).click();
  await expectVisible(page.getByText(/keine vollständige GymApp-Datensicherung/), 'Fremdes Backup abgelehnt');
  await expectHidden(page.getByRole('button', { name: 'Import jetzt bestätigen', exact: true }), 'Keine Bestaetigung fuer invalides Backup');
  await page.getByRole('button', { name: 'Import der Datensicherung abbrechen' }).click();
  await assertCardioEntry(page, 'Nach invalidem Backup erhaltener');
};

const importConfirmedBackup = async (page, backupText) => {
  const importInput = await openBackupImport(page);
  await importInput.fill(backupText);
  await page.getByRole('button', { name: 'Datensicherung prüfen', exact: true }).click();
  await expectVisible(page.getByText('Geprüfte Importvorschau', { exact: true }), 'Gepruefte Importvorschau');
  await expectVisible(page.getByText(/Cardio: 1/), 'Importvorschau Cardio-Anzahl');
  await expectVisible(page.getByText('Die Bestätigung ersetzt jetzt die entsprechenden lokalen App-Daten.', { exact: true }), 'Import-Ersetzungswarnung');
  await page.getByRole('button', { name: 'Import jetzt bestätigen', exact: true }).click();
  await expectVisible(page.getByText(/Datensicherung bestätigt und importiert:.*1 Cardio/), 'Backup bestaetigt importiert');
  await waitForStorage(
    page,
    'Importierter Cardio-Eintrag',
    'cardio',
    CARDIO_NOTE
  );
};

const createConfirmedActiveSession = async (page) => {
  await page.getByRole('tab', { name: 'Plan öffnen' }).click();
  await expectVisible(page.getByText('Muskel auswählen'), 'Planer');
  await page.getByRole('button', { name: 'Leeres Training manuell zusammenstellen', exact: true }).click();
  await expectVisible(page.getByText('Aktives Training', { exact: true }), 'Leeres aktives Training');
  await page.getByText('Übung hinzufügen', { exact: true }).click();
  await expectVisible(page.getByPlaceholder(EXERCISE_SEARCH_PLACEHOLDER, { exact: true }), 'Session Uebungssuche');
  await page.getByPlaceholder(EXERCISE_SEARCH_PLACEHOLDER, { exact: true }).fill(ACTIVE_EXERCISE);
  await page.getByLabel(`${ACTIVE_EXERCISE} zum Training hinzufügen`, { exact: true }).click();
  await expectVisible(page.getByText(ACTIVE_EXERCISE, { exact: true }), 'Dips in aktiver Session');
  await page.getByLabel(`${ACTIVE_EXERCISE} Satz 1 Wiederholungen`, { exact: true }).fill(ACTIVE_REPS);
  const confirmButton = page.getByRole('button', { name: `${ACTIVE_EXERCISE} Satz 1 bestätigen`, exact: true });
  await confirmButton.click();
  await expectVisible(page.getByRole('button', { name: `${ACTIVE_EXERCISE} Satz 1 bestätigen`, pressed: true }), 'Explizit bestaetigter Satz');
  await expectVisible(page.getByLabel('Satzfortschritt: 1 von 1 Sätzen erfasst', { exact: true }), 'Satzfortschritt nach Bestaetigung');

  await waitForStorage(
    page,
    'Bestaetigte aktive Session',
    'active-session',
    ACTIVE_REPS
  );
};

const assertActiveSessionRestored = async (page) => {
  await expectVisible(page.getByText('Aktives Training', { exact: true }), 'Wiederhergestelltes aktives Training');
  await expectVisible(page.getByText(/1 erfasster Satzwert wurde aus der lokalen Sicherung geladen\./), 'Hinweis auf wiederhergestellte Satzwerte');
  const reps = await page.getByLabel(`${ACTIVE_EXERCISE} Satz 1 Wiederholungen`, { exact: true }).inputValue();
  if (reps !== ACTIVE_REPS) fail(`Wiederhergestellte Wiederholungen stimmen nicht: ${reps}`);
  await expectVisible(
    page.getByRole('button', { name: `${ACTIVE_EXERCISE} Satz 1 bestätigen`, pressed: true }),
    'Wiederhergestellter Satz bleibt bestaetigt'
  );
  await expectVisible(page.getByLabel('Satzfortschritt: 1 von 1 Sätzen erfasst', { exact: true }), 'Wiederhergestellter Satzfortschritt');
};

const proveSaveFailureIsVisible = async (page) => {
  await page.evaluate(() => {
    window.__originalSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function blockedSetItem() {
      throw new DOMException('Speicher voll (Test)', 'QuotaExceededError');
    };
  });
  await page.getByRole('tab', { name: 'Cardio öffnen' }).click();
  await page.getByRole('radio', { name: 'Gehen auswählen' }).click();
  await page.getByLabel('Distanz in Kilometern', { exact: true }).fill('2');
  await page.getByLabel('Dauer in Minuten', { exact: true }).fill('20');
  await page.getByLabel('Notiz zur Cardio-Einheit', { exact: true }).fill('Speicherfehler-Test');
  await page.getByRole('button', { name: 'Cardio speichern', exact: true }).click();
  await expectVisible(page.getByTestId('save-error-banner'), 'Speicherfehler-Banner');
  await expectVisible(page.getByText('Speichern fehlgeschlagen', { exact: true }), 'Speicherfehler-Titel');
  await page.evaluate(() => { Storage.prototype.setItem = window.__originalSetItem; });
  await page.getByRole('button', { name: 'Erneut speichern', exact: true }).click();
  await expectHidden(page.getByTestId('save-error-banner'), 'Speicherfehler-Banner nach erfolgreichem Speichern');
  await waitForStorage(page, 'Cardio nach Retry gespeichert', 'cardio', 'Speicherfehler-Test');
};

const main = async () => {
  const browser = await chromium.launch({ channel: CHANNEL, headless: true });
  const page = await browser.newPage({ viewport: VIEWPORT, isMobile: true });
  const logs = [];
  const pageErrors = [];

  page.on('console', (message) => {
    if (['error', 'warning', 'warn'].includes(message.type())) logs.push({ type: message.type(), text: message.text() });
  });
  page.on('pageerror', (error) => pageErrors.push(error.message));

  try {
    await page.goto(APP_URL, { waitUntil: 'networkidle' });
    await page.evaluate(() => window.localStorage.clear());
    await page.reload({ waitUntil: 'networkidle' });
    await closeFirstLaunchOnboarding(page, 'Erststart');
    await expectVisible(page.getByRole('tab', { name: 'Start öffnen', selected: true }), 'Home');

    await createCardioEntry(page);
    await proveInvalidBackupIsNonDestructive(page);
    const backupText = await exportBackup(page);
    const backup = JSON.parse(backupText);
    const backedUpCardio = backup?.data?.cardioSessions?.find((session) => session.notes === CARDIO_NOTE);
    if (!backedUpCardio || backedUpCardio.calories !== CARDIO_CALORIES || backedUpCardio.distanceKm !== 5.25) {
      fail(`Backup enthaelt Cardio nicht exakt: ${JSON.stringify(backedUpCardio)}`);
    }

    await page.evaluate(() => window.localStorage.clear());
    await page.reload({ waitUntil: 'networkidle' });
    await closeFirstLaunchOnboarding(page, 'Nach echtem Storage-Clear');
    await page.getByRole('tab', { name: 'Cardio öffnen' }).click();
    await expectVisible(page.getByText('Noch keine Cardio-Einheit', { exact: true }), 'Cardio nach Storage-Clear leer');

    await importConfirmedBackup(page, backupText);
    await page.reload({ waitUntil: 'networkidle' });
    await closeFirstLaunchOnboarding(page, 'Nach Backup-Import');
    await assertCardioEntry(page, 'Nach Import und Reload wiederhergestellter');

    await proveSaveFailureIsVisible(page);

    await createConfirmedActiveSession(page);
    await page.reload({ waitUntil: 'networkidle' });
    await closeFirstLaunchOnboarding(page, 'Aktive Session Reload');
    await assertActiveSessionRestored(page);
    await expectNoHorizontalOverflow(page, 'Wiederhergestellte aktive Session bei 360px');

    const noisyLogs = logs.filter((entry) => !entry.text.includes('props.pointerEvents is deprecated'));
    if (noisyLogs.length > 0) fail(`Console enthaelt Warnungen/Fehler: ${JSON.stringify(noisyLogs, null, 2)}`);
    if (pageErrors.length > 0) fail(`Page errors: ${JSON.stringify(pageErrors, null, 2)}`);

    console.log(JSON.stringify({
      ok: true,
      url: APP_URL,
      viewport: VIEWPORT,
      checked: [
        'invalid-backup-does-not-delete-cardio',
        'backup-requires-preview-confirmation',
        'cardio-export-storage-clear-import-reload',
        'active-session-confirmed-set-persists-over-reload',
        'active-session-exact-value-recovery',
        'save-failure-banner-and-retry',
        'state-recovery-mobile-no-horizontal-overflow',
        'console-and-pageerror-clean',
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
