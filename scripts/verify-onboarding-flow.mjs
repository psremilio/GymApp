import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';

const APP_URL = process.env.GYMAPP_URL || process.env.GYM_APP_URL || 'http://localhost:8090';
const CHANNEL = process.env.PLAYWRIGHT_CHANNEL || 'chrome';
const MOBILE_SETTINGS_ONBOARDING_SCREENSHOT_PATH = path.join(os.tmpdir(), 'gymapp-settings-onboarding-mobile.png');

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

const pickWholeMuscle = async (page, muscle) => {
  await page.getByText(muscle, { exact: true }).click();
  await expectVisible(page.getByText(`${muscle} auswählen`, { exact: true }), `${muscle}-Picker`);
  await page.getByText('Gesamt', { exact: true }).click();
  await page.getByText('Auswahl anwenden', { exact: true }).click();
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
    await page.evaluate(() => window.localStorage.clear());
    await page.reload({ waitUntil: 'networkidle' });

    await expectVisible(page.getByText('Ziele einrichten', { exact: true }), 'First-launch Onboarding');
    await expectVisible(page.getByLabel('Profil einrichten, Schritt 1 von 3: Profil & Ziel', { exact: true }), 'First-launch Schrittanzeige');
    await page.getByRole('button', { name: 'Profil-Dialog schließen' }).click();
    await expectHidden(page.getByText('Ziele einrichten', { exact: true }), 'First-launch Onboarding nach Schließen');

    await expectVisible(page.getByRole('tab', { name: 'Start öffnen', selected: true }), 'Home');
    await expectHidden(page.getByRole('button', { name: 'Profil einrichten öffnen' }), 'Home Profilsetup-Button');
    await page.getByRole('tab', { name: 'Einstellungen öffnen' }).click();
    await expectVisible(page.getByRole('heading', { name: 'Einstellungen', exact: true }), 'Einstellungen');
    await page.getByRole('button', { name: 'Profil einrichten öffnen' }).click();
    await expectVisible(page.getByText('Ziele einrichten', { exact: true }), 'Onboarding');
    await expectVisible(page.getByRole('heading', { name: 'Ziele einrichten', exact: true }), 'Onboarding Heading');
    await expectVisible(page.getByLabel('Profil einrichten, Schritt 1 von 3: Profil & Ziel', { exact: true }), 'Onboarding Schritt 1');
    await expectVisible(page.getByText('Ernährung nutzt deine Makroziele. Der Planer berücksichtigt Equipment und Trainingsrhythmus direkt.', { exact: true }), 'Onboarding Intro-Ernaehrung-Copy');
    await expectHidden(page.getByText('Nutrition nutzt deine Makro-Ziele.', { exact: false }), 'alte Onboarding Nutrition-Copy');
    await expectVisible(page.getByLabel('Profilname', { exact: true }), 'Profilname Accessibility-Label');
    await expectVisible(page.getByLabel('Gewicht in Kilogramm', { exact: true }), 'Gewicht Accessibility-Label');
    await expectVisible(page.getByPlaceholder('Dein Name', { exact: true }), 'Profilname sichtbarer Placeholder');
    await expectVisible(page.getByPlaceholder('Gewicht in kg', { exact: true }), 'Gewicht sichtbarer Placeholder');
    await expectVisible(page.getByPlaceholder('Größe in cm', { exact: true }), 'Größe sichtbarer Placeholder');
    await expectVisible(page.getByPlaceholder('Alter in Jahren', { exact: true }), 'Alter sichtbarer Placeholder');
    await expectHidden(page.getByPlaceholder('Gewicht kg', { exact: true }), 'alter Gewicht-Placeholder ohne Einheitspraeposition');
    await expectHidden(page.getByPlaceholder('Größe cm', { exact: true }), 'alter Groesse-Placeholder ohne Einheitspraeposition');
    await expectVisible(page.getByRole('radio', { name: 'Trainingsziel Muskelaufbau auswählen', checked: true }), 'aktives Trainingsziel Accessibility-State');
    await expectVisible(page.getByRole('radio', { name: 'Geschlecht Männlich auswählen', checked: true }), 'aktives Geschlecht Accessibility-State');
    await expectVisible(page.getByRole('radio', { name: 'Aktivität Moderat auswählen', checked: true }), 'aktive Aktivitaet Accessibility-State');

    await page.getByRole('radio', { name: 'Trainingsziel Fett verlieren auswählen' }).click();
    await expectVisible(page.getByRole('radio', { name: 'Trainingsziel Fett verlieren auswählen', checked: true }), 'gewaehltes Trainingsziel Accessibility-State');
    await page.getByLabel('Profilname', { exact: true }).fill('Alex');
    await page.getByLabel('Gewicht in Kilogramm', { exact: true }).fill('90');
    await page.getByLabel('Größe in Zentimetern', { exact: true }).fill('185');
    await page.getByLabel('Alter', { exact: true }).fill('28');
    await page.getByRole('button', { name: 'Zum nächsten Profil-Schritt' }).click();
    await expectVisible(page.getByLabel('Profil einrichten, Schritt 2 von 3: Dein Trainingssetup', { exact: true }), 'Onboarding Schritt 2');
    await expectVisible(page.getByRole('button', { name: 'Zum vorherigen Profil-Schritt' }), 'Onboarding Zurueck-Aktion');
    await page.getByRole('radio', { name: 'Trainingshäufigkeit 5x pro Woche auswählen' }).click();
    await expectVisible(page.getByRole('radio', { name: 'Trainingshäufigkeit 5x pro Woche auswählen', checked: true }), 'Trainingshaeufigkeit Accessibility-State');
    await page.getByRole('radio', { name: 'Trainingserfahrung Einsteiger auswählen' }).click();
    await expectVisible(page.getByRole('radio', { name: 'Trainingserfahrung Einsteiger auswählen', checked: true }), 'Trainingserfahrung Accessibility-State');
    await page.getByRole('checkbox', { name: 'Equipment Kurzhantel auswählen' }).click();
    await expectVisible(page.getByRole('checkbox', { name: 'Equipment Kurzhantel entfernen', checked: true }), 'Kurzhantel Equipment Accessibility-State');
    await page.getByRole('checkbox', { name: 'Equipment Langhantel auswählen' }).click();
    await expectVisible(page.getByRole('checkbox', { name: 'Equipment Langhantel entfernen', checked: true }), 'Langhantel Equipment Accessibility-State');
    await page.getByRole('button', { name: 'Zum nächsten Profil-Schritt' }).click();
    await expectVisible(page.getByLabel('Profil einrichten, Schritt 3 von 3: App-Bereiche & Tagesziele', { exact: true }), 'Onboarding Schritt 3');
    await expectVisible(page.getByText('App-Bereiche', { exact: true }), 'Onboarding App-Bereiche');
    await page.getByText('Deine Tagesziele', { exact: true }).scrollIntoViewIfNeeded();
    await expectVisible(page.getByText('Kohlenhydrate', { exact: true }), 'deutsches Kohlenhydrate-Label im Onboarding');
    await expectHidden(page.getByText('Carbs', { exact: true }), 'englisches Carbs-Label im Onboarding');
    await expectVisible(page.getByText(/^\d+ g$/).first(), 'Onboarding Makro-Grammwert mit Abstand');
    await expectVisible(page.getByLabel(/Tagesziele: .*Protein .*Kohlenhydrate .*Fett/), 'Tagesziel-Vorschau Accessibility-Label');
    await expectVisible(page.getByText('Regeneration rechnet mit 5x/Woche', { exact: true }), 'Regenerationsrhythmus im Profil');
    await expectVisible(page.getByText('Planer nutzt Einsteiger', { exact: true }), 'Trainingsniveau im Profil');
    await page.getByRole('button', { name: 'Profil speichern' }).click();

    await page.getByRole('tab', { name: 'Start öffnen' }).click();
    await expectVisible(page.getByText('Alex', { exact: true }), 'Profilname auf Home');
    await page.getByText('Essen', { exact: true }).click();
    await expectVisible(page.getByText('Ziel 2530 kcal', { exact: true }), 'berechnetes Kalorienziel');
    await expectVisible(page.getByText('von 198 g', { exact: true }), 'berechnetes Proteinziel');

    await page.getByText('Plan', { exact: true }).click();
    await expectVisible(page.getByText('Profil: Kurzhantel, Langhantel', { exact: true }), 'Profil-Equipment im Planer');
    await expectVisible(page.getByText('Profil: 5x/Woche', { exact: true }), 'Profil-Trainingsrhythmus im Planer');
    await expectVisible(page.getByText('Niveau: Einsteiger', { exact: true }), 'Profil-Trainingsniveau im Planer');
    await expectVisible(page.getByText('Bei 5x/Woche', { exact: false }), 'profilbasierter Regenerationshinweis');
    await pickWholeMuscle(page, 'Brust');
    await expectVisible(page.getByText('Einsteiger-Profil', { exact: false }), 'niveauangepasster Planer-Hinweis');

    await page.reload({ waitUntil: 'networkidle' });
    await expectVisible(page.getByText('Alex', { exact: true }), 'persistierter Profilname');
    await page.getByText('Essen', { exact: true }).click();
    await expectVisible(page.getByText('Ziel 2530 kcal', { exact: true }), 'persistiertes Kalorienziel');

    const mobilePage = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true });
    mobilePage.on('console', (message) => {
      if (['error', 'warning', 'warn'].includes(message.type())) {
        mobileLogs.push({ type: message.type(), text: message.text() });
      }
    });

    await mobilePage.goto(APP_URL, { waitUntil: 'networkidle' });
    await mobilePage.evaluate(() => window.localStorage.clear());
    await mobilePage.reload({ waitUntil: 'networkidle' });
    await expectVisible(mobilePage.getByText('Ziele einrichten', { exact: true }), 'Mobile First-launch Onboarding');
    await expectVisible(mobilePage.getByLabel('Profil einrichten, Schritt 1 von 3: Profil & Ziel', { exact: true }), 'Mobile First-launch Schrittanzeige');
    await expectNoHorizontalOverflow(mobilePage, 'Mobile First-launch Onboarding');
    await mobilePage.getByRole('button', { name: 'Profil-Dialog schließen' }).click();
    await expectHidden(mobilePage.getByText('Ziele einrichten', { exact: true }), 'Mobile First-launch Onboarding nach Schließen');
    await expectVisible(mobilePage.getByRole('tab', { name: 'Start öffnen', selected: true }), 'Mobile Home');
    await expectHidden(mobilePage.getByRole('button', { name: 'Profil einrichten öffnen' }), 'Mobile Home Profilsetup Button');
    await expectNoHorizontalOverflow(mobilePage, 'Mobile Home vor Onboarding');
    await mobilePage.getByRole('tab', { name: 'Einstellungen öffnen' }).click();
    await expectVisible(mobilePage.getByRole('heading', { name: 'Einstellungen', exact: true }), 'Mobile Einstellungen');
    await expectVisible(mobilePage.getByRole('button', { name: 'Profil einrichten öffnen' }), 'Mobile Einstellungen Profilsetup Button');
    await expectNoHorizontalOverflow(mobilePage, 'Mobile Einstellungen vor Onboarding');
    await mobilePage.getByRole('button', { name: 'Profil einrichten öffnen' }).click();
    await expectVisible(mobilePage.getByText('Ziele einrichten', { exact: true }), 'Mobile Onboarding');
    await expectVisible(mobilePage.getByRole('heading', { name: 'Ziele einrichten', exact: true }), 'Mobile Onboarding Heading');
    await expectVisible(mobilePage.getByLabel('Profil einrichten, Schritt 1 von 3: Profil & Ziel', { exact: true }), 'Mobile Onboarding Schritt 1');
    await expectVisible(mobilePage.getByText('Ernährung nutzt deine Makroziele. Der Planer berücksichtigt Equipment und Trainingsrhythmus direkt.', { exact: true }), 'Mobile Onboarding Intro-Ernaehrung-Copy');
    await expectVisible(mobilePage.getByLabel('Profilname', { exact: true }), 'Mobile Profilname Feld');
    await expectVisible(mobilePage.getByPlaceholder('Gewicht in kg', { exact: true }), 'Mobile Gewicht Placeholder');
    await expectVisible(mobilePage.getByPlaceholder('Größe in cm', { exact: true }), 'Mobile Groesse Placeholder');
    await expectNoHorizontalOverflow(mobilePage, 'Mobile Onboarding Schritt 1');
    await mobilePage.getByRole('button', { name: 'Zum nächsten Profil-Schritt' }).click();
    await expectVisible(mobilePage.getByLabel('Profil einrichten, Schritt 2 von 3: Dein Trainingssetup', { exact: true }), 'Mobile Onboarding Schritt 2');
    await mobilePage.getByText('Trainingserfahrung', { exact: true }).scrollIntoViewIfNeeded();
    await expectVisible(mobilePage.getByRole('radio', { name: 'Trainingserfahrung Solide Routine auswählen', checked: true }), 'Mobile Trainingserfahrung State');
    await mobilePage.getByRole('heading', { name: 'Equipment', exact: true }).scrollIntoViewIfNeeded();
    await expectVisible(mobilePage.getByRole('checkbox', { name: 'Equipment Körpergewicht auswählen', checked: false }), 'Mobile Equipment State');
    await expectNoHorizontalOverflow(mobilePage, 'Mobile Onboarding Schritt 2');
    await mobilePage.getByRole('button', { name: 'Zum nächsten Profil-Schritt' }).click();
    await expectVisible(mobilePage.getByLabel('Profil einrichten, Schritt 3 von 3: App-Bereiche & Tagesziele', { exact: true }), 'Mobile Onboarding Schritt 3');
    await expectVisible(mobilePage.getByText('App-Bereiche', { exact: true }), 'Mobile Onboarding App-Bereiche');
    await mobilePage.getByText('Deine Tagesziele', { exact: true }).scrollIntoViewIfNeeded();
    await expectVisible(mobilePage.getByText('Kohlenhydrate', { exact: true }), 'Mobile Kohlenhydrate Label');
    await expectVisible(mobilePage.getByLabel(/Tagesziele: .*Protein .*Kohlenhydrate .*Fett/), 'Mobile Tagesziel-Vorschau Accessibility-Label');
    await expectNoHorizontalOverflow(mobilePage, 'Mobile Onboarding Schritt 3');
    await mobilePage.screenshot({ path: MOBILE_SETTINGS_ONBOARDING_SCREENSHOT_PATH, fullPage: true });

    const noisyLogs = [...logs, ...mobileLogs].filter((entry) => (
      !entry.text.includes('props.pointerEvents is deprecated')
    ));
    if (noisyLogs.length > 0) {
      fail(`Console enthaelt Warnungen/Fehler: ${JSON.stringify(noisyLogs, null, 2)}`);
    }

    console.log(JSON.stringify({
      ok: true,
      url: APP_URL,
      mobileSettingsOnboardingScreenshot: MOBILE_SETTINGS_ONBOARDING_SCREENSHOT_PATH,
      checked: [
        'first-launch-onboarding-auto-open',
        'mobile-first-launch-onboarding-auto-open',
        'profile-onboarding-opens-from-settings',
        'localized-onboarding-macro-labels',
        'onboarding-preview-german-nutrition-copy',
        'onboarding-three-stage-navigation',
        'onboarding-modal-semantics-accessibility',
        'onboarding-profile-input-labels',
        'onboarding-profile-input-placeholder-polish',
        'onboarding-choice-accessibility-states',
        'goal-body-equipment-save',
        'training-frequency-save',
        'training-experience-save',
        'nutrition-goals-use-profile',
        'planner-uses-profile-equipment',
        'planner-uses-profile-training-frequency',
        'planner-uses-profile-training-experience',
        'recovery-uses-profile-training-frequency',
        'profile-persists-after-reload',
        'mobile-settings-onboarding-layout',
        'mobile-settings-onboarding-no-horizontal-overflow',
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
