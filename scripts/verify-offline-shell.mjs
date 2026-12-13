// Offline-App-Shell: Nach einem Online-Besuch startet die App auch ohne Netz (Service Worker).
import { chromium } from 'playwright';

const APP_URL = process.env.GYMAPP_URL || process.env.GYM_APP_URL || 'http://localhost:8090';
const CHANNEL = process.env.PLAYWRIGHT_CHANNEL || 'chrome';
const fail = (message) => { throw new Error(message); };

const browser = await chromium.launch({ channel: CHANNEL, headless: true });
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const url = `${APP_URL.replace(/\/$/, '')}/?sw=force`;
  await page.goto(url, { waitUntil: 'networkidle' });
  const registered = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return false;
    const registration = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise((resolve) => setTimeout(() => resolve(null), 10000)),
    ]);
    return Boolean(registration?.active);
  });
  if (!registered) fail('Service Worker wurde nicht aktiv.');
  // Einmal neu laden, damit alle Build-Dateien ueber den Service Worker im Cache landen.
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Profil-Dialog schließen' }).click({ timeout: 15000 }).catch(() => {});

  await context.setOffline(true);
  await page.reload({ waitUntil: 'load' });
  await page.getByRole('tab', { name: 'Start öffnen' }).waitFor({ state: 'attached', timeout: 15000 })
    .catch(() => fail('App startet offline nicht (Tabbar fehlt).'));
  const apiCached = await page.evaluate(async () => {
    const keys = await caches.keys();
    for (const key of keys) {
      const cache = await caches.open(key);
      const requests = await cache.keys();
      if (requests.some((request) => new URL(request.url).pathname.startsWith('/api/'))) return true;
    }
    return false;
  });
  if (apiCached) fail('/api-Antworten duerfen nicht gecacht werden.');
  await context.setOffline(false);
  await context.close();
  console.log(JSON.stringify({ ok: true, url, checked: ['service-worker-active', 'offline-reload-starts-app', 'api-not-cached'] }, null, 2));
} finally {
  await browser.close();
}
