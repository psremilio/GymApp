import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { OPTIMIZATION_SETTINGS } from './optimize-exercise-frame-assets.mjs';

const root = process.cwd();
const databasePath = path.join(root, 'src', 'logic', 'database.js');
const frameAssetsPath = path.join(root, 'src', 'logic', 'exerciseFrameAssets.js');
const manifestPath = path.join(root, 'assets', 'exercise-frames', 'manifest.json');
const rejectedPath = path.join(root, 'assets', 'exercise-frames', 'rejected.json');
const qaReviewPath = path.join(root, 'assets', 'exercise-frames', 'qa-review.json');
const assetRoot = path.join(root, 'assets', 'exercise-frames');
const generatedRoot = path.join(assetRoot, 'generated');
const mobileRoot = path.join(assetRoot, 'mobile');
const MIN_SIZE_REDUCTION = 0.8;

const fail = (message) => {
  throw new Error(message);
};

const isPathInside = (parentPath, childPath) => {
  const relative = path.relative(parentPath, childPath);
  return relative !== '' && !relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative);
};

const readPngSize = (filePath) => {
  const buffer = fs.readFileSync(filePath);
  const signature = buffer.subarray(0, 8).toString('hex');
  if (signature !== '89504e470d0a1a0a') fail(`${filePath} ist keine PNG-Datei.`);
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
};

const assertWebpSignature = (filePath) => {
  const signature = fs.readFileSync(filePath).subarray(0, 12);
  if (
    signature.length < 12 ||
    signature.subarray(0, 4).toString('ascii') !== 'RIFF' ||
    signature.subarray(8, 12).toString('ascii') !== 'WEBP'
  ) {
    fail(`${filePath} hat keine gueltige WebP-Signatur.`);
  }
};

const databaseSource = fs.readFileSync(databasePath, 'utf8');
const exerciseDbSource = databaseSource.slice(
  databaseSource.indexOf('export const EXERCISE_DB = ['),
  databaseSource.indexOf('export const BARCODE_DB')
);
const exerciseIds = [...exerciseDbSource.matchAll(/id: '([^']+)'/g)].map((match) => match[1]);
const exerciseIdSet = new Set(exerciseIds);
if (exerciseIdSet.size !== exerciseIds.length) fail('Uebungsdatenbank enthaelt doppelte IDs.');

const frameAssetsSource = fs.readFileSync(frameAssetsPath, 'utf8');
const mappedIds = [...frameAssetsSource.matchAll(/'([^']+)':\s*\{/g)].map((match) => match[1]);
const mappedIdSet = new Set(mappedIds);
if (mappedIdSet.size !== mappedIds.length) fail('Runtime-Mapping enthaelt doppelte Uebungs-IDs.');

