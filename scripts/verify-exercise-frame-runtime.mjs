// Prueft nur die zur Laufzeit genutzten WebP-Frames (assets/exercise-frames/mobile).
// Wird vom statischen Lauf genutzt, wenn die Original-PNGs (generated/) im Checkout fehlen.
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const databaseSource = fs.readFileSync(path.join(root, 'src', 'logic', 'database.js'), 'utf8');
const frameAssetsPath = path.join(root, 'src', 'logic', 'exerciseFrameAssets.js');
const frameAssetsSource = fs.readFileSync(frameAssetsPath, 'utf8');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'assets', 'exercise-frames', 'manifest.json'), 'utf8'));
const mobileRoot = path.join(root, 'assets', 'exercise-frames', 'mobile');

const fail = (message) => { throw new Error(message); };

const exerciseDbSource = databaseSource.slice(
  databaseSource.indexOf('export const EXERCISE_DB = ['),
  databaseSource.indexOf('export const BARCODE_DB'),
);
const exerciseIds = new Set([...exerciseDbSource.matchAll(/id: '([^']+)'/g)].map((m) => m[1]));
const mapped = [...frameAssetsSource.matchAll(/'([^']+)':\s*\{[\s\S]*?source:\s*require\('([^']+)'\)/g)];
const manifestById = new Map((manifest.generatedSets || []).map((entry) => [entry.exerciseId, entry]));

const seen = new Set();
for (const [, id, requirePath] of mapped) {
  if (seen.has(id)) fail(`Doppelte Runtime-ID: ${id}`);
  seen.add(id);
  if (!exerciseIds.has(id)) fail(`Runtime-Mapping verweist auf unbekannte Uebung: ${id}`);
  const file = path.resolve(path.dirname(frameAssetsPath), requirePath);
  if (!file.startsWith(mobileRoot + path.sep)) fail(`Runtime-Datei liegt nicht in mobile/: ${file}`);
  if (!fs.existsSync(file)) fail(`Runtime-Datei fehlt fuer ${id}: ${file}`);
  const head = fs.readFileSync(file).subarray(0, 12);
  if (head.subarray(0, 4).toString('ascii') !== 'RIFF' || head.subarray(8, 12).toString('ascii') !== 'WEBP') {
    fail(`Keine gueltige WebP-Datei: ${file}`);
  }
  const entry = manifestById.get(id);
  if (!entry) fail(`Runtime-Mapping ${id} fehlt im Manifest.`);
  if (`${path.basename(entry.file, '.png')}.webp` !== path.basename(file)) fail(`Runtime-Datei passt nicht zum Manifest: ${id}`);
}
const missing = [...exerciseIds].filter((id) => !seen.has(id));
console.log(JSON.stringify({ ok: true, exercises: exerciseIds.size, runtimeFrames: seen.size, withoutFrames: missing.length }, null, 2));
