// Screenshots aller Hauptscreens (Desktop + Handy 390 px) mit Demo-Daten.
// Nutzung: node scripts/capture-screenshots.mjs <url> <ausgabeordner>
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [url = 'http://127.0.0.1:8099', outDir = 'docs/cloud-2026-11/shots'] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const demo = JSON.parse(execFileSync(process.execPath, ['scripts/build-demo-state.mjs', '-'], { encoding: 'utf8' }));
const theme = process.env.SHOT_THEME || '';

const VIEWPORTS = [
  { name: 'desktop', viewport: { width: 1280, height: 860 } },
  { name: 'handy', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
];
const TABS = [
  ['start', 'Start öffnen'],
  ['plan', 'Plan öffnen'],
  ['cardio', 'Cardio öffnen'],
  ['essen', 'Essen öffnen'],
  ['daten', 'Daten öffnen'],
  ['einstellungen', 'Einstellungen öffnen'],
];

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, channel: process.env.CHROMIUM_PATH ? undefined : (process.env.PLAYWRIGHT_CHANNEL || 'chrome') });
const errors = [];
for (const config of VIEWPORTS) {
  const context = await browser.newContext({ viewport: config.viewport, deviceScaleFactor: 1, isMobile: config.isMobile, hasTouch: config.hasTouch, colorScheme: process.env.SHOT_SCHEME || 'dark' });
  await context.addInitScript(({ data, themePref }) => {
    if (sessionStorage.getItem('demo-seeded')) return;
    Object.entries(data).forEach(([key, value]) => {
      if (themePref && key === 'gym-app:user-preferences:v1') {
        const parsed = JSON.parse(value);
        parsed.themePreference = themePref;
        value = JSON.stringify(parsed);
      }
      localStorage.setItem(key, value);
    });
    sessionStorage.setItem('demo-seeded', '1');
  }, { data: demo, themePref: theme });
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(`${config.name}: ${error.message}`));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(`${config.name} console: ${message.text()}`); });
  await page.goto(url);
  await page.getByRole('tab', { name: 'Start öffnen' }).waitFor({ timeout: 20000 });
  await page.waitForTimeout(800);
  for (const [name, label] of TABS) {
    const tab = page.getByRole('tab', { name: label });
    if (!(await tab.count())) continue;
    await tab.click();
    await page.waitForTimeout(900);
    await page.screenshot({ path: path.join(outDir, `${config.name}-${name}.png`), fullPage: false });
  }
  const shot = (name) => page.screenshot({ path: path.join(outDir, `${config.name}-${name}.png`) });
  const step = async (label, fn) => {
    try { await fn(); } catch (error) { errors.push(`${config.name} Schritt ${label}: ${error.message.split('\n')[0]}`); }
  };
  // Planer mit Auswahl (Brust gesamt) -> Vorschlag sichtbar
  await step('planer-auswahl', async () => {
    await page.getByRole('tab', { name: 'Plan öffnen' }).click();
    await page.waitForTimeout(500);
    await page.getByText('Brust', { exact: true }).first().click();
    await page.getByLabel('Brust gesamt auswählen', { exact: true }).click();
    await page.getByRole('button', { name: 'Auswahl anwenden' }).click();
    await page.waitForTimeout(600);
    const suggestion = page.getByText('Trainingsvorschlag', { exact: true }).first();
    await suggestion.scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await shot('plan-vorschlag');
  });
  // Training mit Übungen (Tagesvorschlag) -> ein Satz -> Report
  await step('training', async () => {
    await page.getByRole('tab', { name: 'Start öffnen' }).click();
    await page.waitForTimeout(500);
    await page.getByRole('button', { name: /^Tagesvorschlag .* starten$/ }).click();
    await page.getByText('Aktives Training', { exact: true }).waitFor({ timeout: 8000 });
    await page.waitForTimeout(700);
    await shot('training');
    const repInput = page.getByPlaceholder('Wdh.').first();
    await repInput.fill('10');
    const confirm = page.getByRole('button', { name: / Satz 1 bestätigen$/ }).first();
    await confirm.click();
    await page.waitForTimeout(300);
    await shot('training-satz');
    await page.getByRole('button', { name: 'Training fertigstellen' }).click();
    await page.getByTestId('workout-report-screen').waitFor({ timeout: 8000 });
    await page.waitForTimeout(1200);
    await shot('report');
    await page.getByRole('button', { name: 'Trainingsreport schließen' }).first().click();
    await page.waitForTimeout(600);
    await shot('start-nach-training');
  });
  await context.close();
}
// Erststart: Onboarding ohne Daten
for (const config of VIEWPORTS) {
  const context = await browser.newContext({ viewport: config.viewport, deviceScaleFactor: 1, isMobile: config.isMobile, hasTouch: config.hasTouch, colorScheme: process.env.SHOT_SCHEME || 'dark' });
  const page = await context.newPage();
  await page.goto(url);
  await page.getByText('Ziele einrichten', { exact: true }).first().waitFor({ timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(outDir, `${config.name}-onboarding.png`) });
  await context.close();
}
await browser.close();
console.log(JSON.stringify({ ok: true, outDir, errors }, null, 2));
