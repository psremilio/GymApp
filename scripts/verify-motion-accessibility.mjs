import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const motionPath = path.join(root, 'src', 'components', 'motion.js');
const modalPath = path.join(root, 'src', 'components', 'ExerciseInfoModal.js');
const themePath = path.join(root, 'src', 'logic', 'theme.js');

const motionSource = fs.readFileSync(motionPath, 'utf8');
const modalSource = fs.readFileSync(modalPath, 'utf8');
const themeSource = fs.readFileSync(themePath, 'utf8');
const failures = [];

const expect = (condition, message) => {
  if (!condition) failures.push(message);
};

const expectSource = (source, pattern, message) => {
  expect(pattern.test(source), message);
};

const legacyExports = [
  'FadeSlideIn',
  'PopIn',
  'CountUpText',
  'GrowBarFill',
  'usePressScale',
  'isReduceMotionEnabled',
];

legacyExports.forEach((name) => {
  expectSource(
    motionSource,
    new RegExp(`export const ${name}\\b`),
    `Bestehender Motion-Export fehlt: ${name}`
  );
  expectSource(
    motionSource,
    new RegExp(`\\b${name},`),
    `Bestehender Default-Export fehlt: ${name}`
  );
});

expectSource(motionSource, /export const useReducedMotion\b/, 'Reaktiver useReducedMotion-Hook fehlt.');
expectSource(motionSource, /addEventListener\?\.\(\s*'reduceMotionChanged'/, 'Native Reduce-Motion-Listener fehlt.');
expectSource(motionSource, /subscription\?\.remove|subscription\.remove\(\)/, 'Native Listener-Subscription wird nicht entfernt.');
expectSource(motionSource, /removeEventListener\?\.\(\s*'reduceMotionChanged'/, 'Fallback-Cleanup fuer alte native APIs fehlt.');
expectSource(motionSource, /webQuery\.addEventListener\(\s*'change'/, 'Web-Media-Query-Listener fehlt.');
expectSource(motionSource, /webQuery\.removeEventListener\?\.\(\s*'change'/, 'Web-Media-Query-Listener wird nicht entfernt.');
expectSource(motionSource, /reduceMotionListeners\.delete\(listener\)/, 'Hook-Abonnent wird beim Unmount nicht entfernt.');
expectSource(motionSource, /reduceMotionListeners\.size === 0\) detachReduceMotionSource\(\)/, 'System-Listener bleibt ohne Abonnenten aktiv.');

for (const helper of ['FadeSlideIn', 'PopIn', 'CountUpText', 'GrowBarFill']) {
  const start = motionSource.indexOf(`export const ${helper}`);
  const end = motionSource.indexOf('\nexport const ', start + 1);
  const body = motionSource.slice(start, end < 0 ? motionSource.length : end);
  expect(start >= 0 && /const reduceMotion = useReducedMotion\(\)/.test(body), `${helper} reagiert nicht auf Einstellungswechsel.`);
  expect(/if \(reduceMotion\)/.test(body), `${helper} hat keinen Reduced-Motion-Sofortpfad.`);
  expect(/\.stopAnimation\(\)/.test(body), `${helper} stoppt laufende Animationen bei Reduced Motion nicht.`);
}

expectSource(modalSource, /if \(!visible \|\| reduceMotion \|\| !autoCycleEnabled \|\| itemCount <= 1\) return undefined;/, 'Timer-Guard muss unsichtbar, reduziert, pausiert und Einzelbilder abdecken.');
expectSource(modalSource, /return \(\) => clearInterval\(timer\);/, 'Vorschau-Intervall wird beim Effekt-Cleanup nicht entfernt.');
expect((modalSource.match(/setInterval\(/g) || []).length === 1, 'Frame-Vorschauen duerfen nur den zentral abgesicherten Intervallpfad nutzen.');
expectSource(modalSource, /if \(reduceMotion\) setAutoCycleEnabled\(false\);/, 'Aktiviertes Reduced Motion pausiert eine laufende Vorschau nicht reaktiv.');
expectSource(modalSource, /ExerciseFrameStripPreview frameSet=\{generatedFrameSet\} visible=\{visible\}/, 'Sichtbarkeit fehlt an der Frame-Strip-Vorschau.');
expectSource(modalSource, /ExerciseMotionPreview imageUrls=\{mediaImages\} visible=\{visible\}/, 'Sichtbarkeit fehlt an der Bildvorschau.');

expectSource(modalSource, /accessibilityRole="button"[\s\S]{0,500}accessibilityLabel=\{`Automatischer Bildwechsel:/, 'Play/Pause-Steuerung hat kein eindeutiges Button-Label.');
expectSource(modalSource, /accessibilityState=\{\{ disabled: reduceMotion, selected: isAutoCycling \}\}/, 'Play/Pause-Steuerung kuendigt Aktiv- und Disabled-Zustand nicht an.');
expectSource(modalSource, /accessibilityLiveRegion="polite"/, 'Statuswechsel der Vorschau werden nicht live angekuendigt.');
expectSource(modalSource, /minHeight: DESIGN\.controlHeight/, 'Play/Pause-Steuerung nutzt nicht die 48dp-Control-Tokenhoehe.');
expectSource(themeSource, /controlHeight:\s*48\b/, 'DESIGN.controlHeight muss fuer den geforderten Touch-Target 48dp betragen.');
expectSource(modalSource, /disabled=\{reduceMotion\}/, 'Automatisches Abspielen muss bei Reduced Motion deaktiviert sein.');

const shouldSchedule = ({ visible, reduceMotion, autoCycleEnabled, itemCount }) => (
  visible && !reduceMotion && autoCycleEnabled && itemCount > 1
);

const blockedCases = [
  { visible: false, reduceMotion: false, autoCycleEnabled: true, itemCount: 3, reason: 'unsichtbar' },
  { visible: true, reduceMotion: true, autoCycleEnabled: true, itemCount: 3, reason: 'Reduced Motion' },
  { visible: true, reduceMotion: false, autoCycleEnabled: false, itemCount: 3, reason: 'manuell pausiert' },
  { visible: true, reduceMotion: false, autoCycleEnabled: true, itemCount: 1, reason: 'nur ein Frame' },
];

blockedCases.forEach(({ reason, ...state }) => {
  expect(!shouldSchedule(state), `Intervall-Modell startet unerlaubt: ${reason}.`);
});
expect(
  shouldSchedule({ visible: true, reduceMotion: false, autoCycleEnabled: true, itemCount: 3 }),
  'Intervall-Modell startet im ausdruecklich laufenden Normalzustand nicht.'
);

if (failures.length > 0) {
  console.error('Motion-/Accessibility-Verifikation fehlgeschlagen:');
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exitCode = 1;
} else {
  console.log('Motion-/Accessibility-Verifikation bestanden.');
  console.log(`- ${legacyExports.length} bestehende Helper-Exports beibehalten`);
  console.log('- Native/Web-Listener inklusive Cleanup abgesichert');
  console.log('- Vorschau-Timer und 48dp Play/Pause-Steuerung abgesichert');
}
