// Registrierungsregeln des Service Workers (nur Produktion, sichere Herkunft, nicht in Automation ausser ?sw=force).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadLogic } from './lib/load-app-logic.mjs';

const { shouldRegisterServiceWorker } = loadLogic('offlineShell.js');
const base = { isDev: false, hasServiceWorker: true, protocol: 'https:', hostname: 'gym.example', webdriver: false };
assert.equal(shouldRegisterServiceWorker(base), true);
assert.equal(shouldRegisterServiceWorker({ ...base, isDev: true }), false);
assert.equal(shouldRegisterServiceWorker({ ...base, protocol: 'http:' }), false);
assert.equal(shouldRegisterServiceWorker({ ...base, protocol: 'http:', hostname: 'localhost' }), true);
assert.equal(shouldRegisterServiceWorker({ ...base, webdriver: true }), false);
assert.equal(shouldRegisterServiceWorker({ ...base, webdriver: true, search: '?sw=force' }), true);
assert.equal(shouldRegisterServiceWorker({ ...base, hasServiceWorker: false }), false);

const sw = fs.readFileSync('public/sw.js', 'utf8');
assert.match(sw, /url\.pathname\.startsWith\('\/api\/'\)\) return;/, 'sw.js must never handle /api requests');
assert.match(sw, /request\.mode === 'navigate'[\s\S]*fetch\(request\)/, 'navigations must be network-first');
const vercel = JSON.parse(fs.readFileSync('vercel.json', 'utf8'));
assert.ok(vercel.headers.some((rule) => rule.source === '/sw.js'), 'vercel.json must serve sw.js without long caching');
console.log(JSON.stringify({ ok: true, checked: ['sw-registration-rules', 'sw-api-bypass', 'sw-network-first-html', 'sw-cache-header'] }, null, 2));
