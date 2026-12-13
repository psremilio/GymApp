// Prüft im Browser, dass die Lebensmittelsuche zuerst den eigenen Proxy (/api/off-proxy) nutzt
// und nur ohne ihn auf den externen Proxy ausweicht. Beide Proxys sind hier gemockt:
// getestet wird die Umschaltlogik der App, nicht die Erreichbarkeit von Open Food Facts.
import { chromium } from 'playwright';

const APP_URL = process.env.GYMAPP_URL || process.env.GYM_APP_URL || 'http://localhost:8090';
const CHANNEL = process.env.PLAYWRIGHT_CHANNEL || 'chrome';
const FOOD_SEARCH_PLACEHOLDER = 'z. B. Skyr, Hähnchenbrust oder 3274080005003';

const fail = (message) => {
  throw new Error(message);
};

const product = (code, name, brand) => ({
  code,
  product_name: name,
  product_name_en: name,
  brands: brand,
  countries_tags: ['en:germany'],
  nutriments: { 'energy-kcal_100g': 63, proteins_100g: 11, carbohydrates_100g: 3.9, fat_100g: 0.2 },
});

const respondWithProducts = (targetUrl, products) => {
  const parsed = new URL(targetUrl);
  const callback = parsed.searchParams.get('callback');
  const isIndex = targetUrl.includes('search.openfoodfacts.org/search');
  const body = isIndex
    ? JSON.stringify({ hits: products })
    : callback
      ? `${callback}(${JSON.stringify({ products })});`
      : JSON.stringify({ products });
  return {
    status: 200,
    headers: { 'access-control-allow-origin': '*', 'content-type': callback ? 'text/javascript' : 'application/json' },
    body,
  };
};

const newPage = async (browser) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 900 } });
  await page.goto(APP_URL, { waitUntil: 'networkidle' });
  await page.evaluate(() => { try { localStorage.clear(); } catch (error) { /* egal */ } });
  await page.reload({ waitUntil: 'networkidle' });
  // 1.1.0 zeigt beim Erststart das Profil-Onboarding.
  const closeOnboarding = page.getByRole('button', { name: 'Profil-Dialog schließen' });
  await closeOnboarding.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
  if (await closeOnboarding.isVisible()) await closeOnboarding.click();
  await page.getByRole('tab', { name: /Essen/i }).first().click();
  await page.waitForTimeout(500);
  return page;
};

const search = async (page, query) => {
  const input = page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER);
  await input.click();
  await input.fill('');
  await input.pressSequentially(query, { delay: 8 });
  await page.getByRole('button', { name: 'Lebensmittel aus Suchfeld suchen' }).click();
};

const main = async () => {
  const browser = await chromium.launch({ channel: CHANNEL, headless: true });
  try {
    // Szenario 1: Eigener Proxy vorhanden -> kein Aufruf des externen Proxys.
    {
      const page = await newPage(browser);
      const own = [];
      const external = [];
      await page.route('**/api/off-proxy**', async (route) => {
        const target = new URL(route.request().url()).searchParams.get('url');
        own.push(target);
        await route.fulfill(respondWithProducts(target, [product('4000000000017', 'High Protein Pudding', 'Proxymarke')]));
      });
      await page.route('**/*corsproxy.io/**', async (route) => { external.push(route.request().url()); await route.abort(); });
      await search(page, 'proxymarke pudding');
      await page.getByTestId('food-search-result-card').filter({ hasText: 'Proxymarke' }).first().waitFor({ timeout: 15000 });
      if (own.length === 0) fail('Der eigene Proxy wurde nicht aufgerufen.');
      if (!own.every((target) => /^https:\/\/([a-z-]+\.)?openfoodfacts\.org\//.test(target))) fail(`Eigener Proxy bekam ein unerwartetes Ziel: ${own.join(', ')}`);
      if (external.length !== 0) fail(`Externer Proxy wurde trotz eigenem Proxy aufgerufen (${external.length}x).`);
      await page.close();
    }

    // Szenario 2: Kein eigener Proxy (HTML-Antwort) -> Ausweichen auf den externen Proxy, danach
    // wird der eigene Proxy nicht mehr probiert.
    {
      const page = await newPage(browser);
      let ownCalls = 0;
      const external = [];
      await page.route('**/api/off-proxy**', async (route) => {
        ownCalls += 1;
        await route.fulfill({ status: 200, headers: { 'content-type': 'text/html' }, body: '<!doctype html><html></html>' });
      });
      await page.route('**/*corsproxy.io/**', async (route) => {
        const requestUrl = route.request().url();
        external.push(requestUrl);
        const target = decodeURIComponent(new URL(requestUrl).search.slice(1));
        await route.fulfill(respondWithProducts(target, [product('4000000000024', 'High Protein Pudding', 'Ersatzmarke')]));
      });
      await search(page, 'ersatzmarke pudding');
      await page.getByTestId('food-search-result-card').filter({ hasText: 'Ersatzmarke' }).first().waitFor({ timeout: 15000 });
      if (external.length === 0) fail('Ohne eigenen Proxy wurde nicht auf den externen Proxy ausgewichen.');
      const callsAfterFirstSearch = ownCalls;
      await search(page, 'ersatzmarke pudding vanille');
      await page.waitForTimeout(1500);
      if (ownCalls > callsAfterFirstSearch) fail('Der nicht vorhandene eigene Proxy wurde bei der nächsten Suche erneut probiert.');
      await page.close();
    }

    // Szenario 3: Eigener Proxy antwortet mit 502 (OFF kaputt) -> wird nicht als "nicht vorhanden" gemerkt.
    {
      const page = await newPage(browser);
      let ownCalls = 0;
      await page.route('**/api/off-proxy**', async (route) => {
        ownCalls += 1;
        await route.fulfill({ status: 502, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ error: 'upstream-failed' }) });
      });
      await page.route('**/*corsproxy.io/**', async (route) => {
        const requestUrl = route.request().url();
        const target = decodeURIComponent(new URL(requestUrl).search.slice(1));
        await route.fulfill(respondWithProducts(target, [product('4000000000031', 'High Protein Pudding', 'Notmarke')]));
      });
      await search(page, 'notmarke pudding');
      await page.getByTestId('food-search-result-card').filter({ hasText: 'Notmarke' }).first().waitFor({ timeout: 15000 });
      const callsAfterFirstSearch = ownCalls;
      await search(page, 'notmarke pudding vanille');
      await page.waitForTimeout(1500);
      if (ownCalls <= callsAfterFirstSearch) fail('Nach einem 502 muss der eigene Proxy bei der nächsten Suche erneut probiert werden.');
      await page.close();
    }

    console.log(JSON.stringify({ ok: true, checked: ['own-proxy-preferred', 'fallback-to-external-proxy', 'transient-502-not-remembered'] }, null, 2));
  } finally {
    await browser.close();
  }
};

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
