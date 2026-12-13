// Sicherungsstatus: wann zuletzt exportiert wurde und ob eine Erinnerung sinnvoll ist.
import { Platform } from 'react-native';

export const BACKUP_REMINDER_WORKOUTS = 3;
const DAY_MS = 86_400_000;

export const getBackupStatus = (user = {}, historyLength = 0, now = Date.now()) => {
  const lastBackupAt = Number.isFinite(user?.lastBackupAt) ? user.lastBackupAt : null;
  const workoutsAtLastBackup = Number.isFinite(user?.workoutsAtLastBackup) ? user.workoutsAtLastBackup : 0;
  const workoutsSinceBackup = Math.max(0, historyLength - (lastBackupAt ? workoutsAtLastBackup : 0));
  const daysSinceBackup = lastBackupAt ? Math.floor((now - lastBackupAt) / DAY_MS) : null;
  let label = 'Noch keine Sicherung erstellt';
  if (lastBackupAt) {
    const date = new Date(lastBackupAt).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
    label = daysSinceBackup === 0
      ? `Letzte Sicherung: heute (${date})`
      : `Letzte Sicherung: ${date} (vor ${daysSinceBackup} ${daysSinceBackup === 1 ? 'Tag' : 'Tagen'})`;
  }
  return {
    lastBackupAt,
    workoutsSinceBackup,
    daysSinceBackup,
    label,
    shouldRemind: workoutsSinceBackup >= BACKUP_REMINDER_WORKOUTS,
  };
};

export const buildBackupMarker = (historyLength = 0, now = Date.now()) => ({
  lastBackupAt: now,
  workoutsAtLastBackup: historyLength,
});

// Web: Browser um dauerhaften Speicher bitten (sonst "best effort" und bei Speichermangel loeschbar).
export const requestPersistentStorage = async () => {
  if (Platform.OS !== 'web' || typeof navigator === 'undefined' || !navigator.storage?.persist) {
    return { supported: false, persisted: Platform.OS !== 'web' };
  }
  try {
    const already = await navigator.storage.persisted?.();
    if (already) return { supported: true, persisted: true };
    const granted = await navigator.storage.persist();
    return { supported: true, persisted: Boolean(granted) };
  } catch {
    return { supported: true, persisted: false };
  }
};
