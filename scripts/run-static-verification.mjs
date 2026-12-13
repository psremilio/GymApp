import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(SCRIPT_DIR, '..');

const verifiers = [
  'verify-source-syntax.mjs',
  'verify-reducer-safety.mjs',
  'verify-recovery-decay.mjs',
  'verify-custom-heatmap.mjs',
  'verify-app-persistence.mjs',
  'verify-persistence-safety.mjs',
  'verify-backup-safety.mjs',
  'verify-active-session-integrity.mjs',
  'verify-cardio.mjs',
  'verify-planner-integrity.mjs',
  'verify-nutrition-integrity.mjs',
  'verify-history-correction.mjs',
  'verify-onboarding-accessibility.mjs',
  'verify-motion-accessibility.mjs',
  'verify-theme-ux.mjs',
  'verify-theme-preference.mjs',
  'verify-daily-suggestion.mjs',
  'verify-exercise-display.mjs',
  'verify-rest-timer.mjs',
  'verify-backup-status.mjs',
  'verify-offline-shell-logic.mjs',
  'verify-off-proxy.mjs',
  'verify-app-shell.mjs',
  'verify-design-system.mjs',
  'verify-android-release-config.mjs',
  'verify-display-labels.mjs',
  'verify-exercise-database-quality.mjs',
  'verify-exercise-frame-assets.mjs',
];

const runVerifier = (filename) => new Promise((resolve, reject) => {
  process.stdout.write(`\n=== ${filename} ===\n`);
  const child = spawn(process.execPath, [path.join(SCRIPT_DIR, filename)], {
    cwd: PROJECT_ROOT,
    stdio: 'inherit',
    windowsHide: true,
  });

  child.once('error', reject);
  child.once('exit', (code, signal) => {
    if (code === 0) {
      resolve();
      return;
    }
    reject(new Error(`${filename} ist fehlgeschlagen (exit=${code}, signal=${signal || 'none'}).`));
  });
});

// Die Original-PNGs (assets/exercise-frames/generated) fehlen in schlanken Checkouts.
// Dann wird die PNG-Quellpruefung uebersprungen und nur die WebP-Laufzeitframes geprueft.
const generatedFramesAvailable = fs.existsSync(path.join(PROJECT_ROOT, 'assets', 'exercise-frames', 'generated'));
const skipped = [];
const effectiveVerifiers = verifiers.map((verifier) => {
  if (verifier === 'verify-exercise-frame-assets.mjs' && !generatedFramesAvailable) {
    skipped.push(verifier);
    return 'verify-exercise-frame-runtime.mjs';
  }
  return verifier;
});
if (skipped.length) {
  process.stdout.write(`\nHinweis: Original-PNGs fehlen – uebersprungen: ${skipped.join(', ')} (ersetzt durch WebP-Laufzeitpruefung).\n`);
}

for (const verifier of effectiveVerifiers) {
  await runVerifier(verifier);
}

console.log(JSON.stringify({ ok: true, checked: effectiveVerifiers, skipped }, null, 2));
