import { chromium } from 'playwright';
import os from 'node:os';
import path from 'node:path';

const APP_URL = process.env.GYMAPP_URL || process.env.GYM_APP_URL || 'http://localhost:8090';
const CHANNEL = process.env.PLAYWRIGHT_CHANNEL || 'chrome';
const MOBILE_SCREENSHOT_PATH = path.join(os.tmpdir(), 'gymapp-planner-mobile.png');
const MOBILE_REPORT_SCREENSHOT_PATH = path.join(os.tmpdir(), 'gymapp-report-mobile.png');
const MOBILE_DATA_SCREENSHOT_PATH = path.join(os.tmpdir(), 'gymapp-data-mobile.png');
const EXERCISE_SEARCH_PLACEHOLDER = 'Übung, Muskel oder Equipment suchen';

const fail = (message) => {
  throw new Error(message);
};

const expectVisible = async (locator, label) => {
  if (!(await locator.isVisible())) {
    fail(`${label} ist nicht sichtbar.`);
  }
};

const expectVisibleSoon = async (locator, label, timeout = 5000) => {
  try {
    await locator.waitFor({ state: 'visible', timeout });
  } catch {
    fail(`${label} ist nicht sichtbar.`);
  }
};

const expectHidden = async (locator, label) => {
  if (await locator.isVisible()) {
    fail(`${label} sollte nicht sichtbar sein.`);
  }
};

const expectHiddenSoon = async (locator, label, timeout = 5000) => {
  try {
    await locator.waitFor({ state: 'hidden', timeout });
  } catch {
    fail(`${label} sollte nicht sichtbar sein.`);
  }
};

const closeFirstLaunchOnboarding = async (page, label = 'First-launch') => {
  await expectVisibleSoon(page.getByText('Ziele einrichten', { exact: true }), `${label} Onboarding`);
  await expectVisibleSoon(page.getByLabel('Profil einrichten, Schritt 1 von 3: Profil & Ziel', { exact: true }), `${label} Onboarding Schrittanzeige`);
  await page.getByRole('button', { name: 'Profil-Dialog schließen' }).click();
  await expectHiddenSoon(page.getByText('Ziele einrichten', { exact: true }), `${label} Onboarding nach Schließen`);
};

const expectAnyVisible = async (locator, label) => {
  const count = await locator.count();
  for (let index = 0; index < count; index += 1) {
    if (await locator.nth(index).isVisible()) return;
  }
  fail(`${label} ist nicht sichtbar.`);
};

const expectNoHorizontalOverflow = async (page, label) => {
  const overflow = await page.evaluate(() => {
    const root = document.documentElement;
    const body = document.body;
    return Math.max(root.scrollWidth - root.clientWidth, body.scrollWidth - body.clientWidth);
  });
  if (overflow > 2) {
    fail(`${label} hat horizontalen Overflow: ${overflow}px.`);
  }
};

const expectReportFullScreen = async (page, label) => {
  const viewport = page.viewportSize();
  const box = await page.getByTestId('workout-report-screen').boundingBox();
  if (!viewport || !box) {
    fail(`${label} konnte nicht gemessen werden.`);
  }

  if (box.width < viewport.width * 0.98 || box.height < viewport.height * 0.96) {
    fail(`${label} ist nicht fullscreen: ${Math.round(box.width)}x${Math.round(box.height)} bei Viewport ${viewport.width}x${viewport.height}.`);
  }
};

const pickWholeMuscle = async (page, muscle) => {
  await page.getByText(muscle, { exact: true }).click();
  await expectVisible(page.getByText(`${muscle} auswählen`, { exact: true }), `${muscle}-Picker`);
  await expectVisible(page.getByRole('heading', { name: `${muscle} auswählen`, exact: true }), `${muscle}-Picker Heading`);
  await expectVisible(page.getByLabel(`${muscle} gesamt auswählen`, { exact: true }), `${muscle} Gesamt-Button`);
  await page.getByLabel(`${muscle} gesamt auswählen`, { exact: true }).click();
  await expectVisible(page.getByRole('button', { name: 'Muskel-Auswahl abbrechen' }), `${muscle}-Picker Abbrechen-Button`);
  await page.getByRole('button', { name: 'Auswahl anwenden' }).click();
  await expectAnyVisible(page.getByText(`${muscle} gesamt`, { exact: true }), `${muscle} ausgewaehlt`);
};

