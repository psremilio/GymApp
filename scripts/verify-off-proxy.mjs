// Prüft den eigenen Open-Food-Facts-Proxy (api/off-proxy.js) ohne Netzwerk: Host-Allowlist,
// Methoden, Durchreichen der Antwort, Fehlerfälle. Der echte Abruf bei OFF wird hier nicht getestet.
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const handler = require(path.join(root, 'api', 'off-proxy.js'));

const fail = (message) => {
  throw new Error(message);
};

const createResponse = () => {
  const headers = {};
  return {
    statusCode: 200,
    headers,
    body: '',
    setHeader(key, value) { headers[key.toLowerCase()] = value; },
    end(body = '') { this.body = String(body); },
  };
};

const originalFetch = globalThis.fetch;
let fetchCalls = [];
const stubFetch = (impl) => {
  fetchCalls = [];
  globalThis.fetch = async (url, options) => {
    fetchCalls.push({ url: String(url), options });
    return impl(url, options);
  };
};

const run = async (query, method = 'GET') => {
  const res = createResponse();
  await handler({ method, query }, res);
  return res;
};

try {
  // 1. Fremde Hosts und Nicht-HTTPS werden abgelehnt, ohne dass abgerufen wird.
  stubFetch(async () => fail('Es darf kein Abruf stattfinden.'));
  for (const target of [
    'https://evil.example.com/search?q=skyr',
    'http://world.openfoodfacts.org/cgi/search.pl',
    'https://world.openfoodfacts.org.evil.com/cgi/search.pl',
    'file:///etc/passwd',
    'kein-url',
    '',
  ]) {
    const res = await run({ url: target });
    if (res.statusCode !== 400) fail(`Ziel "${target}" muss mit 400 abgelehnt werden, erhalten: ${res.statusCode}`);
  }
  if ((await run({})).statusCode !== 400) fail('Fehlender url-Parameter muss 400 liefern.');
  if (fetchCalls.length !== 0) fail('Abgelehnte Ziele dürfen keinen Abruf auslösen.');

  // 2. Nur GET.
  const postRes = await run({ url: 'https://search.openfoodfacts.org/search?q=skyr' }, 'POST');
  if (postRes.statusCode !== 405 || postRes.headers.allow !== 'GET') fail('POST muss 405 mit Allow: GET liefern.');

  // 3. Erlaubter Host: Antwort wird durchgereicht, Cache-Header gesetzt.
  stubFetch(async () => ({
    ok: true,
    status: 200,
    headers: { get: (key) => (key.toLowerCase() === 'content-type' ? 'application/json' : null) },
    text: async () => JSON.stringify({ hits: [{ code: '123' }] }),
  }));
  const okRes = await run({ url: 'https://search.openfoodfacts.org/search?q=skyr&page_size=30' });
  if (okRes.statusCode !== 200) fail(`Erlaubter Abruf muss 200 liefern, erhalten: ${okRes.statusCode}`);
  if (JSON.parse(okRes.body).hits?.[0]?.code !== '123') fail('Antwortkörper wurde nicht durchgereicht.');
  if (!String(okRes.headers['cache-control'] || '').includes('s-maxage')) fail('Erfolgreiche Antworten brauchen einen Cache-Header.');
  if (fetchCalls[0].url !== 'https://search.openfoodfacts.org/search?q=skyr&page_size=30') fail('Ziel-URL wurde verändert.');

  // 4. Array-Parameter (mehrfaches ?url=) nimmt den ersten Wert.
  const arrayRes = await run({ url: ['https://world.openfoodfacts.org/cgi/search.pl?search_terms=skyr', 'https://evil.example.com/'] });
  if (arrayRes.statusCode !== 200) fail('Mehrfacher url-Parameter muss den ersten (erlaubten) Wert nutzen.');

  // 5. Upstream-Fehlerstatus wird weitergegeben und nicht zwischengespeichert.
  stubFetch(async () => ({
    ok: false,
    status: 503,
    headers: { get: () => 'text/plain' },
    text: async () => 'overloaded',
  }));
  const upstreamError = await run({ url: 'https://world.openfoodfacts.org/cgi/search.pl?search_terms=skyr' });
  if (upstreamError.statusCode !== 503 || upstreamError.headers['cache-control'] !== 'no-store') {
    fail('Upstream-Fehler muss mit Status und no-store durchgereicht werden.');
  }

  // 6. Netzwerkfehler und Timeout werden zu 502.
  stubFetch(async () => { throw new Error('ECONNRESET'); });
  const netError = await run({ url: 'https://world.openfoodfacts.org/cgi/search.pl?search_terms=skyr' });
  if (netError.statusCode !== 502 || JSON.parse(netError.body).error !== 'upstream-failed') fail('Netzwerkfehler muss 502 upstream-failed liefern.');
  stubFetch(async () => { const error = new Error('aborted'); error.name = 'AbortError'; throw error; });
  const timeoutRes = await run({ url: 'https://world.openfoodfacts.org/cgi/search.pl?search_terms=skyr' });
  if (timeoutRes.statusCode !== 502 || JSON.parse(timeoutRes.body).error !== 'upstream-timeout') fail('Timeout muss 502 upstream-timeout liefern.');

  console.log(JSON.stringify({ ok: true, checked: ['allowlist', 'method', 'passthrough', 'array-param', 'upstream-error', 'network-error', 'timeout'] }, null, 2));
} finally {
  globalThis.fetch = originalFetch;
}
