import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDirectory, '..');
const cardioSource = fs.readFileSync(path.join(projectRoot, 'src', 'logic', 'cardio.js'), 'utf8');
const cardioModuleUrl = `data:text/javascript;base64,${Buffer.from(cardioSource).toString('base64')}`;
const cardio = await import(cardioModuleUrl);

const runTable = (label, cases, verify) => {
  cases.forEach((testCase) => verify(testCase));
  console.log(`✓ ${label}: ${cases.length} Fälle`);
};

const now = new Date(2026, 7, 10, 12, 0, 0, 0).getTime();
const hoursAgo = (hours) => now - (hours * 60 * 60 * 1000);

runTable('Beste Pace berücksichtigt nur Laufaktivitäten', [
  {
    name: 'Rad und Gehen schlagen die Lauf-Pace nicht',
    sessions: [
      { id: 'run', type: 'run', distanceKm: 5, durationSeconds: 1500, finishedAt: hoursAgo(2) },
      { id: 'bike', type: 'bike', distanceKm: 20, durationSeconds: 600, finishedAt: hoursAgo(1) },
      { id: 'walk', type: 'walk', distanceKm: 2, durationSeconds: 300, finishedAt: hoursAgo(3) },
      { id: 'treadmill', type: 'treadmill', distanceKm: 2, durationSeconds: 720, finishedAt: hoursAgo(4) },
    ],
    expected: 300,
  },
  {
    name: 'Ohne Lauf oder Laufband gibt es keine beste Pace',
    sessions: [
      { id: 'bike-only', type: 'bike', distanceKm: 15, durationSeconds: 900, finishedAt: hoursAgo(1) },
      { id: 'walk-only', type: 'walk', distanceKm: 3, durationSeconds: 1200, finishedAt: hoursAgo(2) },
    ],
    expected: null,
  },
], ({ name, sessions, expected }) => {
  assert.equal(cardio.buildCardioWeeklySummary(sessions, now).bestPaceSecondsPerKm, expected, name);
});

runTable('Kommazahlen und Wertebereiche', [
  {
    name: 'Deutsche Kommazahlen werden gelesen und explizite null Kalorien bleiben erhalten',
    input: {
      id: 'comma',
      type: 'run',
      distanceKm: '5,55',
      durationMinutes: '30,5',
      calories: '0',
      perceivedEffort: '6,4',
      finishedAt: now,
    },
    expected: { distanceKm: 5.55, durationSeconds: 1830, calories: 0, perceivedEffort: 6 },
  },
  {
    name: 'Obergrenzen werden eingehalten',
    input: {
      id: 'maximum',
      distanceKm: '1234,5',
      durationMinutes: '9999,9',
      calories: '12000',
      perceivedEffort: '99',
      finishedAt: now,
    },
    expected: { distanceKm: 999, durationSeconds: 129600, calories: 10000, perceivedEffort: 10 },
  },
  {
    name: 'Untergrenzen werden eingehalten',
    input: {
      id: 'minimum',
      distanceKm: '-2,5',
      durationMinutes: '-8',
      calories: '-10',
      perceivedEffort: '-2',
      finishedAt: now,
    },
    expected: { distanceKm: 0, durationSeconds: 0, calories: 0, perceivedEffort: 1 },
  },
], ({ name, input, expected }) => {
  const actual = cardio.normalizeCardioSession(input);
  Object.entries(expected).forEach(([key, value]) => assert.equal(actual[key], value, `${name}: ${key}`));
});

assert.equal(cardio.calculatePaceSecondsPerKm('1800', '5,0'), 360, 'Komma-Distanz muss in der Pace funktionieren');
assert.equal(cardio.calculatePaceSecondsPerKm(1800, 0), null, 'Null-Distanz darf keine Pace ergeben');

runTable('Deduplizierung und Bearbeitungs-Update', [
  {
    name: 'Bei gleicher ID gewinnt der letzte Array-Eintrag, auch mit älterem Datum',
    input: [
      { id: 'same', type: 'run', durationSeconds: 1200, calories: 150, notes: 'alt', finishedAt: 200 },
      { id: 'other', type: 'walk', durationSeconds: 600, finishedAt: 150 },
      { id: 'same', type: 'treadmill', durationSeconds: 1800, calories: 0, notes: 'bearbeitet', finishedAt: 100 },
    ],
    expectedIds: ['same', 'other'],
    expectedUpdated: { type: 'treadmill', durationSeconds: 1800, calories: 0, notes: 'bearbeitet', finishedAt: 100 },
  },
], ({ name, input, expectedIds, expectedUpdated }) => {
  const actual = cardio.normalizeCardioSessions(input);
  assert.deepEqual(actual.map((session) => session.id), expectedIds, name);
  const updated = actual.find((session) => session.id === 'same');
  Object.entries(expectedUpdated).forEach(([key, value]) => assert.equal(updated[key], value, `${name}: ${key}`));
});

const reference = new Date(2026, 7, 10, 18, 37, 42, 123).getTime();
runTable('Lokale Datumseingabe', [
  { input: '09.08.2026', valid: true, expectedKey: '2026-08-09' },
  { input: '9.8.2026', valid: true, expectedKey: '2026-08-09' },
  { input: '2026-08-09', valid: true, expectedKey: '2026-08-09' },
  { input: '29.02.2024', valid: true, expectedKey: '2024-02-29' },
  { input: '29.02.2025', valid: false },
  { input: '31.04.2026', valid: false },
  { input: '2026/08/09', valid: false },
  { input: '', valid: false },
], ({ input, valid, expectedKey }) => {
  const timestamp = cardio.parseCardioDateInput(input, reference);
  assert.equal(timestamp !== null, valid, `${input || '(leer)'} Gültigkeit`);
  if (!valid) return;

  assert.equal(cardio.getLocalDateKey(timestamp), expectedKey, `${input} Datumsschlüssel`);
  const parsed = new Date(timestamp);
  const referenceDate = new Date(reference);
  assert.deepEqual(
    [parsed.getHours(), parsed.getMinutes(), parsed.getSeconds(), parsed.getMilliseconds()],
    [referenceDate.getHours(), referenceDate.getMinutes(), referenceDate.getSeconds(), referenceDate.getMilliseconds()],
    `${input} muss die bestehende Uhrzeit behalten`
  );
});

assert.equal(cardio.formatCardioDateInput(reference), '10.08.2026', 'Datum wird deutsch formatiert');
const preserved = cardio.normalizeCardioSession({
  id: 'timestamp',
  durationSeconds: 60,
  calories: 0,
  finishedAt: reference,
  dateKey: '1999-01-01',
});
assert.equal(preserved.finishedAt, reference, 'Bestehender Zeitstempel bleibt unverändert');
assert.equal(preserved.dateKey, '2026-08-10', 'Datumsschlüssel folgt dem lokalen Zeitstempel');
assert.equal(preserved.calories, 0, 'Explizite null Kalorien bleiben im Speicherformat erhalten');

console.log('Cardio-Verifikation erfolgreich.');
