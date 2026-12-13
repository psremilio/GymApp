#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const plannerPath = path.join(scriptDir, '..', 'src', 'views', 'PlannerView.js');
const source = fs.readFileSync(plannerPath, 'utf8').replace(/\r\n/g, '\n');
const checks = [];

const verify = (condition, message) => {
  if (!condition) throw new Error(message);
  checks.push(message);
};

const between = (startMarker, endMarker) => {
  const start = source.indexOf(startMarker);
  const end = source.indexOf(endMarker, start + startMarker.length);
  if (start < 0 || end < 0) {
    throw new Error(`Prüfbereich fehlt: ${startMarker} … ${endMarker}`);
  }
  return source.slice(start, end);
};

const prominentStart = between(
  'const startProminentWorkout = () => {',
  'const confirmPresetDelete = (presetId) => {'
);
verify(
  prominentStart.includes('if (hasSuggestedPlan)')
    && prominentStart.includes('exercises: suggestedPlan')
    && prominentStart.includes('exercises: []'),
  'Prominente CTA verzweigt zwischen exaktem Vorschlag und leerem manuellen Training.'
);
verify(
  source.includes("label={hasSuggestedPlan ? 'Empfohlenes Training starten' : 'Leeres Training manuell zusammenstellen'}")
    && source.includes('onPress={startProminentWorkout}')
    && !source.includes("'Training mit Auswahl starten'"),
  'CTA-Beschriftung entspricht ihrer tatsächlichen Start-Payload.'
);

verify(
  source.includes('onChangeText={setSearchQuery}')
    && !source.includes('if (text) clearAllFilters()'),
  'Suche aktualisiert nur den Suchtext und löscht keine Muskelauswahl.'
);

const stylesBlock = source.slice(source.indexOf('const styles = StyleSheet.create({'));
verify(
  !/#[\da-f]{3,8}\b|rgba?\s*\(/i.test(stylesBlock),
  'Planner-Styles enthalten keine hart codierten Hex-/RGB-Palettenwerte.'
);
verify(
  !/#[\da-f]{3,8}\b|rgba?\s*\(/i.test(source.slice(0, source.indexOf('const styles = StyleSheet.create({'))),
  'Auch dynamische Planner-Farbzuordnungen verwenden semantische Theme-Tokens.'
);

const deleteHandler = between(
  'const confirmPresetDelete = (presetId) => {',
  'const renderExerciseCard = (exercise, options = {}) => {'
);
const deleteStyle = between('presetDelete: {', 'presetDeleteConfirmation: {');
verify(
  source.includes('const [pendingPresetDeleteId, setPendingPresetDeleteId] = useState(null)')
    && source.includes('const deletePending = pendingPresetDeleteId === preset.id')
    && source.includes('accessibilityLiveRegion="polite"')
    && source.includes('onPress={() => setPendingPresetDeleteId(preset.id)}')
    && source.includes('onPress={() => setPendingPresetDeleteId(null)}'),
  'Vorlagenlöschung verlangt eine sichtbare Inline-Bestätigung und kann abgebrochen werden.'
);
verify(
  deleteHandler.includes("dispatch({ type: 'DELETE_WORKOUT_PRESET', payload: presetId })")
    && (source.match(/type: 'DELETE_WORKOUT_PRESET'/g) || []).length === 1,
  'Die destruktive Aktion läuft ausschließlich über den Bestätigungsschritt.'
);
verify(
  /minWidth:\s*48/.test(deleteStyle)
    && /minHeight:\s*48/.test(deleteStyle)
    && source.includes('presetDeleteCancel: {\n    minWidth: 48,\n    minHeight: 48,'),
  'Lösch- und Abbruchziele sind mindestens 48 dp groß.'
);

verify(
  source.includes('<Text style={styles.screenTitle} accessibilityRole="header">Planer</Text>'),
  'Der sichtbare Seitentitel ist als Accessibility-Überschrift ausgezeichnet.'
);
verify(
  source.includes('Vorlage ${preset.name} endgültig löschen')
    && source.includes('Löschen der Vorlage ${preset.name} abbrechen')
    && source.includes('Öffnet ein leeres Training zur manuellen Einrichtung'),
  'Berührte Accessibility-Texte sind eindeutig und auf Deutsch formuliert.'
);

console.log(`Planner-Integrität geprüft: ${checks.length} Checks bestanden.`);
for (const check of checks) console.log(`✓ ${check}`);
