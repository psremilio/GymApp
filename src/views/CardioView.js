import React, { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, DESIGN } from '../logic/theme';
import {
  CARDIO_ACTIVITY_TYPES,
  CARDIO_EFFORT_OPTIONS,
  buildCardioTimeline,
  buildCardioWeeklySummary,
  calculatePaceSecondsPerKm,
  estimateCardioCalories,
  formatCardioDate,
  formatCardioDateInput,
  formatDistance,
  formatDuration,
  formatPace,
  getCardioActivityType,
  getLocalDateKey,
  normalizeCardioSessions,
  parseCardioDateInput,
} from '../logic/cardio';
import Button from '../components/Button';
import Card from '../components/Card';

const createInitialForm = (finishedAt = Date.now()) => ({
  type: 'run',
  distanceKm: '',
  durationMinutes: '',
  calories: '',
  perceivedEffort: 5,
  notes: '',
  date: formatCardioDateInput(finishedAt),
  finishedAt,
});

const parseFormNumber = (value) => {
  const parsed = Number.parseFloat(String(value || '').replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : 0;
};

const clampInputText = (value, maxLength = 8) => String(value || '').slice(0, maxLength);

const formatEditableNumber = (value, decimals = 2) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return '';
  return String(Math.round(number * (10 ** decimals)) / (10 ** decimals)).replace('.', ',');
};

