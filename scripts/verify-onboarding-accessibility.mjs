#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDirectory, '..');
const onboardingPath = path.join(projectRoot, 'src', 'components', 'OnboardingModal.js');
const source = fs.readFileSync(onboardingPath, 'utf8');

const failures = [];

const expectText = (value, message) => {
  if (!source.includes(value)) failures.push(message);
};

const expectPattern = (pattern, message) => {
  if (!pattern.test(source)) failures.push(message);
};

const expectCount = (pattern, expected, message) => {
  const count = source.match(pattern)?.length || 0;
  if (count !== expected) failures.push(`${message} (erwartet ${expected}, gefunden ${count})`);
};

// Three explicit, progressively rendered stages.
expectText("id: 'essentials'", 'Stufe essentials fehlt.');
expectText("id: 'training'", 'Stufe training fehlt.');
expectText("id: 'preferences'", 'Stufe preferences fehlt.');
expectText('const LAST_STAGE_INDEX = ONBOARDING_STAGES.length - 1;', 'Finale Stufe wird nicht aus der Stufenliste abgeleitet.');
expectText('renderEssentialStage', 'Renderpfad fuer Profil und Ziel fehlt.');
expectText('renderTrainingStage', 'Renderpfad fuer Trainingssetup fehlt.');
expectText('renderPreferencesStage', 'Renderpfad fuer optionale Bereiche fehlt.');
expectText('stageIndex === 0 && renderEssentialStage()', 'Profil-/Ziel-Stufe ist nicht an Schritt 1 gebunden.');
expectText('stageIndex === 1 && renderTrainingStage()', 'Trainings-Stufe ist nicht an Schritt 2 gebunden.');
expectText('stageIndex === 2 && renderPreferencesStage()', 'Optionale Stufe ist nicht an Schritt 3 gebunden.');

// Every prior input and option source remains reachable.
[
  ['FITNESS_GOAL_OPTIONS.map', 'Trainingsziel-Auswahl fehlt.'],
  ['ACTIVITY_OPTIONS.map', 'Aktivitaets-Auswahl fehlt.'],
  ['TRAINING_FREQUENCY_OPTIONS.map', 'Trainingshaeufigkeit fehlt.'],
  ['TRAINING_EXPERIENCE_OPTIONS.map', 'Trainingserfahrung fehlt.'],
  ['EQUIPMENT_TYPES.map', 'Equipment-Auswahl fehlt.'],
  ['APP_FEATURE_OPTIONS.map', 'App-Bereich-Auswahl fehlt.'],
  ["draft.name", 'Name fehlt.'],
  ["draft.weight", 'Gewicht fehlt.'],
  ["draft.height", 'Groesse fehlt.'],
  ["draft.age", 'Alter fehlt.'],
  ["draft.gender === 'male'", 'Geschlecht maennlich fehlt.'],
  ["draft.gender === 'female'", 'Geschlecht weiblich fehlt.'],
  ['goals.kcal', 'Kalorienvorschau fehlt.'],
  ['goals.p', 'Proteinvorschau fehlt.'],
  ['goals.c', 'Kohlenhydratvorschau fehlt.'],
  ['goals.f', 'Fettvorschau fehlt.'],
].forEach(([marker, message]) => expectText(marker, message));

