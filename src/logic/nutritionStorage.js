import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'gym-app:nutrition:v1';
// Frueher 800 (~4 Monate) -> aeltere Eintraege gingen still verloren. 6000 reicht fuer mehrere Jahre.
const MAX_FOOD_LOG_ITEMS = 6000;
const MAX_FOOD_DB_ITEMS = 400;

const normalizeList = (items, maxItems) => (
  Array.isArray(items)
    ? items.filter(Boolean).slice(-maxItems)
    : []
);

export const loadNutritionState = async () => {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (raw === null) {
    return {
      foodLog: [],
      foodDB: [],
    };
  }

  const parsed = JSON.parse(raw);
  return {
    foodLog: normalizeList(parsed?.foodLog, MAX_FOOD_LOG_ITEMS),
    foodDB: normalizeList(parsed?.foodDB, MAX_FOOD_DB_ITEMS),
  };
};

export const saveNutritionState = async ({ foodLog = [], foodDB = [] } = {}) => {
  // Fehler werden bewusst weitergereicht: appPersistence meldet sie sichtbar statt still Daten zu verlieren.
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({
    foodLog: normalizeList(foodLog, MAX_FOOD_LOG_ITEMS),
    foodDB: normalizeList(foodDB, MAX_FOOD_DB_ITEMS),
    updatedAt: Date.now(),
  }));
};
