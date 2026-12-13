import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import { Feather } from '@expo/vector-icons';
import { COLORS, DESIGN } from '../logic/theme';

const CHART_HEIGHT = 120;
const PADDING = 12;

// Liniengrafik: X = Einheiten in zeitlicher Reihenfolge, Y = bester Wert (kg, Wdh. oder Sek.).
const ExerciseProgressChart = ({ progress, compact = false }) => {
  const [width, setWidth] = useState(0);
  if (!progress?.hasData) {
    return (
      <Text style={styles.emptyText}>
        Noch keine gespeicherten Sätze. Nach deinem ersten Training mit dieser Übung siehst du hier deinen Verlauf.
      </Text>
    );
  }

  const points = progress.points;
  const values = points.map((point) => point.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const innerWidth = Math.max(0, width - PADDING * 2);
  const innerHeight = CHART_HEIGHT - PADDING * 2;
  const coords = points.map((point, index) => ({
    x: PADDING + (points.length === 1 ? innerWidth / 2 : (innerWidth * index) / (points.length - 1)),
    y: PADDING + innerHeight - ((point.value - min) / range) * innerHeight * (max === min ? 0.5 : 1) - (max === min ? innerHeight / 4 : 0),
  }));
  const trendIcon = progress.trend === 'up' ? 'trending-up' : progress.trend === 'down' ? 'trending-down' : 'minus';
  const trendColor = progress.trend === 'up' ? COLORS.success : progress.trend === 'down' ? COLORS.warning : COLORS.textSec;
  const summary = `${progress.changeText}. ${progress.bestText}. ${progress.nextStep}`;

  return (
    <View accessible accessibilityLabel={`Fortschritt ${progress.exerciseName}: ${summary}`} testID="exercise-progress-chart">
      <View style={styles.changeRow}>
        <Feather name={trendIcon} size={16} color={trendColor} />
        <Text style={[styles.changeText, { color: trendColor }]}>{progress.changeText}</Text>
      </View>
      {points.length > 1 ? (
        <View style={styles.chart} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
          {width > 0 ? (
            <Svg width={width} height={CHART_HEIGHT}>
              <Line x1={PADDING} x2={width - PADDING} y1={CHART_HEIGHT - PADDING} y2={CHART_HEIGHT - PADDING} stroke={COLORS.border} strokeWidth={1} />
              <Polyline
                points={coords.map((point) => `${point.x},${point.y}`).join(' ')}
                fill="none"
                stroke={COLORS.primary}
                strokeWidth={2.5}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {coords.map((point, index) => (
                <Circle key={points[index].time} cx={point.x} cy={point.y} r={index === coords.length - 1 ? 5 : 3.5} fill={index === coords.length - 1 ? COLORS.primary : COLORS.surfaceRaised} stroke={COLORS.primary} strokeWidth={2} />
              ))}
            </Svg>
          ) : null}
          <View style={styles.axisRow}>
            <Text style={styles.axisText}>{points[0].dateLabel}</Text>
            <Text style={styles.axisText}>{`${max} ${progress.unit} max`}</Text>
            <Text style={styles.axisText}>{points[points.length - 1].dateLabel}</Text>
          </View>
        </View>
      ) : null}
      <Text style={styles.bestText}>{progress.bestText} · {progress.sessionCount} {progress.sessionCount === 1 ? 'Einheit' : 'Einheiten'}</Text>
      {!compact ? (
        <View style={styles.nextStep}>
          <Feather name="arrow-right-circle" size={15} color={COLORS.secondary} />
          <Text style={styles.nextStepText}>{progress.nextStep}</Text>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  emptyText: {
    color: COLORS.textSec,
    fontSize: 13,
    lineHeight: 19,
  },
  changeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  changeText: {
    fontSize: 14,
    fontWeight: '800',
    flexShrink: 1,
  },
  chart: {
    marginTop: 10,
    borderRadius: DESIGN.buttonRadius,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingBottom: 6,
  },
  axisRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: PADDING,
  },
  axisText: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  bestText: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 8,
  },
  nextStep: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: 10,
    padding: 10,
    borderRadius: DESIGN.buttonRadius,
    backgroundColor: COLORS.secondaryMuted,
  },
  nextStepText: {
    flex: 1,
    color: COLORS.text,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600',
  },
});

export default ExerciseProgressChart;
