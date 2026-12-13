// Anzeige-Untertitel von Uebungen: keine Duplikate des Titels, Umlaute statt ae/oe/ue, saubere Gross-/Kleinschreibung.
import assert from 'node:assert/strict';
import { loadLogic } from './lib/load-app-logic.mjs';

const { getExerciseDisplayMeta, formatAliasForDisplay } = loadLogic('exerciseLibrary.js');
const { EXERCISE_DB } = loadLogic('database.js');

assert.equal(formatAliasForDisplay('bogenschuetzen liegestuetz'), 'Bogenschützen Liegestütz');
assert.equal(formatAliasForDisplay('brust flys mit band'), 'Brust Flys mit Band');
assert.equal(formatAliasForDisplay('neue bauer quer'), 'Neue Bauer Quer');

const key = (value) => value.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]/g, '');
let withSecondary = 0;
for (const exercise of EXERCISE_DB) {
  const meta = getExerciseDisplayMeta(exercise);
  if (!meta.secondaryTitle) continue;
  withSecondary += 1;
  assert.notEqual(key(meta.secondaryTitle), key(meta.title), `Untertitel wiederholt den Titel: ${exercise.id}`);
  assert.match(meta.secondaryTitle, /^[A-ZÄÖÜ0-9]/, `Untertitel beginnt klein: ${exercise.id} -> ${meta.secondaryTitle}`);
}
console.log(JSON.stringify({ ok: true, exercises: EXERCISE_DB.length, withSecondary }, null, 2));
