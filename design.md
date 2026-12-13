# Design - Gym App

A locked, app-first visual system for the Expo / React Native Gym App.
Every screen should feel like a compact training cockpit: dense, calm,
and fast to scan. Do not redesign each view with a separate theme.

## Genre
modern-minimal app interface

## Macrostructure Family
- App pages: workbench dashboard with compact hero, metric row, action stack, and dense cards.
- Modal pages: focused sheet with short header, segmented choices, one primary action.
- Active workout: command surface with high-contrast controls and low visual noise.

## Theme
The runtime theme is selected in `src/logic/theme.js`.
All UI should consume `COLORS` and `DESIGN` rather than hard-coded colors.

Core surface model:
- `COLORS.bg` is the app canvas.
- `COLORS.surface` is the default panel.
- `COLORS.surfaceRaised` is the promoted panel.
- `COLORS.surfaceAlt` is the inset/control surface.
- `COLORS.primary` is the main action accent and should stay under roughly 5 percent of a viewport.
- `COLORS.secondary` is used for secondary signal, not for every heading.

## Typography
- Display: system sans, weights 800-900 for screen titles and key metrics.
- Body: system sans, weights 400-700.
- Labels: uppercase only for short UI labels, never long text.
- Letter spacing: 0.

## Spacing
Use the shared values in `DESIGN`:
- `screenPadding`, `screenPaddingCompact`, `screenPaddingWide`
- `sectionGap`, `listGap`
- `cardPadding`, `cardPaddingLarge`
- `controlHeight`, `controlHeightCompact`

## Motion
Purposeful micro-motion only, via the shared helpers in `src/components/motion.js`
(`FadeSlideIn`, `PopIn`, `CountUpText`, `GrowBarFill`, `usePressScale`):
- Entrances: short fade+slide (<= 300ms), optional small stagger (60-140ms).
- Press feedback: spring scale to ~0.97 plus reduced opacity.
- Progress: rings/bars grow to value once on appear; key numbers may count up.
- Reward moments (workout report) may use a single PopIn on the success icon.
No decorative loops, no parallax, no motion without a purpose.
All helpers respect the system "reduce motion" setting and skip animation.
Focus states must appear immediately and visibly.

## Component Voice
- Buttons: sturdy, compact, icon-capable, full-width when part of a form.
- Cards: low-radius, bordered, slightly raised on web; interactive cards respond on hover/press.
- Tab bar: docked command bar, not a plain footer strip.
- Empty states: direct next action, no marketing copy.

## Hallmark Notes
No fake device/browser chrome, no decorative blobs, no invented stats, and no
landing-page hero pattern inside app screens.

## Exports

These exports are portable, documentary translations of the native Studio
theme. React Native continues to use `src/logic/theme.js` as its runtime source
of truth; changing an export below does not change the app. When runtime tokens
change, update `theme.js` first and regenerate these mappings.

### 1. tokens.css (canonical portable mapping)

The full web-token mapping lives in [`tokens.css`](tokens.css). It mirrors the
Studio `COLORS`, shared `DESIGN` values, system typography, and shared motion
rules. A web consumer imports it before component styles:

```css
@import "./tokens.css";

.panel {
  color: var(--color-ink);
  background: var(--color-paper-2);
  border: var(--rule-hair) solid var(--color-rule);
  border-radius: var(--radius-card);
  padding: var(--card-padding);
}
```

Runtime-to-portable mapping:

| React Native Studio token | Portable token |
| --- | --- |
| `COLORS.bg` | `--color-paper` |
| `COLORS.surface` | `--color-paper-2` |
| `COLORS.surfaceAlt` | `--color-paper-3` |
| `COLORS.surfaceRaised` | `--color-surface-raised` |
| `COLORS.surfaceLight` | `--color-surface-light` |
| `COLORS.border` / `borderStrong` | `--color-rule` / `--color-rule-2` |
| `COLORS.text` / `textSec` / `textMuted` | `--color-ink` / `--color-ink-2` / `--color-muted` |
| `COLORS.primary` / `primaryMuted` | `--color-accent` / `--color-accent-muted` |
| `COLORS.secondary` / `secondaryMuted` | `--color-secondary` / `--color-secondary-muted` |
| `COLORS.success` / `warning` / `danger` | `--color-success` / `--color-warning` / `--color-danger` |
| `COLORS.focus` | `--color-focus` |
| `DESIGN.*` | same semantic kebab-case name in `tokens.css` |

### 2. Tailwind CSS v4

Tailwind projects may copy this generated `@theme` block. Its values intentionally
duplicate the canonical `tokens.css` export so Tailwind v4 can generate semantic
utilities without relying on project-specific configuration.

```css
@theme {
  --color-paper: #E9E3D5;
  --color-paper-2: #F4EFE5;
  --color-paper-3: #DED6C6;
  --color-surface-raised: #FFF9EC;
  --color-surface-light: #FFFFFF;
  --color-rule: #CBBFAE;
  --color-rule-2: #AA9B87;
  --color-ink: #161611;
  --color-ink-2: #4F4A40;
  --color-muted: #625B50;
  --color-accent: #A8382A;
  --color-accent-ink: #FFFFFF;
  --color-secondary: #6F5A33;
  --color-focus: #A8382A;
  --color-success: #2F7A4A;
  --color-warning: #9B6C22;
  --color-danger: #B24F47;
  --font-display: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --font-body: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --font-outlier: ui-monospace, "SFMono-Regular", Consolas, "Liberation Mono", monospace;
  --spacing-3xs: 4px;
  --spacing-2xs: 8px;
  --spacing-xs: 12px;
  --spacing-sm: 16px;
  --spacing-md: 20px;
  --spacing-lg: 24px;
  --spacing-xl: 28px;
  --spacing-2xl: 32px;
  --radius-card: 8px;
  --radius-input: 14px;
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-in: cubic-bezier(0.7, 0, 0.84, 0);
  --ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);
}
```

