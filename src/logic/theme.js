import { Platform } from 'react-native';

const THEME_VARIANTS = {
  lab: {
    id: 'lab',
    colors: {
      bg: '#ECE7DA',
      surface: '#F8F4EA',
      surfaceRaised: '#FFFCF2',
      surfaceLight: '#FFFFFF',
      surfaceAlt: '#E4DDCF',
      border: '#D0C5B4',
      borderStrong: '#998A73',
      overlay: 'rgba(26, 23, 18, 0.52)',
      primary: '#173724',
      primaryMuted: '#D7E3D5',
      secondary: '#B84A2A',
      secondaryMuted: '#EBD3C8',
      text: '#171612',
      textSec: '#50483C',
      textMuted: '#655E52',
      success: '#287647',
      successMuted: '#D5E5D7',
      warning: '#9D6322',
      warningMuted: '#EFE1C8',
      danger: '#B64237',
      dangerMuted: '#EED7D3',
      focus: '#173724',
      chart: { p: '#173724', c: '#B84A2A', f: '#9D6322' },
    },
    design: {
      cardRadius: 10,
      buttonRadius: 8,
      tabRadius: 10,
      badgeRadius: 4,
      appMaxWidth: 820,
      cardShadowWeb: '0 18px 52px rgba(42, 34, 22, 0.14)',
      tabShadowWeb: '0 -18px 48px rgba(42, 34, 22, 0.16)',
      shadowOpacity: 0.16,
      shadowRadius: 22,
      statusBarStyle: 'dark',
    },
  },
  monolith: {
    id: 'monolith',
    colors: {
      bg: '#080909',
      surface: '#101213',
      surfaceRaised: '#171A1C',
      surfaceLight: '#22272A',
      surfaceAlt: '#0C0E0F',
      border: '#252B2E',
      borderStrong: '#3A4449',
      overlay: 'rgba(2, 3, 3, 0.9)',
      primary: '#EF5A4E',
      primaryMuted: '#301816',
      secondary: '#D7C39A',
      secondaryMuted: '#251F15',
      text: '#F5F0E7',
      textSec: '#C8BCAB',
      textMuted: '#AAA196',
      success: '#92D17B',
      successMuted: '#132A1A',
      warning: '#D8A24D',
      warningMuted: '#2B2112',
      danger: '#E26464',
      dangerMuted: '#2E1717',
      focus: '#D7C39A',
      chart: { p: '#D7C39A', c: '#EF5A4E', f: '#D8A24D' },
    },
    design: {
      cardRadius: 10,
      buttonRadius: 9,
      tabRadius: 10,
      badgeRadius: 6,
      appMaxWidth: 720,
      cardShadowWeb: '0 10px 28px rgba(0, 0, 0, 0.24)',
      tabShadowWeb: '0 -14px 34px rgba(0, 0, 0, 0.34)',
      shadowOpacity: 0.18,
      shadowRadius: 16,
      statusBarStyle: 'light',
    },
  },
  club: {
    id: 'club',
    colors: {
      bg: '#08110D',
      surface: '#101C16',
      surfaceRaised: '#17251D',
      surfaceLight: '#243529',
      surfaceAlt: '#09140F',
      border: '#294034',
      borderStrong: '#4B6855',
      overlay: 'rgba(3, 9, 6, 0.88)',
      primary: '#CDAA5B',
      primaryMuted: '#2A2314',
      secondary: '#7ED7B2',
      secondaryMuted: '#102B22',
      text: '#F5EFDF',
      textSec: '#C8BEA7',
      textMuted: '#ADB3A4',
      success: '#93D59B',
      successMuted: '#13291A',
      warning: '#E0B15F',
      warningMuted: '#2C2312',
      danger: '#DD7474',
      dangerMuted: '#301819',
      focus: '#7ED7B2',
      chart: { p: '#7ED7B2', c: '#CDAA5B', f: '#E0B15F' },
    },
    design: {
      cardRadius: 22,
      buttonRadius: 18,
      tabRadius: 18,
      badgeRadius: 999,
      appMaxWidth: 760,
      cardShadowWeb: '0 14px 34px rgba(0, 0, 0, 0.22)',
      tabShadowWeb: '0 -18px 44px rgba(0, 0, 0, 0.32)',
      shadowOpacity: 0.22,
      shadowRadius: 18,
      statusBarStyle: 'light',
    },
  },
  studio: {
    id: 'studio',
    colors: {
      bg: '#E9E3D5',
      surface: '#F4EFE5',
      surfaceRaised: '#FFF9EC',
      surfaceLight: '#FFFFFF',
      surfaceAlt: '#DED6C6',
      border: '#CBBFAE',
      borderStrong: '#AA9B87',
      overlay: 'rgba(28, 24, 18, 0.44)',
      primary: '#A8382A',
      primaryMuted: '#F1DCD6',
      secondary: '#6F5A33',
      secondaryMuted: '#E9E0CC',
      text: '#161611',
      textSec: '#4F4A40',
      textMuted: '#625B50',
      success: '#2F7A4A',
      successMuted: '#D7E6D8',
      warning: '#9B6C22',
      warningMuted: '#EEE0C7',
      danger: '#B24F47',
      dangerMuted: '#EDD8D4',
      focus: '#A8382A',
      chart: { p: '#6F5A33', c: '#A8382A', f: '#9B6C22' },
    },
    design: {
      cardRadius: 8,
      buttonRadius: 8,
      tabRadius: 8,
      badgeRadius: 4,
      appMaxWidth: 720,
      cardShadowWeb: '0 10px 28px rgba(45, 35, 24, 0.13)',
      tabShadowWeb: '0 -14px 34px rgba(45, 35, 24, 0.16)',
      shadowOpacity: 0.12,
      shadowRadius: 16,
      statusBarStyle: 'dark',
    },
  },
  volt: {
    id: 'volt',
    colors: {
      bg: '#050607',
      surface: '#101214',
      surfaceRaised: '#171B1D',
      surfaceLight: '#20282A',
      surfaceAlt: '#0A0D0E',
      border: '#273033',
      borderStrong: '#435055',
      overlay: 'rgba(0, 0, 0, 0.84)',
      primary: '#CCFF00',
      primaryMuted: '#253300',
      secondary: '#4FE3C1',
      secondaryMuted: '#092B24',
      text: '#FFFFFF',
      textSec: '#B6BCBE',
      textMuted: '#A9B3B6',
      success: '#00D889',
      successMuted: '#0A2A1C',
      warning: '#F0B84B',
      warningMuted: '#2B2110',
      danger: '#FF5D7D',
      dangerMuted: '#30151C',
      focus: '#CCFF00',
      chart: { p: '#4FE3C1', c: '#CCFF00', f: '#FF5D7D' },
    },
    design: {
      cardRadius: 18,
      buttonRadius: 16,
      tabRadius: 16,
      badgeRadius: 12,
      appMaxWidth: 760,
      cardShadowWeb: '0 12px 30px rgba(0, 0, 0, 0.26)',
      tabShadowWeb: '0 -16px 38px rgba(0, 0, 0, 0.34)',
      shadowOpacity: 0.24,
      shadowRadius: 18,
      statusBarStyle: 'light',
    },
  },
};

