// Prueft die Darstellungslogik: Hell/Dunkel/System, Migration und In-Place-Anwendung auf COLORS.
import assert from 'node:assert/strict';
import { loadLogic } from './lib/load-app-logic.mjs';

const theme = loadLogic('theme.js');

assert.equal(theme.normalizeThemePreference('quatsch'), 'system');
assert.equal(theme.resolveThemeId('system', 'light'), 'studio');
assert.equal(theme.resolveThemeId('system', 'dark'), 'monolith');
assert.equal(theme.resolveThemeId('system', null), 'monolith');
assert.equal(theme.resolveThemeId('light', 'dark'), 'studio');
assert.equal(theme.resolveThemeId('dark', 'light'), 'monolith');

const colorsRef = theme.COLORS;
const microsRef = theme.MICROS_COLORS;
theme.applyThemePreference('light', 'dark');
assert.equal(theme.COLORS, colorsRef, 'COLORS must stay the same object');
assert.equal(theme.COLORS.bg, '#E9E3D5');
assert.equal(theme.DESIGN.statusBarStyle, 'dark');
assert.equal(microsRef.mg, theme.COLORS.primary, 'MICROS_COLORS must follow the applied theme');
assert.equal(theme.getThemePreference(), 'light');
assert.equal(theme.isLightTheme(), true);

theme.applyThemePreference('dark');
assert.equal(theme.COLORS.bg, '#080909');
assert.equal(theme.DESIGN.statusBarStyle, 'light');
assert.equal(theme.getActiveThemeId(), 'monolith');

console.log(JSON.stringify({ ok: true, checked: ['theme-preference-resolve', 'theme-apply-in-place', 'micros-follow-theme'] }, null, 2));
