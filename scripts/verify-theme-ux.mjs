#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relativePath) => fs.readFileSync(path.join(root, relativePath), 'utf8');
const themeSource = read('src/logic/theme.js');
const settingsSource = read('src/views/SettingsView.js');
const statsSource = read('src/views/StatsView.js');
const failures = [];

const assert = (condition, message) => {
  if (!condition) failures.push(message);
};

const balancedObjectAfter = (source, marker) => {
  const markerIndex = source.indexOf(marker);
  if (markerIndex < 0) return '';
  const start = source.indexOf('{', markerIndex + marker.length);
  if (start < 0) return '';

  let depth = 0;
  for (let index = start; index < source.length; index += 1) {
    if (source[index] === '{') depth += 1;
    if (source[index] === '}') depth -= 1;
    if (depth === 0) return source.slice(start, index + 1);
  }
  return '';
};

const hexToRgb = (hex) => {
  const normalized = hex.slice(1);
  const value = Number.parseInt(normalized, 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
};

const relativeLuminance = (hex) => {
  const channels = hexToRgb(hex).map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
};

const contrastRatio = (first, second) => {
  const firstLuminance = relativeLuminance(first);
  const secondLuminance = relativeLuminance(second);
  const light = Math.max(firstLuminance, secondLuminance);
  const dark = Math.min(firstLuminance, secondLuminance);
  return (light + 0.05) / (dark + 0.05);
};

const themeIds = ['lab', 'monolith', 'club', 'studio', 'volt'];
const surfaces = ['bg', 'surface', 'surfaceRaised', 'surfaceLight', 'surfaceAlt'];
const semanticTokens = ['successMuted', 'warningMuted', 'dangerMuted', 'focus'];
const semanticPairs = [
  ['success', 'successMuted'],
  ['warning', 'warningMuted'],
  ['danger', 'dangerMuted'],
];
const contrastResults = {};
const semanticContrastResults = {};

themeIds.forEach((themeId) => {
  const themeBlock = balancedObjectAfter(themeSource, `${themeId}:`);
  const colorsBlock = balancedObjectAfter(themeBlock, 'colors:');
  const colors = {};

  for (const match of colorsBlock.matchAll(/\b([A-Za-z][A-Za-z0-9]*):\s*'(#[0-9A-Fa-f]{6})'/g)) {
    colors[match[1]] = match[2];
  }

  assert(colors.textMuted, `${themeId}: textMuted is missing or is not a six-digit hex token`);
  semanticTokens.forEach((token) => {
    assert(colors[token], `${themeId}: ${token} semantic token is missing`);
  });

  contrastResults[themeId] = {};
  semanticContrastResults[themeId] = {};
  surfaces.forEach((surface) => {
    assert(colors[surface], `${themeId}: ${surface} surface token is missing`);
    if (!colors.textMuted || !colors[surface]) return;
    const ratio = contrastRatio(colors.textMuted, colors[surface]);
    contrastResults[themeId][surface] = Number(ratio.toFixed(2));
    assert(ratio >= 4.5, `${themeId}: textMuted contrast on ${surface} is ${ratio.toFixed(2)}:1 (needs 4.5:1)`);
    if (colors.focus) {
      const focusRatio = contrastRatio(colors.focus, colors[surface]);
      assert(focusRatio >= 3, `${themeId}: focus contrast on ${surface} is ${focusRatio.toFixed(2)}:1 (needs 3:1)`);
    }
  });

  semanticPairs.forEach(([foreground, background]) => {
    assert(colors[foreground], `${themeId}: ${foreground} semantic foreground is missing`);
    if (!colors[foreground] || !colors[background]) return;
    const ratio = contrastRatio(colors[foreground], colors[background]);
    semanticContrastResults[themeId][foreground] = Number(ratio.toFixed(2));
    assert(ratio >= 3, `${themeId}: ${foreground} on ${background} is ${ratio.toFixed(2)}:1 (needs 3:1)`);
  });
});

assert(!/NativeModules|GymAppPreferences/.test(themeSource), 'theme.js must not depend on the unavailable native theme preference module');
assert(themeSource.includes("export const THEME_PREFERENCES = ['system', 'dark', 'light'];"), 'theme.js must offer system, dark and light');
assert(/const requested = params\.get\('skin'\) \|\| params\.get\('theme'\);\s*if \(requested && THEME_VARIANTS\[requested\]\)/.test(themeSource), 'theme.js must validate the requested ?skin web preview theme');
assert(themeSource.includes('gymapp-preview-skin'), 'theme.js must migrate the legacy browser preview key');
assert(themeSource.includes('export const applyThemePreference'), 'theme.js must apply a stored preference before app modules load');
assert(read('index.js').includes('registerRootComponent(ThemeBootstrap)'), 'index.js must boot through ThemeBootstrap');
assert(read('src/ThemeBootstrap.js').includes("require('../App')"), 'ThemeBootstrap must load App only after applying the theme');
assert(!settingsSource.includes("{Platform.OS === 'web' ? (\n        <Card style={styles.appearanceCard}>"), 'Appearance controls must be available on every platform');
assert(settingsSource.includes('saveThemePreference(preference)'), 'SettingsView must persist the theme preference');
assert(settingsSource.includes("label: 'System'"), 'SettingsView must offer a system option');

// Gleiche Markenfarbe in Hell und Dunkel (vorher Gruen vs. Koralle).
const lightPrimary = balancedObjectAfter(balancedObjectAfter(themeSource, 'studio:'), 'colors:').match(/primary: '(#[0-9A-F]{6})'/i)?.[1];
const darkPrimary = balancedObjectAfter(balancedObjectAfter(themeSource, 'monolith:'), 'colors:').match(/primary: '(#[0-9A-F]{6})'/i)?.[1];
assert(lightPrimary && darkPrimary, 'primary tokens must exist');
if (lightPrimary && darkPrimary) {
  const hue = (hex) => {
    const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    if (max === min) return 0;
    const d = max - min;
    const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return (h * 60 + 360) % 360;
  };
  assert(Math.abs(hue(lightPrimary) - hue(darkPrimary)) < 20, `light/dark primary hues drifted apart (${lightPrimary} vs ${darkPrimary})`);
  ['bg', 'surface', 'surfaceRaised', 'surfaceLight'].forEach((surface) => {
    const studioColors = balancedObjectAfter(balancedObjectAfter(themeSource, 'studio:'), 'colors:');
    const surfaceHex = studioColors.match(new RegExp(`\\b${surface}: '(#[0-9A-F]{6})'`, 'i'))?.[1];
    if (surfaceHex) assert(contrastRatio(lightPrimary, surfaceHex) >= 4.5, `light primary on ${surface} below 4.5:1`);
  });
}

const colorLiteralPattern = /#[0-9A-Fa-f]{3,8}\b|rgba?\s*\(/;
assert(!colorLiteralPattern.test(settingsSource), 'SettingsView styles must use theme tokens instead of color literals');
assert(!colorLiteralPattern.test(statsSource), 'StatsView styles must use theme tokens instead of color literals');
assert(settingsSource.includes('backgroundColor: COLORS.successMuted'), 'SettingsView success feedback must use successMuted');
assert(settingsSource.includes('backgroundColor: COLORS.dangerMuted'), 'SettingsView destructive feedback must use dangerMuted');
assert(statsSource.includes('backgroundColor: COLORS.successMuted'), 'StatsView success feedback must use successMuted');

const emptyBranchIndex = statsSource.indexOf('if (!hasTrainingHistory)');
const populatedPeriodIndex = statsSource.indexOf('<View style={styles.periodRow}>');
const plannerCtaCount = (statsSource.match(/label="Training im Planer starten"/g) || []).length;
assert(statsSource.includes('const hasTrainingHistory = history.length > 0;'), 'StatsView must derive an explicit training-history state');
assert(emptyBranchIndex >= 0, 'StatsView must have an explicit empty-history branch');
assert(populatedPeriodIndex > emptyBranchIndex, 'StatsView must return the empty state before rendering populated KPI and period content');
assert(statsSource.includes('Noch keine Trainingsdaten'), 'StatsView must explain the empty state');
assert(plannerCtaCount === 1, `StatsView must expose exactly one planner CTA in the empty state (found ${plannerCtaCount})`);
assert(statsSource.includes('accessibilityRole="header">Daten</Text>'), 'StatsView screen heading must be semantic');
assert(settingsSource.includes('accessibilityRole="header">Einstellungen</Text>'), 'SettingsView screen heading must be semantic');

if (failures.length > 0) {
  console.error('Theme UX verification failed:');
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exit(1);
}

console.log(JSON.stringify({
  ok: true,
  themes: themeIds.length,
  minimumTextMutedContrast: 4.5,
  minimumSemanticContrast: 3,
  contrastResults,
  semanticContrastResults,
  checks: {
    themePreferenceAllPlatforms: true,
    tokenOnlyTouchedViews: true,
    emptyStatsBranch: true,
    semanticHeadings: true,
  },
}, null, 2));
