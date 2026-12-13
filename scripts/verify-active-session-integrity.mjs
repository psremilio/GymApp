#!/usr/bin/env node

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const activeSessionPath = path.join(root, 'src', 'views', 'ActiveSession.js');
const source = fs.readFileSync(activeSessionPath, 'utf8');
const blockMatch = source.match(
  /\/\/ ACTIVE_SESSION_INTEGRITY_START([\s\S]*?)\/\/ ACTIVE_SESSION_INTEGRITY_END/,
);

assert.ok(blockMatch, 'Active-session integrity helper block must remain extractable.');

const performanceBlockMatch = source.match(
  /\/\/ ACTIVE_SESSION_PERFORMANCE_START([\s\S]*?)\/\/ ACTIVE_SESSION_PERFORMANCE_END/,
);
assert.ok(performanceBlockMatch, 'Active-session performance helper block must remain extractable.');

const helpers = new Function(
  `${blockMatch[1]}
  return {
    hasReducerValidTrackingValue,
    isConfirmedValidSet,
    createUnconfirmedSuggestion,
    normalizePersistedSessionSet,
    updateSessionSet,
    confirmSessionSet,
    getConfirmedWorkoutLogs,
  };`,
)();

const {
  hasReducerValidTrackingValue,
  isConfirmedValidSet,
  createUnconfirmedSuggestion,
  normalizePersistedSessionSet,
  updateSessionSet,
  confirmSessionSet,
  getConfirmedWorkoutLogs,
} = helpers;

const { limitExerciseSearchResults } = new Function(
  'SEARCH_RESULT_LIMIT',
  'DEFAULT_BROWSE_LIMIT',
  `${performanceBlockMatch[1]}
  return { limitExerciseSearchResults };`,
)(24, 28);

const getStyleBody = (styleName) => {
  const match = source.match(new RegExp(`\\n  ${styleName}: \\{([\\s\\S]*?)\\n  \\},`));
  assert.ok(match, `Style ${styleName} must exist.`);
  return match[1];
};

const getStyleNumber = (styleName, property) => {
  const body = getStyleBody(styleName);
  const match = body.match(new RegExp(`\\b${property}:\\s*(\\d+)`));
  assert.ok(match, `${styleName}.${property} must be a numeric value.`);
  return Number(match[1]);
};

const previousWorkoutSuggestion = createUnconfirmedSuggestion({ weight: '80', reps: '8', rir: '2' });
assert.equal(previousWorkoutSuggestion.reps, '8', 'Previous values must remain visible as suggestions.');
assert.equal(isConfirmedValidSet(previousWorkoutSuggestion), false, 'A previous-workout suggestion must start unconfirmed.');
assert.deepEqual(
  getConfirmedWorkoutLogs({ Bench: [previousWorkoutSuggestion] }),
  {},
  'Unconfirmed suggestions must not reach FINISH_WORKOUT.',
);

const changedReps = updateSessionSet(previousWorkoutSuggestion, 'reps', '9');
assert.equal(isConfirmedValidSet(changedReps), true, 'Positive reps explicitly entered by the user must count.');
assert.equal(
  getConfirmedWorkoutLogs({ Bench: [changedReps] }).Bench.length,
  1,
  'An explicitly changed valid set must reach FINISH_WORKOUT.',
);

const explicitlyConfirmed = confirmSessionSet(previousWorkoutSuggestion);
assert.equal(
  isConfirmedValidSet(explicitlyConfirmed),
  true,
  'An unchanged positive suggestion must count after explicit confirmation.',
);

const weightOnly = updateSessionSet({ weight: '', reps: '' }, 'weight', '120');
const resistanceOnly = updateSessionSet({ weight: '', reps: '' }, 'weight', 'green');
assert.equal(isConfirmedValidSet(weightOnly), false, 'Weight without positive reps must never count.');
assert.equal(isConfirmedValidSet(resistanceOnly), false, 'Band resistance without positive reps must never count.');
assert.deepEqual(
  getConfirmedWorkoutLogs({ Squat: [weightOnly], 'Band row': [resistanceOnly] }),
  {},
  'Weight-only and resistance-only rows must be excluded from the finish payload.',
);

assert.equal(
  isConfirmedValidSet(updateSessionSet({ reps: '' }, 'reps', '12')),
  true,
  'Bodyweight rows must remain valid with positive reps and no weight.',
);
assert.equal(
  isConfirmedValidSet(updateSessionSet({ reps: '' }, 'reps', '45')),
  true,
  'Timed rows must remain valid because seconds use the reducer reps field.',
);
assert.equal(hasReducerValidTrackingValue({ reps: '0' }), false, 'Zero reps or seconds must remain invalid.');

const reloadedConfirmed = normalizePersistedSessionSet(
  JSON.parse(JSON.stringify(explicitlyConfirmed)),
);
assert.equal(isConfirmedValidSet(reloadedConfirmed), true, 'Reload must preserve confirmed set state.');
assert.equal(
  isConfirmedValidSet(normalizePersistedSessionSet({ weight: '80', reps: '8' })),
  false,
  'Legacy logs without confirmation metadata must be read safely as unconfirmed.',
);
assert.equal(
  isConfirmedValidSet(normalizePersistedSessionSet({ weight: '80', reps: '8', touched: true })),
  true,
  'Legacy touched metadata must remain compatible.',
);

