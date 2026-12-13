import { DevSettings, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { THEME_STORAGE_KEY, normalizeThemePreference } from './theme';

// Speichert die Darstellung und startet die Oberflaeche neu, damit alle Styles die neuen Farben bekommen.
// Trainings-, Ernaehrungs- und Profildaten bleiben unberuehrt (eigene Speicherschluessel).
export const saveThemePreference = async (preference) => {
  const normalized = normalizeThemePreference(preference);
  await AsyncStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(normalized));
  return normalized;
};

export const reloadForTheme = async () => {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && typeof window.location?.reload === 'function') {
      window.setTimeout(() => window.location.reload(), 120);
      return true;
    }
    return false;
  }
  try {
    const Updates = require('expo-updates');
    if (typeof Updates.reloadAsync === 'function') {
      await Updates.reloadAsync();
      return true;
    }
  } catch {
    // Fallback unten (z. B. Entwicklungsmodus ohne Update-Modul).
  }
  if (DevSettings?.reload) {
    DevSettings.reload();
    return true;
  }
  return false;
};
