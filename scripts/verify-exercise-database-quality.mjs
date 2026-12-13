import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const databasePath = path.join(root, 'src', 'logic', 'database.js');
const exerciseLibraryPath = path.join(root, 'src', 'logic', 'exerciseLibrary.js');
const frameAssetsPath = path.join(root, 'src', 'logic', 'exerciseFrameAssets.js');
const mediaQueriesPath = path.join(root, 'src', 'logic', 'exerciseMediaQueries.json');
const muscleMapPath = path.join(root, 'src', 'logic', 'muscleMap.js');
const manifestPath = path.join(root, 'assets', 'exercise-frames', 'manifest.json');

const fail = (message) => {
  throw new Error(message);
};

const read = (filePath) => fs.readFileSync(filePath, 'utf8');

const databaseSource = read(databasePath);
const librarySource = read(exerciseLibraryPath);
const frameAssetsSource = read(frameAssetsPath);
const muscleMapSource = read(muscleMapPath);
const mediaQueries = JSON.parse(read(mediaQueriesPath));
const manifest = JSON.parse(read(manifestPath));

const exerciseDbSource = databaseSource.slice(
  databaseSource.indexOf('export const EXERCISE_DB = ['),
  databaseSource.indexOf('export const BARCODE_DB')
);

const exerciseBlocks = [...exerciseDbSource.matchAll(/\{\s*id:\s*'([^']+)'[\s\S]*?\n\s*\}/g)]
  .map((match) => ({
    id: match[1],
    block: match[0],
  }));

const getField = (block, field) => {
  const match = block.match(new RegExp(`${field}:\\s*'([^']*)'`));
  return match ? match[1] : '';
};

const equipmentIds = [...databaseSource.matchAll(/\{\s*id:\s*'([^']+)',\s*label:\s*'[^']+',\s*icon:/g)]
  .map((match) => match[1]);
const equipmentIdSet = new Set(equipmentIds);

const subMuscleEntries = [...muscleMapSource.matchAll(/\{\s*id:\s*'([^']+)',\s*label:\s*'([^']+)',\s*muscle:\s*'([^']+)'/g)]
  .map((match) => ({ id: match[1], label: match[2], muscle: match[3] }));
const subMuscleById = new Map(subMuscleEntries.map((entry) => [entry.id, entry]));

const aliasBlockStart = librarySource.indexOf('const SEARCH_ALIAS_MAP = {');
const aliasBlockEnd = librarySource.indexOf('};', aliasBlockStart);
const aliasBlock = librarySource.slice(aliasBlockStart, aliasBlockEnd);
const aliasesById = new Map(
  [...aliasBlock.matchAll(/'([^']+)':\s*\[([^\]]*)\]/g)]
    .map((match) => [
      match[1],
      [...match[2].matchAll(/'([^']+)'/g)].map((aliasMatch) => aliasMatch[1]),
    ])
);

const generatedIds = new Set((manifest.generatedSets || []).map((entry) => entry.exerciseId));
const mappedIds = new Set([...frameAssetsSource.matchAll(/'([^']+)':\s*\{/g)].map((match) => match[1]));

const normalizeText = (value = '') => String(value || '')
  .toLowerCase()
  .replace(/ä/g, 'ae')
  .replace(/ö/g, 'oe')
  .replace(/ü/g, 'ue')
  .replace(/ß/g, 'ss')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, ' ')
  .trim();

[
  ['database.js', databaseSource],
  ['exerciseLibrary.js', librarySource],
  ['muscleMap.js', muscleMapSource],
].forEach(([label, source]) => {
  if (/[ÃÂ�]/.test(source)) {
    fail(`${label} enthaelt kaputt kodierte deutsche Zeichen.`);
  }
});

const exercises = exerciseBlocks.map(({ id, block }) => ({
  id,
  name: getField(block, 'name'),
  muscle: getField(block, 'muscle'),
  subMuscleId: getField(block, 'subMuscleId'),
  type: getField(block, 'type'),
  equipment: getField(block, 'equipment'),
  description: getField(block, 'description'),
  tips: getField(block, 'tips'),
}));

if (exercises.length < 90) {
  fail(`Uebungsdatenbank ist unerwartet klein: ${exercises.length}`);
}

const failures = [];

exercises.forEach((exercise) => {
  ['id', 'name', 'muscle', 'subMuscleId', 'type', 'equipment', 'description', 'tips'].forEach((field) => {
    if (!exercise[field]) failures.push(`${exercise.id || 'unknown'} fehlt ${field}.`);
  });

  if (!['compound', 'isolation'].includes(exercise.type)) {
    failures.push(`${exercise.id} hat ungueltigen Uebungstyp: ${exercise.type}`);
  }

  if (!equipmentIdSet.has(exercise.equipment)) {
    failures.push(`${exercise.id} hat unbekanntes Equipment: ${exercise.equipment}`);
  }

  const subMuscle = subMuscleById.get(exercise.subMuscleId);
  if (!subMuscle) {
    failures.push(`${exercise.id} hat unbekannten Zielbereich: ${exercise.subMuscleId}`);
  } else if (subMuscle.muscle !== exercise.muscle) {
    failures.push(`${exercise.id} Zielbereich ${exercise.subMuscleId} gehoert zu ${subMuscle.muscle}, nicht ${exercise.muscle}.`);
  }

  if (exercise.description.trim().length < 45) {
    failures.push(`${exercise.id} Beschreibung ist zu kurz.`);
  }

  if (exercise.tips.trim().length < 25) {
    failures.push(`${exercise.id} Technikhinweis ist zu kurz.`);
  }

  if (!generatedIds.has(exercise.id)) {
    failures.push(`${exercise.id} hat keinen Bewegungsframe im Manifest.`);
  }

  if (!mappedIds.has(exercise.id)) {
    failures.push(`${exercise.id} hat kein Frame-Mapping im Code.`);
  }

  const aliases = aliasesById.get(exercise.id) || [];
  const queryAliases = Array.isArray(mediaQueries[exercise.id]) ? mediaQueries[exercise.id] : [];
  if (aliases.length === 0 && queryAliases.length === 0) {
    failures.push(`${exercise.id} hat keine Suchaliase oder Media-Queries.`);
  }
});

if (failures.length > 0) {
  fail(`Uebungsdatenbank-Qualitaet nicht erfuellt:\n- ${failures.join('\n- ')}`);
}

const termsFor = (exercise) => [
  exercise.name,
  exercise.muscle,
  subMuscleById.get(exercise.subMuscleId)?.label,
  exercise.equipment,
  ...(aliasesById.get(exercise.id) || []),
  ...(Array.isArray(mediaQueries[exercise.id]) ? mediaQueries[exercise.id] : []),
].filter(Boolean).map(normalizeText);

const termsById = new Map(exercises.map((exercise) => [exercise.id, termsFor(exercise)]));
const sampleSearches = [
  { query: 'blockziehen', expectedId: 'back-rack-pull' },
  { query: 'teilkreuzheben', expectedId: 'back-rack-pull' },
  { query: 'rueckenstrecker', expectedId: 'back-back-extension' },
  { query: 'rückenstrecker', expectedId: 'back-back-extension' },
  { query: 'koerpergewicht kniebeuge', expectedId: 'legs-bodyweight-squat' },
  { query: 'körpergewicht kniebeuge', expectedId: 'legs-bodyweight-squat' },
  { query: 'seitlicher plank', expectedId: 'core-side-plank' },
  { query: 'farmers walk', expectedId: 'arms-farmers-carry' },
];

sampleSearches.forEach(({ query, expectedId }) => {
  const normalizedQuery = normalizeText(query);
  const terms = termsById.get(expectedId) || [];
  if (!terms.some((term) => term.includes(normalizedQuery))) {
    fail(`Suchalias "${query}" findet ${expectedId} nicht.`);
  }
});

console.log(JSON.stringify({
  ok: true,
  exercises: exercises.length,
  generatedFrameCoverage: Number((generatedIds.size / exercises.length).toFixed(4)),
  aliasCoverage: Number((exercises.filter((exercise) => (
    (aliasesById.get(exercise.id) || []).length > 0 ||
    (Array.isArray(mediaQueries[exercise.id]) && mediaQueries[exercise.id].length > 0)
  )).length / exercises.length).toFixed(4)),
  checked: [
    'exercise-database-quality-gate',
    'exercise-database-rack-pull-german-search-alias',
    'exercise-database-german-umlaut-query-normalization',
    'exercise-database-no-mojibake-source-text',
    'exercise-database-all-exercises-have-frame-and-search-alias',
  ],
}, null, 2));
