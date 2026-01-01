import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Dimensions, ScrollView } from 'react-native';
import Svg, { Path, Circle, G, Line, Rect, Text as SvgText, Defs, LinearGradient, Stop } from 'react-native-svg';
import { COLORS } from '../logic/theme';
import Card from './Card';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Wöchentliche Übersicht mit Balkendiagramm
export const WeeklySummaryChart = ({ data, goals, showMacros = true }) => {
  const [selectedDay, setSelectedDay] = useState(null);

  const weekData = useMemo(() => {
    if (!data || data.length === 0) {
      // Generiere leere Wochendaten
      const days = [];
      const today = new Date();
      for (let i = 6; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        days.push({
          date: date.toISOString().split('T')[0],
          dayName: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][date.getDay()],
          kcal: 0,
          p: 0,
          c: 0,
          f: 0,
        });
      }
      return days;
    }
    return data;
  }, [data]);

  const maxKcal = Math.max(goals.kcal, ...weekData.map(d => d.kcal || 0), 1);
  const chartHeight = 150;
  const barWidth = (SCREEN_WIDTH - 100) / 7;

  return (
    <Card>
      <View style={styles.chartHeader}>
        <Text style={styles.cardTitle}>Wochenübersicht</Text>
        <Text style={styles.cardSubtitle}>Kalorien</Text>
      </View>

      <View style={styles.barChartContainer}>
        {weekData.map((day, i) => {
          const heightPercent = Math.min(((day.kcal || 0) / maxKcal) * 100, 100);
          const isToday = i === 6;
          const isSelected = selectedDay === i;
          const isGoalMet = (day.kcal || 0) >= goals.kcal * 0.9;

          return (
            <TouchableOpacity
              key={i}
              style={styles.barColumn}
              onPress={() => setSelectedDay(isSelected ? null : i)}
              activeOpacity={0.7}
            >
              <View style={[styles.barWrapper, { height: chartHeight }]}>
                <View
                  style={[
                    styles.bar,
                    {
                      height: `${heightPercent}%`,
                      backgroundColor: isGoalMet ? COLORS.success : COLORS.primary,
                      opacity: isSelected ? 1 : 0.8,
                    }
                  ]}
                />
                {/* Ziel-Linie */}
                <View
                  style={[
                    styles.goalLine,
                    { bottom: `${(goals.kcal / maxKcal) * 100}%` }
                  ]}
                />
              </View>
              <Text style={[styles.dayLabel, isToday && styles.dayLabelToday]}>
                {day.dayName}
              </Text>
              {isSelected && (
                <View style={styles.tooltip}>
                  <Text style={styles.tooltipText}>{day.kcal || 0} kcal</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Durchschnitt */}
      <View style={styles.averageRow}>
        <Text style={styles.averageLabel}>Ø Tagesverbrauch:</Text>
        <Text style={styles.averageValue}>
          {Math.round(weekData.reduce((acc, d) => acc + (d.kcal || 0), 0) / 7)} kcal
        </Text>
      </View>

      {/* Makronährstoff-Übersicht */}
      {showMacros && (
        <View style={styles.macroRow}>
          <View style={styles.macroItem}>
            <View style={[styles.macroDot, { backgroundColor: COLORS.chart.p }]} />
            <Text style={styles.macroLabel}>Protein</Text>
            <Text style={styles.macroValue}>
              Ø {Math.round(weekData.reduce((acc, d) => acc + (d.p || 0), 0) / 7)}g
            </Text>
          </View>
          <View style={styles.macroItem}>
            <View style={[styles.macroDot, { backgroundColor: COLORS.chart.c }]} />
            <Text style={styles.macroLabel}>Carbs</Text>
            <Text style={styles.macroValue}>
              Ø {Math.round(weekData.reduce((acc, d) => acc + (d.c || 0), 0) / 7)}g
            </Text>
          </View>
          <View style={styles.macroItem}>
            <View style={[styles.macroDot, { backgroundColor: COLORS.chart.f }]} />
            <Text style={styles.macroLabel}>Fett</Text>
            <Text style={styles.macroValue}>
              Ø {Math.round(weekData.reduce((acc, d) => acc + (d.f || 0), 0) / 7)}g
            </Text>
          </View>
        </View>
      )}
    </Card>
  );
};

// Kreisdiagramm für Makronährstoff-Verteilung
export const MacrosPieChart = ({ protein, carbs, fat, size = 120 }) => {
  const total = protein + carbs + fat;
  if (total === 0) {
    return (
      <View style={[styles.pieContainer, { width: size, height: size }]}>
        <Text style={styles.emptyText}>Keine Daten</Text>
      </View>
    );
  }

  const pPercent = (protein / total) * 100;
  const cPercent = (carbs / total) * 100;
  const fPercent = (fat / total) * 100;

  const radius = size / 2 - 10;
  const strokeWidth = 20;
  const center = size / 2;
  const circumference = 2 * Math.PI * radius;

  // Berechne Bögen
  const pLength = (pPercent / 100) * circumference;
  const cLength = (cPercent / 100) * circumference;
  const fLength = (fPercent / 100) * circumference;

  let offset = 0;
  const arcs = [
    { color: COLORS.chart.p, length: pLength, label: 'P', percent: pPercent },
    { color: COLORS.chart.c, length: cLength, label: 'C', percent: cPercent },
    { color: COLORS.chart.f, length: fLength, label: 'F', percent: fPercent },
  ];

  return (
    <View style={styles.pieContainer}>
      <Svg width={size} height={size}>
        {arcs.map((arc, i) => {
          const strokeDashoffset = -offset;
          offset += arc.length;

          return (
            <Circle
              key={i}
              cx={center}
              cy={center}
              r={radius}
              stroke={arc.color}
              strokeWidth={strokeWidth}
              strokeDasharray={`${arc.length} ${circumference}`}
              strokeDashoffset={strokeDashoffset}
              fill="transparent"
              transform={`rotate(-90 ${center} ${center})`}
            />
          );
        })}
      </Svg>
      <View style={[styles.pieCenter, { width: size - 50, height: size - 50 }]}>
        <Text style={styles.pieCenterText}>{total}g</Text>
        <Text style={styles.pieCenterLabel}>Total</Text>
      </View>
    </View>
  );
};

// Liniendiagramm für Trends
export const TrendLineChart = ({ data, dataKey, color = COLORS.primary, height = 150, showDots = true }) => {
  if (!data || data.length === 0) {
    return (
      <View style={[styles.lineChartContainer, { height }]}>
        <Text style={styles.emptyText}>Keine Daten verfügbar</Text>
      </View>
    );
  }

  const values = data.map(d => d[dataKey] || 0);
  const maxVal = Math.max(...values, 1);
  const minVal = Math.min(...values, 0);
  const range = maxVal - minVal || 1;

  const chartWidth = SCREEN_WIDTH - 80;
  const chartHeight = height - 40;

  const points = values.map((val, i) => ({
    x: (i / (values.length - 1 || 1)) * chartWidth + 20,
    y: chartHeight - ((val - minVal) / range) * chartHeight + 10,
  }));

  // Erstelle Pfad
  const pathData = points.reduce((path, point, i) => {
    if (i === 0) return `M ${point.x} ${point.y}`;

    // Bezier-Kurve für glattere Linien
    const prev = points[i - 1];
    const cpX = (prev.x + point.x) / 2;
    return `${path} Q ${cpX} ${prev.y} ${point.x} ${point.y}`;
  }, '');

  // Fläche unter der Kurve
  const areaPath = `${pathData} L ${points[points.length - 1].x} ${chartHeight + 10} L ${points[0].x} ${chartHeight + 10} Z`;

  return (
    <View style={[styles.lineChartContainer, { height }]}>
      <Svg width={chartWidth + 40} height={height}>
        <Defs>
          <LinearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={color} stopOpacity="0.3" />
            <Stop offset="100%" stopColor={color} stopOpacity="0" />
          </LinearGradient>
        </Defs>

        {/* Fläche */}
        <Path d={areaPath} fill="url(#areaGradient)" />

        {/* Linie */}
        <Path
          d={pathData}
          stroke={color}
          strokeWidth="3"
          fill="transparent"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Punkte */}
        {showDots && points.map((point, i) => (
          <Circle
            key={i}
            cx={point.x}
            cy={point.y}
            r={4}
            fill={color}
            stroke={COLORS.surface}
            strokeWidth={2}
          />
        ))}
      </Svg>

      {/* X-Achsen Labels */}
      <View style={styles.xLabels}>
        {data.map((item, i) => (
          <Text key={i} style={styles.xLabel}>
            {item.monthName || item.dayName || i + 1}
          </Text>
        ))}
      </View>
    </View>
  );
};

// Progress Ring für einzelne Werte
export const ProgressRing = ({ value, maxValue, color = COLORS.primary, size = 80, label, unit }) => {
  const radius = size / 2 - 8;
  const strokeWidth = 8;
  const center = size / 2;
  const circumference = 2 * Math.PI * radius;
  const percent = Math.min((value / maxValue) * 100, 100);
  const strokeDashoffset = circumference - (percent / 100) * circumference;

  return (
    <View style={styles.ringContainer}>
      <Svg width={size} height={size}>
        {/* Hintergrund-Ring */}
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={COLORS.surfaceLight}
          strokeWidth={strokeWidth}
          fill="transparent"
        />
        {/* Progress-Ring */}
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="transparent"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${center} ${center})`}
        />
      </Svg>
      <View style={[styles.ringCenter, { width: size, height: size }]}>
        <Text style={[styles.ringValue, { color }]}>{Math.round(percent)}%</Text>
        {label && <Text style={styles.ringLabel}>{label}</Text>}
      </View>
    </View>
  );
};

// Mikronährstoff-Übersicht mit Fortschrittsbalken
export const MicronutrientChart = ({ micros, goals, showAll = false }) => {
  const microKeys = showAll
    ? Object.keys(goals).filter(k => !['kcal', 'p', 'c', 'f'].includes(k))
    : ['zn', 'mg', 'ca', 'fe'].filter(k => goals[k]);

  const microColors = {
    zn: '#9B59B6',
    mg: '#3498DB',
    ca: '#E67E22',
    fe: '#E74C3C',
    vitD: '#F1C40F',
    vitC: '#2ECC71',
    vitB12: '#E91E63',
    omega3: '#00BCD4',
  };

  const microNames = {
    zn: 'Zink',
    mg: 'Magnesium',
    ca: 'Calcium',
    fe: 'Eisen',
    vitD: 'Vitamin D',
    vitC: 'Vitamin C',
    vitB12: 'B12',
    omega3: 'Omega-3',
  };

  const microUnits = {
    zn: 'mg',
    mg: 'mg',
    ca: 'mg',
    fe: 'mg',
    vitD: 'µg',
    vitC: 'mg',
    vitB12: 'µg',
    omega3: 'g',
  };

  return (
    <View style={styles.microContainer}>
      {microKeys.map(key => {
        const current = micros[key] || 0;
        const goal = goals[key] || 1;
        const percent = Math.min((current / goal) * 100, 100);
        const isLow = percent < 50;
        const color = microColors[key] || COLORS.primary;

        return (
          <View key={key} style={styles.microRow}>
            <View style={styles.microInfo}>
              <View style={[styles.microDot, { backgroundColor: color }]} />
              <Text style={styles.microName}>{microNames[key] || key}</Text>
            </View>
            <View style={styles.microBarContainer}>
              <View style={styles.microBarBg}>
                <View
                  style={[
                    styles.microBarFill,
                    {
                      width: `${percent}%`,
                      backgroundColor: isLow ? COLORS.warning : color
                    }
                  ]}
                />
              </View>
            </View>
            <Text style={[styles.microValue, isLow && styles.microValueLow]}>
              {current.toFixed(1)}/{goal}{microUnits[key]}
            </Text>
          </View>
        );
      })}
    </View>
  );
};

// Jahresübersicht Heatmap
export const YearlyHeatmap = ({ data, dataKey = 'kcal', year = new Date().getFullYear() }) => {
  const months = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

  // Finde max Wert für Normalisierung
  const values = data.map(d => d[`avg${dataKey.charAt(0).toUpperCase() + dataKey.slice(1)}`] || 0);
  const maxVal = Math.max(...values, 1);

  return (
    <View style={styles.heatmapContainer}>
      <Text style={styles.heatmapTitle}>{year} Übersicht</Text>
      <View style={styles.heatmapGrid}>
        {data.map((month, i) => {
          const value = month[`avg${dataKey.charAt(0).toUpperCase() + dataKey.slice(1)}`] || 0;
          const intensity = value / maxVal;
          const opacity = 0.2 + intensity * 0.8;

          return (
            <View key={i} style={styles.heatmapCell}>
              <View
                style={[
                  styles.heatmapBlock,
                  {
                    backgroundColor: COLORS.primary,
                    opacity: value === 0 ? 0.1 : opacity,
                  }
                ]}
              />
              <Text style={styles.heatmapLabel}>{months[i]}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  chartHeader: {
    marginBottom: 16,
  },
  cardTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: 'bold',
  },
  cardSubtitle: {
    color: COLORS.textSec,
    fontSize: 12,
    marginTop: 2,
  },
  barChartContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    paddingHorizontal: 8,
  },
  barColumn: {
    alignItems: 'center',
    flex: 1,
  },
  barWrapper: {
    width: '70%',
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 6,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    position: 'relative',
  },
  bar: {
    width: '100%',
    borderRadius: 6,
    minHeight: 4,
  },
  goalLine: {
    position: 'absolute',
    left: -2,
    right: -2,
    height: 2,
    backgroundColor: COLORS.secondary,
    borderRadius: 1,
  },
  dayLabel: {
    color: COLORS.textSec,
    fontSize: 11,
    marginTop: 6,
    fontWeight: '500',
  },
  dayLabelToday: {
    color: COLORS.primary,
    fontWeight: 'bold',
  },
  tooltip: {
    position: 'absolute',
    top: -25,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.surfaceLight,
  },
  tooltipText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '600',
  },
  averageRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceLight,
  },
  averageLabel: {
    color: COLORS.textSec,
    fontSize: 13,
  },
  averageValue: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: 'bold',
  },
  macroRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceLight,
  },
  macroItem: {
    alignItems: 'center',
  },
  macroDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginBottom: 4,
  },
  macroLabel: {
    color: COLORS.textSec,
    fontSize: 11,
  },
  macroValue: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: 'bold',
    marginTop: 2,
  },
  pieContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  pieCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pieCenterText: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: 'bold',
  },
  pieCenterLabel: {
    color: COLORS.textSec,
    fontSize: 11,
  },
  lineChartContainer: {
    paddingVertical: 10,
  },
  xLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginTop: 8,
  },
  xLabel: {
    color: COLORS.textSec,
    fontSize: 10,
  },
  ringContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  ringCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  ringLabel: {
    color: COLORS.textSec,
    fontSize: 10,
    marginTop: 2,
  },
  microContainer: {
    paddingVertical: 8,
  },
  microRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  microInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 90,
  },
  microDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  microName: {
    color: COLORS.text,
    fontSize: 13,
  },
  microBarContainer: {
    flex: 1,
    marginHorizontal: 12,
  },
  microBarBg: {
    height: 8,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 4,
    overflow: 'hidden',
  },
  microBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  microValue: {
    color: COLORS.textSec,
    fontSize: 11,
    width: 80,
    textAlign: 'right',
  },
  microValueLow: {
    color: COLORS.warning,
  },
  heatmapContainer: {
    padding: 8,
  },
  heatmapTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  heatmapGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  heatmapCell: {
    alignItems: 'center',
  },
  heatmapBlock: {
    width: 24,
    height: 24,
    borderRadius: 4,
  },
  heatmapLabel: {
    color: COLORS.textSec,
    fontSize: 10,
    marginTop: 4,
  },
  emptyText: {
    color: COLORS.textSec,
    textAlign: 'center',
    marginTop: 20,
  },
});

export default WeeklySummaryChart;
