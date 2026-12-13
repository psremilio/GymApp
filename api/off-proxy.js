// Same-origin Proxy für Open Food Facts. Der Browser darf OFF-Suchen nicht direkt abrufen (CORS),
// deshalb läuft die Anfrage über diese Vercel-Function. Nur OFF-Hosts sind erlaubt.
const ALLOWED_HOSTS = [
  'world.openfoodfacts.org',
  'de.openfoodfacts.org',
  'world-de.openfoodfacts.org',
  'ssl-api.openfoodfacts.org',
  'search.openfoodfacts.org',
];
const UPSTREAM_TIMEOUT_MS = 9000;
const MAX_BODY_CHARS = 4 * 1024 * 1024;

const isAllowedTarget = (rawUrl) => {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' && ALLOWED_HOSTS.includes(parsed.hostname);
  } catch (error) {
    return false;
  }
};

const sendJson = (res, status, payload) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
};

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return sendJson(res, 405, { error: 'method-not-allowed' });
  }

  const rawTarget = Array.isArray(req.query?.url) ? req.query.url[0] : req.query?.url;
  if (!rawTarget || !isAllowedTarget(rawTarget)) {
    return sendJson(res, 400, { error: 'target-not-allowed' });
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    const upstream = await fetch(rawTarget, {
      headers: { Accept: 'application/json, text/javascript, */*', 'User-Agent': 'GymApp/1.0 (Open Food Facts proxy)' },
      signal: controller.signal,
    });
    const body = await upstream.text();
    if (body.length > MAX_BODY_CHARS) {
      return sendJson(res, 502, { error: 'upstream-too-large' });
    }
    res.statusCode = upstream.status;
    res.setHeader('Content-Type', upstream.headers.get('content-type') || 'application/json; charset=utf-8');
    // Kurz zwischenspeichern: gleiche Suche in kurzer Zeit muss OFF nicht erneut belasten.
    res.setHeader('Cache-Control', upstream.ok ? 'public, s-maxage=300, stale-while-revalidate=600' : 'no-store');
    return res.end(body);
  } catch (error) {
    return sendJson(res, 502, { error: error?.name === 'AbortError' ? 'upstream-timeout' : 'upstream-failed' });
  } finally {
    clearTimeout(timer);
  }
};

module.exports.isAllowedTarget = isAllowedTarget;
