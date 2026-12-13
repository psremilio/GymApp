// Sicherungsstatus und Erinnerung nach 3 Trainings ohne Sicherung; Reducer merkt den Export.
import assert from 'node:assert/strict';
import { loadLogic } from './lib/load-app-logic.mjs';

const { getBackupStatus, BACKUP_REMINDER_WORKOUTS } = loadLogic('backupStatus.js');
const { appReducer, initialState } = loadLogic('reducer.js');
const { normalizeUserPreferences } = loadLogic('userProfile.js');

const now = new Date('2026-11-04T12:00:00').getTime();
assert.equal(getBackupStatus({}, 0, now).label, 'Noch keine Sicherung erstellt');
assert.equal(getBackupStatus({}, 2, now).shouldRemind, false);
assert.equal(getBackupStatus({}, BACKUP_REMINDER_WORKOUTS, now).shouldRemind, true);

const marked = appReducer({ ...initialState, history: [{}, {}, {}, {}] }, { type: 'MARK_BACKUP_EXPORTED', payload: { now } });
assert.equal(marked.user.lastBackupAt, now);
assert.equal(marked.user.workoutsAtLastBackup, 4);
const status = getBackupStatus(marked.user, 4, now);
assert.equal(status.shouldRemind, false);
assert.match(status.label, /^Letzte Sicherung: heute/);
assert.equal(getBackupStatus(marked.user, 7, now + 2 * 86_400_000).shouldRemind, true);
assert.match(getBackupStatus(marked.user, 5, now + 2 * 86_400_000).label, /vor 2 Tagen/);
// Profil-Normalisierung behaelt die Felder (Persistenz/Backup kompatibel)
assert.equal(normalizeUserPreferences(marked.user).lastBackupAt, now);
console.log(JSON.stringify({ ok: true, checked: ['backup-status-label', 'backup-reminder-threshold', 'backup-marker-reducer', 'backup-marker-persisted'] }, null, 2));

// Letzte Portion wird am gespeicherten Lebensmittel gemerkt (Reducer, kompatibel als Zusatzfeld)
const food = { id: 'f-test', name: 'Testreis', kcal: 130, p: 3, c: 28, f: 0.3 };
const withFood = appReducer(initialState, { type: 'ADD_FOOD', payload: { food: { ...food, lastPortionGrams: 180 }, logEntry: { ...food, timestamp: now } } });
assert.equal(withFood.foodDB.find((entry) => entry.id === 'f-test').lastPortionGrams, 180);
console.log('last-portion ok');