assert.match(
  source,
  /payload:\s*\{\s*logs:\s*getConfirmedWorkoutLogs\(logs\),\s*duration:\s*getElapsedSeconds\(workout\.startTime\)\s*\}/,
  'FINISH_WORKOUT must receive only confirmed valid rows.',
);
assert.match(
  source,
  /savedLogs\[exercise\.name\]\.map\(normalizePersistedSessionSet\)/,
  'Saved active-session logs must restore confirmation metadata.',
);
assert.match(
  source,
  /<Pressable onPress=\{finishWorkout\} accessible=\{false\}>[\s\S]*?disabled=\{!canFinishWorkout\}/,
  'The disabled-looking finish control must route attempts through the guarded handler.',
);
assert.match(
  source,
  /if \(!canFinishWorkout\) \{\s*setFinishAttempted\(true\);\s*return;/,
  'An invalid finish attempt must reveal inline guidance without dispatching.',
);

const searchExercises = Array.from({ length: 50 }, (_, index) => ({ id: `exercise-${index}` }));
const highlightedIds = new Set(searchExercises.slice(0, 3).map((exercise) => exercise.id));
const boundedSearch = limitExerciseSearchResults({
  availableExercises: searchExercises,
  highlightedIds,
  highlightedCount: 3,
  isSearching: true,
});
assert.equal(boundedSearch.items.length, 21, 'Search results plus three highlighted results must cap at 24.');
assert.equal(boundedSearch.hiddenCount, 26, 'Search result limiter must report every hidden match.');
assert.match(source, /\{hiddenSearchResultCount\} weitere Treffer\./, 'The UI must explain when more search matches exist.');

const activeComponentSource = source.slice(
  source.indexOf('const ActiveSession ='),
  source.indexOf('const styles = StyleSheet.create'),
);
assert.doesNotMatch(
  activeComponentSource,
  /const \[elapsed, setElapsed\]/,
  'The parent active-session component must not own the ticking timer state.',
);
assert.match(source, /const SessionTimer = React\.memo/, 'The timer must live in a memo-isolated component.');
assert.match(source, /const RestTimerBar = React\.memo/, 'The rest timer must live in a memo-isolated component.');
assert.doesNotMatch(activeComponentSource, /setInterval\(/, 'The parent active-session component must not schedule intervals.');
assert.equal(
  (source.match(/setInterval\(/g) || []).length,
  2,
  'Only the isolated session and rest timer components may schedule one-second intervals.',
);

assert.match(
  source,
  /\{!compactViewport \? summaryCard : null\}[\s\S]*?workout\.exercises\.map/,
  'Normal-height screens must keep the summary before exercise editors.',
);
assert.match(
  source,
  /workout\.exercises\.map[\s\S]*?\{compactViewport \? summaryCard : null\}/,
  'Compact-height screens must move the same summary after exercise editors without losing it.',
);

const actionTargets = [
  ['headerAction', 'width'],
  ['headerAction', 'height'],
  ['finishAction', 'height'],
  ['reorderButton', 'width'],
  ['reorderButton', 'height'],
  ['confirmSetBtn', 'width'],
  ['confirmSetBtn', 'height'],
  ['removeSetBtn', 'width'],
  ['removeSetBtn', 'height'],
  ['removeExerciseBtn', 'width'],
  ['removeExerciseBtn', 'height'],
  ['addSetBtn', 'minHeight'],
];
actionTargets.forEach(([styleName, property]) => {
  assert.ok(
    getStyleNumber(styleName, property) >= 48,
    `${styleName}.${property} must keep its touch target at least 48dp.`,
  );
});

const narrowRowWidth = getStyleNumber('setIndexNarrow', 'width')
  + (2 * (getStyleNumber('inputTableNarrow', 'width') + getStyleNumber('inputTableNarrow', 'marginRight')))
  + getStyleNumber('setActionsNarrow', 'width');
const narrowCardWidth = 320
  - (2 * getStyleNumber('contentNarrow', 'paddingHorizontal'))
  - (2 * getStyleNumber('sessionExerciseNarrow', 'padding'));
assert.ok(
  narrowRowWidth <= narrowCardWidth,
  `Narrow set row must fit at 320px (${narrowRowWidth}px used of ${narrowCardWidth}px).`,
);

console.log(JSON.stringify({
  ok: true,
  checks: [
    'suggestions-start-unconfirmed',
    'positive-reps-after-input-or-confirm-count',
    'weight-and-resistance-only-do-not-count',
    'bodyweight-and-timed-sets-remain-valid',
    'confirmed-state-survives-reload',
    'legacy-active-logs-dual-read-safely',
    'finish-payload-filters-unconfirmed-rows',
    'invalid-finish-attempt-shows-inline-guidance',
    'timer-render-isolated',
    'search-results-bounded-with-hidden-count',
    'compact-editor-precedes-summary-without-data-loss',
    'narrow-actions-48dp-and-row-fits-320px',
  ],
}, null, 2));
