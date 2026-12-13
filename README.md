# GymApp

A local-first strength training, workout logging, muscle recovery, and nutrition tracking app built with Expo SDK 54, React Native, and React Native Web (installable as an offline-capable PWA).

## Features

- **Smart Home & Daily Recommendations**: Explainable daily focus or recovery suggestions based on muscle fatigue decay, recent workout templates, streaks, and backup reminders.
- **Interactive Workout Planner & Muscle Body Map**: Build splits or target specific muscle groups using an interactive body highlighter, backed by an extensive exercise database with custom WebP movement-frame strips.
- **Active Workout Logger**: Track sets, reps, weight, RPE/rest timers (auto-triggered on set completion), PR detection, cardio sessions, and custom exercises.
- **Nutrition & Food Logging**: Macro and micronutrient tracking with local quick-foods, German base-food aliases, barcode scanning (via `expo-camera`), Open Food Facts proxy (`api/off-proxy.js`), and portion memory.
- **Progress Analytics & Data Safety**: Volume charts, per-exercise progression, "ready to increase" cues, JSON backup/restore with last-backup indicator, and save-error recovery banners.
- **Offline Web PWA + Light/Dark/System Themes**: Works without accounts or cloud lock-in; stores all data locally per device and supports offline web launch via `public/sw.js`.

## Quick Start

```bash
npm install
npm run web
```

Opens locally at `http://localhost:8090`.

### Common Commands

```bash
npm run start        # Expo dev server (QR code for Expo Go)
npm run web          # Web app on port 8090
npm run export:web   # Static production web build to dist/
npm run preview:web  # Preview built dist/ locally on port 8091
npm run android      # Run native Android build via Expo
npm run ios          # Run native iOS build via Expo
npm run test:static  # Run all 28 static verification & integrity suites
npm run test:browser # Run Playwright end-to-end verification suite
```

On Windows you can also double-click `Gym App starten.cmd` / `Gym App stoppen.cmd`.

## Design System

Portable theme tokens (`tokens.css`) and design-system parity checks are documented in [design.md](design.md) and verified by `scripts/verify-design-system.mjs`.

## License

MIT License. See [LICENSE](LICENSE) for details.
