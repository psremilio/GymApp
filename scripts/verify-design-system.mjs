import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relativePath) => fs.readFileSync(path.join(root, relativePath), 'utf8').replace(/\r\n/g, '\n');
const design = read('design.md');
const css = read('tokens.css');
const theme = read('src/logic/theme.js');
// .hallmark/ ist lokal (gitignored). Fehlt der Ordner (z. B. Cloud-Snapshot), werden nur diese Teilpruefungen uebersprungen.
const hallmarkAvailable = fs.existsSync(path.join(root, '.hallmark', 'preflight.json'));
const preflight = hallmarkAvailable ? JSON.parse(read('.hallmark/preflight.json')) : null;
const history = hallmarkAvailable ? JSON.parse(read('.hallmark/log.json')) : null;
if (!hallmarkAvailable) console.log('Hinweis: .hallmark/ fehlt (gitignored) – Hallmark-Preflight/-Verlauf uebersprungen.');

const declarations = (source) => Object.fromEntries(
  [...source.matchAll(/(^|\n)\s*(--[\w-]+):\s*([^;]+);/g)].map((match) => [match[2], match[3].trim()]),
);

const cssTokens = declarations(css);
const firstTwoLines = css.split(/\r?\n/).filter((line) => line.trim()).slice(0, 2);
assert.match(firstTwoLines[0], /^\/\* Hallmark · macrostructure: Workbench Dashboard /);
assert.match(firstTwoLines[1], /^\/\* Hallmark · pre-emit critique: P[3-5] H[3-5] E[3-5] S[3-5] R[3-5] V[3-5] \*\/$/);

