// Browser: Tagesvorschlag auf Start (mit Begruendung) und Fortschritt je Uebung in Daten.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';

const APP_URL = process.env.GYMAPP_URL || process.env.GYM_APP_URL || 'http://localhost:8090';
const CHANNEL = process.env.PLAYWRIGHT_CHANNEL || 'chrome';
const fail = (message) => { throw new Error(message); };
const expectVisible = async (locator, label, timeout = 10_000) => {
  try { await locator.first().waitFor({ state: 'visible', timeout }); } catch { fail(`${label} ist nicht sichtbar.`); }
};

const demo = JSON.parse(execFileSync(process.execPath, ['scripts/build-demo-state.mjs', '-'], { encoding: 'utf8' }));
const browser = await chromium.launch({ channel: CHANNEL, headless: true });
const errors = [];
try {
  for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    const context = await browser.newContext({ viewport });
    await context.addInitScript((data) => {
      if (sessionStorage.getItem('seeded')) return;
      Object.entries(data).forEach(([key, value]) => localStorage.setItem(key, value));
      sessionStorage.setItem('seeded', '1');
    }, demo);
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error' && !message.text().includes('pointerEvents')) errors.push(message.text());
    });
    await page.goto(APP_URL, { waitUntil: 'networkidle' });

    // Sicherungs-Erinnerung (Demo: 6 Trainings, noch nie gesichert) -> Export merkt sich das Datum
    if (viewport.width < 500) {
      await expectVisible(page.getByTestId('home-backup-reminder'), 'Start: Sicherungs-Erinnerung');
      await page.getByRole('button', { name: 'Jetzt Datensicherung erstellen' }).click();
      await expectVisible(page.getByTestId('backup-last-status').getByText('Noch keine Sicherung erstellt'), 'Einstellungen: noch keine Sicherung');
      await page.getByRole('button', { name: 'Datensicherung exportieren', exact: true }).click();
      const downloadPromise = page.waitForEvent('download', { timeout: 10000 }).catch(() => null);
      await page.getByRole('button', { name: 'Datensicherung herunterladen' }).click();
      await downloadPromise;
      await page.getByRole('button', { name: 'Export der Datensicherung schließen' }).click();
      await expectVisible(page.getByText(/^Letzte Sicherung: heute/), 'Einstellungen: letzte Sicherung heute');
      await page.getByRole('tab', { name: 'Start öffnen' }).click();
      if (await page.getByTestId('home-backup-reminder').isVisible()) fail('Sicherungs-Erinnerung bleibt nach dem Export sichtbar.');
    }

    const card = page.getByTestId('daily-suggestion-card');
    await expectVisible(card, 'Tagesvorschlag-Karte');
    await expectVisible(card.getByText(/^Heute sinnvoll: /), 'Tagesvorschlag-Titel');
    await expectVisible(page.getByRole('button', { name: 'Neues Training planen öffnen' }), 'Start: Tageskarte mit Planer-Zugang');
    await expectVisible(card.getByText(/zuletzt|noch nicht trainiert/), 'Begruendung je Muskel');
    await expectVisible(card.getByText(/von 4 Einheiten in den letzten 7 Tagen/), 'Begruendung Wochenrhythmus');
    await expectVisible(card.getByText(/^Beine bekommt Pause/), 'Begruendung Pause fuer belastete Beine');
    await card.getByRole('button', { name: 'Begründung ausblenden' }).click();
    if (await card.getByText(/^Beine bekommt Pause/).isVisible()) fail('Begruendung laesst sich nicht einklappen.');

    await card.getByRole('button', { name: /^Tagesvorschlag .* starten$/ }).click();
    await expectVisible(page.getByText('Aktives Training', { exact: true }), 'Aktives Training nach Tagesvorschlag');
    await expectVisible(page.getByText(/^Tagesvorschlag: /), 'Name des Tagesvorschlag-Trainings');
    // Kompakter Trainingskopf: erste Satzzeile ohne Scrollen sichtbar.
    const firstSetBox = await page.getByPlaceholder(/^(Wdh\.|Sek\.)$/).first().boundingBox();
    if (!firstSetBox || firstSetBox.y + firstSetBox.height > viewport.height - 20) {
      fail(`Erste Satzzeile liegt ausserhalb des sichtbaren Bereichs bei ${viewport.width}x${viewport.height}: ${JSON.stringify(firstSetBox)}`);
    }
    if (viewport.width > 1000) {
      const scrollBox = await page.getByTestId('active-session-scroll').boundingBox();
      const firstCard = await page.getByText(/^Tagesvorschlag: /).first().boundingBox();
      if (firstCard && firstCard.x < (viewport.width - 760) / 2 - 10) fail('Trainingsinhalt ist auf Desktop nicht auf lesbare Breite begrenzt.');
    }
    // Pausen-Timer nach bestaetigtem Satz
    await page.getByPlaceholder(/^(Wdh\.|Sek\.)$/).first().fill('10');
    await page.getByRole('button', { name: / Satz 1 bestätigen$/ }).first().click();
    const restTimer = page.getByTestId('rest-timer');
    await expectVisible(restTimer, 'Pausen-Timer nach Satz');
    await expectVisible(restTimer.getByText(/^Pause \d:\d\d$/), 'Pausen-Countdown');
    const before = await restTimer.getByText(/^Pause \d:\d\d$/).textContent();
    await page.getByRole('button', { name: 'Pause um 15 Sekunden verlängern' }).click();
    const toSeconds = (text) => { const [m, sec] = text.replace('Pause ', '').split(':').map(Number); return m * 60 + sec; };
    const after = await restTimer.getByText(/^Pause \d:\d\d$/).textContent();
    if (toSeconds(after) <= toSeconds(before)) fail(`+15 s hat die Pause nicht verlaengert (${before} -> ${after}).`);
    await page.reload({ waitUntil: 'networkidle' });
    await expectVisible(page.getByTestId('rest-timer'), 'Pausen-Timer nach Neuladen');
    await page.getByRole('button', { name: 'Pause überspringen' }).click();
    await page.getByTestId('rest-timer').waitFor({ state: 'hidden', timeout: 5000 });

    // Training abschliessen -> Report mit naechstem Schritt und Direktaktionen
    await page.getByRole('button', { name: 'Training fertigstellen' }).click();
    await expectVisible(page.getByTestId('workout-report-screen'), 'Trainingsreport nach Abschluss');
    await expectVisible(page.getByTestId('report-next-step'), 'Report: naechster Schritt oben');
    await expectVisible(page.getByRole('button', { name: /^(Als Vorlage speichern|Vorlage aktualisieren)$/ }), 'Report: Vorlage-Aktion oben');
    await page.getByRole('button', { name: /^(Als Vorlage speichern|Vorlage aktualisieren)$/ }).click();
    await expectVisible(page.getByRole('button', { name: 'Vorlage gespeichert' }), 'Report: Vorlage gespeichert');
    await page.getByRole('button', { name: 'Essen nachtragen' }).click();
    await page.getByTestId('workout-report-screen').waitFor({ state: 'hidden', timeout: 5000 });
    await expectVisible(page.getByRole('tab', { name: 'Essen öffnen', selected: true }), 'Ernaehrung nach Essen nachtragen');
    // Start nach dem Training: eine Hauptaktion "Report ansehen"
    await page.getByRole('tab', { name: 'Start öffnen' }).click();
    await expectVisible(page.getByText('Heute erledigt – gut gemacht', { exact: true }), 'Start: Tagesvorschlag erledigt');
    await expectVisible(page.getByRole('button', { name: 'Neues Training planen öffnen' }), 'Start nach Training: Tageskarte bleibt');
    await page.getByRole('button', { name: 'Trainingsreport von heute ansehen' }).click();
    await expectVisible(page.getByTestId('workout-report-screen'), 'Report von heute ueber Start');
    await page.getByRole('button', { name: 'Trainingsreport schließen' }).first().click();
    await page.getByTestId('workout-report-screen').waitFor({ state: 'hidden', timeout: 5000 });
    // Vorlagen-Schnellstart auf Start
    const quickStart = page.getByTestId('home-preset-quickstart');
    await expectVisible(quickStart, 'Start: Vorlagen-Schnellstart');
    await quickStart.getByRole('button', { name: /^Vorlage Tagesvorschlag: .* starten$/ }).click();
    await expectVisible(page.getByText('Aktives Training', { exact: true }), 'Training aus Vorlage gestartet');
    await page.getByRole('button', { name: 'Training abbrechen' }).click();
    await page.getByRole('button', { name: 'Training abbrechen bestätigen' }).click();
    await expectVisible(page.getByTestId('daily-suggestion-card'), 'Start nach Abbruch');

    await page.getByRole('tab', { name: 'Daten öffnen' }).click();
    await expectVisible(page.getByText('Fortschritt je Übung', { exact: true }), 'Fortschritt-Abschnitt');
    await expectVisible(page.getByTestId('stats-ready-for-more').getByText(/Gewicht leicht erhöhen \(z\. B\. 67,5 kg\)/), 'Daten: Bereit fuer mehr (Bankdruecken)');
    const progress = page.getByTestId('stats-exercise-progress');
    await progress.getByRole('button', { name: /Bankdr.*Verlauf anzeigen/ }).first().click();
    await expectVisible(progress.getByTestId('exercise-progress-chart'), 'Fortschrittsgrafik');
    await expectVisible(progress.getByText(/^\+5 kg seit/), 'Fortschritt +5 kg');
    await expectVisible(progress.getByText(/^Nächstes Mal:/), 'Naechster Schritt');

    // Vergangene Einheit antippen -> Trainingsreport dieser Einheit
    await page.getByRole('button', { name: /^Beine vom .*: Trainingsreport öffnen$/ }).first().click();
    await expectVisible(page.getByTestId('workout-report-screen'), 'Trainingsreport aus Verlauf');
    await page.getByRole('button', { name: 'Trainingsreport schließen' }).first().click();
    await page.getByTestId('workout-report-screen').waitFor({ state: 'hidden', timeout: 5000 });

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (overflow > 2) fail(`Horizontaler Overflow ${overflow}px bei ${viewport.width}px.`);
    await context.close();
  }
  if (errors.length) fail(`Konsole/Seitenfehler: ${JSON.stringify(errors.slice(0, 5))}`);
  console.log(JSON.stringify({ ok: true, url: APP_URL, checked: [
    'home-daily-suggestion-with-reasons', 'daily-suggestion-reasons-collapsible', 'daily-suggestion-starts-workout', 'session-first-set-visible-without-scroll', 'session-desktop-readable-width', 'rest-timer-after-set-extend-reload-skip', 'report-next-step-and-actions', 'home-post-workout-report-primary', 'report-save-preset', 'home-preset-quickstart', 'backup-reminder-and-last-backup-status',
    'stats-exercise-progress-chart', 'stats-ready-for-more', 'stats-history-opens-report', 'no-horizontal-overflow', 'console-clean',
  ] }, null, 2));
} finally {
  await browser.close();
}
