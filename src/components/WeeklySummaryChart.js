import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../logic/theme';
import Card from './Card';

const WEEKDAY_LABELS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

const getRelativeDayLabel = (daysAgo, weekday) => {
  if (daysAgo === 0) return 'Heute';
  if (daysAgo === 1) return 'Gestern';
  return weekday;
};

const WeeklySummaryChart = ({ log, goals }) => {
  const weekData = useMemo(() => {
    const days = Array(7).fill(0).map(() => ({ p: 0, c: 0, f: 0, kcal: 0 }));
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    log.forEach((item) => {
      const itemDate = new Date(item.timestamp);
      itemDate.setHours(0, 0, 0, 0);
      const diffDays = Math.floor((today - itemDate) / (1000 * 60 * 60 * 24));

      if (diffDays >= 0 && diffDays < 7) {
        days[6 - diffDays].p += item.p;
        days[6 - diffDays].c += item.c;
        days[6 - diffDays].f += item.f;
        days[6 - diffDays].kcal += item.kcal;
      }
    });

    return days;
  }, [log]);

  const dayLabels = useMemo(() => {
    const todayIndex = new Date().getDay();
    return weekData.map((_, index) => {
      const daysAgo = 6 - index;
      const weekday = WEEKDAY_LABELS[(todayIndex + 7 - daysAgo) % 7];
      return {
        shortLabel: weekday,
        accessibilityLabel: getRelativeDayLabel(daysAgo, weekday),
      };
    });
  }, [weekData]);

  const goalKcal = Number(goals.kcal) || 0;
  const maxKcal = Math.max(goalKcal, ...weekData.map((day) => day.kcal), 1);
  const weeklyKcal = Math.round(weekData.reduce((sum, day) => sum + (day.kcal || 0), 0));
  const chartAccessibilityLabel = `Wochenübersicht Ernährung: ${weeklyKcal} kcal in den letzten 7 Tagen. Tagesziel ${goalKcal} kcal.`;

  return (
    <Card style={styles.card}>
      <View
        style={styles.header}
        accessible
        accessibilityLabel={chartAccessibilityLabel}
      >
        <View>
          <Text style={styles.cardTitle}>Wochenübersicht</Text>
          <Text style={styles.cardText}>Kalorien der letzten 7 Tage im Vergleich zu deinem Ziel.</Text>
        </View>
        <View style={styles.goalBadge}>
          <Text style={styles.goalBadgeText}>{goalKcal} kcal</Text>
        </View>
      </View>

      <View style={styles.chartRow}>
        {weekData.map((day, i) => {
          const kcal = Math.round(day.kcal || 0);
          const progressPercent = Math.round(((day.kcal || 0) / maxKcal) * 100);
          const dayAccessibilityLabel = `${dayLabels[i].accessibilityLabel}: ${kcal} kcal von ${goalKcal} kcal Tagesziel.`;
          return (
            <View
              key={i}
              style={styles.barWrap}
              accessible
              accessibilityLabel={dayAccessibilityLabel}
            >
              <View style={styles.barTrack}>
                <View style={[styles.barFill, { height: `${progressPercent}%` }]} />
              </View>
              <Text style={styles.dayLabel}>{dayLabels[i].shortLabel}</Text>
              <Text style={styles.dayValue}>{kcal}</Text>
            </View>
          );
        })}
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surfaceRaised,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 4,
  },
  cardText: {
    color: COLORS.textSec,
    fontSize: 12,
    lineHeight: 18,
    maxWidth: '82%',
  },
  goalBadge: {
    backgroundColor: COLORS.primaryMuted,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  goalBadgeText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '800',
  },
  chartRow: {
    flexDirection: 'row',
    height: 170,
    alignItems: 'flex-end',
    justifyContent: 'space-around',
  },
  barWrap: {
    flex: 1,
    alignItems: 'center',
  },
  barTrack: {
    flex: 1,
    width: '58%',
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'flex-end',
  },
  barFill: {
    width: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    alignSelf: 'flex-end',
  },
  dayLabel: {
    fontSize: 11,
    color: COLORS.textSec,
    marginTop: 6,
    fontWeight: '700',
  },
  dayValue: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
});

export default WeeklySummaryChart;
