// Pausen-Timer fuer das aktive Training. Der Zustand speichert nur Startzeit und Dauer,
// die Restzeit wird immer aus der Uhr berechnet (uebersteht Hintergrund, Sperre und Neustart).

export const DEFAULT_REST_SECONDS = 90;
export const MIN_REST_SECONDS = 15;
export const MAX_REST_SECONDS = 600;

const clampSeconds = (value) => Math.max(MIN_REST_SECONDS, Math.min(MAX_REST_SECONDS, Math.round(value)));

// "90-120s" -> 90, "60-90 s" -> 60, "2 min" -> 120, 75 -> 75; sonst Standard.
export const parseRestSeconds = (rest) => {
  if (typeof rest === 'number' && Number.isFinite(rest) && rest > 0) return clampSeconds(rest);
  const text = String(rest || '').toLowerCase();
  const match = text.match(/(\d+(?:[.,]\d+)?)/);
  if (!match) return DEFAULT_REST_SECONDS;
  const value = Number.parseFloat(match[1].replace(',', '.'));
  if (!Number.isFinite(value) || value <= 0) return DEFAULT_REST_SECONDS;
  return clampSeconds(/min/.test(text) && !/s\b|sek/.test(text) ? value * 60 : value);
};

export const createRestTimer = ({ exerciseName, rest, now = Date.now() } = {}) => ({
  exerciseName: exerciseName || '',
  startedAt: now,
  durationSeconds: parseRestSeconds(rest),
});

export const extendRestTimer = (timer, seconds = 15) => (
  timer ? { ...timer, durationSeconds: clampSeconds((timer.durationSeconds || DEFAULT_REST_SECONDS) + seconds) } : timer
);

export const normalizeRestTimer = (timer) => (
  timer && typeof timer === 'object' && Number.isFinite(timer.startedAt) && Number.isFinite(timer.durationSeconds)
    ? {
      exerciseName: String(timer.exerciseName || ''),
      startedAt: timer.startedAt,
      durationSeconds: clampSeconds(timer.durationSeconds),
      ...(timer.setKey ? { setKey: String(timer.setKey) } : {}),
    }
    : null
);

export const getRestTimerState = (timer, now = Date.now()) => {
  const normalized = normalizeRestTimer(timer);
  if (!normalized) return null;
  const elapsed = Math.max(0, Math.floor((now - normalized.startedAt) / 1000));
  const remaining = Math.max(0, normalized.durationSeconds - elapsed);
  return {
    ...normalized,
    elapsed,
    remaining,
    done: remaining === 0,
    progress: Math.min(1, elapsed / normalized.durationSeconds),
    // Nach Ablauf noch kurz sichtbar ("Weiter geht's"), danach verschwindet der Hinweis von selbst.
    expired: elapsed > normalized.durationSeconds + 60,
  };
};

export const formatRestTime = (seconds = 0) => {
  const safe = Math.max(0, Math.round(seconds));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`;
};
