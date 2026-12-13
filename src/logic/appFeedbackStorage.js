import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'gym-app:app-feedback:v1';
const MAX_FEEDBACK_ITEMS = 200;

const normalizeFeedbackTarget = (target) => {
  if (!target || typeof target !== 'object' || Array.isArray(target)) return null;

  return {
    id: String(target.id || target.label || 'element').trim(),
    kind: String(target.kind || 'element').trim(),
    label: String(target.label || target.id || 'Element').trim(),
    screen: String(target.screen || 'general').trim(),
    source: String(target.source || 'developer-long-press').trim(),
    capturedAt: Number.isFinite(target.capturedAt) ? target.capturedAt : Date.now(),
  };
};

export const normalizeAppFeedback = (items = []) => (
  Array.isArray(items)
    ? items
      .filter((item) => item && (item.title || item.comment))
      .map((item, index) => ({
        id: item.id || `feedback-${item.createdAt || Date.now()}-${index}`,
        type: item.type || 'idea',
        area: item.area || 'general',
        title: String(item.title || '').trim(),
        comment: String(item.comment || '').trim(),
        status: item.status || 'open',
        createdAt: Number.isFinite(item.createdAt) ? item.createdAt : Date.now(),
        appVersion: item.appVersion || 'local-build',
        source: item.source || (item.target ? 'developer-long-press' : 'manual'),
        target: normalizeFeedbackTarget(item.target),
      }))
      .slice(-MAX_FEEDBACK_ITEMS)
    : []
);

export const loadAppFeedback = async () => {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (raw === null) return [];
  const parsed = JSON.parse(raw);
  return normalizeAppFeedback(parsed?.items || parsed);
};

export const saveAppFeedback = async (items = []) => {
  // Fehler werden bewusst weitergereicht: appPersistence meldet sie sichtbar statt still Daten zu verlieren.
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({
    items: normalizeAppFeedback(items),
    updatedAt: Date.now(),
  }));
};