### 3. DTCG JSON

This copy-ready DTCG block keeps the exact Studio values. It is an export, not a
second runtime source.

```json
{
  "$schema": "https://design-tokens.github.io/community-group/format/",
  "color": {
    "paper": { "$value": "#E9E3D5", "$type": "color" },
    "paper-2": { "$value": "#F4EFE5", "$type": "color" },
    "paper-3": { "$value": "#DED6C6", "$type": "color" },
    "surface-raised": { "$value": "#FFF9EC", "$type": "color" },
    "surface-light": { "$value": "#FFFFFF", "$type": "color" },
    "rule": { "$value": "#CBBFAE", "$type": "color" },
    "rule-2": { "$value": "#AA9B87", "$type": "color" },
    "ink": { "$value": "#161611", "$type": "color" },
    "ink-2": { "$value": "#4F4A40", "$type": "color" },
    "muted": { "$value": "#625B50", "$type": "color" },
    "accent": { "$value": "#A8382A", "$type": "color" },
    "accent-ink": { "$value": "#FFFFFF", "$type": "color" },
    "accent-muted": { "$value": "#F1DCD6", "$type": "color" },
    "secondary": { "$value": "#6F5A33", "$type": "color" },
    "secondary-muted": { "$value": "#E9E0CC", "$type": "color" },
    "focus": { "$value": "#A8382A", "$type": "color" },
    "success": { "$value": "#2F7A4A", "$type": "color" },
    "success-muted": { "$value": "#D7E6D8", "$type": "color" },
    "warning": { "$value": "#9B6C22", "$type": "color" },
    "warning-muted": { "$value": "#EEE0C7", "$type": "color" },
    "danger": { "$value": "#B24F47", "$type": "color" },
    "danger-muted": { "$value": "#EDD8D4", "$type": "color" }
  },
  "font": {
    "display": { "$value": ["system-ui", "sans-serif"], "$type": "fontFamily" },
    "body": { "$value": ["system-ui", "sans-serif"], "$type": "fontFamily" },
    "outlier": { "$value": ["ui-monospace", "monospace"], "$type": "fontFamily" }
  },
  "space": {
    "3xs": { "$value": "4px", "$type": "dimension" },
    "2xs": { "$value": "8px", "$type": "dimension" },
    "xs": { "$value": "12px", "$type": "dimension" },
    "sm": { "$value": "16px", "$type": "dimension" },
    "md": { "$value": "20px", "$type": "dimension" },
    "lg": { "$value": "24px", "$type": "dimension" },
    "xl": { "$value": "28px", "$type": "dimension" },
    "2xl": { "$value": "32px", "$type": "dimension" },
    "3xl": { "$value": "40px", "$type": "dimension" },
    "4xl": { "$value": "48px", "$type": "dimension" },
    "5xl": { "$value": "64px", "$type": "dimension" }
  },
  "duration": {
    "micro": { "$value": "120ms", "$type": "duration" },
    "short": { "$value": "220ms", "$type": "duration" },
    "long": { "$value": "300ms", "$type": "duration" }
  },
  "radius": {
    "card": { "$value": "8px", "$type": "dimension" },
    "button": { "$value": "8px", "$type": "dimension" },
    "tab": { "$value": "8px", "$type": "dimension" },
    "badge": { "$value": "4px", "$type": "dimension" },
    "input": { "$value": "14px", "$type": "dimension" },
    "tile": { "$value": "16px", "$type": "dimension" },
    "hero": { "$value": "22px", "$type": "dimension" }
  }
}
```

### 4. shadcn/ui variables

For an OKLCH-configured shadcn project, these triples are conversions of the
same Studio hex colors. Use them as `oklch(var(--background))`; they do not
replace the native theme.

```css
:root {
  --background: 91.67% 0.0198 87.52;
  --foreground: 19.83% 0.0097 107.25;
  --card: 95.33% 0.0143 84.58;
  --card-foreground: 19.83% 0.0097 107.25;
  --popover: 98.32% 0.0183 86.15;
  --popover-foreground: 19.83% 0.0097 107.25;
  --primary: 33.23% 0.0589 157.85;
  --primary-foreground: 100% 0 0;
  --secondary: 87.81% 0.0233 84.59;
  --secondary-foreground: 41.08% 0.0175 84.58;
  --muted: 80.99% 0.0270 76.75;
  --muted-foreground: 47.44% 0.0194 79.23;
  --accent: 48.78% 0.0905 37.58;
  --accent-foreground: 100% 0 0;
  --destructive: 55.25% 0.1309 26.83;
  --destructive-foreground: 100% 0 0;
  --border: 80.99% 0.0270 76.75;
  --input: 80.99% 0.0270 76.75;
  --ring: 33.23% 0.0589 157.85;
  --radius: 8px;
}
```
