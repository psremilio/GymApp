// Touch-Ziel-Gate: sichtbare Bedienelemente auf 390 px muessen mindestens 40 x 40 px gross sein
// (WCAG-Minimum 24 px, Material empfiehlt 48 dp; 40 px plus Abstand ist hier die harte Untergrenze).
// Ausnahme: Flaechen im Koerpermodell (Form folgt dem Muskel; Muskel-Chips sind die Alternative).
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';

const APP_URL = process.env.GYMAPP_URL || process.env.GYM_APP_URL || 'http://localhost:8090';
const CHANNEL = process.env.PLAYWRIGHT_CHANNEL || 'chrome';
const MIN_SIZE = 40;
const demo = JSON.parse(execFileSync(process.execPath, ['scripts/build-demo-state.mjs', '-'], { encoding: 'utf8' }));

const browser = await chromium.launch({ channel: CHANNEL, headless: true });
const failures = [];
const checked = [];
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await context.addInitScript((data) => {
    if (sessionStorage.getItem('seeded')) return;
    Object.entries(data).forEach(([key, value]) => localStorage.setItem(key, value));
    sessionStorage.setItem('seeded', '1');
  }, demo);
  const page = await context.newPage();
  await page.goto(APP_URL, { waitUntil: 'networkidle' });

  const measure = async (screen) => {
    await page.waitForTimeout(700);
    const small = await page.evaluate((minSize) => {
      const out = [];
      document.querySelectorAll('[role=button],[role=tab],[role=radio],[role=checkbox],button,input:not([type=checkbox]),textarea,a[href]').forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        if (rect.bottom < 0 || rect.top > window.innerHeight * 6) return;
        for (let node = el; node; node = node.parentElement) {
          if (node.getAttribute?.('aria-hidden') === 'true') return;
          const style = getComputedStyle(node);
          if (style.display === 'none' || style.visibility === 'hidden') return;
        }
        const label = el.getAttribute('aria-label') || el.textContent.trim().slice(0, 40);
        if (/am Körpermodell auswählen$/.test(label)) return;
        if (el.closest('[role=switch]')) return;
        if (Math.min(rect.width, rect.height) < minSize) out.push(`${Math.round(rect.width)}x${Math.round(rect.height)} ${label}`);
      });
      return out;
    }, MIN_SIZE);
    checked.push(screen);
    small.forEach((entry) => failures.push(`${screen}: ${entry}`));
  };

  for (const [screen, label] of [['start', 'Start öffnen'], ['plan', 'Plan öffnen'], ['cardio', 'Cardio öffnen'], ['essen', 'Essen öffnen'], ['daten', 'Daten öffnen'], ['einstellungen', 'Einstellungen öffnen']]) {
    await page.getByRole('tab', { name: label }).click();
    await measure(screen);
  }
  await page.getByRole('tab', { name: 'Start öffnen' }).click();
  await page.getByRole('button', { name: /^Tagesvorschlag .* starten$/ }).click();
  await measure('training');
  await context.close();
} finally {
  await browser.close();
}

if (failures.length) {
  console.error(`Zu kleine Touch-Ziele (< ${MIN_SIZE} px):\n${failures.join('\n')}`);
  process.exit(1);
}
console.log(JSON.stringify({ ok: true, minSize: MIN_SIZE, checked }, null, 2));
