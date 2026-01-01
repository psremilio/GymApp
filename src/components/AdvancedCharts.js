import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Dimensions } from 'react-native';
import Svg, { Path, Circle, G, Line, Rect, Text as SvgText, Defs, LinearGradient, Stop } from 'react-native-svg';
import { COLORS, MICROS_COLORS } from '../logic/theme';
import { DETAILED_MUSCLES, normalizeHeatmap, calculateMuscleHeatmap } from '../logic/muscleData';
import { MICRO_RDA } from '../logic/database';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Hex zu RGB
const hexToRgb = (hex) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? [
        parseInt(result[1], 16),
        parseInt(result[2], 16),
        parseInt(result[3], 16)
    ] : [30, 30, 30];
};

// Farb-Interpolation
const interpolateColor = (color1Hex, color2Hex, factor) => {
    const c1 = hexToRgb(color1Hex);
    const c2 = hexToRgb(color2Hex);
    const result = c1.map((c, i) => Math.round(c + factor * (c2[i] - c)));
    return `rgb(${result[0]}, ${result[1]}, ${result[2]})`;
};

// ====================
// MUSKEL HEATMAP
// ====================
export const MuscleHeatmap = ({
    muscleData = {},
    showLabels = true,
    size = 'normal',
    onMusclePress,
}) => {
    const [selectedMuscle, setSelectedMuscle] = useState(null);

    // Normalisiere die Daten
    const normalizedData = useMemo(() => normalizeHeatmap(muscleData), [muscleData]);

    // Gruppiere nach Hauptmuskelgruppen
    const groupedData = useMemo(() => {
        const grouped = {};

        Object.keys(DETAILED_MUSCLES).forEach(mainMuscle => {
            const subMuscles = DETAILED_MUSCLES[mainMuscle].subMuscles;
            let totalIntensity = 0;
            let count = 0;
            const subData = {};

            // Sammle Sub-Muskel Daten
            Object.keys(subMuscles).forEach(sub => {
                const intensity = normalizedData[sub] || 0;
                subData[sub] = intensity;
                totalIntensity += intensity;
                if (intensity > 0) count++;
            });

            // Auch direkte Muskel-Referenzen prüfen
            if (normalizedData[mainMuscle]) {
                totalIntensity += normalizedData[mainMuscle];
                count++;
            }

            grouped[mainMuscle] = {
                ...DETAILED_MUSCLES[mainMuscle],
                intensity: count > 0 ? totalIntensity / count : 0,
                subData,
                totalVolume: Object.values(subData).reduce((a, b) => a + b, 0),
            };
        });

        return grouped;
    }, [normalizedData]);

    const dimensions = {
        small: { width: 200, containerHeight: 220 },
        normal: { width: 280, containerHeight: 300 },
        large: { width: 350, containerHeight: 380 },
    }[size] || { width: 280, containerHeight: 300 };

    const handleMusclePress = (muscle) => {
        setSelectedMuscle(selectedMuscle === muscle ? null : muscle);
        if (onMusclePress) onMusclePress(muscle);
    };

    return (
        <View style={styles.heatmapContainer}>
            <Text style={styles.heatmapTitle}>Muskel-Aktivierung</Text>

            {/* Hauptmuskel-Karten */}
            <View style={styles.muscleGrid}>
                {Object.entries(groupedData).map(([muscle, data]) => {
                    const intensity = data.intensity;
                    const bgColor = interpolateColor(COLORS.surfaceLight, data.color, Math.min(intensity, 1));
                    const isSelected = selectedMuscle === muscle;

                    return (
                        <TouchableOpacity
                            key={muscle}
                            style={[
                                styles.muscleCard,
                                { backgroundColor: bgColor },
                                isSelected && styles.muscleCardSelected,
                            ]}
                            onPress={() => handleMusclePress(muscle)}
                            activeOpacity={0.7}
                        >
                            <Text style={styles.muscleCardLabel}>{muscle}</Text>
                            <Text style={styles.muscleCardValue}>
                                {Math.round(intensity * 100)}%
                            </Text>
                            {intensity > 0 && (
                                <View style={[styles.muscleCardBar, { width: `${intensity * 100}%`, backgroundColor: data.color }]} />
                            )}
                        </TouchableOpacity>
                    );
                })}
            </View>

            {/* Detail-Ansicht für ausgewählten Muskel */}
            {selectedMuscle && groupedData[selectedMuscle] && (
                <View style={styles.muscleDetail}>
                    <Text style={styles.muscleDetailTitle}>{selectedMuscle} - Details</Text>
                    {Object.entries(groupedData[selectedMuscle].subData).map(([sub, intensity]) => (
                        <View key={sub} style={styles.subMuscleRow}>
                            <Text style={styles.subMuscleLabel}>{sub}</Text>
                            <View style={styles.subMuscleBar}>
                                <View
                                    style={[
                                        styles.subMuscleBarFill,
                                        {
                                            width: `${Math.min(intensity * 100, 100)}%`,
                                            backgroundColor: intensity > 0
                                                ? interpolateColor(COLORS.surfaceLight, groupedData[selectedMuscle].color, intensity)
                                                : COLORS.surfaceLight
                                        }
                                    ]}
                                />
                            </View>
                            <Text style={styles.subMuscleValue}>{Math.round(intensity * 100)}%</Text>
                        </View>
                    ))}
                </View>
            )}

            {/* Legende */}
            <View style={styles.heatmapLegend}>
                <View style={styles.legendGradient}>
                    <View style={[styles.legendStop, { backgroundColor: COLORS.surfaceLight }]} />
                    <View style={[styles.legendStop, { backgroundColor: COLORS.success }]} />
                    <View style={[styles.legendStop, { backgroundColor: COLORS.warning }]} />
                    <View style={[styles.legendStop, { backgroundColor: COLORS.danger }]} />
                </View>
                <View style={styles.legendLabels}>
                    <Text style={styles.legendLabel}>0%</Text>
                    <Text style={styles.legendLabel}>100%</Text>
                </View>
            </View>
        </View>
    );
};

