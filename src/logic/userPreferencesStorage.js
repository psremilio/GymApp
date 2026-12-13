import AsyncStorage from '@react-native-async-storage/async-storage';
import { normalizeUserPreferences } from './userProfile';

const STORAGE_KEY = 'gym-app:user-preferences:v1';

export const loadUserPreferences = async () => {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (raw === null) return null;
  return normalizeUserPreferences(JSON.parse(raw));
};

export const saveUserPreferences = async (user) => {
  // Fehler werden bewusst weitergereicht: appPersistence meldet sie sichtbar statt still Daten zu verlieren.
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({
    ...normalizeUserPreferences(user),
    updatedAt: Date.now(),
  }));
};
