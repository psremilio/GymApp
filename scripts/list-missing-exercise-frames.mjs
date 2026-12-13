import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const databasePath = path.join(root, 'src', 'logic', 'database.js');
const manifestPath = path.join(root, 'assets', 'exercise-frames', 'manifest.json');

const databaseSource = fs.readFileSync(databasePath, 'utf8');
const exerciseDbSource = databaseSource.slice(
  databaseSource.indexOf('export const EXERCISE_DB = ['),
  databaseSource.indexOf('export const BARCODE_DB')
);
const exerciseEntries = [...exerciseDbSource.matchAll(/\{\s*id:\s*'([^']+)'[\s\S]*?name:\s*'([^']+)'[\s\S]*?muscle:\s*'([^']+)'[\s\S]*?\}/g)]
  .map((match) => ({
    id: match[1],
    name: match[2],
    muscle: match[3],
  }));

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const generatedSets = Array.isArray(manifest.generatedSets) ? manifest.generatedSets : [];
const generatedIds = new Set(generatedSets.map((entry) => entry.exerciseId));
const missing = exerciseEntries.filter((exercise) => !generatedIds.has(exercise.id));
const missingByMuscle = missing.reduce((groups, exercise) => {
  groups[exercise.muscle] = groups[exercise.muscle] || [];
  groups[exercise.muscle].push({ id: exercise.id, name: exercise.name });
  return groups;
}, {});

const targetCoverage = 0.8;
const targetCount = Math.ceil(exerciseEntries.length * targetCoverage);

console.log(JSON.stringify({
  totalExercises: exerciseEntries.length,
  coveredExercises: generatedSets.length,
  missingExercises: missing.length,
  coverage: Number((generatedSets.length / exerciseEntries.length).toFixed(4)),
  targetCoverage,
  additionalNeededForTarget: Math.max(0, targetCount - generatedSets.length),
  missingByMuscle,
}, null, 2));
