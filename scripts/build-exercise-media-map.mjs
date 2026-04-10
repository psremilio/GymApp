import fs from 'fs/promises';
import path from 'path';

const root = process.cwd();
const databasePath = path.join(root, 'src', 'logic', 'database.js');
const overridesPath = path.join(root, 'src', 'logic', 'exerciseMediaQueries.json');
const outputPath = path.join(root, 'src', 'logic', 'exerciseMediaMap.js');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const unique = (items = []) => [...new Set(items.filter(Boolean))];

const readExercises = async () => {
  const source = await fs.readFile(databasePath, 'utf8');
  const matches = [...source.matchAll(/id: '([^']+)', name: '([^']+)', muscle: '([^']+)', subMuscleId: '([^']+)'/g)];
  return matches.map((match) => ({
    id: match[1],
    name: match[2],
    muscle: match[3],
    subMuscleId: match[4],
  }));
};

const fetchJson = async (url, attempt = 1) => {
  try {
    const response = await fetch(url, {
      headers: {
        accept: 'application/json',
        'user-agent': 'gym-app-media-map-builder',
      },
    });
    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    if (attempt >= 3) throw error;
    await sleep(600 * attempt);
    return fetchJson(url, attempt + 1);
  }
};

const getTranslationMatches = async (queries) => {
  for (const query of queries) {
    const url = `https://wger.de/api/v2/exercise-translation/?name=${encodeURIComponent(query)}&limit=10`;
    const data = await fetchJson(url);
    if (Array.isArray(data.results) && data.results.length > 0) {
      return { query, results: data.results };
    }
    await sleep(120);
  }
  return { query: queries[0], results: [] };
};

const getImagesForExerciseIds = async (exerciseIds) => {
  const imageUrls = [];
  for (const exerciseId of exerciseIds.slice(0, 4)) {
    const url = `https://wger.de/api/v2/exerciseimage/?exercise=${exerciseId}&limit=10`;
    const data = await fetchJson(url);
    const ordered = (data.results || [])
      .slice()
      .sort((a, b) => Number(Boolean(b.is_main)) - Number(Boolean(a.is_main)) || a.id - b.id);
    ordered.forEach((entry) => {
      if (entry.image) imageUrls.push(entry.image);
    });
    await sleep(100);
  }
  return unique(imageUrls).slice(0, 6);
};

const build = async () => {
  const exercises = await readExercises();
  const overrides = JSON.parse(await fs.readFile(overridesPath, 'utf8'));
  const output = {};

  for (const exercise of exercises) {
    const queries = unique([...(overrides[exercise.id] || []), exercise.name]);
    try {
      const translationMatch = await getTranslationMatches(queries);
      const exerciseIds = unique(translationMatch.results.map((entry) => entry.exercise));
      const images = exerciseIds.length > 0 ? await getImagesForExerciseIds(exerciseIds) : [];

      output[exercise.id] = {
        query: translationMatch.query,
        images,
      };

      console.log(`${images.length > 0 ? 'OK' : 'MISS'} ${exercise.id} -> ${translationMatch.query} (${images.length})`);
      await sleep(120);
    } catch (error) {
      output[exercise.id] = {
        query: queries[0],
        images: [],
      };
      console.log(`ERR ${exercise.id} -> ${queries[0]} :: ${error.message}`);
      await sleep(300);
    }
  }

  const content = `export const EXERCISE_MEDIA_SOURCE = {
  name: 'wger',
  api: 'https://wger.de/api/v2/exerciseimage/',
  site: 'https://wger.de',
  note: 'Exercise images are referenced from the public wger dataset.',
};

export const EXERCISE_MEDIA_MAP = ${JSON.stringify(output, null, 2)};

export const getExerciseMediaEntry = (exerciseId) => EXERCISE_MEDIA_MAP[exerciseId] || null;
`;

  await fs.writeFile(outputPath, content, 'utf8');
  console.log(`Wrote ${outputPath}`);
};

build().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