const DEFAULT_THEME_ID = 'monolith';

// Eine Typo-Skala fuer die ganze App (px). 11 ist die kleinste Groesse fuer Labels.
export const TYPE_SCALE = Object.freeze([11, 12, 13, 14, 16, 18, 20, 22, 24, 28, 32, 36]);

const SYSTEM_DESIGN = {
  screenPadding: 20,
  screenPaddingCompact: 16,
  screenPaddingWide: 28,
  sectionGap: 24,
  listGap: 10,
  cardPadding: 16,
  cardPaddingLarge: 20,
  controlHeight: 48,
  controlHeightCompact: 42,
  inputRadius: 14,
  tileRadius: 16,
  heroRadius: 22,
  focusRingWidth: 2,
  pressOpacity: 0.86,
  disabledOpacity: 0.46,
};

// Darstellung: 'system' folgt dem Geraet, 'dark'/'light' sind feste Wahl. Gespeichert unter THEME_STORAGE_KEY
// (AsyncStorage; im Web ist das derselbe localStorage-Schluessel und damit synchron lesbar).
export const THEME_STORAGE_KEY = 'gym-app:theme:v1';
export const THEME_PREFERENCES = ['system', 'dark', 'light'];
const PREFERENCE_THEME_IDS = { dark: 'monolith', light: 'studio' };
const LEGACY_SKIN_KEY = 'gymapp-preview-skin';

export const normalizeThemePreference = (value) => (THEME_PREFERENCES.includes(value) ? value : 'system');

