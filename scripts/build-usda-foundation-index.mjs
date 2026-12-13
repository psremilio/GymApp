import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const projectRoot = resolve(__dirname, '..');
const dataDir = join(projectRoot, 'src', 'data');
const cacheDir = join(projectRoot, '.cache', 'usda');
const zipPath = join(cacheDir, 'FoodData_Central_foundation_food_json_2026-04-30.zip');
const extractDir = join(cacheDir, 'foundation-2026-04-30');
const jsonName = 'FoodData_Central_foundation_food_json_2026-04-30.json';
const jsonPath = join(extractDir, jsonName);
const outPath = join(dataDir, 'usdaFoundationFoods.json');
const sourceUrl = 'https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_foundation_food_json_2026-04-30.zip';

const nutrientIds = {
  kcal: [1008, 2047, 2048],
  protein: [1003],
  carbs: [1005],
  fat: [1004],
  magnesium: [1090],
  zinc: [1095],
};

const roundValue = (value, digits = 1) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Number(numeric.toFixed(digits));
};

const clampMacro = (value) => Math.max(0, roundValue(value));

const normalizeText = (value = '') => value
  .toLowerCase()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, ' ')
  .trim();

const ensureDir = (path) => {
  if (!existsSync(path)) mkdirSync(path, { recursive: true });
};

const runPowerShell = (command) => {
  execFileSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', command], {
    cwd: projectRoot,
    stdio: 'inherit',
  });
};

const downloadDataset = () => {
  ensureDir(cacheDir);
  if (existsSync(zipPath)) return;

  runPowerShell(`Invoke-WebRequest -Uri '${sourceUrl}' -OutFile '${zipPath.replaceAll("'", "''")}'`);
};

const extractDataset = () => {
  if (existsSync(jsonPath)) return;
  if (existsSync(extractDir)) rmSync(extractDir, { recursive: true, force: true });
  ensureDir(extractDir);
  runPowerShell(`Expand-Archive -LiteralPath '${zipPath.replaceAll("'", "''")}' -DestinationPath '${extractDir.replaceAll("'", "''")}' -Force`);
};

const pickNutrient = (food, ids) => {
  const nutrients = Array.isArray(food.foodNutrients) ? food.foodNutrients : [];
  const match = nutrients.find((item) => ids.includes(Number(item?.nutrient?.id)));
  return Number.isFinite(Number(match?.amount)) ? Number(match.amount) : 0;
};

const normalizeFood = (food) => {
  if (!food) return null;

  const protein = clampMacro(pickNutrient(food, nutrientIds.protein));
  const carbs = clampMacro(pickNutrient(food, nutrientIds.carbs));
  const fat = clampMacro(pickNutrient(food, nutrientIds.fat));
  const directKcal = clampMacro(pickNutrient(food, nutrientIds.kcal));
  const computedKcal = Math.round((protein * 4) + (carbs * 4) + (fat * 9));
  const kcal = directKcal > 0 ? directKcal : computedKcal;
  const magnesium = pickNutrient(food, nutrientIds.magnesium);
  const zinc = pickNutrient(food, nutrientIds.zinc);
  const category = food.foodCategory?.description || food.foodCategory?.code || '';

  if (!food.fdcId || !food.description || ![kcal, protein, carbs, fat].some((value) => value > 0)) {
    return null;
  }

  return {
    id: `usda-${food.fdcId}`,
    fdcId: food.fdcId,
    name: food.description,
    kcal,
    p: protein,
    c: carbs,
    f: fat,
    micros: {
      ...(magnesium > 0 ? { mg: roundValue(magnesium, 2) } : {}),
      ...(zinc > 0 ? { zn: roundValue(zinc, 2) } : {}),
    },
    tags: ['usda', 'foundation'],
    source: 'USDA Foundation',
    servingLabel: '100g',
    category,
    searchText: normalizeText(`${food.description} ${category}`),
  };
};

downloadDataset();
extractDataset();
ensureDir(dataDir);

const source = JSON.parse(readFileSync(jsonPath, 'utf8'));
const foods = (source.FoundationFoods || [])
  .map(normalizeFood)
  .filter(Boolean)
  .sort((a, b) => a.name.localeCompare(b.name));

writeFileSync(
  outPath,
  `${JSON.stringify({
    generatedAt: new Date().toISOString(),
    source: basename(zipPath),
    sourceUrl,
    foods,
  }, null, 2)}\n`,
  'utf8'
);

console.log(`Wrote ${foods.length} USDA Foundation foods to ${outPath}`);
