import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../logic/theme';
import Card from './Card';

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

  const maxKcal = Math.max(goals.kcal, ...weekData.map((day) => day.kcal));

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <View>
          <Text style={styles.cardTitle}>Wochenuebersicht</Text>
          <Text style={styles.cardText}>Kalorien der letzten 7 Tage im Vergleich zu deinem Ziel.</Text>
        </View>
        <View style={styles.goalBadge}>
          <Text style={styles.goalBadgeText}>{goals.kcal} kcal</Text>
        </View>
      </View>

      <View style={styles.chartRow}>
        {weekData.map((day, i) => (
          <View key={i} style={styles.barWrap}>
            <View style={styles.barTrack}>
              <View style={[styles.barFill, { height: `${(day.kcal / maxKcal) * 100}%` }]} />
            </View>
            <Text style={styles.dayLabel}>{['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'][(new Date().getDay() + 7 - (6 - i)) % 7]}</Text>
            <Text style={styles.dayValue}>{Math.round(day.kcal)}</Text>
          </View>
        ))}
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
    fontSize: 10,
    color: COLORS.textSec,
    marginTop: 6,
    fontWeight: '700',
  },
  dayValue: {
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: 2,
  },
});

export default WeeklySummaryChart;
