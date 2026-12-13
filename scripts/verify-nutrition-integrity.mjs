#!/usr/bin/env node

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const activityPath = path.join(root, 'src', 'logic', 'activityCalories.js');
const nutritionPath = path.join(root, 'src', 'views', 'NutritionView.js');
const activitySource = fs.readFileSync(activityPath, 'utf8');
const nutritionSource = fs.readFileSync(nutritionPath, 'utf8');

const executableActivitySource = activitySource.replace(
  "import { estimateCardioCalories, getCardioActivityType } from './cardio';",
  [
    'const estimateCardioCalories = () => 777;',
    "const getCardioActivityType = (type) => ({ id: type || 'cardio', label: 'Cardio' });",
  ].join('\n')
);

assert.notEqual(
  executableActivitySource,
  activitySource,
  'activityCalories import could not be isolated for the executable check'
);

const activityModuleUrl = `data:text/javascript;base64,${Buffer.from(executableActivitySource).toString('base64')}`;
const {
  calculateExerciseCaloriesForDate,
  getCardioCalorieItemsForDate,
  getNutritionCalorieTarget,
} = await import(activityModuleUrl);

assert.equal(getNutritionCalorieTarget(2400), 2400, 'activity-adjusted profile goal must stay the daily target');
assert.equal(getNutritionCalorieTarget('2450,4'), 2450, 'formatted finite goals should be normalized once');

const dateKey = '2026-08-10';
const explicitZeroSession = {
  id: 'explicit-zero',
  type: 'run',
  dateKey,
  finishedAt: new Date(`${dateKey}T12:00:00`).getTime(),
  durationSeconds: 1800,
  calories: 0,
};
assert.deepEqual(
  getCardioCalorieItemsForDate([explicitZeroSession], {}, dateKey),
  [],
  'an explicit finite zero must remain zero instead of invoking the estimate'
);
assert.equal(
  calculateExerciseCaloriesForDate([], {}, dateKey, [explicitZeroSession]),
  0,
  'explicit zero cardio calories must not add estimated activity calories'
);

const estimatedSession = { ...explicitZeroSession, id: 'estimated', calories: '' };
assert.equal(
  getCardioCalorieItemsForDate([estimatedSession], {}, dateKey)[0]?.calories,
  777,
  'a genuinely missing calorie value should still use the estimate'
);

assert.match(
  nutritionSource,
  /const calorieGoal = getNutritionCalorieTarget\(state\.user\.goals\.kcal\);[\s\S]*?const activityCalories = calculateExerciseCaloriesForDate/,
  'NutritionView should use the profile target and calculate activity only as context'
);
assert.doesNotMatch(
  nutritionSource,
  /calorieGoal\s*\+\s*activityCalories|effectiveCalorieGoal/,
  'logged activity must not be added to the already activity-adjusted calorie target'
);
assert.match(
  nutritionSource,
  /Das Tagesziel bleibt \$\{calorieGoal\} kcal/,
  'the visible activity context should explicitly preserve the daily target'
);
assert.match(
  nutritionSource,
  /<View style=\{styles\.heroCard\}>[\s\S]*?<Pressable[\s\S]*?style=\{styles\.heroDetailHint\}/,
  'the nutrition summary should use a non-interactive container with a separate details action'
);
assert.doesNotMatch(
  nutritionSource,
  /<Card[\s\S]{0,240}?style=\{styles\.heroCard\}[\s\S]{0,240}?onPress=/,
  'the nutrition summary must not wrap its child controls in an interactive card'
);

assert.match(
  nutritionSource,
  /const isCurrentScannerSession = \(sessionId\) => \(\s*scannerOpenRef\.current && scannerSessionRef\.current === sessionId\s*\);/,
  'scanner session identity must include both open state and session id'
);
const scannedHandler = nutritionSource.slice(
  nutritionSource.indexOf('const handleBarCodeScanned = async'),
  nutritionSource.indexOf('const lookupManualBarcode = async')
);
const manualHandler = nutritionSource.slice(
  nutritionSource.indexOf('const lookupManualBarcode = async'),
  nutritionSource.indexOf('\n\n  return (', nutritionSource.indexOf('const lookupManualBarcode = async'))
);
const postLookupGuard = /const food = await resolveFoodByBarcode\(barcode\);\s*if \(!isCurrentScannerSession\(sessionId\)\) return;/;
assert.match(scannedHandler, postLookupGuard, 'camera scan results need a post-await session guard');
assert.match(manualHandler, /const sessionId = scannerSessionRef\.current;/, 'manual lookup must capture its scanner session');
assert.match(manualHandler, postLookupGuard, 'manual barcode results need a post-await session guard');

console.log('nutrition-target-math: ok');
console.log('nutrition-explicit-zero-cardio: ok');
console.log('nutrition-barcode-session-guard: ok');
