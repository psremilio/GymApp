import React, { useEffect, useState } from 'react';
import { Appearance, Platform, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  COLORS,
  THEME_STORAGE_KEY,
  applyThemePreference,
  getThemePreference,
  isLightTheme,
} from './logic/theme';
import { registerOfflineShell } from './logic/offlineShell';

registerOfflineShell();

// Laedt die gespeicherte Darstellung, BEVOR App-Module ihre StyleSheets mit COLORS erzeugen.
// Web liest den Wert schon synchron in theme.js, Native wartet kurz auf AsyncStorage.
const loadApp = () => {
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    // Hintergrund ausserhalb der App (Overscroll, breite Fenster) an die Darstellung anpassen.
    document.body.style.backgroundColor = COLORS.bg;
    document.documentElement.style.colorScheme = isLightTheme() ? 'light' : 'dark';
  }
  return require('../App').default;
};

const parsePreference = (raw) => {
  if (raw === null || raw === undefined) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
};

export default function ThemeBootstrap() {
  const [AppComponent, setAppComponent] = useState(() => (Platform.OS === 'web' ? loadApp() : null));

  useEffect(() => {
    if (AppComponent) return undefined;
    let cancelled = false;
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then(parsePreference, () => null)
      .then((stored) => {
        if (cancelled) return;
        applyThemePreference(stored ?? getThemePreference(), Appearance.getColorScheme?.() || 'dark');
        setAppComponent(() => loadApp());
      });
    return () => {
      cancelled = true;
    };
  }, [AppComponent]);

  if (!AppComponent) return <View style={{ flex: 1, backgroundColor: '#080909' }} />;
  return <AppComponent />;
}