const runtimeFilesById = new Map();
for (const id of mappedIds) {
  const blockMatch = frameAssetsSource.match(
    new RegExp(`'${id}':\\s*\\{[\\s\\S]*?source:\\s*require\\('([^']+)'\\)`)
  );
  if (!blockMatch) fail(`Runtime-Mapping ohne statisches require() fuer ${id}.`);
  runtimeFilesById.set(id, path.normalize(path.resolve(path.dirname(frameAssetsPath), blockMatch[1])));
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const generatedSets = Array.isArray(manifest.generatedSets) ? manifest.generatedSets : [];
const generatedSetById = new Map();
const rejectedManifest = fs.existsSync(rejectedPath)
  ? JSON.parse(fs.readFileSync(rejectedPath, 'utf8'))
  : { rejected: [] };
const rejectedBasenames = new Set(
  (Array.isArray(rejectedManifest.rejected) ? rejectedManifest.rejected : [])
    .map((entry) => path.basename(entry.file || ''))
    .filter(Boolean)
);
const qaReview = fs.existsSync(qaReviewPath)
  ? JSON.parse(fs.readFileSync(qaReviewPath, 'utf8'))
  : { usableNeedsReplacement: [], nextReplacementPriority: [] };

const assertNotRejected = (fileRef, context) => {
  const basename = path.basename(fileRef || '');
  if (rejectedBasenames.has(basename)) fail(`${context} verweist auf ein verworfenes Bild: ${basename}`);
};

for (const entry of generatedSets) {
  if (!entry.exerciseId || !entry.file) fail(`Manifest-Eintrag ohne exerciseId/file: ${JSON.stringify(entry)}`);
  if (generatedSetById.has(entry.exerciseId)) fail(`Manifest enthaelt ${entry.exerciseId} mehrfach.`);
  if (!exerciseIdSet.has(entry.exerciseId)) fail(`Manifest verweist auf unbekannte Uebung: ${entry.exerciseId}`);
  if (!mappedIdSet.has(entry.exerciseId)) fail(`Manifest-Eintrag fehlt im Runtime-Mapping: ${entry.exerciseId}`);
  assertNotRejected(entry.file, `Manifest-Eintrag ${entry.exerciseId}`);

  const sourceFile = path.normalize(path.resolve(assetRoot, entry.file));
  if (!isPathInside(generatedRoot, sourceFile)) fail(`Manifest-Quelle liegt nicht in generated/: ${sourceFile}`);
  if (!fs.existsSync(sourceFile)) fail(`Manifest-Datei fehlt: ${sourceFile}`);
  if (path.extname(sourceFile).toLowerCase() !== '.png') fail(`Manifest-Quelle ist keine PNG-Datei: ${sourceFile}`);

  const { width, height } = readPngSize(sourceFile);
  const frameCount = Array.isArray(entry.frames) ? entry.frames.length : 0;
  if (width < 900 || height < 500) fail(`${entry.exerciseId} ist zu klein: ${width}x${height}`);
  if (frameCount < 1 || frameCount > 3) fail(`${entry.exerciseId} hat ungueltige Frame-Anzahl: ${frameCount}`);

  generatedSetById.set(entry.exerciseId, { entry, sourceFile, width, height });
}

const uniqueRuntimeFiles = new Set();
const sourceMetadataByFile = new Map();
const runtimeMetadataByFile = new Map();

for (const exerciseId of mappedIds) {
  if (!exerciseIdSet.has(exerciseId)) fail(`Runtime-Mapping verweist auf unbekannte Uebung: ${exerciseId}`);
  const sourceRecord = generatedSetById.get(exerciseId);
  if (!sourceRecord) fail(`Runtime-Mapping ${exerciseId} hat keine Manifest-/QA-Quelle.`);

  const runtimeFile = runtimeFilesById.get(exerciseId);
  if (!isPathInside(mobileRoot, runtimeFile)) fail(`Runtime-Datei liegt nicht in mobile/: ${runtimeFile}`);
  if (path.extname(runtimeFile).toLowerCase() !== '.webp') fail(`Runtime-Datei ist kein .webp: ${runtimeFile}`);
  if (!fs.existsSync(runtimeFile)) fail(`Runtime-Mapping-Datei fehlt fuer ${exerciseId}: ${runtimeFile}`);
  assertWebpSignature(runtimeFile);

  const expectedRuntimeName = `${path.basename(sourceRecord.sourceFile, '.png')}.webp`;
  if (path.basename(runtimeFile) !== expectedRuntimeName) {
    fail(`Runtime-Datei passt nicht zur QA-Quelle fuer ${exerciseId}: ${path.basename(runtimeFile)} !== ${expectedRuntimeName}`);
  }

  let sourceMetadata = sourceMetadataByFile.get(sourceRecord.sourceFile);
  if (!sourceMetadata) {
    sourceMetadata = await sharp(sourceRecord.sourceFile).metadata();
    sourceMetadataByFile.set(sourceRecord.sourceFile, sourceMetadata);
  }

  let runtimeMetadata = runtimeMetadataByFile.get(runtimeFile);
  if (!runtimeMetadata) {
    runtimeMetadata = await sharp(runtimeFile).metadata();
    runtimeMetadataByFile.set(runtimeFile, runtimeMetadata);
  }
  if (runtimeMetadata.format !== 'webp') fail(`Sharp erkennt ${runtimeFile} nicht als WebP.`);

  const expectedWidth = Math.min(sourceRecord.width, OPTIMIZATION_SETTINGS.maxWidth);
  const expectedHeight = Math.round(sourceRecord.height * (expectedWidth / sourceRecord.width));
  if (runtimeMetadata.width !== expectedWidth || Math.abs(runtimeMetadata.height - expectedHeight) > 1) {
    fail(
      `Runtime-Dimensionen fuer ${exerciseId} sind unerwartet: ` +
      `${runtimeMetadata.width}x${runtimeMetadata.height}, erwartet ${expectedWidth}x${expectedHeight}.`
    );
  }

  if (sourceMetadata.hasAlpha) {
    const sourceStats = await sharp(sourceRecord.sourceFile).stats();
    if (!sourceStats.isOpaque && !runtimeMetadata.hasAlpha) {
      fail(`Transparenz ging bei ${exerciseId} verloren.`);
    }
  }

  uniqueRuntimeFiles.add(runtimeFile);
}

if (mappedIds.length !== exerciseIds.length || generatedSets.length !== exerciseIds.length) {
  fail(
    `Coverage unvollstaendig: DB ${exerciseIds.length}, Manifest ${generatedSets.length}, ` +
    `Runtime-Mappings ${mappedIds.length}.`
  );
}

const mobileWebpFiles = fs.existsSync(mobileRoot)
  ? fs.readdirSync(mobileRoot, { withFileTypes: true })
    .filter((entry) => entry.isFile() && path.extname(entry.name).toLowerCase() === '.webp')
    .map((entry) => path.normalize(path.join(mobileRoot, entry.name)))
  : [];
const unreferencedRuntimeFiles = mobileWebpFiles.filter((filePath) => !uniqueRuntimeFiles.has(filePath));
if (unreferencedRuntimeFiles.length > 0) {
  fail(`Nicht gemappte mobile WebPs: ${unreferencedRuntimeFiles.map((filePath) => path.basename(filePath)).join(', ')}`);
}
if (mobileWebpFiles.length !== uniqueRuntimeFiles.size) {
  fail(`Runtime-Dateizahl stimmt nicht: Ordner ${mobileWebpFiles.length}, Mapping ${uniqueRuntimeFiles.size}.`);
}

const uniqueSourceFiles = new Set([...generatedSetById.values()].map((item) => item.sourceFile));
const sourceBytes = [...uniqueSourceFiles].reduce((sum, filePath) => sum + fs.statSync(filePath).size, 0);
const runtimeBytes = [...uniqueRuntimeFiles].reduce((sum, filePath) => sum + fs.statSync(filePath).size, 0);
const sizeReduction = sourceBytes > 0 ? 1 - (runtimeBytes / sourceBytes) : 0;
if (sizeReduction < MIN_SIZE_REDUCTION) {
  fail(
    `Runtime-Payload spart nur ${(sizeReduction * 100).toFixed(2)}%; ` +
    `Minimum sind ${(MIN_SIZE_REDUCTION * 100).toFixed(0)}%.`
  );
}

const qaReplacementEntries = Array.isArray(qaReview.usableNeedsReplacement)
  ? qaReview.usableNeedsReplacement
  : [];
qaReplacementEntries.forEach((entry) => {
  if (!entry.exerciseId) fail(`QA-Review-Eintrag ohne exerciseId: ${JSON.stringify(entry)}`);
  if (!exerciseIdSet.has(entry.exerciseId)) fail(`QA-Review verweist auf unbekannte Uebung: ${entry.exerciseId}`);
  if (!mappedIdSet.has(entry.exerciseId)) fail(`QA-Review verweist auf nicht gemappte Uebung: ${entry.exerciseId}`);
  if (!entry.reason) fail(`QA-Review-Eintrag ohne Grund: ${entry.exerciseId}`);
});

(Array.isArray(qaReview.nextReplacementPriority) ? qaReview.nextReplacementPriority : []).forEach((exerciseId) => {
  if (!qaReplacementEntries.some((entry) => entry.exerciseId === exerciseId)) {
    fail(`QA-Ersatzprioritaet fehlt in usableNeedsReplacement: ${exerciseId}`);
  }
});

console.log(JSON.stringify({
  ok: true,
  exercises: exerciseIds.length,
  generatedSets: generatedSets.length,
  codeMappings: mappedIds.length,
  runtimeAssets: uniqueRuntimeFiles.size,
  rejectedBlocked: rejectedBasenames.size,
  usableNeedsReplacement: qaReplacementEntries.length,
  coverage: Number((generatedSets.length / exerciseIds.length).toFixed(4)),
  sourceBytes,
  runtimeBytes,
  sourceMiB: Number((sourceBytes / 1024 / 1024).toFixed(2)),
  runtimeMiB: Number((runtimeBytes / 1024 / 1024).toFixed(2)),
  sizeReduction: Number(sizeReduction.toFixed(4)),
  sizeReductionPercent: Number((sizeReduction * 100).toFixed(2)),
  minimumSizeReductionPercent: MIN_SIZE_REDUCTION * 100,
  optimizationSettings: OPTIMIZATION_SETTINGS,
}, null, 2));
