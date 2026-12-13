import AsyncStorage from '@react-native-async-storage/async-storage';
import { normalizeCardioSessions } from './cardio';

const STORAGE_KEY = 'gym-app:cardio-sessions:v1';

export const loadCardioSessions = async () => {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (raw === null) return [];

  const parsed = JSON.parse(raw);
  return normalizeCardioSessions(parsed?.cardioSessions || parsed?.sessions || parsed);
};

export const saveCardioSessions = async (cardioSessions = []) => {
  // Fehler werden bewusst weitergereicht: appPersistence meldet sie sichtbar statt still Daten zu verlieren.
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({
    cardioSessions: normalizeCardioSessions(cardioSessions),
    updatedAt: Date.now(),
  }));
};
