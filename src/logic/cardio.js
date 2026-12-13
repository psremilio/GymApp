const DEFAULT_WEIGHT_KG = 80;
const MAX_CARDIO_SESSIONS = 600;

export const CARDIO_ACTIVITY_TYPES = [
  {
    id: 'run',
    label: 'Laufen',
    shortLabel: 'Lauf',
    icon: 'run',
    baseMet: 9.8,
  },
  {
    id: 'walk',
    label: 'Gehen',
    shortLabel: 'Gehen',
    icon: 'walk',
    baseMet: 3.8,
  },
  {
    id: 'bike',
    label: 'Rad',
    shortLabel: 'Rad',
    icon: 'bike',
    baseMet: 6.8,
  },
  {
    id: 'treadmill',
    label: 'Laufband',
    shortLabel: 'Laufband',
    // 'treadmill' fehlt im Icon-Satz und wurde als '?' angezeigt.
    icon: 'run-fast',
    baseMet: 7.5,
  },
];

export const CARDIO_EFFORT_OPTIONS = [
  { value: 2, label: 'Locker' },
  { value: 4, label: 'Moderat' },
  { value: 6, label: 'Zugig' },
  { value: 8, label: 'Hart' },
  { value: 10, label: 'Max' },
];

export const getLocalDateKey = (timestamp = Date.now()) => {
  const date = new Date(timestamp);
  if (!Number.isFinite(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const realDay = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${realDay}`;
};

export const formatCardioDateInput = (timestamp = Date.now()) => {
  const dateKey = getLocalDateKey(timestamp);
  if (!dateKey) return '';
  const [year, month, day] = dateKey.split('-');
  return `${day}.${month}.${year}`;
};

export const parseCardioDateInput = (value, referenceTimestamp = Date.now()) => {
  const input = String(value ?? '').trim();
  const germanMatch = input.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  const isoMatch = input.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!germanMatch && !isoMatch) return null;

  const year = Number.parseInt(germanMatch?.[3] || isoMatch?.[1], 10);
  const month = Number.parseInt(germanMatch?.[2] || isoMatch?.[2], 10);
  const day = Number.parseInt(germanMatch?.[1] || isoMatch?.[3], 10);
  if (year < 1900 || month < 1 || month > 12 || day < 1 || day > 31) return null;

  const safeReference = Number.isFinite(referenceTimestamp) ? referenceTimestamp : Date.now();
  const result = new Date(safeReference);
  result.setFullYear(year, month - 1, day);

  if (
    result.getFullYear() !== year
    || result.getMonth() !== month - 1
    || result.getDate() !== day
  ) return null;

  return result.getTime();
};

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

const toNumber = (value, fallback = 0) => {
  const parsed = Number.parseFloat(String(value ?? '').replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : fallback;
};

const roundTo = (value, decimals = 1) => {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
};

export const getCardioActivityType = (activityType) => (
  CARDIO_ACTIVITY_TYPES.find((type) => type.id === activityType) || CARDIO_ACTIVITY_TYPES[0]
);

export const calculatePaceSecondsPerKm = (durationSeconds = 0, distanceKm = 0) => {
  const safeDistance = toNumber(distanceKm);
  const safeDuration = toNumber(durationSeconds);
  if (safeDistance <= 0 || safeDuration <= 0) return null;
  return safeDuration / safeDistance;
};

const estimateRunningMet = (paceSecondsPerKm, fallbackMet) => {
  if (!paceSecondsPerKm) return fallbackMet;
  const paceMinutes = paceSecondsPerKm / 60;
  if (paceMinutes <= 4.7) return 12.5;
  if (paceMinutes <= 5.4) return 11;
  if (paceMinutes <= 6.2) return 9.8;
  if (paceMinutes <= 7.2) return 8.3;
  return 6.5;
};

export const estimateCardioCalories = (session = {}, user = {}) => {
  const durationSeconds = toNumber(session.durationSeconds);
  const durationMinutes = Math.max(0, durationSeconds / 60);
  if (durationMinutes <= 0) return 0;

  const weightKg = clamp(toNumber(user.weight, DEFAULT_WEIGHT_KG), 35, 220);
  const activity = getCardioActivityType(session.type);
  const pace = calculatePaceSecondsPerKm(durationSeconds, session.distanceKm);
  const met = activity.id === 'run' || activity.id === 'treadmill'
    ? estimateRunningMet(pace, activity.baseMet)
    : activity.baseMet;

  return Math.round((met * 3.5 * weightKg * durationMinutes) / 200);
};

export const normalizeCardioSession = (item = {}, user = {}) => {
  const finishedAt = Number.isFinite(item.finishedAt)
    ? item.finishedAt
    : Number.isFinite(item.createdAt)
      ? item.createdAt
      : Date.now();
  const durationSeconds = Math.round(clamp(
    Number.isFinite(item.durationSeconds)
      ? item.durationSeconds
      : toNumber(item.durationMinutes) * 60,
    0,
    36 * 60 * 60
  ));
  const distanceKm = roundTo(clamp(toNumber(item.distanceKm), 0, 999), 2);
  const activity = getCardioActivityType(item.type);
  const rawCalories = item.calories === '' || item.calories == null ? null : toNumber(item.calories, NaN);
  const calories = Number.isFinite(rawCalories)
    ? Math.round(clamp(rawCalories, 0, 10000))
    : estimateCardioCalories({
      type: activity.id,
      durationSeconds,
      distanceKm,
    }, user);
  const perceivedEffort = Math.round(clamp(toNumber(item.perceivedEffort, 5), 1, 10));
  const notes = String(item.notes || '').trim().slice(0, 280);

  return {
    id: item.id || `cardio-${finishedAt}`,
    type: activity.id,
    distanceKm,
    durationSeconds,
    calories,
    perceivedEffort,
    notes,
    finishedAt,
    dateKey: getLocalDateKey(finishedAt),
  };
};

export const normalizeCardioSessions = (items = [], user = {}) => {
  if (!Array.isArray(items)) return [];

  const sessionsById = new Map();
  items.forEach((item) => {
    const session = normalizeCardioSession(item, user);
    if (session.durationSeconds > 0) sessionsById.set(session.id, session);
  });

  return [...sessionsById.values()]
    .sort((a, b) => (a.finishedAt || 0) - (b.finishedAt || 0))
    .slice(-MAX_CARDIO_SESSIONS);
};

export const buildCardioWeeklySummary = (sessions = [], now = Date.now()) => {
  const from = now - (7 * 24 * 60 * 60 * 1000);
  const weekSessions = normalizeCardioSessions(sessions)
    .filter((session) => (session.finishedAt || 0) >= from);
  const totalDistanceKm = roundTo(
    weekSessions.reduce((sum, session) => sum + (session.distanceKm || 0), 0),
    1
  );
  const totalDurationSeconds = weekSessions.reduce((sum, session) => sum + (session.durationSeconds || 0), 0);
  const totalCalories = weekSessions.reduce((sum, session) => sum + (session.calories || 0), 0);
  const paceValues = weekSessions
    .filter((session) => session.type === 'run' || session.type === 'treadmill')
    .map((session) => calculatePaceSecondsPerKm(session.durationSeconds, session.distanceKm))
    .filter((pace) => Number.isFinite(pace) && pace > 0);
  const activityDays = new Set(weekSessions.map((session) => session.dateKey).filter(Boolean));

  return {
    sessions: weekSessions.length,
    activityDays: activityDays.size,
    totalDistanceKm,
    totalDurationSeconds,
    totalCalories,
    bestPaceSecondsPerKm: paceValues.length ? Math.min(...paceValues) : null,
    lastSession: weekSessions[weekSessions.length - 1] || null,
  };
};

export const buildCardioTimeline = (sessions = [], now = Date.now(), days = 7) => {
  const normalized = normalizeCardioSessions(sessions);
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);

  return Array.from({ length: days }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() - (days - 1 - index));
    const dateKey = getLocalDateKey(date.getTime());
    const daySessions = normalized.filter((session) => session.dateKey === dateKey);
    const distanceKm = roundTo(daySessions.reduce((sum, session) => sum + (session.distanceKm || 0), 0), 1);

    return {
      dateKey,
      label: date.toLocaleDateString('de-DE', { weekday: 'short' }).replace('.', ''),
      sessions: daySessions.length,
      distanceKm,
      durationSeconds: daySessions.reduce((sum, session) => sum + (session.durationSeconds || 0), 0),
      isToday: dateKey === getLocalDateKey(now),
    };
  });
};

export const formatDistance = (distanceKm = 0) => {
  const safeDistance = toNumber(distanceKm);
  if (safeDistance <= 0) return '0 km';
  return `${safeDistance.toLocaleString('de-DE', {
    minimumFractionDigits: safeDistance < 10 ? 1 : 0,
    maximumFractionDigits: 1,
  })} km`;
};

export const formatDuration = (seconds = 0) => {
  const minutes = Math.max(0, Math.round(toNumber(seconds) / 60));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
};

export const formatPace = (secondsPerKm) => {
  if (!Number.isFinite(secondsPerKm) || secondsPerKm <= 0) return '-- /km';
  const totalSeconds = Math.round(secondsPerKm);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${minutes}:${seconds} /km`;
};

export const formatCardioDate = (timestamp) => (
  timestamp
    ? new Date(timestamp).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })
    : 'Offen'
);