// ====================
// MIKRONÄHRSTOFF DETAIL GRAPH
// ====================
export const MicronutrientDetailGraph = ({
    history = {},
    goals = {},
    selectedMicros = null, // null = alle anzeigen
    timeRange = 'week', // 'week', 'month', 'year'
}) => {
    const [visibleMicros, setVisibleMicros] = useState(
        selectedMicros || Object.keys(MICRO_RDA)
    );
    const [selectedPoint, setSelectedPoint] = useState(null);

    // Generiere Datenpunkte basierend auf Zeitraum
    const chartData = useMemo(() => {
        const now = new Date();
        const data = [];
        let days = 7;

        if (timeRange === 'month') days = 30;
        if (timeRange === 'year') days = 365;

        for (let i = days - 1; i >= 0; i--) {
            const date = new Date(now);
            date.setDate(date.getDate() - i);
            const dateKey = date.toISOString().split('T')[0];

            const dayLog = history[dateKey] || [];
            const dayMicros = {};

            // Sammle Mikros für diesen Tag
            dayLog.forEach(food => {
                if (food.micros) {
                    Object.entries(food.micros).forEach(([key, value]) => {
                        dayMicros[key] = (dayMicros[key] || 0) + value;
                    });
                }
            });

            data.push({
                date: dateKey,
                label: timeRange === 'year'
                    ? date.toLocaleDateString('de-DE', { month: 'short' })
                    : date.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }),
                micros: dayMicros,
            });
        }

        // Bei Jahr: Aggregiere auf Monate
        if (timeRange === 'year') {
            const monthlyData = [];
            for (let i = 0; i < 12; i++) {
                const monthData = data.filter(d => new Date(d.date).getMonth() === i);
                const aggregatedMicros = {};

                monthData.forEach(day => {
                    Object.entries(day.micros).forEach(([key, value]) => {
                        aggregatedMicros[key] = (aggregatedMicros[key] || 0) + value / monthData.length;
                    });
                });

                monthlyData.push({
                    label: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'][i],
                    micros: aggregatedMicros,
                });
            }
            return monthlyData;
        }

        return data;
    }, [history, timeRange]);

    // Toggle Mikronährstoff-Sichtbarkeit
    const toggleMicro = (key) => {
        if (visibleMicros.includes(key)) {
            if (visibleMicros.length > 1) {
                setVisibleMicros(visibleMicros.filter(m => m !== key));
            }
        } else {
            setVisibleMicros([...visibleMicros, key]);
        }
    };

    // Chart Dimensionen
    const chartWidth = SCREEN_WIDTH - 80;
    const chartHeight = 200;
    const paddingLeft = 40;
    const paddingBottom = 30;

    // Finde Max-Wert für Skalierung (als Prozent des Ziels)
    const getMaxPercent = useMemo(() => {
        let max = 100;
        chartData.forEach(point => {
            visibleMicros.forEach(key => {
                const goal = goals[key] || MICRO_RDA[key]?.rda || 1;
                const value = point.micros[key] || 0;
                const percent = (value / goal) * 100;
                if (percent > max) max = percent;
            });
        });
        return Math.ceil(max / 50) * 50; // Runde auf 50er
    }, [chartData, visibleMicros, goals]);

    // Erstelle Linien-Pfade für jeden Mikronährstoff
    const linePaths = useMemo(() => {
        const paths = {};
        const points = {};

        visibleMicros.forEach(key => {
            const goal = goals[key] || MICRO_RDA[key]?.rda || 1;
            const color = MICROS_COLORS[key] || COLORS.primary;
            const linePoints = [];

            chartData.forEach((point, i) => {
                const value = point.micros[key] || 0;
                const percent = (value / goal) * 100;
                const x = paddingLeft + (i / (chartData.length - 1 || 1)) * (chartWidth - paddingLeft);
                const y = chartHeight - paddingBottom - (percent / getMaxPercent) * (chartHeight - paddingBottom - 20);

                linePoints.push({ x, y, value, percent, label: point.label });
            });

            // Erstelle SVG Path
            const pathData = linePoints.reduce((path, p, i) => {
                if (i === 0) return `M ${p.x} ${p.y}`;
                return `${path} L ${p.x} ${p.y}`;
            }, '');

            paths[key] = { d: pathData, color };
            points[key] = linePoints;
        });

        return { paths, points };
    }, [chartData, visibleMicros, goals, getMaxPercent, chartWidth, chartHeight]);

    return (
        <View style={styles.microGraphContainer}>
            <Text style={styles.microGraphTitle}>Mikronährstoff-Verlauf</Text>

            {/* Filter-Chips */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
                <View style={styles.filterRow}>
                    {Object.keys(MICRO_RDA).map(key => {
                        const isVisible = visibleMicros.includes(key);
                        const color = MICROS_COLORS[key] || COLORS.primary;

                        return (
                            <TouchableOpacity
                                key={key}
                                style={[
                                    styles.filterChip,
                                    isVisible && { backgroundColor: color, borderColor: color }
                                ]}
                                onPress={() => toggleMicro(key)}
                            >
                                <Text style={[
                                    styles.filterChipText,
                                    isVisible && { color: COLORS.bg }
                                ]}>
                                    {MICRO_RDA[key]?.name || key}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>
            </ScrollView>

            {/* Graph */}
            <View style={styles.graphWrapper}>
                <Svg width={chartWidth} height={chartHeight}>
                    {/* Ziel-Linie bei 100% */}
                    <Line
                        x1={paddingLeft}
                        y1={chartHeight - paddingBottom - (100 / getMaxPercent) * (chartHeight - paddingBottom - 20)}
                        x2={chartWidth}
                        y2={chartHeight - paddingBottom - (100 / getMaxPercent) * (chartHeight - paddingBottom - 20)}
                        stroke={COLORS.success}
                        strokeWidth="2"
                        strokeDasharray="5,5"
                        opacity={0.5}
                    />

                    {/* Y-Achsen Labels */}
                    <SvgText x={5} y={20} fill={COLORS.textSec} fontSize={10}>
                        {getMaxPercent}%
                    </SvgText>
                    <SvgText x={5} y={chartHeight - paddingBottom - (100 / getMaxPercent) * (chartHeight - paddingBottom - 20)} fill={COLORS.success} fontSize={10}>
                        100%
                    </SvgText>
                    <SvgText x={5} y={chartHeight - paddingBottom} fill={COLORS.textSec} fontSize={10}>
                        0%
                    </SvgText>

                    {/* Linien */}
                    {Object.entries(linePaths.paths).map(([key, pathData]) => (
                        <Path
                            key={key}
                            d={pathData.d}
                            stroke={pathData.color}
                            strokeWidth="2.5"
                            fill="none"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    ))}

                    {/* Punkte */}
                    {Object.entries(linePaths.points).map(([key, points]) =>
                        points.map((point, i) => (
                            <Circle
                                key={`${key}-${i}`}
                                cx={point.x}
                                cy={point.y}
                                r={4}
                                fill={point.percent >= 100 ? COLORS.success : COLORS.warning}
                                stroke={COLORS.surface}
                                strokeWidth={2}
                            />
                        ))
                    )}
                </Svg>

                {/* X-Achsen Labels */}
                <View style={styles.xAxisLabels}>
                    {chartData
                        .filter((_, i) => timeRange !== 'month' || i % 5 === 0)
                        .map((point, i) => (
                            <Text key={i} style={styles.xAxisLabel}>{point.label}</Text>
                        ))
                    }
                </View>
            </View>

            {/* Legende */}
            <View style={styles.microLegend}>
                <View style={styles.microLegendItem}>
                    <View style={[styles.microLegendLine, { backgroundColor: COLORS.success }]} />
                    <Text style={styles.microLegendText}>Ziel erreicht (≥100%)</Text>
                </View>
                <View style={styles.microLegendItem}>
                    <View style={[styles.microLegendLine, { backgroundColor: COLORS.warning }]} />
                    <Text style={styles.microLegendText}>Unter Ziel (&lt;100%)</Text>
                </View>
            </View>

            {/* Zusammenfassung für heute */}
            {chartData.length > 0 && (
                <View style={styles.todaySummary}>
                    <Text style={styles.todaySummaryTitle}>Aktueller Stand</Text>
                    <View style={styles.todaySummaryGrid}>
                        {visibleMicros.map(key => {
                            const goal = goals[key] || MICRO_RDA[key]?.rda || 1;
                            const current = chartData[chartData.length - 1]?.micros[key] || 0;
                            const percent = Math.round((current / goal) * 100);
                            const color = MICROS_COLORS[key] || COLORS.primary;

                            return (
                                <View key={key} style={styles.todaySummaryItem}>
                                    <View style={[styles.todayDot, { backgroundColor: color }]} />
                                    <Text style={styles.todayLabel}>{MICRO_RDA[key]?.name || key}</Text>
                                    <Text style={[
                                        styles.todayValue,
                                        { color: percent >= 100 ? COLORS.success : COLORS.warning }
                                    ]}>
                                        {percent}%
                                    </Text>
                                </View>
                            );
                        })}
                    </View>
                </View>
            )}
        </View>
    );
};

// ====================
// MAKRONÄHRSTOFF DETAIL GRAPH
// ====================
export const MacroDetailGraph = ({
    history = {},
    goals = {},
    timeRange = 'week', // 'week', 'month', 'year'
}) => {
    const [visibleMacros, setVisibleMacros] = useState(['p', 'c', 'f']);

    const MACRO_LABELS = { p: 'Protein', c: 'Kohlenhydrate', f: 'Fett' };
    const MACRO_COLORS = { p: COLORS.chart.p, c: COLORS.chart.c, f: COLORS.chart.f };

    // Generiere Datenpunkte basierend auf Zeitraum
    const chartData = useMemo(() => {
        const now = new Date();
        const data = [];
        let days = 7;

        if (timeRange === 'month') days = 30;
        if (timeRange === 'year') days = 365;

        for (let i = days - 1; i >= 0; i--) {
            const date = new Date(now);
            date.setDate(date.getDate() - i);
            const dateKey = date.toISOString().split('T')[0];

            const dayLog = history[dateKey] || [];
            let p = 0, c = 0, f = 0;

            // Sammle Makros für diesen Tag
            dayLog.forEach(food => {
                p += food.p || 0;
                c += food.c || 0;
                f += food.f || 0;
            });

            data.push({
                date: dateKey,
                label: timeRange === 'year'
                    ? date.toLocaleDateString('de-DE', { month: 'short' })
                    : date.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }),
                p, c, f
            });
        }

        // Bei Jahr: Aggregiere auf Monate
        if (timeRange === 'year') {
            const monthlyData = [];
            for (let i = 0; i < 12; i++) {
                const monthData = data.filter(d => new Date(d.date).getMonth() === i);

                let avgP = 0, avgC = 0, avgF = 0;
                if (monthData.length > 0) {
                    avgP = monthData.reduce((acc, d) => acc + d.p, 0) / monthData.length;
                    avgC = monthData.reduce((acc, d) => acc + d.c, 0) / monthData.length;
                    avgF = monthData.reduce((acc, d) => acc + d.f, 0) / monthData.length;
                }

                monthlyData.push({
                    label: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'][i],
                    p: avgP, c: avgC, f: avgF
                });
            }
            return monthlyData;
        }

        return data;
    }, [history, timeRange]);

    const toggleMacro = (key) => {
        if (visibleMacros.includes(key)) {
            if (visibleMacros.length > 1) setVisibleMacros(visibleMacros.filter(m => m !== key));
        } else {
            setVisibleMacros([...visibleMacros, key]);
        }
    };

    const chartWidth = SCREEN_WIDTH - 80;
    const chartHeight = 200;
    const paddingLeft = 40;
    const paddingBottom = 30;

    // Max Percent für Y-Achse
    const getMaxPercent = useMemo(() => {
        let max = 100;
        chartData.forEach(point => {
            visibleMacros.forEach(key => {
                const goal = goals[key] || 100;
                const val = point[key] || 0;
                const percent = (val / goal) * 100;
                if (percent > max) max = percent;
            });
        });
        return Math.ceil(max / 50) * 50;
    }, [chartData, visibleMacros, goals]);

    // Linien Pfade
    const linePaths = useMemo(() => {
        const paths = {};
        const points = {}; // Für Dots

        visibleMacros.forEach(key => {
            const goal = goals[key] || 100;
            const color = MACRO_COLORS[key];
            const linePoints = [];

            chartData.forEach((point, i) => {
                const val = point[key] || 0;
                const percent = (val / goal) * 100;
                const x = paddingLeft + (i / (chartData.length - 1 || 1)) * (chartWidth - paddingLeft);
                const y = chartHeight - paddingBottom - (percent / getMaxPercent) * (chartHeight - paddingBottom - 20);
                linePoints.push({ x, y, percent, label: point.label });
            });

            const d = linePoints.reduce((path, p, i) => {
                if (i === 0) return `M ${p.x} ${p.y}`;
                return `${path} L ${p.x} ${p.y}`;
            }, '');

            paths[key] = { d, color };
            points[key] = linePoints;
        });

        return { paths, points };
    }, [chartData, visibleMacros, goals, getMaxPercent]);

    return (
        <View style={styles.microGraphContainer}>
            <Text style={styles.microGraphTitle}>Makronährstoff-Verlauf</Text>

            {/* Filter-Chips */}
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
                {['p', 'c', 'f'].map(key => {
                    const isVisible = visibleMacros.includes(key);
                    const color = MACRO_COLORS[key];
                    return (
                        <TouchableOpacity
                            key={key}
                            style={[
                                styles.filterChip,
                                isVisible && { backgroundColor: color, borderColor: color }
                            ]}
                            onPress={() => toggleMacro(key)}
                        >
                            <Text style={[styles.filterChipText, isVisible && { color: COLORS.bg }]}>
                                {MACRO_LABELS[key]}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </View>

            {/* Graph */}
            <View style={styles.graphWrapper}>
                <Svg width={chartWidth} height={chartHeight}>
                    <Line
                        x1={paddingLeft}
                        y1={chartHeight - paddingBottom - (100 / getMaxPercent) * (chartHeight - paddingBottom - 20)}
                        x2={chartWidth}
                        y2={chartHeight - paddingBottom - (100 / getMaxPercent) * (chartHeight - paddingBottom - 20)}
                        stroke={COLORS.success}
                        strokeWidth="2"
                        strokeDasharray="5,5"
                        opacity={0.5}
                    />
                    <SvgText x={5} y={20} fill={COLORS.textSec} fontSize={10}>{getMaxPercent}%</SvgText>
                    <SvgText x={5} y={chartHeight - paddingBottom - (100 / getMaxPercent) * (chartHeight - paddingBottom - 20)} fill={COLORS.success} fontSize={10}>100%</SvgText>
                    <SvgText x={5} y={chartHeight - paddingBottom} fill={COLORS.textSec} fontSize={10}>0%</SvgText>

                    {Object.entries(linePaths.paths).map(([key, pathData]) => (
                        <Path key={key} d={pathData.d} stroke={pathData.color} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                    ))}

                    {/* Punkte */}
                    {Object.entries(linePaths.points).map(([key, points]) =>
                        points.map((point, i) => (
                            <Circle
                                key={`${key}-${i}`}
                                cx={point.x}
                                cy={point.y}
                                r={3}
                                fill={point.percent >= 100 ? COLORS.success : COLORS.warning}
                                stroke={COLORS.surface}
                                strokeWidth={1}
                            />
                        ))
                    )}
                </Svg>
                <View style={styles.xAxisLabels}>
                    {chartData.filter((_, i) => timeRange !== 'month' || i % 5 === 0).map((point, i) => (
                        <Text key={i} style={styles.xAxisLabel}>{point.label}</Text>
                    ))}
                </View>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    // Heatmap Styles
    heatmapContainer: {
        padding: 16,
    },
    heatmapTitle: {
        color: COLORS.text,
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 16,
    },
    muscleGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
        justifyContent: 'space-between',
    },
    muscleCard: {
        width: '48%',
        padding: 14,
        borderRadius: 12,
        position: 'relative',
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: COLORS.surfaceLight,
    },
    muscleCardSelected: {
        borderColor: COLORS.primary,
        borderWidth: 2,
    },
    muscleCardLabel: {
        color: COLORS.text,
        fontSize: 14,
        fontWeight: '600',
    },
    muscleCardValue: {
        color: COLORS.textSec,
        fontSize: 22,
        fontWeight: 'bold',
        marginTop: 4,
    },
    muscleCardBar: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        height: 4,
        borderRadius: 2,
    },
    muscleDetail: {
        marginTop: 20,
        padding: 16,
        backgroundColor: COLORS.surfaceLight,
        borderRadius: 12,
    },
    muscleDetailTitle: {
        color: COLORS.text,
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 12,
    },
    subMuscleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    subMuscleLabel: {
        color: COLORS.text,
        fontSize: 13,
        width: 120,
    },
    subMuscleBar: {
        flex: 1,
        height: 8,
        backgroundColor: COLORS.surface,
        borderRadius: 4,
        marginHorizontal: 10,
        overflow: 'hidden',
    },
    subMuscleBarFill: {
        height: '100%',
        borderRadius: 4,
    },
    subMuscleValue: {
        color: COLORS.textSec,
        fontSize: 12,
        width: 40,
        textAlign: 'right',
    },
    heatmapLegend: {
        marginTop: 20,
        alignItems: 'center',
    },
    legendGradient: {
        flexDirection: 'row',
        width: 200,
        height: 8,
        borderRadius: 4,
        overflow: 'hidden',
    },
    legendStop: {
        flex: 1,
    },
    legendLabels: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: 200,
        marginTop: 4,
    },
    legendLabel: {
        color: COLORS.textSec,
        fontSize: 10,
    },

    // Micro Graph Styles
    microGraphContainer: {
        paddingVertical: 16,
    },
    microGraphTitle: {
        color: COLORS.text,
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 12,
    },
    filterScroll: {
        marginBottom: 16,
    },
    filterRow: {
        flexDirection: 'row',
        gap: 8,
    },
    filterChip: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: COLORS.surfaceLight,
        backgroundColor: 'transparent',
    },
    filterChipText: {
        color: COLORS.textSec,
        fontSize: 12,
        fontWeight: '500',
    },
    graphWrapper: {
        backgroundColor: COLORS.surface,
        borderRadius: 12,
        padding: 10,
    },
    xAxisLabels: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 4,
        paddingHorizontal: 40,
    },
    xAxisLabel: {
        color: COLORS.textSec,
        fontSize: 9,
    },
    microLegend: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 20,
        marginTop: 12,
    },
    microLegendItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    microLegendLine: {
        width: 20,
        height: 3,
        borderRadius: 2,
    },
    microLegendText: {
        color: COLORS.textSec,
        fontSize: 11,
    },
    todaySummary: {
        marginTop: 20,
        padding: 16,
        backgroundColor: COLORS.surfaceLight,
        borderRadius: 12,
    },
    todaySummaryTitle: {
        color: COLORS.text,
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 12,
    },
    todaySummaryGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    todaySummaryItem: {
        flexDirection: 'row',
        alignItems: 'center',
        width: '48%',
        gap: 6,
    },
    todayDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    todayLabel: {
        color: COLORS.textSec,
        fontSize: 12,
        flex: 1,
    },
    todayValue: {
        fontSize: 13,
        fontWeight: 'bold',
    },
});

export default MuscleHeatmap;