export const resolveThemeId = (preference, systemScheme) => {
  const normalized = normalizeThemePreference(preference);
  if (normalized === 'system') return systemScheme === 'light' ? 'studio' : 'monolith';
  return PREFERENCE_THEME_IDS[normalized];
};

const readWebStorage = (key) => {
  try {
    return typeof window !== 'undefined' ? window.localStorage?.getItem(key) ?? null : null;
  } catch {
    return null;
  }
};

const getWebSystemScheme = () => {
  try {
    return window.matchMedia?.('(prefers-color-scheme: light)')?.matches ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
};

// Web: Vorschau per ?skin=, sonst gespeicherte Wahl, sonst alter Vorschau-Schluessel (Migration).
const getInitialWebSelection = () => {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location?.search || '');
    const requested = params.get('skin') || params.get('theme');
    if (requested && THEME_VARIANTS[requested]) {
      try {
        window.localStorage?.setItem(LEGACY_SKIN_KEY, requested);
      } catch {
        // Vorschau-Speicher kann im privaten Modus fehlen.
      }
      return { themeId: requested, preference: null };
    }
  } catch {
    // URLSearchParams fehlt in sehr alten Umgebungen.
  }

  const stored = readWebStorage(THEME_STORAGE_KEY);
  if (stored !== null) {
    let preference = stored;
    try {
      preference = JSON.parse(stored);
    } catch {
      // Rohwert ohne JSON-Huelle.
    }
    const normalized = normalizeThemePreference(preference);
    return { themeId: resolveThemeId(normalized, getWebSystemScheme()), preference: normalized };
  }

  const legacy = readWebStorage(LEGACY_SKIN_KEY);
  if (legacy === 'monolith') return { themeId: 'monolith', preference: 'dark' };
  if (legacy === 'studio') return { themeId: 'studio', preference: 'light' };
  if (legacy && THEME_VARIANTS[legacy]) return { themeId: legacy, preference: null };
  return { themeId: resolveThemeId('system', getWebSystemScheme()), preference: 'system' };
};

const initialSelection = getInitialWebSelection();
let activeThemeId = initialSelection?.themeId || DEFAULT_THEME_ID;
let activeThemePreference = initialSelection?.preference || 'system';

// COLORS/DESIGN bleiben dieselben Objekte, damit spaet geladene Module (StyleSheet.create) die Werte uebernehmen.
export const COLORS = { ...THEME_VARIANTS[activeThemeId].colors };
export const DESIGN = { ...SYSTEM_DESIGN, ...(THEME_VARIANTS[activeThemeId].design || {}) };
export const AVAILABLE_THEME_IDS = Object.keys(THEME_VARIANTS);
export let ACTIVE_THEME_ID = activeThemeId;
export let ACTIVE_THEME = THEME_VARIANTS[activeThemeId];

export const getActiveThemeId = () => activeThemeId;
export const getThemePreference = () => activeThemePreference;
export const isLightTheme = () => DESIGN.statusBarStyle === 'dark';

export const MICROS_COLORS = {
  zn: COLORS.secondary,
  mg: COLORS.primary,
  ca: '#A98DE7',
  fe: COLORS.warning,
  vitD: '#D98C52',
  vitC: COLORS.success,
  vitB12: '#8EAEE8',
  omega3: '#78C2D4',
  salt: COLORS.text,
};

const buildMicrosColors = () => ({
  zn: COLORS.secondary,
  mg: COLORS.primary,
  ca: '#A98DE7',
  fe: COLORS.warning,
  vitD: '#D98C52',
  vitC: COLORS.success,
  vitB12: '#8EAEE8',
  omega3: '#78C2D4',
  salt: COLORS.text,
});

// Muss vor dem Laden der App-Module laufen (siehe src/ThemeBootstrap.js).
export const applyThemePreference = (preference, systemScheme) => {
  const normalized = normalizeThemePreference(preference);
  const themeId = resolveThemeId(normalized, systemScheme);
  activeThemeId = themeId;
  activeThemePreference = normalized;
  ACTIVE_THEME_ID = themeId;
  ACTIVE_THEME = THEME_VARIANTS[themeId];
  Object.assign(COLORS, THEME_VARIANTS[themeId].colors);
  Object.assign(DESIGN, SYSTEM_DESIGN, THEME_VARIANTS[themeId].design || {});
  Object.assign(MICROS_COLORS, buildMicrosColors());
  return themeId;
};

