import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'gym-app:workout-presets:v1';

export const loadWorkoutPresets = async () => {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const saveWorkoutPresets = async (presets) => {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(presets || []));
  } catch {
    // Ignore persistence errors; the app should still function in memory.
  }
};
