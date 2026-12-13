#!/usr/bin/env node

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { transformSync } = require('@babel/core');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const appPath = path.join(root, 'App.js');
const source = fs.readFileSync(appPath, 'utf8').replace(/\r\n/g, '\n');
const checks = [];

const expect = (condition, message) => {
  assert(condition, message);
  checks.push(message);
};

// Parse the complete JSX module with the same Expo Babel preset used by the app.
transformSync(source, {
  babelrc: false,
  configFile: false,
  filename: appPath,
  presets: [require.resolve('babel-preset-expo')],
  sourceType: 'module',
});
checks.push('App.js lässt sich mit dem Expo-Babel-Preset parsen');

expect(
  /usePersistedAppState\(state, dispatch, \{ includeStatus: true \}\)/.test(source),
  'App-Shell liest den vollständigen Hydration-Status'
);
expect(
  /const appReady = hydrated && failedSlices\.length === 0;/.test(source),
  'App wird nur nach vollständiger, fehlerfreier Hydration freigegeben'
);
expect(
  /shellMode === 'loading'[\s\S]{0,200}<PersistenceGate mode="loading"/.test(source),
  'Nicht hydrierter Zustand rendert ausschließlich das ruhige Loading-Gate'
);
expect(
  /shellMode === 'error'[\s\S]{0,260}<PersistenceGate[\s\S]{0,260}onRetry=\{handleRetryHydration\}/.test(source),
  'Fehlgeschlagene Datenslices rendern das blockierende Retry-Gate'
);
expect(
  source.includes('keine leeren Standarddaten deine gespeicherten Daten überschreiben'),
  'Fehlerzustand erklärt den datensicheren Sperrgrund'
);
expect(
  /disabled=\{retrying\}/.test(source) && /accessibilityState=\{\{ disabled: retrying, busy: retrying \}\}/.test(source),
  'Retry meldet und sperrt seinen Busy-Zustand'
);
expect(
  /setHydrationRetrying\(true\);[\s\S]{0,180}await retryHydration\(\);[\s\S]{0,120}finally[\s\S]{0,100}setHydrationRetrying\(false\)/.test(source),
  'Retry setzt seinen Busy-Zustand auch nach Fehlern zuverlässig zurück'
);
expect(
  !/RNStatusBar|currentHeight|paddingTop:\s*Platform\.OS === 'android'/.test(source),
  'SafeAreaView erhält keinen zusätzlichen Android-StatusBar-Einzug'
);

const plannerCount = (source.match(/<PlannerView\b/g) || []).length;
expect(plannerCount === 1, 'Planner bleibt als genau eine stabile Instanz gemountet');
expect(
  /style=\{\[styles\.viewFader, view !== 'planner' && styles\.hiddenView\]\}/.test(source),
  'Inaktiver Planner wird visuell verborgen statt ungemountet'
);
expect(
  /accessibilityElementsHidden=\{view !== 'planner'\}/.test(source)
    && /importantForAccessibility=\{view === 'planner' \? 'auto' : 'no-hide-descendants'\}/.test(source)
    && /aria-hidden=\{view !== 'planner'\}/.test(source),
  'Verborgener Planner ist für native und Web-Screenreader ausgeblendet'
);

expect(source.includes('accessibilityRole="tab"'), 'Navigation nutzt eine Tab-Rolle');
expect(
  source.includes('accessibilityLabel={`${tab.label} öffnen`}'),
  'Jeder Tab erhält ein eindeutiges deutsches Ziel-Label'
);
expect(
  source.includes('accessibilityState={{ selected: active }}') && source.includes('aria-selected={active}'),
  'Aktiver Tab wird nativ und im Web als ausgewählt gemeldet'
);
expect(!source.includes('adjustsFontSizeToFit'), 'Tab-Labels werden nicht unleserlich zusammengestaucht');
expect(!source.includes('minimumFontScale'), 'Tab-Labels verwenden keinen verkleinerten Mindestmaßstab');

const tabBarBlock = source.match(/tabBar:\s*\{([\s\S]*?)\n  \},\n  tabItem:/)?.[1] || '';
const tabItemBlock = source.match(/tabItem:\s*\{([\s\S]*?)\n  \},\n  tabItemActive:/)?.[1] || '';
const horizontalPadding = Number(tabBarBlock.match(/paddingHorizontal:\s*(\d+)/)?.[1]);
const minimumTabWidth = Number(tabItemBlock.match(/minWidth:\s*(\d+)/)?.[1]);
const minimumTabHeight = Number(tabItemBlock.match(/minHeight:\s*(\d+)/)?.[1]);
expect(minimumTabWidth >= 48 && minimumTabHeight >= 48, 'Tabs bieten mindestens 48 × 48 dp Touchfläche');
expect(
  (6 * minimumTabWidth) + (2 * horizontalPadding) + 2 <= 320,
  'Sechs Tabs passen inklusive Innenabstand in 320 px ohne horizontalen Überlauf'
);

expect(
  source.includes('const reduceMotion = useReducedMotion();'),
  'App-Shell reagiert auf Änderungen der Reduced-Motion-Einstellung'
);
expect(
  /pressed && \(reduceMotion \? styles\.tabItemPressedReduced : styles\.tabItemPressed\)/.test(source),
  'Reduced Motion entfernt die Verschiebung beim Tab-Pressfeedback'
);
expect(
  /if \(reduceMotion\) \{[\s\S]{0,80}scale\.setValue\(1\)/.test(source),
  'Tab-Icon-Animation springt bei Reduced Motion direkt in den Endzustand'
);

const shellModeMatch = source.match(
  /export const getAppShellMode = \(\{ hydrated, failedSlices = \[\], activeWorkout \}\) => \{([\s\S]*?)\n\};/
);
expect(Boolean(shellModeMatch), 'Shell-Modus ist als prüfbare reine Zustandsfunktion implementiert');
const getAppShellMode = new Function(
  'hydrated',
  'failedSlices',
  'activeWorkout',
  shellModeMatch[1]
);

const behavioralCases = [
  [{ hydrated: false, failedSlices: [], activeWorkout: null }, 'loading'],
  [{ hydrated: true, failedSlices: ['nutrition'], activeWorkout: null }, 'error'],
  [{ hydrated: true, failedSlices: ['history'], activeWorkout: { id: 'active' } }, 'error'],
  [{ hydrated: true, failedSlices: [], activeWorkout: { id: 'active' } }, 'active-workout'],
  [{ hydrated: true, failedSlices: [], activeWorkout: null }, 'app'],
];
behavioralCases.forEach(([input, expected]) => {
  assert.equal(getAppShellMode(input.hydrated, input.failedSlices, input.activeWorkout), expected);
});
checks.push(`${behavioralCases.length} Shell-Zustandsübergänge verhalten sich datensicher`);

console.log(JSON.stringify({ ok: true, checks }, null, 2));
