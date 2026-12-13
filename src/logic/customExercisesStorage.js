import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'gym-app:custom-exercises:v1';

export const loadCustomExercises = async () => {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (raw === null) return [];
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? parsed : [];
};

export const saveCustomExercises = async (items) => {
  // Fehler werden bewusst weitergereicht: appPersistence meldet sie sichtbar statt still Daten zu verlieren.
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items || []));
};