assert.equal((design.match(/^## Exports$/gm) || []).length, 1, 'design.md must contain one Exports section');
for (const heading of [
  '### 1. tokens.css (canonical portable mapping)',
  '### 2. Tailwind CSS v4',
  '### 3. DTCG JSON',
  '### 4. shadcn/ui variables',
]) {
  assert.ok(design.includes(heading), `missing export heading: ${heading}`);
}
assert.match(design, /React Native continues to use `src\/logic\/theme\.js` as its runtime source/);

if (hallmarkAvailable) {
  assert.equal(preflight.framework.name, 'Expo / React Native');
  assert.equal(preflight.framework.expoSdk, 54);
  assert.equal(preflight.framework.reactNative, '0.81.5');
  assert.equal(preflight.fontStack.display, 'system sans');
  assert.equal(preflight.palette.nativeDefault, 'studio');
  assert.deepEqual(preflight.palette.semanticApi, ['COLORS', 'DESIGN']);
  assert.equal(preflight.motion.runtimeSource, 'src/components/motion.js');
  assert.equal(preflight.motion.reducedMotion, true);
  assert.equal(preflight.spacing.baseUnitPx, 4);

  assert.ok(Array.isArray(history) && history.length > 0 && history.length <= 20);
  assert.equal(history[0].scope, 'app');
  assert.equal(history[0].macrostructure, 'Workbench Dashboard');
  assert.equal(history[0].theme, 'Studio');
  for (let index = 1; index < history.length; index += 1) {
    assert.ok(history[index - 1].date >= history[index].date, 'Hallmark history must be newest first');
  }
}

const studioMatch = theme.match(/studio:\s*\{([\s\S]*?)\n\s*volt:\s*\{/);
assert.ok(studioMatch, 'Studio theme block not found');
const studio = studioMatch[1];
const runtimeColorParity = {
  bg: '--color-paper',
  surface: '--color-paper-2',
  surfaceRaised: '--color-surface-raised',
  surfaceLight: '--color-surface-light',
  surfaceAlt: '--color-paper-3',
  border: '--color-rule',
  borderStrong: '--color-rule-2',
  primary: '--color-accent',
  primaryMuted: '--color-accent-muted',
  secondary: '--color-secondary',
  secondaryMuted: '--color-secondary-muted',
  text: '--color-ink',
  textSec: '--color-ink-2',
  textMuted: '--color-muted',
  success: '--color-success',
  successMuted: '--color-success-muted',
  warning: '--color-warning',
  warningMuted: '--color-warning-muted',
  danger: '--color-danger',
  dangerMuted: '--color-danger-muted',
  focus: '--color-focus',
};
for (const [runtimeName, cssName] of Object.entries(runtimeColorParity)) {
  const match = studio.match(new RegExp(`\\b${runtimeName}:\\s*'([^']+)'`));
  assert.ok(match, `Studio color ${runtimeName} missing`);
  assert.equal(cssTokens[cssName], match[1], `${cssName} drifted from Studio ${runtimeName}`);
}

const runtimeDesignParity = {
  cardRadius: ['--radius-card', 'px'],
  buttonRadius: ['--radius-button', 'px'],
  tabRadius: ['--radius-tab', 'px'],
  badgeRadius: ['--radius-badge', 'px'],
  appMaxWidth: ['--app-max-width', 'px'],
  shadowOpacity: ['--shadow-opacity-native', ''],
  shadowRadius: ['--shadow-radius-native', 'px'],
};
for (const [runtimeName, [cssName, suffix]] of Object.entries(runtimeDesignParity)) {
  const match = studio.match(new RegExp(`\\b${runtimeName}:\\s*([0-9.]+)`));
  assert.ok(match, `Studio design value ${runtimeName} missing`);
  assert.equal(cssTokens[cssName], `${match[1]}${suffix}`, `${cssName} drifted from Studio ${runtimeName}`);
}

const systemDesignMatch = theme.match(/const SYSTEM_DESIGN = \{([\s\S]*?)\n\};/);
assert.ok(systemDesignMatch, 'SYSTEM_DESIGN block not found');
const systemDesign = systemDesignMatch[1];
const systemParity = {
  screenPadding: ['--screen-padding', 'px'],
  screenPaddingCompact: ['--screen-padding-compact', 'px'],
  screenPaddingWide: ['--screen-padding-wide', 'px'],
  sectionGap: ['--section-gap', 'px'],
  listGap: ['--list-gap', 'px'],
  cardPadding: ['--card-padding', 'px'],
  cardPaddingLarge: ['--card-padding-large', 'px'],
  controlHeight: ['--control-height', 'px'],
  controlHeightCompact: ['--control-height-compact', 'px'],
  inputRadius: ['--radius-input', 'px'],
  tileRadius: ['--radius-tile', 'px'],
  heroRadius: ['--radius-hero', 'px'],
  focusRingWidth: ['--focus-ring-width', 'px'],
  pressOpacity: ['--press-opacity', ''],
  disabledOpacity: ['--disabled-opacity', ''],
};
for (const [runtimeName, [cssName, suffix]] of Object.entries(systemParity)) {
  const match = systemDesign.match(new RegExp(`\\b${runtimeName}:\\s*([0-9.]+)`));
  assert.ok(match, `SYSTEM_DESIGN value ${runtimeName} missing`);
  assert.equal(cssTokens[cssName], `${match[1]}${suffix}`, `${cssName} drifted from ${runtimeName}`);
}

for (const [name, value] of Object.entries(cssTokens).filter(([name]) => name.startsWith('--space-'))) {
  assert.equal(Number.parseInt(value, 10) % 4, 0, `${name} is not on the 4-point scale`);
}

const dtcgMatch = design.match(/### 3\. DTCG JSON[\s\S]*?```json\n([\s\S]*?)\n```/);
assert.ok(dtcgMatch, 'DTCG JSON block not found');
const dtcg = JSON.parse(dtcgMatch[1]);
for (const token of ['paper', 'paper-2', 'paper-3', 'ink', 'ink-2', 'muted', 'accent', 'secondary', 'focus', 'success', 'warning', 'danger']) {
  assert.equal(dtcg.color[token].$value, cssTokens[`--color-${token}`], `DTCG ${token} drifted`);
}
for (const token of ['3xs', '2xs', 'xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl']) {
  assert.equal(dtcg.space[token].$value, cssTokens[`--space-${token}`], `DTCG space ${token} drifted`);
}

const tailwindMatch = design.match(/### 2\. Tailwind CSS v4[\s\S]*?```css\n([\s\S]*?)\n```/);
assert.ok(tailwindMatch, 'Tailwind export block not found');
const tailwindTokens = declarations(tailwindMatch[1]);
for (const token of ['paper', 'paper-2', 'paper-3', 'ink', 'ink-2', 'muted', 'accent', 'secondary', 'focus', 'success', 'warning', 'danger']) {
  assert.equal(tailwindTokens[`--color-${token}`], cssTokens[`--color-${token}`], `Tailwind ${token} drifted`);
}

const shadcnMatch = design.match(/### 4\. shadcn\/ui variables[\s\S]*?```css\n([\s\S]*?)\n```/);
assert.ok(shadcnMatch, 'shadcn export block not found');
const shadcn = declarations(shadcnMatch[1]);
for (const token of ['--background', '--foreground', '--primary', '--primary-foreground', '--border', '--ring', '--radius']) {
  assert.ok(shadcn[token], `shadcn ${token} missing`);
}

// Animated.createAnimatedComponent(Pressable) verwirft auf Web eine Style-Funktion -> Buttons waren ungestylt.
const buttonSource = read('src/components/Button.js');
assert.doesNotMatch(buttonSource, /<AnimatedPressable[\s\S]{0,400}?style=\{\(\{/, 'Button darf AnimatedPressable keine Style-Funktion geben (Web verwirft sie).');
assert.match(buttonSource, /onHoverIn=/, 'Button muss Hover-Zustand selbst fuehren.');

// Eine Typo-Skala: jede feste Schriftgroesse muss aus TYPE_SCALE stammen, nichts unter 11 px.
const typeScale = JSON.parse(theme.match(/TYPE_SCALE = Object\.freeze\((\[[^\]]+\])\)/)[1]);
const sourceFiles = ['App.js', ...fs.readdirSync(path.join(root, 'src'), { recursive: true })
  .filter((file) => file.endsWith('.js'))
  .map((file) => path.join('src', file))];
const offScale = [];
for (const file of sourceFiles) {
  for (const match of read(file).matchAll(/fontSize: (\d+)\b/g)) {
    if (!typeScale.includes(Number(match[1]))) offScale.push(`${file}: ${match[1]}`);
  }
}
assert.deepEqual(offScale, [], `Schriftgroessen ausserhalb der Typo-Skala: ${offScale.slice(0, 10).join(', ')}`);

// Onboarding: programmatischer Fokus auf der Schrittueberschrift ohne sichtbaren Browser-Rahmen.
const onboardingSource = read('src/components/OnboardingModal.js');
assert.match(onboardingSource, /stageTitle: \{[\s\S]*?outlineStyle: 'none'/, 'Onboarding-Schrittueberschrift braucht outlineStyle none (Fokusziel).');
assert.match(onboardingSource, /maxWidth: DESIGN\.appMaxWidth/, 'Onboarding-Sheet muss auf App-Breite begrenzt sein.');

console.log(`Design system verified: ${Object.keys(cssTokens).length} portable tokens, 4 exports, Studio parity intact.`);