// Save payload remains complete and can only be triggered by the final-stage action.
expectPattern(/onSave\(normalizeUserPreferences\(\{[\s\S]*\.\.\.draft,[\s\S]*weight: clampField\('weight',[\s\S]*height: clampField\('height',[\s\S]*age: clampField\('age',[\s\S]*onboardingCompleted: true,[\s\S]*goals,/m, 'Gespeicherter Profil-Payload ist unvollstaendig.');
expectText('onPress={isLastStage ? saveProfile : goToNextStage}', 'Speichern ist nicht auf die finale Stufe begrenzt.');
expectCount(/\bonSave\(/g, 1, 'onSave darf nur im finalen Speicherpfad vorkommen.');
expectText('setDraft(normalizeUserPreferences(user));', 'Bestehende Defaults werden beim Oeffnen nicht normalisiert geladen.');

// Navigation and optional completion.
expectText('label="Zurück"', 'Zurueck-Aktion fehlt.');
expectText("label={isLastStage ? 'Profil speichern' : 'Weiter'}", 'Weiter-/Speichern-Aktion fehlt.');
expectText('disabled={stageIndex === 0}', 'Zurueck ist im ersten Schritt nicht korrekt deaktiviert.');
expectText('Dieser Schritt ist optional.', 'Optionale Stufe ist nicht sichtbar als optional erklaert.');
expectText('onRequestClose={onClose}', 'Native Zurueck-/Schliessen-Behandlung fehlt.');
expectText('accessibilityLabel="Profil-Dialog schließen"', 'Beschriftete Schliessen-Aktion fehlt.');

// Focus, escape and keyboard behavior.
expectText('onAccessibilityEscape={onClose}', 'Accessibility-Escape fehlt.');
expectText('onShow={focusStageHeading}', 'Initialer Modal-Fokus fehlt.');
expectText('stageHeadingRef', 'Fokusziel fuer Stufenueberschrift fehlt.');
expectText('AccessibilityInfo.setAccessibilityFocus?.(nodeHandle)', 'Nativer Accessibility-Fokus fehlt.');
expectText("if (Platform.OS === 'web')", 'Web-sicherer Fokuspfad fehlt.');
expectPattern(/returnKeyType="next"[\s\S]*weightInputRef\.current\?\.focus/m, 'Name springt nicht per Tastatur zu Gewicht.');
expectPattern(/ref=\{weightInputRef\}[\s\S]*returnKeyType="next"[\s\S]*heightInputRef\.current\?\.focus/m, 'Gewicht springt nicht per Tastatur zu Groesse.');
expectPattern(/ref=\{heightInputRef\}[\s\S]*returnKeyType="next"[\s\S]*ageInputRef\.current\?\.focus/m, 'Groesse springt nicht per Tastatur zu Alter.');
expectPattern(/ref=\{ageInputRef\}[\s\S]*returnKeyType="done"/m, 'Alter hat keine Done-Tastaturaktion.');

// Visible progress, semantics, scrolling/reflow and token use.
expectText('accessibilityRole="progressbar"', 'Semantische Fortschrittsanzeige fehlt.');
expectText('accessibilityValue={{ min: 1, max: ONBOARDING_STAGES.length, now: stageIndex + 1 }}', 'Fortschrittswert fehlt.');
expectText('accessibilityRole="header"', 'Ueberschriften-Semantik fehlt.');
expectText('keyboardShouldPersistTaps="handled"', 'Scroll-/Tastatur-Verhalten fehlt.');
expectPattern(/inputGroup:\s*\{\s*width:\s*'100%'/m, 'Eingaben reflowen nicht einspaltig.');
expectText('minHeight: DESIGN.controlHeight', '48dp-Token wird nicht fuer Controls genutzt.');
expectText("import { COLORS, DESIGN } from '../logic/theme';", 'Design-Tokens werden nicht vollstaendig genutzt.');
expectPattern(/color:\s*COLORS\./, 'Farben werden nicht aus Theme-Tokens bezogen.');
if (/#[0-9a-f]{3,8}\b|rgba?\(/i.test(source)) {
  failures.push('OnboardingModal enthaelt eine hart codierte Farbe.');
}

if (failures.length > 0) {
  console.error('Onboarding-Accessibility-Verifikation fehlgeschlagen:');
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exit(1);
}

console.log('Onboarding-Accessibility-Verifikation bestanden: 3 Stufen, alle Felder, finaler Payload, Navigation, Fokus, Escape, 48dp und Reflow.');