const main = async () => {
  const browser = await chromium.launch({ channel: CHANNEL, headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const logs = [];
  const mobileLogs = [];

  page.on('console', (message) => {
    if (['error', 'warning', 'warn'].includes(message.type())) {
      logs.push({ type: message.type(), text: message.text() });
    }
  });

  try {
    await page.goto(APP_URL, { waitUntil: 'networkidle' });
    await closeFirstLaunchOnboarding(page);
    await expectVisible(page.getByRole('tab', { name: 'Start öffnen', selected: true }), 'Home');
    await expectVisible(page.getByRole('tab', { name: 'Start öffnen', selected: true }), 'Start-Tab Accessibility-Label');
    await expectVisible(page.getByRole('tab', { name: 'Plan öffnen' }), 'Plan-Tab Accessibility-Label');
    await expectVisible(page.getByRole('tab', { name: 'Essen öffnen' }), 'Essen-Tab Accessibility-Label');
    await expectVisible(page.getByRole('tab', { name: 'Daten öffnen' }), 'Daten-Tab Accessibility-Label');
    await expectVisible(page.getByRole('tab', { name: 'Einstellungen öffnen' }), 'Einstellungen-Tab Accessibility-Label');

    await page.getByRole('tab', { name: 'Daten öffnen' }).click();
    await expectVisible(page.getByRole('tab', { name: 'Daten öffnen', selected: true }), 'Daten-Tab leer ausgewaehlt');
    await expectVisible(page.getByRole('heading', { name: 'Noch keine Trainingsdaten', exact: true }), 'Daten fokussierter Leerzustand');
    await expectVisible(page.getByText('Schließe dein erstes Training mit erfassten Sätzen ab. Danach siehst du hier Verlauf, Belastung und Bestleistungen.', { exact: true }), 'Daten Leerzustand erklaert naechsten Schritt');
    await expectVisible(page.getByRole('button', { name: 'Training im Planer starten', exact: true }), 'Daten Leerzustand CTA');
    await expectHidden(page.getByLabel(/Datenübersicht Woche: 0 Einheiten/), 'Daten unterdrueckt leere Null-KPI-Karte');
    await expectHidden(page.getByText('Noch keine Rekorde vorhanden', { exact: true }), 'Daten unterdrueckt redundante leere Bestleistungen');
    await expectHidden(page.getByText('Beende ein Workout', { exact: false }), 'Daten altes Workout-Wording');
    await page.getByRole('tab', { name: 'Start öffnen' }).click();
    await expectVisible(page.getByRole('tab', { name: 'Start öffnen', selected: true }), 'Start-Tab nach leerer Datenansicht');

    await page.getByRole('tab', { name: 'Plan öffnen' }).click();
    await expectVisible(page.getByRole('tab', { name: 'Plan öffnen', selected: true }), 'Plan-Tab ausgewaehlt');
    await expectVisible(page.getByText('Muskel auswählen'), 'Muskel-Auswahl');
    await expectVisible(page.getByText('Equipment-Filter', { exact: true }), 'deutscher Equipment-Filter-Titel');
    await expectHidden(page.getByText('Equipment Filter', { exact: true }), 'englischer Equipment-Filter-Titel');
    await expectVisible(page.getByLabel('Körpergewicht im Equipment-Filter auswählen', { exact: true }), 'Equipment-Filter Chip-Label');
    await expectVisible(page.getByText('Vorne', { exact: true }), 'deutsches Koerpermodell-Vorne-Label');
    await expectVisible(page.getByText('Hinten', { exact: true }), 'deutsches Koerpermodell-Hinten-Label');
    await expectHidden(page.getByText('Front', { exact: true }), 'englisches Koerpermodell-Front-Label');
    await expectHidden(page.getByText('Back', { exact: true }), 'englisches Koerpermodell-Back-Label');
    await expectVisible(page.getByLabel('Vorderseite des Körpermodells anzeigen', { exact: true }), 'Koerpermodell Vorderseite-Label');
    await expectVisible(page.getByLabel('Rückseite des Körpermodells anzeigen', { exact: true }), 'Koerpermodell Rueckseite-Label');
    await page.getByLabel('Rückseite des Körpermodells anzeigen', { exact: true }).click();
    await expectVisible(page.getByRole('tab', { name: 'Rückseite des Körpermodells anzeigen', selected: true }), 'Koerpermodell Rueckseite ausgewaehlt');
    await page.getByLabel('Vorderseite des Körpermodells anzeigen', { exact: true }).click();
    await expectVisible(page.getByRole('button', { name: 'Brust am Körpermodell auswählen' }), 'Koerpermodell Brust-Hitzone Label');
    await expectVisible(page.getByText('Regenerationshinweis', { exact: true }), 'Regenerationshinweis');
    await expectHidden(page.getByText('Wochenplan', { exact: true }), 'alter Wochenplan');
    await expectVisible(page.getByLabel('Übung im Planer suchen', { exact: true }), 'Planer-Uebungssuche-Label');
    await page.getByLabel('Übung im Planer suchen', { exact: true }).fill('dips');
    await expectVisible(page.getByRole('button', { name: 'Übungssuche leeren' }), 'Planer-Uebungssuche-Leeren');
    await page.getByRole('button', { name: 'Übungssuche leeren' }).click();

    await page.getByLabel('Körpergewicht im Equipment-Filter auswählen', { exact: true }).click();
    await expectVisible(page.getByLabel('Equipment-Filter löschen', { exact: true }), 'Equipment-Filter Loeschen-Label');
    await pickWholeMuscle(page, 'Brust');
    const chestHitZone = page.getByRole('button', { name: 'Brust am Körpermodell auswählen' });
    await expectVisible(chestHitZone, 'Koerpermodell Brust-Hitzone nach Auswahl');
    await expectVisible(page.getByRole('button', { name: 'Brust am Körpermodell auswählen', pressed: true }), 'Koerpermodell Brust-Hitzone gedrueckt');
    await pickWholeMuscle(page, 'Beine');
    await expectVisible(page.getByLabel('Muskel-Auswahl zurücksetzen', { exact: true }), 'Muskel-Auswahl Reset-Label');

    await expectVisible(page.getByText('Trainingsvorschlag', { exact: true }), 'Trainingsvorschlag');
    await expectVisible(page.getByText('Verteilt auf 2 Zielbereiche', { exact: true }), 'Planer Mehrmuskel-Verteilung');
    await expectVisible(
      page.getByLabel(/Trainingsvorschlag Verteilung: Brust: 2 Üb\., \d+ Sätze\. Beine: 2 Üb\., \d+ Sätze\./),
      'Planer Mehrmuskel-Verteilung Accessibility-Label'
    );
    await expectVisible(page.getByRole('button', { name: /Empfohlenes Training mit \d+ Übungen starten/ }), 'Empfohlenes Training starten');
    await page.getByRole('button', { name: /Alternativen anzeigen$/ }).first().click();
    await expectVisible(page.getByRole('heading', { name: 'Alternativen', exact: true }), 'Alternativen-Dialog Heading');
    await expectVisible(page.getByRole('button', { name: 'Alternativen schließen' }), 'Alternativen-Dialog-Schliessen');
    await expectVisible(page.getByLabel(/ Alternative, /).first(), 'Alternativen-Dialog-Option-Label');
    await page.getByRole('button', { name: 'Alternativen schließen' }).click();
    await expectHiddenSoon(page.getByRole('button', { name: 'Alternativen schließen' }), 'Alternativen-Dialog geschlossen');
    await page.getByText('Tauschen', { exact: true }).first().click();
    await expectVisible(page.getByRole('heading', { name: 'Übung tauschen', exact: true }), 'Tauschdialog Heading');
    await expectAnyVisible(page.getByText(/Gleicher Bereich|Gleiche Muskelgruppe/), 'Tauschoption Zielbereich-Grund');
    await expectVisible(page.getByText('Dein Equipment', { exact: true }).first(), 'Tauschoption Equipment-Grund');
    await expectVisible(page.getByRole('button', { name: /als Alternative übernehmen.*Dein Equipment/ }).first(), 'Tauschoption mit Ranking-Grund');
    await page.getByRole('button', { name: /als Alternative übernehmen/ }).first().click();
    await expectVisible(page.getByText('Ausgetauscht', { exact: true }), 'ausgetauschte Uebung');

    await page.getByRole('button', { name: /Empfohlenes Training mit \d+ Übungen starten/ }).click();
    await expectVisible(page.getByText('Aktives Training'), 'Aktives Training');
    await expectVisible(page.getByText('Brust gesamt + Beine gesamt Fokus', { exact: true }), 'Workout mit Fokus');
    await expectVisible(page.getByText(/Sätze erfasst$/).first(), 'Active-Session erfasst Summary-Label');
    await expectHidden(page.getByText('Geloggte', { exact: true }), 'Active-Session altes Geloggte-Summary-Label');
    await expectHidden(page.getByText('Nächster Satz', { exact: true }), 'kuenstlicher Naechster-Satz-Flow');
    await expectHidden(page.getByText('Satz abhaken', { exact: true }), 'Satz-Abhakpflicht');
    const suggestedExerciseRemoveButtons = page.getByRole('button', { name: / aus Training entfernen$/ });
    const suggestedExerciseCount = await suggestedExerciseRemoveButtons.count();
    if (suggestedExerciseCount < 2) {
      fail(`Der empfohlene Plan wurde nicht vollständig in die aktive Einheit übernommen. Übungen=${suggestedExerciseCount}`);
    }
    for (let index = 0; index < suggestedExerciseCount; index += 1) {
      const removeButton = page.getByRole('button', { name: / aus Training entfernen$/ }).first();
      const removeLabel = await removeButton.getAttribute('aria-label');
      if (!removeLabel) fail('Entfernen-Label einer vorgeschlagenen Übung fehlt.');
      await removeButton.click();
      await expectHiddenSoon(page.getByRole('button', { name: removeLabel, exact: true }), `Vorgeschlagene Übung ${index + 1} entfernt`);
    }
    await expectVisible(page.getByRole('button', { name: 'Training als Vorlage speichern', disabled: true }), 'Session-Vorlage-Button leer disabled');

    await page.getByText('Übung hinzufügen', { exact: true }).click();
    await expectVisible(page.getByRole('heading', { name: 'Übung hinzufügen', exact: true }), 'Session-Uebung-hinzufuegen Heading');
    await expectVisible(page.getByText('Empfohlen für dieses Training', { exact: true }), 'Session-Vorschlaege');
    await expectVisible(page.getByText('Körpergewicht', { exact: true }).first(), 'Equipment-Filter in Vorschlaegen');
    await expectVisible(page.getByLabel('Übung suchen', { exact: true }), 'Session-Uebungssuche-Label');
    await expectVisible(page.getByPlaceholder(EXERCISE_SEARCH_PLACEHOLDER, { exact: true }), 'Session-Uebungssuche konkreter Placeholder');
    await expectVisible(page.getByRole('button', { name: 'Übung-hinzufügen-Dialog schließen' }), 'Session-Uebung-hinzufuegen Schliessen');
    await expectVisible(page.getByRole('tab', { name: 'Übungstyp Alle anzeigen', selected: true }), 'Session-Uebungstyp Alle selected');
    await expectVisible(page.getByRole('tab', { name: 'Übungstyp Verbund anzeigen' }), 'Session-Uebungstyp Verbund Label');
    await page.getByRole('tab', { name: 'Übungstyp Isolation anzeigen' }).click();
    await expectVisible(page.getByRole('tab', { name: 'Übungstyp Isolation anzeigen', selected: true }), 'Session-Uebungstyp Isolation selected');
    await page.getByRole('tab', { name: 'Übungstyp Alle anzeigen' }).click();
    await expectVisible(page.getByRole('button', { name: 'Dips Übungskarte öffnen', exact: true }), 'Session-Uebungskarte-Label');

    await page.getByLabel('Dips zum Training hinzufügen', { exact: true }).click();
    await expectVisible(page.getByText('Dips', { exact: true }), 'Dips hinzugefuegt');
    await expectHiddenSoon(page.getByText('Empfohlen für dieses Training', { exact: true }), 'Session-Uebung-hinzufuegen geschlossen');
    await expectVisible(page.getByRole('button', { name: 'Dips aus Training entfernen' }), 'Session-Uebung-entfernen');
    await page.getByRole('button', { name: 'Dips aus Training entfernen' }).click();
    await expectHiddenSoon(page.getByRole('button', { name: 'Dips aus Training entfernen' }), 'Session-Uebung-entfernt');
    await expectVisible(page.getByRole('button', { name: 'Training als Vorlage speichern', disabled: true }), 'Session-Vorlage-Button nach Uebung-entfernen disabled');
    await page.getByText('Übung hinzufügen', { exact: true }).click();
    await expectVisible(page.getByText('Empfohlen für dieses Training', { exact: true }), 'Session-Vorschlaege nach Uebung-entfernen');
    await page.getByLabel('Dips zum Training hinzufügen', { exact: true }).click();
    await expectHiddenSoon(page.getByText('Empfohlen für dieses Training', { exact: true }), 'Session-Uebung-hinzufuegen nach Entfernen geschlossen');
    await page.getByPlaceholder('Wdh.').first().fill('1');
    await page.getByRole('button', { name: 'Dips aus Training entfernen' }).click();
    await expectVisible(page.getByRole('heading', { name: 'Übung entfernen?', exact: true }), 'Session-Uebung-entfernen Heading');
    await expectVisible(page.getByRole('button', { name: 'Übung im Training behalten' }), 'Session-Uebung-entfernen-behalten');
    await expectVisible(page.getByRole('button', { name: 'Dips aus Training entfernen bestätigen' }), 'Session-Uebung-entfernen-bestaetigen');
    await page.getByRole('button', { name: 'Übung im Training behalten' }).click();
    await expectHiddenSoon(page.getByRole('button', { name: 'Übung im Training behalten' }), 'Session-Uebung-entfernen-Dialog geschlossen');
    await page.getByPlaceholder('Wdh.').first().fill('');
    await expectVisible(page.getByRole('button', { name: 'Training als Vorlage speichern' }), 'Session-Vorlage-Button');
    await page.getByRole('button', { name: 'Training als Vorlage speichern' }).click();
    await expectVisible(page.getByLabel('Name der Trainingsvorlage', { exact: true }), 'Session-Vorlage-Name-Label');
    await page.getByLabel('Name der Trainingsvorlage', { exact: true }).fill('');
    await expectVisibleSoon(page.getByRole('button', { name: 'Trainingsvorlage speichern', disabled: true }), 'Session-Vorlage-Speichern disabled');
    await page.getByLabel('Name der Trainingsvorlage', { exact: true }).fill('Brust gesamt + Beine gesamt Training');
    await expectVisible(page.getByRole('button', { name: 'Trainingsvorlage speichern' }), 'Session-Vorlage-Speichern-Label');
    await page.getByRole('button', { name: 'Vorlagen-Dialog abbrechen' }).click();
    await expectHiddenSoon(page.getByLabel('Name der Trainingsvorlage', { exact: true }), 'Session-Vorlage-Dialog geschlossen');
    await expectVisible(page.getByText('Erfasse mindestens einen Satzwert, bevor du das Training fertigstellst.', { exact: true }), 'Finish-Hinweis ohne Satz');
    await expectVisible(page.getByRole('button', { name: 'Training fertigstellen', disabled: true }), 'Training-Fertig disabled ohne Satz');
    await expectVisible(page.getByRole('button', { name: 'Dips Übungsdetails öffnen', exact: true }), 'Session-Uebungsdetails-Label');
    await expectVisible(page.getByRole('button', { name: 'Dips nach oben verschieben', exact: true, disabled: true }), 'Session-Uebung-hoch-disabled');
    await expectVisible(page.getByRole('button', { name: 'Dips nach unten verschieben', exact: true, disabled: true }), 'Session-Uebung-runter-disabled');
    await expectHidden(page.getByText('Reserve', { exact: true }), 'Active-Session Reserve-Spalte');
    if (await page.getByPlaceholder('0-5').count() > 0) {
      fail('Active-Session zeigt noch die alte Reserve-Eingabe 0-5.');
    }
    await expectVisible(page.getByRole('button', { name: 'Dips Satz 1 entfernen', disabled: true }), 'Session-einziger-Satz-entfernen-disabled');
    await page.getByRole('button', { name: 'Satz zu Dips hinzufügen', exact: true }).click();
    await expectVisible(page.getByLabel('Dips Satz 2 Wiederholungen', { exact: true }), 'Session-zweiter-Satz-Wiederholungen');
    await expectVisible(page.getByRole('button', { name: 'Dips Satz 2 entfernen' }), 'Session-zweiter-Satz-entfernen');
    await page.getByRole('button', { name: 'Dips Satz 2 entfernen' }).click();
    await expectHiddenSoon(page.getByLabel('Dips Satz 2 Wiederholungen', { exact: true }), 'Session-zweiter-Satz-entfernt');

    await page.getByLabel('Dips Details anzeigen', { exact: true }).click();
    await expectVisible(page.getByRole('heading', { name: 'Dips', exact: true }), 'Uebungsdetails Heading');
    await expectVisible(page.getByText('Bewegungsablauf', { exact: true }), 'lokaler Bewegungsablauf');
    await expectVisible(page.getByRole('button', { name: 'Übungsdetails schließen' }).first(), 'Uebungsdetails Schliessen-Label');
    await page.getByRole('tab', { name: 'Bewegungsframe Start anzeigen' }).click();
    await expectVisible(page.getByRole('tab', { name: 'Bewegungsframe Start anzeigen', selected: true }), 'Bewegungsframe Start selected');
    await page.getByRole('tab', { name: 'Bewegungsframe Mitte anzeigen' }).click();
    await expectVisible(page.getByRole('tab', { name: 'Bewegungsframe Mitte anzeigen', selected: true }), 'Bewegungsframe Mitte selected');
    await expectVisible(page.getByRole('tab', { name: 'Bewegungsframe Ende anzeigen' }), 'Bewegungsframe Ende-Label');
    await expectHidden(page.getByText('Referenzbilder', { exact: true }), 'Referenzbilder');
    await expectVisible(page.getByText('Kurz erklärt', { exact: true }), 'Kurzbeschreibung');
    await expectVisible(page.getByText('Körpergewichtsübung am Barren', { exact: false }).first(), 'polierte Uebungsbeschreibung');
    await expectVisible(page.getByText('Verbundübung', { exact: true }).first(), 'Glossar-Begriff');
    await page.getByRole('button', { name: 'Verbundübung Begriff erklären' }).click();
    await expectVisible(page.getByRole('heading', { name: 'Verbundübung', exact: true }), 'Glossar-Begriff Heading');
    await expectVisible(page.getByText('Basisübungen', { exact: false }), 'Glossar-Erklaerung');
    await expectVisible(page.getByLabel('Begriffserklärung schließen', { exact: true }), 'Begriffserklaerung Schliessen-Label');
    await page.getByLabel('Begriffserklärung schließen', { exact: true }).click();
    await expectHidden(page.getByText('Lokaler Frame-Satz', { exact: false }), 'generischer Frame-Satz');
    await expectHidden(page.getByText('Kniebeuge-Muster', { exact: true }), 'generisches Strichmaennchen-Profil');
    await page.getByRole('button', { name: 'Übungsdetails schließen' }).first().click();

    await page.getByPlaceholder('Wdh.').first().fill('7');
    await page.getByRole('button', { name: 'Dips Satz 1 bestätigen', exact: true }).click();
    await expectVisible(page.getByRole('button', { name: 'Dips Satz 1 bestätigen', pressed: true }), 'Dips Satz explizit bestaetigt');
    await page.getByLabel('Dips im Training tauschen', { exact: true }).click();
    await expectVisible(page.getByRole('heading', { name: 'Übung tauschen', exact: true }), 'Session-Tauschdialog Heading');
    await expectVisible(page.getByRole('button', { name: 'Übungstausch abbrechen' }), 'Session-Tauschdialog Abbrechen');
    await expectVisible(page.getByText('Dein Equipment', { exact: true }).first(), 'Session-Tauschoption Equipment-Grund');
    await expectVisible(page.getByRole('button', { name: /als Ersatz übernehmen.*Dein Equipment/ }).first(), 'Session-Ersatzoption mit Ranking-Grund');
    await page.getByRole('button', { name: /als Ersatz übernehmen/ }).first().click();
    await expectVisible(page.getByRole('heading', { name: 'Satzwerte übernehmen?', exact: true }), 'Session-Tausch-geloggte-Werte-Heading');
    await expectVisible(page.getByText(/damit deine Satzwerte erhalten bleiben\./), 'Session-Tausch Satzwerte-erhalten-Copy');
    await expectHidden(page.getByText(/dein Log sichtbar bleibt/), 'Session-Tausch alte Log-Copy');
    await expectVisible(page.getByRole('button', { name: 'Ersatzliste weiter anzeigen' }), 'Session-Tausch-geloggte-Werte-zurueck');
    await expectVisible(page.getByRole('button', { name: /Dips zu .* tauschen und Satzwerte übernehmen/ }), 'Session-Tausch-geloggte-Werte-uebernehmen');
    await page.getByRole('button', { name: 'Ersatzliste weiter anzeigen' }).click();
    await expectHiddenSoon(page.getByText('Satzwerte übernehmen?', { exact: true }), 'Session-Tausch-geloggte-Werte-Dialog geschlossen');
    await page.getByRole('button', { name: /als Ersatz übernehmen/ }).first().click();
    await page.getByRole('button', { name: /Dips zu .* tauschen und Satzwerte übernehmen/ }).click();
    await expectVisible(page.getByText('Ausgetauscht von Dips', { exact: true }), 'Session-Uebung ersetzt');
    const carriedSwapReps = await page.getByPlaceholder('Wdh.').first().inputValue();
    if (carriedSwapReps !== '7') {
      fail(`Geloggte Satzwerte wurden beim Tausch nicht uebernommen. Wdh.=${carriedSwapReps}`);
    }

    await page.getByPlaceholder('Wdh.').first().fill('12');
    const replacementTitle = await page.getByRole('button', { name: / Satz 1 bestätigen$/ }).first().getAttribute('aria-label');
    if (!replacementTitle) fail('Bestaetigungslabel der getauschten Uebung fehlt.');
    await page.getByRole('button', { name: replacementTitle, exact: true }).click();
    await expectVisible(page.getByRole('button', { name: replacementTitle, pressed: true }), 'Getauschter Satz explizit bestaetigt');

    await expectVisible(page.getByRole('button', { name: 'Training fertigstellen' }), 'Training-Fertig mit Satzwert');
    await page.getByRole('button', { name: 'Training fertigstellen' }).click();
    await expectVisible(page.getByText('Trainingsreport', { exact: true }), 'Trainingsreport');
    await expectVisible(page.getByRole('heading', { name: 'Trainingsreport', exact: true }), 'Trainingsreport Heading');
    await expectVisible(page.getByRole('button', { name: 'Trainingsreport schließen' }).first(), 'Trainingsreport Schliessen-Button');
    await expectVisible(page.getByLabel(/Trainingsreport Zusammenfassung:/), 'Trainingsreport Zusammenfassung Accessibility-Label');
    await expectVisible(page.getByLabel(/Trainingsreport Belastung:/), 'Trainingsreport Belastung Accessibility-Label');
    await expectVisible(page.getByText('Stärkste Zielbereiche', { exact: true }), 'Trainingsreport Zielbereich-Titel');
    await expectHidden(page.getByText('Top Zielmuskeln', { exact: true }), 'Trainingsreport alter Zielmuskel-Titel');
    await expectVisible(page.getByText(/% Belastung/).first(), 'Trainingsreport Zielmuskel-Belastung');
    await expectHidden(page.getByText(/% Heat/), 'Trainingsreport altes Heat-Wording');
    await expectVisible(page.getByText('Training abgeschlossen', { exact: true }), 'motivierender Abschluss');
    await expectVisible(page.getByText('Analyse', { exact: true }), 'Workout-Analyse');
    await expectVisible(page.getByText('Score-Basis', { exact: true }), 'Workout-Analyse Score-Basis');
    await expectVisible(page.getByLabel(/Score-Basis: Score aus/), 'Workout-Analyse Score-Basis Accessibility-Label');
    await expectVisible(page.getByText('Score-Einordnung', { exact: true }), 'Workout-Analyse Score-Einordnung');
    await expectVisible(page.getByLabel(/Score-Einordnung: /).last(), 'Workout-Analyse Score-Einordnung Accessibility-Label');
    await expectVisible(page.getByText('Was gut war', { exact: true }), 'Workout-Analyse Staerken');
    await expectVisible(page.getByText('Verbessern', { exact: true }), 'Workout-Analyse Defizite');
    await expectVisible(page.getByText('Nächster Schritt', { exact: true }), 'Workout-Analyse naechster Schritt');
    await expectVisible(page.getByLabel(/Trainingsanalyse: .*Score \d+ von 100.*Nächster Schritt:/), 'Workout-Analyse Accessibility-Summary');
    await expectHidden(page.getByText(/voller Log|Plan, Reiz und Log|mitgeloggt|Trainingsvolumen geloggt|Wiederholungen sauber geloggt|Die Einheit ist geloggt|sauber geloggte Einheiten/), 'Trainingsreport alte Log-Sprache');
    await expectVisible(page.getByText('Trainingsserie', { exact: true }), 'Streak-Anzeige');
    await expectVisible(page.getByLabel(/Trainingsserie: aktuell 1 Trainingstag, Bestwert 1 Trainingstag, 1 Einheit in den letzten 7 Tagen\./), 'Trainingsreport Serien-Accessibility-Label');
    await expectVisible(page.getByText('Serienziel', { exact: true }), 'Trainingsreport Serienziel');
    await expectVisible(page.getByText('Noch 2 Trainingstage', { exact: true }), 'Trainingsreport Serienziel Titel');
    await expectAnyVisible(page.getByLabel(/Serienziel: Noch 2 Trainingstage\. Bis zur 3er-Serie\./), 'Trainingsreport Serienziel Accessibility-Label');
    await expectVisible(page.getByLabel(/Plan-Ist-Vergleich: \d+ von \d+ geplanten Sätzen/), 'Plan-Ist-Vergleich Accessibility-Label');
    await expectVisible(page.getByLabel(/: \d+ von \d+ geplanten Sätzen, Status (Erfüllt|Teilweise|Offen|Extra)/), 'Plan-Ist-Zeile Accessibility-Label');

    await page.setViewportSize({ width: 390, height: 844 });
    await expectVisible(page.getByText('Trainingsreport', { exact: true }), 'Mobile Trainingsreport');
    await expectVisible(page.getByRole('heading', { name: 'Trainingsreport', exact: true }), 'Mobile Trainingsreport Heading');
    await expectVisible(page.getByText('Training abgeschlossen', { exact: true }), 'Mobile Report Abschluss');
    await expectVisible(page.getByText('Score-Basis', { exact: true }), 'Mobile Report Score-Basis');
    await expectVisible(page.getByText('Score-Einordnung', { exact: true }), 'Mobile Report Score-Einordnung');
    await expectVisible(page.getByLabel(/Trainingsreport Zusammenfassung:/), 'Mobile Report Zusammenfassung Accessibility-Label');
    await expectVisible(page.getByLabel(/Plan-Ist-Vergleich: \d+ von \d+ geplanten Sätzen/), 'Mobile Report Plan-Ist-Vergleich Accessibility-Label');
    await expectReportFullScreen(page, 'Mobile Workout-Report Fullscreen');
    await page.getByText('Training abgeschlossen', { exact: true }).scrollIntoViewIfNeeded();
    await expectNoHorizontalOverflow(page, 'Mobile Workout-Report');
    await page.screenshot({ path: MOBILE_REPORT_SCREENSHOT_PATH, fullPage: true });
    await page.setViewportSize({ width: 1280, height: 900 });

    await expectVisible(page.getByRole('button', { name: 'Als Vorlage speichern' }), 'Report-Vorlage-Speichern');
    await page.getByRole('button', { name: 'Als Vorlage speichern' }).click();
    await expectVisible(page.getByRole('button', { name: 'Vorlage gespeichert', disabled: true }), 'Vorlage gespeichert');
    await page.getByRole('button', { name: 'Trainingsreport schließen' }).last().click();
    await expectHiddenSoon(page.getByText('Trainingsreport', { exact: true }), 'Report geschlossen');

    await page.getByRole('tab', { name: 'Start öffnen' }).click();
    await expectVisible(page.getByRole('button', { name: 'Trainingsreport zur letzten Belastung öffnen' }), 'Home letzter Report Card-Button');
    await page.getByRole('button', { name: 'Trainingsreport zur letzten Belastung öffnen' }).click();
    await expectVisible(page.getByRole('heading', { name: 'Trainingsreport', exact: true }), 'Home letzter Report oeffnet Report');
    await page.getByRole('button', { name: 'Trainingsreport schließen' }).last().click();
    await expectHiddenSoon(page.getByText('Trainingsreport', { exact: true }), 'Home letzter Report geschlossen');
    await expectVisible(page.getByText('Serie gestartet', { exact: true }), 'Home gestartete Serie');
    await expectVisible(page.getByLabel(/Einheiten: \d+\. Serie gestartet/), 'Home Einheiten Serien-Accessibility-Label');
    await page.getByRole('button', { name: 'Regenerationskarte öffnen' }).first().click();
    await expectVisible(page.getByText('Nächster Schritt', { exact: true }), 'Home Regeneration Next-Step');
    await expectVisible(page.getByLabel(/Regeneration nächster Schritt:/), 'Home Regeneration Next-Step Accessibility-Label');
    await expectVisible(page.getByLabel(/Regenerationsbereich .*: (hoch|moderat|leicht) belastet, \d+ Prozent\./).first(), 'Home Regenerationsbereich Accessibility-Label');
    await page.getByRole('button', { name: 'Regeneration schließen' }).click();
    await expectVisible(page.getByRole('button', { name: 'Letzte Einheiten in Daten ansehen' }), 'Home letzte Einheiten Mehr-sehen-Button');
    await page.getByRole('button', { name: 'Letzte Einheiten in Daten ansehen' }).click();
    await expectVisible(page.getByText('Belastungsübersicht', { exact: true }), 'Home Mehr-sehen oeffnet Daten');

    await page.getByRole('tab', { name: 'Plan öffnen' }).click();
    await expectVisible(page.getByText('Regenerationshinweis', { exact: true }), 'Regenerationshinweis nach Workout');
    await expectVisible(page.getByText('Noch belastet:', { exact: false }), 'Recovery-Belastung nach Workout');
    await expectVisible(page.getByText('Gespeicherte Vorlagen', { exact: true }), 'gespeicherte Vorlagen');
    await expectVisible(page.getByText('Brust gesamt + Beine gesamt Fokus', { exact: true }).first(), 'gespeichertes Workout');
    await expectVisible(page.getByText('Fokus: Brust, Beine', { exact: true }).first(), 'Vorlagen-Fokus');
    await expectVisible(page.getByText(/^Equipment: K.rpergewicht$/).first(), 'Vorlagen-Equipment');
    await expectVisible(page.getByText('heute gespeichert', { exact: false }).first(), 'Vorlagen-Meta mit Speicherdatum');
    await page.getByText('Start', { exact: true }).first().click();
    await expectVisible(page.getByText('Aktives Training', { exact: true }), 'Vorlage startet Training');
    await expectVisible(page.getByText('Letzter Wert', { exact: true }).first(), 'sichtbarer letzter Wert');
    await expectVisible(page.getByText(/12 Wdh\./).first(), 'sichtbarer letzter Satzwert');
    const suggestedReps = await page.getByPlaceholder('Wdh.').first().inputValue();
    if (suggestedReps !== '12') {
      fail(`Letzter Satz wurde nicht als Startwert vorgeschlagen. Wdh.=${suggestedReps}`);
    }
    if (await page.getByPlaceholder('0-5').count() > 0) {
      fail('Vorlagen-Training zeigt noch die alte Reserve-Eingabe 0-5.');
    }
    await page.getByText('Übung hinzufügen', { exact: true }).click();
    await expectVisible(page.getByText(/^Equipment: K.rpergewicht$/).first(), 'Vorlagen-Equipment in Session');
    await page.getByText('Schließen', { exact: true }).last().click();
    await page.getByLabel('Training abbrechen', { exact: true }).click();
    await expectVisible(page.getByRole('heading', { name: 'Training abbrechen?', exact: true }), 'Training-Abbrechen Heading');
    await expectVisible(page.getByRole('button', { name: 'Training fortsetzen' }), 'Training-Abbrechen Fortsetzen-Button');
    await expectVisible(page.getByRole('button', { name: 'Training abbrechen bestätigen' }), 'Training-Abbrechen Bestaetigen-Button');
    await page.getByRole('button', { name: 'Training fortsetzen' }).click();
    await expectVisible(page.getByText('Aktives Training', { exact: true }), 'Training-Abbrechen abgebrochen');
    await page.getByLabel('Training abbrechen', { exact: true }).click();
    await page.getByRole('button', { name: 'Training abbrechen bestätigen' }).click();
    await expectVisible(page.getByText('Gespeicherte Vorlagen', { exact: true }), 'gespeicherte Vorlagen nach Start');
    await expectVisible(page.getByText('1x gestartet · zuletzt heute', { exact: true }).first(), 'Vorlagen-Nutzungskontext');

    await page.getByText('Daten', { exact: true }).click();
    await expectVisible(page.getByText('Belastungsübersicht', { exact: true }), 'Stats Belastungsuebersicht');
    await expectVisible(page.getByLabel(/Datenübersicht Woche: 1 Einheit, (1 erfasster Satz|\d+ erfasste Sätze), (1 Übung|\d+ Übungen), \d+ min Trainingszeit\./), 'Stats Summary Accessibility-Label');
    await expectVisible(page.getByLabel(/Trainingsserie: aktuell 1 Trainingstag, Bestwert 1 Trainingstag, 1 Einheit in den letzten 7 Tagen, letzte Einheit \d{2}\.\d{2}\./), 'Stats Serien-Summary Accessibility-Label');
    await expectVisible(page.getByText('Nächster Serienschritt', { exact: true }), 'Stats Serien-Next-Step');
    await expectVisible(page.getByText('Start gesetzt', { exact: true }), 'Stats Serien-Next-Step Titel');
    await expectVisible(page.getByLabel('Serienschritt: Start gesetzt. Heute ist Tag 1. Morgen entscheidet, ob daraus eine Serie wird.', { exact: true }), 'Stats Serien-Next-Step Accessibility-Label');
    await expectVisible(page.getByText('Serienziel', { exact: true }), 'Stats Serienziel');
    await expectVisible(page.getByText('Noch 2 Trainingstage', { exact: true }), 'Stats Serienziel Titel');
    await expectVisible(page.getByLabel('Serienziel: Noch 2 Trainingstage. Bis zur 3er-Serie. Heute sauber trainieren, morgen weiterziehen. Fortschritt 33 Prozent.', { exact: true }), 'Stats Serienziel Accessibility-Label');
    await expectVisible(page.getByLabel(/Belastungsbereich .*: \d+ Prozent Anteil im gewählten Zeitraum\./).first(), 'Stats Heatmap-Zeile Accessibility-Label');
    await expectVisible(page.getByLabel(/Bestleistungen: (1 Übung|\d+ Übungen) mit Rekorden, \d+ Wiederholungs-Rekorde\./), 'Stats Bestleistungen Summary Accessibility-Label');
    await expectVisible(page.getByText('Wdh.-Rekorde', { exact: true }), 'Stats Bestleistungs-Summary Wdh.-Rekorde');
    await expectHidden(page.getByText('PR-Übungen', { exact: true }), 'Stats alter PR-Uebungen-Label');
    await expectHidden(page.getByText('Rep-Rekorde', { exact: true }), 'Stats alter Rep-Rekorde-Label');
    await expectVisible(page.getByText('Bestleistungen', { exact: true }), 'Stats PR-Liste');
    await expectVisible(page.getByRole('button', { name: /Bestleistungen anzeigen$/ }).first(), 'Stats PR-Karte Accessibility-Label');
    await page.getByRole('button', { name: /Bestleistungen anzeigen$/ }).first().click();
    await expectVisible(page.getByRole('button', { name: /Bestleistungen ausblenden$/, expanded: true }).first(), 'Stats PR-Karte expanded-State');
    await expectVisible(page.getByText('Rhythmus', { exact: true }), 'Daten Rhythmus KPI');
    await expectVisible(page.getByText('Vergleich', { exact: true }), 'Daten Vergleich KPI');
    await expectHidden(page.getByText('Form', { exact: true }), 'Daten alter Form-Score');
    await expectHidden(page.getByText('Performance-Dashboard', { exact: true }), 'Daten alter englischer Titel');
    await expectHidden(page.getByText('Load', { exact: true }), 'Daten alter Load-KPI');
    await expectVisible(page.getByText('Trainingsserie', { exact: true }), 'Stats Trainingsserie');
    await expectVisible(page.getByText('Bestwert', { exact: true }), 'Stats Serien-Bestwert');
    await expectVisible(page.getByText('14-Tage-Verlauf', { exact: true }), 'Stats Streak-Verlauf');
    await expectVisible(page.getByText('28-Tage-Verlauf', { exact: true }), 'Stats Monatsrhythmus');
    await expectVisible(page.getByText('0,3 pro Woche', { exact: true }), 'Stats Monatsrhythmus Wochenschnitt');
    await expectVisible(page.getByLabel('28-Tage-Verlauf: 1 aktiver Tag', { exact: true }), 'Stats Monatsrhythmus Accessibility-Label');
    await expectVisible(page.getByLabel('28-Tage-Verlauf Heute: 1 Einheit, Training gespeichert.', { exact: true }), 'Stats Monatsrhythmus Tagespunkt Accessibility-Label');
    await expectVisible(page.getByText(/aktive(r Tag| Tage)/).first(), 'Stats aktive Streak-Tage');
    await expectVisible(page.getByRole('tab', { name: 'Zeitraum Woche anzeigen', selected: true }), 'Daten Zeitraum Woche ausgewaehlt');
    await expectVisible(page.getByRole('tab', { name: 'Zeitraum Tag anzeigen' }), 'Daten Zeitraum Tag-Label');
    await expectVisible(page.getByRole('tab', { name: 'Zeitraum Monat anzeigen' }), 'Daten Zeitraum Monat-Label');
    await expectVisible(page.getByRole('tab', { name: 'Zeitraum Jahr anzeigen' }), 'Daten Zeitraum Jahr-Label');
    await expectVisible(page.getByRole('tab', { name: 'Zeitraum Alles anzeigen' }), 'Daten Zeitraum Alles-Label');
    await page.getByRole('tab', { name: 'Zeitraum Monat anzeigen' }).click();
    await expectVisible(page.getByRole('tab', { name: 'Zeitraum Monat anzeigen', selected: true }), 'Daten Zeitraum Monat ausgewaehlt');
    await page.getByRole('tab', { name: 'Zeitraum Woche anzeigen' }).click();

    await page.reload({ waitUntil: 'networkidle' });
    await closeFirstLaunchOnboarding(page, 'Reload');
    await expectVisible(page.getByRole('tab', { name: 'Start öffnen', selected: true }), 'Home nach Reload');
    await page.getByText('Daten', { exact: true }).click();
    await expectVisibleSoon(page.getByText('Belastungsübersicht', { exact: true }), 'persistierte Stats Belastungsuebersicht');
    await expectVisibleSoon(page.getByText('Bestleistungen', { exact: true }), 'persistierte PR-Liste');
    await expectHiddenSoon(page.getByText('Datensicherung', { exact: true }), 'Datensicherung nicht mehr in Daten');
    await page.getByRole('tab', { name: 'Einstellungen öffnen' }).click();
    await expectVisibleSoon(page.getByRole('heading', { name: 'Einstellungen', exact: true }), 'Einstellungen Screen');
    await expectVisibleSoon(page.getByText('Datensicherung', { exact: true }), 'Datensicherung');
    await page.getByText('Datensicherung exportieren', { exact: true }).click();
    await expectVisibleSoon(page.getByRole('heading', { name: 'Datensicherung exportieren', exact: true }), 'Datensicherung exportieren Heading');
    const backupJson = await page.getByLabel('Datensicherungs-JSON', { exact: true }).inputValue();
    if (!backupJson.includes('"schema": "gym-app-backup"') || !backupJson.includes('"history"')) {
      fail('Backup-Export enthaelt nicht die erwarteten App-Daten.');
    }
    const download = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Datensicherung herunterladen', exact: true }).click(),
    ]).then(([item]) => item);
    if (!download.suggestedFilename().startsWith('gymapp-backup-')) {
      fail(`Backup-Download hat unerwarteten Dateinamen: ${download.suggestedFilename()}`);
    }
    await expectVisibleSoon(page.getByText('Datensicherungsdatei heruntergeladen.', { exact: true }), 'Datensicherung heruntergeladen');
    await expectVisibleSoon(page.getByRole('button', { name: 'Export der Datensicherung schließen' }), 'Datensicherungs-Export Schliessen-Button');
    await page.getByRole('button', { name: 'Export der Datensicherung schließen' }).click();
    await expectHiddenSoon(page.getByRole('heading', { name: 'Datensicherung exportieren', exact: true }), 'Datensicherung-Export geschlossen');
    await page.getByRole('button', { name: 'Datensicherung importieren', exact: true }).click();
    await expectVisibleSoon(page.getByRole('heading', { name: 'Datensicherung importieren', exact: true }), 'Datensicherung importieren Heading');
    await expectVisibleSoon(page.getByPlaceholder('Datensicherungs-JSON hier einfügen'), 'Datensicherungs-Importfeld');
    const inspectBackupButton = page.getByRole('button', { name: 'Datensicherung prüfen', exact: true });
    await expectVisibleSoon(inspectBackupButton, 'Datensicherung pruefen Button');
    if (!(await inspectBackupButton.isDisabled())) {
      fail('Datensicherung pruefen sollte ohne eingefuegten JSON-Text disabled sein.');
    }
    await page.getByPlaceholder('Datensicherungs-JSON hier einfügen').fill(backupJson);
    if (await inspectBackupButton.isDisabled()) {
      fail('Datensicherung pruefen sollte nach eingefuegtem JSON-Text aktiv sein.');
    }
    await inspectBackupButton.click();
    await expectVisibleSoon(page.getByText('Geprüfte Importvorschau', { exact: true }), 'Datensicherung Importvorschau');
    await expectVisibleSoon(page.getByLabel('Vorschau der geprüften Datensicherung', { exact: true }), 'Datensicherung Vorschau Accessibility-Label');
    await page.getByRole('button', { name: 'Import jetzt bestätigen', exact: true }).click();
    await expectVisibleSoon(page.getByText(/Datensicherung bestätigt und importiert:/), 'Datensicherung bestaetigt und importiert');

    await page.getByText('Plan', { exact: true }).click();
    await page.getByPlaceholder(EXERCISE_SEARCH_PLACEHOLDER, { exact: true }).fill('körpergewicht');
    await expectVisible(page.getByText('Körpergewicht-Kniebeuge', { exact: true }), 'Koerpergewicht-Kniebeuge Umlaut-Suchergebnis');
    await page.getByPlaceholder(EXERCISE_SEARCH_PLACEHOLDER, { exact: true }).fill('Koerpergewicht-Kniebeuge');
    await expectVisible(page.getByText('Körpergewicht-Kniebeuge', { exact: true }), 'Koerpergewicht-Kniebeuge Suchergebnis');
    await page.getByLabel('Körpergewicht-Kniebeuge Details anzeigen', { exact: true }).click();
    await expectVisible(page.getByText('Bewegungsablauf', { exact: true }), 'lokaler Bewegungsablauf');
    await expectAnyVisible(page.getByText('Start', { exact: true }), 'Start-Frame');
    await expectAnyVisible(page.getByText('Mitte', { exact: true }), 'Mitte-Frame');
    await expectAnyVisible(page.getByText('Ende', { exact: true }), 'Ende-Frame');
    await page.getByText('Schließen', { exact: true }).last().click();

    const mobilePage = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true });
    mobilePage.on('console', (message) => {
      if (['error', 'warning', 'warn'].includes(message.type())) {
        mobileLogs.push({ type: message.type(), text: message.text() });
      }
    });

    await mobilePage.goto(APP_URL, { waitUntil: 'networkidle' });
    await closeFirstLaunchOnboarding(mobilePage, 'Mobile First-launch');
    await expectVisible(mobilePage.getByRole('tab', { name: 'Start öffnen', selected: true }), 'Mobile Home');
    await mobilePage.getByText('Plan', { exact: true }).click();
    await expectVisible(mobilePage.getByText('Regenerationshinweis', { exact: true }), 'Mobile Regenerationshinweis');
    await expectVisible(mobilePage.getByText('Muskel auswählen'), 'Mobile Muskel-Auswahl');
    await expectHidden(mobilePage.getByText('Wochenplan', { exact: true }), 'Mobile alter Wochenplan');
    await mobilePage.getByText('Regenerationshinweis', { exact: true }).scrollIntoViewIfNeeded();
    await mobilePage.screenshot({ path: MOBILE_SCREENSHOT_PATH });
    await mobilePage.getByText('Daten', { exact: true }).click();
    await expectVisible(mobilePage.getByRole('heading', { name: 'Noch keine Trainingsdaten', exact: true }), 'Mobile Daten-Leerzustand');
    await expectVisible(mobilePage.getByRole('button', { name: 'Training im Planer starten', exact: true }), 'Mobile Daten-Leerzustand CTA');
    await expectHidden(mobilePage.getByText('Trainingsserie', { exact: true }), 'Mobile unterdrueckt leere Serienkarten');
    await expectNoHorizontalOverflow(mobilePage, 'Mobile Datenansicht');
    await mobilePage.screenshot({ path: MOBILE_DATA_SCREENSHOT_PATH, fullPage: true });
    await mobilePage.getByRole('tab', { name: 'Einstellungen öffnen' }).click();
    await mobilePage.getByText('Datensicherung', { exact: true }).scrollIntoViewIfNeeded();
    await expectVisible(mobilePage.getByText('Datensicherung', { exact: true }), 'Mobile Einstellungen Datensicherung');
    await expectVisible(mobilePage.getByText('Datensicherung exportieren', { exact: true }), 'Mobile Einstellungen Datensicherung exportieren');

    const allLogs = [...logs, ...mobileLogs].filter((entry) => (
      !entry.text.includes('props.pointerEvents is deprecated')
    ));
    if (allLogs.length > 0) {
      fail(`Console enthaelt Warnungen/Fehler: ${JSON.stringify(allLogs, null, 2)}`);
    }

    console.log(JSON.stringify({
      ok: true,
      url: APP_URL,
      mobileScreenshot: MOBILE_SCREENSHOT_PATH,
      mobileReportScreenshot: MOBILE_REPORT_SCREENSHOT_PATH,
      mobileDataScreenshot: MOBILE_DATA_SCREENSHOT_PATH,
      checked: [
        'home-load',
        'tabbar-accessibility-labels',
        'stats-empty-training-wording',
        'planner-open',
        'planner-equipment-filter-polish',
        'body-model-side-switch-polish',
        'body-model-selection-accessibility',
        'planner-equipment-accessibility-labels',
        'planner-muscle-picker-accessibility-labels',
        'planner-search-alternatives-accessibility',
        'exercise-search-placeholder-polish',
        'exercise-search-german-umlaut-query-normalization',
        'planner-modal-semantics-accessibility',
        'planner-multi-muscle-balanced-suggestion',
        'planner-recovery-hint',
        'weekly-plan-hidden',
        'equipment-filter',
        'muscle-picker',
        'quick-workout-suggestion',
        'swap-suggested-exercise',
        'local-frame-strip-animation-preview',
        'start-empty-workout-with-focus',
        'no-artificial-next-set-flow',
        'active-session-finish-requires-logged-set',
        'active-session-cancel-confirmation-accessibility',
        'active-session-confirmation-action-hints',
        'active-session-preset-modal-accessibility',
        'active-session-preset-save-disabled-hint',
        'active-session-set-removal',
        'active-session-exercise-removal',
        'active-session-swap-logged-values',
        'active-session-swap-options-ranked-reasons',
        'session-recommendations',
        'active-session-modal-accessibility',
        'active-session-add-swap-modal-semantics-accessibility',
        'exercise-info-local-main-image-only',
        'exercise-info-frame-accessibility',
        'exercise-info-glossary-polish',
        'exercise-info-glossary-accessibility',
        'exercise-info-modal-semantics-accessibility',
        'generic-motion-guide-removed',
        'swap-exercise-during-active-session',
        'planner-swap-options-ranked-reasons',
        'active-session-reserve-input-removed',
        'active-session-set-language-polish',
        'active-session-visible-erfasst-language-polish',
        'workout-report',
        'workout-report-accessibility-labels',
        'workout-report-modal-semantics-accessibility',
        'workout-report-plan-comparison-accessibility',
        'workout-report-analysis-accessibility',
        'workout-report-score-basis',
        'workout-report-score-guidance',
        'workout-report-target-title-wording-polish',
        'workout-summary-training-language-polish',
        'workout-report-streak-accessibility',
        'workout-report-streak-milestone',
        'mobile-workout-report-summary',
        'mobile-workout-report-no-horizontal-overflow',
        'home-last-report-card-action',
        'home-secondary-actions-accessibility',
        'home-recovery-list-accessibility',
        'home-recovery-next-step-guidance',
        'motivating-finish-summary',
        'post-workout-analysis-strengths-deficits',
        'streak-summary',
        'stats-training-streak',
        'stats-streak-milestone-goal',
        'stats-training-streak-timeline',
        'stats-training-streak-month-rhythm',
        'stats-training-streak-month-rhythm-average',
        'stats-month-rhythm-day-accessibility',
        'stats-overview-heatmap-accessibility',
        'stats-bestleistung-summary-wording-polish',
        'stats-period-selector-accessibility',
        'stats-pr-card-accessibility',
        'data-backup-export-import',
        'data-backup-web-download',
        'data-backup-modal-accessibility',
        'data-backup-modal-action-accessibility',
        'save-finished-workout-as-template',
        'stats-period-heatmap',
        'training-history-persists-after-reload',
        'post-workout-recovery-guidance',
        'last-set-visible-hint',
        'last-set-start-value',
        'saved-template-focus-context',
        'saved-template-equipment-context',
        'saved-template-date-context',
        'saved-template-start-history',
        'mobile-planner-layout',
        'mobile-data-view-screenshot',
        'mobile-data-view-no-horizontal-overflow',
        'mobile-streak-timeline',
        'mobile-streak-month-rhythm',
        'mobile-backup-card',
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
