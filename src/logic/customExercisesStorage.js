import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'gym-app:custom-exercises:v1';

export const loadCustomExercises = async () => {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const saveCustomExercises = async (items) => {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items || []));
  } catch {
    // Ignore persistence errors, the workout flow should still work in memory.
  }
};