const CardioView = ({ state, dispatch }) => {
  const [form, setForm] = useState(() => createInitialForm());
  const [editingId, setEditingId] = useState(null);
  const [pendingDeleteId, setPendingDeleteId] = useState(null);
  const [notice, setNotice] = useState('');
  const cardioSessions = state.cardioSessions || [];
  const weeklySummary = useMemo(() => buildCardioWeeklySummary(cardioSessions), [cardioSessions]);
  const timeline = useMemo(() => buildCardioTimeline(cardioSessions), [cardioSessions]);
  const recentSessions = useMemo(
    () => normalizeCardioSessions(cardioSessions, state.user).slice(-6).reverse(),
    [cardioSessions, state.user]
  );
  const activeActivity = getCardioActivityType(form.type);
  const distanceKm = parseFormNumber(form.distanceKm);
  const durationMinutes = parseFormNumber(form.durationMinutes);
  const durationSeconds = Math.round(durationMinutes * 60);
  const paceSecondsPerKm = calculatePaceSecondsPerKm(durationSeconds, distanceKm);
  const estimatedCalories = estimateCardioCalories({
    type: form.type,
    distanceKm,
    durationSeconds,
  }, state.user);
  const caloriesPreview = form.calories.trim() ? Math.round(parseFormNumber(form.calories)) : estimatedCalories;
  const parsedFinishedAt = parseCardioDateInput(form.date, form.finishedAt);
  const dateIsInFuture = parsedFinishedAt !== null
    && getLocalDateKey(parsedFinishedAt) > getLocalDateKey();
  const dateError = parsedFinishedAt === null
    ? 'Bitte gib ein gültiges Datum als TT.MM.JJJJ ein.'
    : dateIsInFuture
      ? 'Das Datum darf nicht in der Zukunft liegen.'
      : '';
  const canSave = durationSeconds > 0 && !dateError;
  const maxTimelineDistance = Math.max(1, ...timeline.map((day) => day.distanceKm || 0));
  const lastSessionActivity = weeklySummary.lastSession
    ? getCardioActivityType(weeklySummary.lastSession.type)
    : null;

  useEffect(() => {
    if (!notice) return undefined;
    const timeout = setTimeout(() => setNotice(''), 2600);
    return () => clearTimeout(timeout);
  }, [notice]);

  const updateForm = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const saveCardioSession = () => {
    if (!canSave) return;

    dispatch({
      type: 'ADD_CARDIO_SESSION',
      payload: {
        id: editingId || undefined,
        type: form.type,
        distanceKm,
        durationSeconds,
        calories: form.calories.trim() !== '' ? caloriesPreview : undefined,
        perceivedEffort: form.perceivedEffort,
        notes: form.notes,
        finishedAt: parsedFinishedAt,
      },
    });

    setNotice(editingId ? `${activeActivity.label} aktualisiert.` : `${activeActivity.label} gespeichert.`);
    const nextForm = createInitialForm();
    nextForm.type = form.type;
    nextForm.perceivedEffort = form.perceivedEffort;
    setForm(nextForm);
    setEditingId(null);
  };

  const startEditingSession = (session) => {
    setEditingId(session.id);
    setPendingDeleteId(null);
    setNotice('');
    setForm({
      type: session.type,
      distanceKm: session.distanceKm > 0 ? formatEditableNumber(session.distanceKm) : '',
      durationMinutes: formatEditableNumber(session.durationSeconds / 60),
      calories: session.calories == null ? '' : String(session.calories),
      perceivedEffort: session.perceivedEffort,
      notes: session.notes || '',
      date: formatCardioDateInput(session.finishedAt),
      finishedAt: session.finishedAt,
    });
  };

  const cancelEditing = () => {
    setEditingId(null);
    setForm(createInitialForm());
    setNotice('Bearbeitung abgebrochen.');
  };

  const deleteCardioSession = (sessionId) => {
    dispatch({ type: 'DELETE_CARDIO_SESSION', payload: sessionId });
    if (editingId === sessionId) {
      setEditingId(null);
      setForm(createInitialForm());
    }
    setPendingDeleteId(null);
    setNotice('Cardio-Einheit entfernt.');
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 18 : 0}
    >
      <View style={styles.header}>
        <Text style={styles.screenTitle} accessibilityRole="header">Cardio</Text>
        <Text style={styles.subtitle}>Laufen, Gehen, Rad und Laufband als eigene Aktivitäten.</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Card style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <View style={styles.heroIcon}>
              <MaterialCommunityIcons name="run" size={23} color={COLORS.bg} />
            </View>
            <View style={styles.heroCopy}>
              <Text style={styles.heroEyebrow}>Diese Woche</Text>
              <Text style={styles.heroTitle}>{formatDistance(weeklySummary.totalDistanceKm)}</Text>
            </View>
            <View style={styles.heroBadge}>
              <Text style={styles.heroBadgeValue}>{weeklySummary.sessions}</Text>
              <Text style={styles.heroBadgeLabel}>Einheiten</Text>
            </View>
          </View>

          <View style={styles.summaryGrid}>
            <View style={styles.summaryTile}>
              <Text style={styles.summaryLabel}>Zeit</Text>
              <Text style={styles.summaryValue}>{formatDuration(weeklySummary.totalDurationSeconds)}</Text>
            </View>
            <View style={styles.summaryTile}>
              <Text style={styles.summaryLabel}>Beste Pace</Text>
              <Text style={styles.summaryValue}>{formatPace(weeklySummary.bestPaceSecondsPerKm)}</Text>
            </View>
            <View style={styles.summaryTile}>
              <Text style={styles.summaryLabel}>Kalorien</Text>
              <Text style={styles.summaryValue}>{weeklySummary.totalCalories}</Text>
            </View>
            <View style={styles.summaryTile}>
              <Text style={styles.summaryLabel}>Letzte</Text>
              <Text style={styles.summaryValueSmall} numberOfLines={1}>
                {weeklySummary.lastSession
                  ? `${lastSessionActivity?.shortLabel || 'Cardio'} ${formatCardioDate(weeklySummary.lastSession.finishedAt)}`
                  : 'Offen'}
              </Text>
            </View>
          </View>

          <View style={styles.timelineRow}>
            {timeline.map((day) => {
              const height = Math.max(8, Math.round((day.distanceKm / maxTimelineDistance) * 48));
              return (
                <View
                  key={day.dateKey}
                  style={styles.timelineDay}
                  accessible
                  accessibilityLabel={`${day.label}: ${formatDistance(day.distanceKm)}, ${day.sessions} Einheiten`}
                >
                  <View style={styles.timelineBarTrack}>
                    <View style={[
                      styles.timelineBar,
                      day.sessions > 0 && styles.timelineBarActive,
                      day.isToday && styles.timelineBarToday,
                      { height },
                    ]} />
                  </View>
                  <Text style={[styles.timelineLabel, day.isToday && styles.timelineLabelToday]} numberOfLines={1}>
                    {day.label}
                  </Text>
                </View>
              );
            })}
          </View>
        </Card>

        <Card style={styles.formCard}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.cardTitle}>{editingId ? 'Cardio-Einheit bearbeiten' : 'Aktivität speichern'}</Text>
              <Text style={styles.cardText}>
                {editingId ? 'Änderungen werden im bestehenden Eintrag gespeichert.' : 'Distanz, Dauer, Pace, Kalorien und Belastung.'}
              </Text>
            </View>
          </View>

          <View style={styles.activityGrid}>
            {CARDIO_ACTIVITY_TYPES.map((activity) => {
              const active = form.type === activity.id;
              return (
                <Pressable
                  key={activity.id}
                  style={[styles.activityChip, active && styles.activityChipActive]}
                  onPress={() => updateForm('type', activity.id)}
                  accessibilityRole="radio"
                  accessibilityLabel={`${activity.label} auswählen`}
                  accessibilityState={{ checked: active }}
                  aria-checked={active}
                  hitSlop={{ top: 4, right: 4, bottom: 4, left: 4 }}
                >
                  <MaterialCommunityIcons
                    name={activity.icon}
                    size={19}
                    color={active ? COLORS.bg : COLORS.secondary}
                  />
                  <Text style={[styles.activityChipText, active && styles.activityChipTextActive]}>
                    {activity.shortLabel}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.inputGroupFull}>
            <Text style={styles.inputLabel}>Datum</Text>
            <TextInput
              style={[styles.input, dateError && styles.inputError]}
              value={form.date}
              onChangeText={(value) => updateForm('date', clampInputText(value, 10))}
              placeholder="TT.MM.JJJJ"
              placeholderTextColor={COLORS.textMuted}
              maxLength={10}
              accessibilityLabel="Datum der Cardio-Einheit im Format Tag Punkt Monat Punkt Jahr"
              accessibilityHint="Heute ist vorausgefüllt. Für ältere Einträge kannst du das Datum ändern."
            />
            <Text style={[styles.inputHelp, dateError && styles.inputHelpError]} accessibilityLiveRegion="polite">
              {dateError || 'Format: TT.MM.JJJJ · heute oder früher'}
            </Text>
          </View>

          <View style={styles.inputRow}>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Distanz</Text>
              <TextInput
                style={styles.input}
                value={form.distanceKm}
                onChangeText={(value) => updateForm('distanceKm', clampInputText(value))}
                placeholder="km"
                placeholderTextColor={COLORS.textMuted}
                keyboardType="decimal-pad"
                accessibilityLabel="Distanz in Kilometern"
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Dauer</Text>
              <TextInput
                style={styles.input}
                value={form.durationMinutes}
                onChangeText={(value) => updateForm('durationMinutes', clampInputText(value))}
                placeholder="min"
                placeholderTextColor={COLORS.textMuted}
                keyboardType="decimal-pad"
                accessibilityLabel="Dauer in Minuten"
              />
            </View>
          </View>

          <View style={styles.inputRow}>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Kalorien</Text>
              <TextInput
                style={styles.input}
                value={form.calories}
                onChangeText={(value) => updateForm('calories', clampInputText(value, 6))}
                placeholder={`${estimatedCalories || 0}`}
                placeholderTextColor={COLORS.textMuted}
                keyboardType="numeric"
                accessibilityLabel="Kalorien optional"
              />
            </View>
            <View style={styles.previewTile}>
              <Text style={styles.previewLabel}>Pace</Text>
              <Text style={styles.previewValue}>{formatPace(paceSecondsPerKm)}</Text>
              <Text style={styles.previewMeta}>{caloriesPreview || 0} kcal</Text>
            </View>
          </View>

          <Text style={styles.inputLabel}>Belastung</Text>
          <View style={styles.effortRow}>
            {CARDIO_EFFORT_OPTIONS.map((effort) => {
              const active = form.perceivedEffort === effort.value;
              return (
                <Pressable
                  key={effort.value}
                  style={[styles.effortChip, active && styles.effortChipActive]}
                  onPress={() => updateForm('perceivedEffort', effort.value)}
                  accessibilityRole="radio"
                  accessibilityLabel={`Belastung ${effort.label}`}
                  accessibilityState={{ checked: active }}
                  aria-checked={active}
                >
                  <Text style={[styles.effortValue, active && styles.effortValueActive]}>{effort.value}</Text>
                  <Text style={[styles.effortLabel, active && styles.effortLabelActive]} numberOfLines={1}>
                    {effort.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.inputGroupFull}>
            <Text style={styles.inputLabel}>Notiz</Text>
            <TextInput
              style={[styles.input, styles.notesInput]}
              value={form.notes}
              onChangeText={(value) => updateForm('notes', String(value || '').slice(0, 280))}
              placeholder="z. B. locker, Intervalle, Hügel"
              placeholderTextColor={COLORS.textMuted}
              multiline
              accessibilityLabel="Notiz zur Cardio-Einheit"
            />
          </View>

          {notice ? (
            <View style={styles.notice} accessible accessibilityLiveRegion="polite" aria-live="polite">
              <Feather name="check-circle" size={15} color={COLORS.success} />
              <Text style={styles.noticeText}>{notice}</Text>
            </View>
          ) : null}

          <Button
            label={editingId ? 'Änderungen speichern' : 'Cardio speichern'}
            icon={editingId ? 'check' : 'plus'}
            onPress={saveCardioSession}
            disabled={!canSave}
            accessibilityHint={canSave
              ? editingId ? 'Speichert die Änderungen am bestehenden Eintrag' : 'Speichert die Cardio-Einheit im lokalen Verlauf'
              : dateError || 'Trage mindestens eine Dauer ein'}
          />
          {editingId ? (
            <Pressable
              style={styles.cancelEditButton}
              onPress={cancelEditing}
              accessibilityRole="button"
              accessibilityLabel="Bearbeitung abbrechen"
            >
              <Text style={styles.cancelEditText}>Abbrechen</Text>
            </Pressable>
          ) : null}
        </Card>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Letzte Cardio-Einheiten</Text>
          <Text style={styles.sectionMetric}>{cardioSessions.length}</Text>
        </View>

        {recentSessions.length === 0 ? (
          <Card outlined style={styles.emptyCard}>
            <Text style={styles.cardTitle}>Noch keine Cardio-Einheit</Text>
            <Text style={styles.cardText}>Nach dem ersten Eintrag siehst du hier Verlauf, Pace und Belastung.</Text>
          </Card>
        ) : (
          recentSessions.map((session) => {
            const activity = getCardioActivityType(session.type);
            const pace = calculatePaceSecondsPerKm(session.durationSeconds, session.distanceKm);
            return (
              <Card key={session.id} style={styles.sessionCard}>
                <View style={styles.sessionHeader}>
                  <View style={styles.sessionTitleRow}>
                    <View style={styles.sessionIcon}>
                      <MaterialCommunityIcons name={activity.icon} size={19} color={COLORS.primary} />
                    </View>
                    <View style={styles.sessionCopy}>
                      <Text style={styles.cardTitle}>{activity.label}</Text>
                      <Text style={styles.cardText}>{formatCardioDate(session.finishedAt)}</Text>
                    </View>
                  </View>
                  <View style={styles.sessionActions}>
                    <Pressable
                      style={styles.editButton}
                      onPress={() => startEditingSession(session)}
                      accessibilityRole="button"
                      accessibilityLabel={`${activity.label} vom ${formatCardioDate(session.finishedAt)} bearbeiten`}
                      accessibilityHint="Übernimmt die Werte in das Formular"
                      hitSlop={{ top: 6, right: 4, bottom: 6, left: 6 }}
                    >
                      <Feather name="edit-2" size={15} color={COLORS.secondary} />
                    </Pressable>
                    <Pressable
                      style={styles.deleteButton}
                      onPress={() => setPendingDeleteId(session.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`${activity.label} vom ${formatCardioDate(session.finishedAt)} löschen`}
                      accessibilityHint="Öffnet eine Sicherheitsabfrage vor dem Löschen"
                      hitSlop={{ top: 6, right: 6, bottom: 6, left: 4 }}
                    >
                      <Feather name="trash-2" size={15} color={COLORS.danger} />
                    </Pressable>
                  </View>
                </View>

                {pendingDeleteId === session.id ? (
                  <View style={styles.deleteConfirmation} accessibilityLiveRegion="polite">
                    <Text style={styles.deleteConfirmationText}>Diesen Eintrag wirklich löschen?</Text>
                    <View style={styles.deleteConfirmationActions}>
                      <Pressable
                        style={styles.deleteCancelButton}
                        onPress={() => setPendingDeleteId(null)}
                        accessibilityRole="button"
                        accessibilityLabel="Löschen abbrechen"
                      >
                        <Text style={styles.deleteCancelText}>Abbrechen</Text>
                      </Pressable>
                      <Pressable
                        style={styles.deleteConfirmButton}
                        onPress={() => deleteCardioSession(session.id)}
                        accessibilityRole="button"
                        accessibilityLabel={`${activity.label} vom ${formatCardioDate(session.finishedAt)} endgültig löschen`}
                      >
                        <Text style={styles.deleteConfirmText}>Löschen</Text>
                      </Pressable>
                    </View>
                  </View>
                ) : null}

                <View style={styles.sessionMetaRow}>
                  <View style={styles.sessionMetaChip}>
                    <Feather name="map-pin" size={13} color={COLORS.secondary} />
                    <Text style={styles.sessionMetaText}>{formatDistance(session.distanceKm)}</Text>
                  </View>
                  <View style={styles.sessionMetaChip}>
                    <Feather name="clock" size={13} color={COLORS.secondary} />
                    <Text style={styles.sessionMetaText}>{formatDuration(session.durationSeconds)}</Text>
                  </View>
                  <View style={styles.sessionMetaChip}>
                    <Feather name="activity" size={13} color={COLORS.secondary} />
                    <Text style={styles.sessionMetaText}>{formatPace(pace)}</Text>
                  </View>
                  <View style={styles.sessionMetaChip}>
                    <Feather name="zap" size={13} color={COLORS.secondary} />
                    <Text style={styles.sessionMetaText}>{session.calories} kcal</Text>
                  </View>
                </View>

                <View style={styles.effortMeter}>
                  <View style={styles.effortMeterHeader}>
                    <Text style={styles.summaryLabel}>Belastung</Text>
                    <Text style={styles.effortMeterValue}>{session.perceivedEffort}/10</Text>
                  </View>
                  <View style={styles.effortTrack}>
                    <View style={[styles.effortFill, { width: `${Math.min(100, session.perceivedEffort * 10)}%` }]} />
                  </View>
                </View>

                {session.notes ? <Text style={styles.sessionNote}>{session.notes}</Text> : null}
              </Card>
            );
          })
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    padding: 20,
  },
  header: {
    marginBottom: 16,
  },
  screenTitle: {
    color: COLORS.text,
    fontSize: 28,
    fontWeight: '900',
  },
  subtitle: {
    color: COLORS.textSec,
    marginTop: 4,
    fontSize: 13,
    lineHeight: 19,
  },
  content: {
    paddingBottom: 156,
  },
  heroCard: {
    backgroundColor: COLORS.surfaceRaised,
    borderColor: COLORS.borderStrong,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  heroIcon: {
    width: 48,
    height: 48,
    borderRadius: DESIGN.buttonRadius,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
  },
  heroCopy: {
    flex: 1,
  },
  heroEyebrow: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  heroTitle: {
    color: COLORS.text,
    fontSize: 32,
    fontWeight: '900',
    marginTop: 2,
  },
  heroBadge: {
    minWidth: 74,
    borderRadius: DESIGN.buttonRadius,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 9,
    alignItems: 'center',
  },
  heroBadgeValue: {
    color: COLORS.primary,
    fontSize: 20,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  heroBadgeLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    marginTop: 2,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  summaryTile: {
    width: '48.5%',
    minHeight: 74,
    borderRadius: DESIGN.buttonRadius,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    justifyContent: 'center',
  },
  summaryLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  summaryValue: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '900',
    marginTop: 6,
    fontVariant: ['tabular-nums'],
  },
  summaryValueSmall: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
    marginTop: 6,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    marginTop: 16,
    minHeight: 80,
  },
  timelineDay: {
    flex: 1,
    alignItems: 'center',
  },
  timelineBarTrack: {
    width: '100%',
    height: 54,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  timelineBar: {
    width: '100%',
    backgroundColor: COLORS.borderStrong,
  },
  timelineBarActive: {
    backgroundColor: COLORS.secondary,
  },
  timelineBarToday: {
    backgroundColor: COLORS.primary,
  },
  timelineLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    marginTop: 6,
  },
  timelineLabelToday: {
    color: COLORS.primary,
  },
  formCard: {
    backgroundColor: COLORS.surfaceRaised,
  },
  cardHeader: {
    marginBottom: 14,
  },
  cardTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
    marginBottom: 4,
  },
  cardText: {
    color: COLORS.textSec,
    fontSize: 13,
    lineHeight: 18,
  },
  activityGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  activityChip: {
    flexGrow: 1,
    minWidth: 92,
    minHeight: 42,
    borderRadius: DESIGN.buttonRadius,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  activityChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  activityChipText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '900',
    marginLeft: 7,
  },
  activityChipTextActive: {
    color: COLORS.bg,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  inputGroup: {
    flex: 1,
  },
  inputGroupFull: {
    marginBottom: 12,
  },
  inputLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    marginBottom: 7,
  },
  input: {
    minHeight: DESIGN.controlHeight,
    borderRadius: DESIGN.buttonRadius,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surface,
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  inputError: {
    borderColor: COLORS.danger,
  },
  inputHelp: {
    color: COLORS.textMuted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 5,
  },
  inputHelpError: {
    color: COLORS.danger,
  },
  notesInput: {
    minHeight: 76,
    textAlignVertical: 'top',
  },
  previewTile: {
    flex: 1,
    minHeight: DESIGN.controlHeight,
    borderRadius: DESIGN.buttonRadius,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    paddingHorizontal: 12,
    paddingVertical: 9,
    justifyContent: 'center',
  },
  previewLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  previewValue: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: '900',
    marginTop: 3,
  },
  previewMeta: {
    color: COLORS.textSec,
    fontSize: 11,
    fontWeight: '800',
    marginTop: 2,
  },
  effortRow: {
    flexDirection: 'row',
    gap: 7,
    marginBottom: 13,
  },
  effortChip: {
    flex: 1,
    minHeight: 54,
    borderRadius: DESIGN.buttonRadius,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  effortChipActive: {
    backgroundColor: COLORS.primaryMuted,
    borderColor: COLORS.primary,
  },
  effortValue: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  effortValueActive: {
    color: COLORS.primary,
  },
  effortLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    marginTop: 3,
  },
  effortLabelActive: {
    color: COLORS.text,
  },
  notice: {
    minHeight: 40,
    borderRadius: DESIGN.buttonRadius,
    borderWidth: 1,
    borderColor: 'rgba(146, 209, 123, 0.32)',
    backgroundColor: 'rgba(146, 209, 123, 0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  noticeText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
    marginLeft: 8,
  },
  cancelEditButton: {
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  cancelEditText: {
    color: COLORS.textSec,
    fontSize: 13,
    fontWeight: '900',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    marginBottom: 12,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '900',
  },
  sectionMetric: {
    color: COLORS.secondary,
    fontSize: 13,
    fontWeight: '900',
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
  },
  sessionCard: {
    backgroundColor: COLORS.surfaceRaised,
  },
  sessionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sessionTitleRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  sessionIcon: {
    width: 42,
    height: 42,
    borderRadius: DESIGN.buttonRadius,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  sessionCopy: {
    flex: 1,
  },
  sessionActions: {
    flexDirection: 'row',
    gap: 7,
    marginLeft: 10,
  },
  editButton: {
    width: 36,
    height: 36,
    borderRadius: DESIGN.buttonRadius,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surfaceAlt,
  },
  deleteButton: {
    width: 36,
    height: 36,
    borderRadius: DESIGN.buttonRadius,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 93, 125, 0.32)',
    backgroundColor: 'rgba(255, 93, 125, 0.08)',
  },
  deleteConfirmation: {
    borderRadius: DESIGN.buttonRadius,
    borderWidth: 1,
    borderColor: 'rgba(255, 93, 125, 0.32)',
    backgroundColor: 'rgba(255, 93, 125, 0.08)',
    padding: 12,
    marginBottom: 12,
  },
  deleteConfirmationText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 10,
  },
  deleteConfirmationActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  deleteCancelButton: {
    minHeight: 38,
    borderRadius: DESIGN.buttonRadius,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  deleteCancelText: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '900',
  },
  deleteConfirmButton: {
    minHeight: 38,
    borderRadius: DESIGN.buttonRadius,
    backgroundColor: COLORS.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  deleteConfirmText: {
    color: COLORS.bg,
    fontSize: 12,
    fontWeight: '900',
  },
  sessionMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sessionMetaChip: {
    minHeight: 32,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  sessionMetaText: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '800',
    marginLeft: 6,
  },
  effortMeter: {
    marginTop: 12,
  },
  effortMeterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 7,
  },
  effortMeterValue: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '900',
  },
  effortTrack: {
    height: 9,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  effortFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: COLORS.primary,
  },
  sessionNote: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 18,
    marginTop: 10,
  },
});

export default CardioView;
