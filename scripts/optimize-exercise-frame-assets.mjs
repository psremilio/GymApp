import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';

const root = process.cwd();
const assetRoot = path.join(root, 'assets', 'exercise-frames');
const manifestPath = path.join(assetRoot, 'manifest.json');
const outputRoot = path.join(assetRoot, 'mobile');

// Runtime asset contract:
// - Preserve the original PNGs as the immutable visual/QA source lane.
// - Keep up to 1,800 pixels across the complete strip. This retains the common
//   1,774px sources unchanged and only downsizes unusually large strips.
// - Encode WebP at quality 84 with maximum alpha quality. Sharp/libwebp keeps
//   the alpha channel when the source has one.
// - Effort 6 favors install size; this is an offline build step, not runtime work.
export const OPTIMIZATION_SETTINGS = Object.freeze({
  maxWidth: 1800,
  quality: 84,
  alphaQuality: 100,
  effort: 6,
  smartSubsample: true,
  concurrency: 4,
});

const fail = (message) => {
  throw new Error(message);
};

const toOutputName = (sourceRef) => `${path.basename(sourceRef, path.extname(sourceRef))}.webp`;

const mapWithConcurrency = async (items, concurrency, task) => {
  const results = new Array(items.length);
  let nextIndex = 0;

  const worker = async () => {
    while (nextIndex < items.length) {
      const index = nextIndex;
      nextIndex += 1;
      results[index] = await task(items[index], index);
    }
  };

  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
  return results;
};

export const optimizeExerciseFrameAssets = async () => {
const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
const generatedSets = Array.isArray(manifest.generatedSets) ? manifest.generatedSets : [];
if (generatedSets.length === 0) fail('Manifest enthaelt keine generatedSets.');

const sourceByOutputName = new Map();
generatedSets.forEach((entry) => {
  const outputName = toOutputName(entry.file || '');
  const normalizedSource = path.normalize(entry.file || '');
  const existingSource = sourceByOutputName.get(outputName);
  if (existingSource && existingSource !== normalizedSource) {
    fail(`Optimierter Dateiname kollidiert: ${outputName} (${existingSource} / ${normalizedSource}).`);
  }
  sourceByOutputName.set(outputName, normalizedSource);
});
const uniqueSourceEntries = Array.from(sourceByOutputName.entries()).map(([outputName, file]) => ({
  outputName,
  file,
}));

await fs.mkdir(outputRoot, { recursive: true });

const results = await mapWithConcurrency(
  uniqueSourceEntries,
  OPTIMIZATION_SETTINGS.concurrency,
  async (entry) => {
    if (!entry.file) fail(`Manifest-Quelle ohne file: ${JSON.stringify(entry)}`);

    const sourcePath = path.resolve(assetRoot, entry.file);
    const outputPath = path.join(outputRoot, entry.outputName);
    const sourceStat = await fs.stat(sourcePath);
    const sourceMetadata = await sharp(sourcePath).metadata();
    if (sourceMetadata.format !== 'png') fail(`${sourcePath} ist keine PNG-Quelle.`);
    const sourceHasTransparency = sourceMetadata.hasAlpha
      ? !(await sharp(sourcePath).stats()).isOpaque
      : false;

    await sharp(sourcePath)
      .resize({
        width: OPTIMIZATION_SETTINGS.maxWidth,
        withoutEnlargement: true,
        fit: 'inside',
        kernel: sharp.kernel.lanczos3,
      })
      .webp({
        quality: OPTIMIZATION_SETTINGS.quality,
        alphaQuality: OPTIMIZATION_SETTINGS.alphaQuality,
        effort: OPTIMIZATION_SETTINGS.effort,
        smartSubsample: OPTIMIZATION_SETTINGS.smartSubsample,
      })
      .toFile(outputPath);

    const outputStat = await fs.stat(outputPath);
    const outputMetadata = await sharp(outputPath).metadata();
    return {
      sourceFile: entry.file,
      sourceBytes: sourceStat.size,
      outputBytes: outputStat.size,
      sourceWidth: sourceMetadata.width,
      sourceHeight: sourceMetadata.height,
      outputWidth: outputMetadata.width,
      outputHeight: outputMetadata.height,
      sourceHasAlpha: Boolean(sourceMetadata.hasAlpha),
      sourceHasTransparency,
      outputHasAlpha: Boolean(outputMetadata.hasAlpha),
    };
  }
);

const sourceBytes = results.reduce((sum, item) => sum + item.sourceBytes, 0);
const outputBytes = results.reduce((sum, item) => sum + item.outputBytes, 0);
const reduction = sourceBytes > 0 ? 1 - (outputBytes / sourceBytes) : 0;

console.log(JSON.stringify({
  ok: true,
  settings: OPTIMIZATION_SETTINGS,
  mappings: generatedSets.length,
  assets: results.length,
  sourcesWithAlphaChannel: results.filter((item) => item.sourceHasAlpha).length,
  transparentSources: results.filter((item) => item.sourceHasTransparency).length,
  transparencyPreserved: results.filter((item) => item.sourceHasTransparency && item.outputHasAlpha).length,
  sourceBytes,
  outputBytes,
  sourceMiB: Number((sourceBytes / 1024 / 1024).toFixed(2)),
  outputMiB: Number((outputBytes / 1024 / 1024).toFixed(2)),
  reduction: Number(reduction.toFixed(4)),
  reductionPercent: Number((reduction * 100).toFixed(2)),
}, null, 2));
};

const isDirectRun = process.argv[1]
  ? import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
  : false;

if (isDirectRun) await optimizeExerciseFrameAssets();
