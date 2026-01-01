import React, { useState, useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View, TouchableOpacity, Dimensions } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import Svg, { Path, Circle, G, Rect } from 'react-native-svg';
import { COLORS } from '../logic/theme';
import { calculateWorkoutStats } from '../logic/reducer';
import { EXERCISE_DB } from '../logic/database';
import { aggregateHeatmaps } from '../logic/muscleData';
import Card from '../components/Card';
import { ProgressRing, TrendLineChart } from '../components/WeeklySummaryChart';
import VisualHeatmapBody from '../components/VisualHeatmapBody';


const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Statistik-Card Komponente
const StatCard = ({ icon, iconColor, label, value, subValue, trend }) => (
  <Card style={styles.statCard}>
    <View style={[styles.statIconContainer, { backgroundColor: `${iconColor}20` }]}>
      <MaterialCommunityIcons name={icon} size={24} color={iconColor} />
    </View>
    <Text style={styles.statValue}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
    {subValue && <Text style={styles.statSubValue}>{subValue}</Text>}
    {trend !== undefined && (
      <View style={[styles.trendBadge, trend >= 0 ? styles.trendPositive : styles.trendNegative]}>
        <Feather name={trend >= 0 ? "trending-up" : "trending-down"} size={12} color={trend >= 0 ? COLORS.success : COLORS.danger} />
        <Text style={[styles.trendText, { color: trend >= 0 ? COLORS.success : COLORS.danger }]}>
          {Math.abs(trend)}%
        </Text>
      </View>
    )}
  </Card>
);

// Muskel-Verteilungs-Chart
const MuscleDistributionChart = ({ distribution }) => {
  const totalVolume = Object.values(distribution).reduce((a, b) => a + b, 0);
  if (totalVolume === 0) {
    return <Text style={styles.emptyText}>Keine Daten verfügbar</Text>;
  }

  const sortedMuscles = Object.entries(distribution)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  const maxVolume = Math.max(...sortedMuscles.map(([_, v]) => v));

  const muscleColors = {
    'Brust': '#FF6B6B',
    'Rücken': '#4ECDC4',
    'Schulter': '#45B7D1',
    'Bizeps': '#96CEB4',
    'Trizeps': '#FFEAA7',
    'Beine': '#DDA0DD',
    'Core': '#98D8C8',
    'Unknown': '#888888',
  };

  return (
    <View style={styles.distributionContainer}>
      {sortedMuscles.map(([muscle, volume], i) => {
        const percent = (volume / totalVolume) * 100;
        const barWidth = (volume / maxVolume) * 100;
        const color = muscleColors[muscle] || COLORS.primary;

        return (
          <View key={muscle} style={styles.distributionRow}>
            <View style={styles.distributionLabel}>
              <View style={[styles.distributionDot, { backgroundColor: color }]} />
              <Text style={styles.distributionMuscle}>{muscle}</Text>
            </View>
            <View style={styles.distributionBarContainer}>
              <View style={[styles.distributionBar, { width: `${barWidth}%`, backgroundColor: color }]} />
            </View>
            <Text style={styles.distributionPercent}>{percent.toFixed(0)}%</Text>
          </View>
        );
      })}
    </View>
  );
};

// PR-Fortschritt Timeline
const PRTimeline = ({ prs }) => {
  // Sammle alle PRs mit Daten
  const prList = Object.entries(prs)
    .filter(([_, data]) => data.maxWeight > 0)
    .map(([name, data]) => ({ name, ...data }))
    .sort((a, b) => b.maxWeight - a.maxWeight)
    .slice(0, 5);

  if (prList.length === 0) {
    return <Text style={styles.emptyText}>Noch keine PRs gesetzt</Text>;
  }

  const maxWeight = Math.max(...prList.map(pr => pr.maxWeight));

  return (
    <View style={styles.prContainer}>
      {prList.map((pr, i) => (
        <View key={pr.name} style={styles.prRow}>
          <View style={styles.prRank}>
            <Text style={[styles.prRankText, i === 0 && styles.prRankTextFirst]}>
              {i === 0 ? '🏆' : `#${i + 1}`}
            </Text>
          </View>
          <View style={styles.prInfo}>
            <Text style={styles.prName}>{pr.name}</Text>
            <View style={styles.prBarContainer}>
              <View
                style={[
                  styles.prBar,
                  {
                    width: `${(pr.maxWeight / maxWeight) * 100}%`,
                    backgroundColor: i === 0 ? COLORS.success : COLORS.primary,
                  }
                ]}
              />
            </View>
          </View>
          <Text style={[styles.prWeight, i === 0 && styles.prWeightFirst]}>
            {pr.maxWeight}kg
          </Text>
        </View>
      ))}
    </View>
  );
};

// Workout-Historie
const WorkoutHistory = ({ history }) => {
  const recentWorkouts = history.slice(-10).reverse();

  if (recentWorkouts.length === 0) {
    return <Text style={styles.emptyText}>Noch keine Workouts absolviert</Text>;
  }

  return (
    <View style={styles.historyContainer}>
      {recentWorkouts.map((workout, i) => {
        const exerciseCount = Object.keys(workout.logs || {}).length;
        const totalSets = Object.values(workout.logs || {}).reduce((acc, sets) => acc + sets.length, 0);
        const totalVolume = Object.values(workout.logs || {}).reduce((acc, sets) => {
          return acc + sets.reduce((setAcc, set) => {
            return setAcc + (parseFloat(set.weight) || 0) * (parseInt(set.reps) || 0);
          }, 0);
        }, 0);

        return (
          <View key={i} style={styles.historyItem}>
            <View style={styles.historyDate}>
              <Text style={styles.historyDay}>
                {new Date(workout.endTime).getDate()}
              </Text>
              <Text style={styles.historyMonth}>
                {['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'][new Date(workout.endTime).getMonth()]}
              </Text>
            </View>
            <View style={styles.historyInfo}>
              <Text style={styles.historyName}>{workout.name}</Text>
              <Text style={styles.historyMeta}>
                {exerciseCount} Übungen • {totalSets} Sätze
              </Text>
            </View>
            <View style={styles.historyStats}>
              <Text style={styles.historyVolume}>{Math.round(totalVolume / 1000)}k</Text>
              <Text style={styles.historyVolumeLabel}>Vol.</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
};

// Hauptkomponente
const StatsView = ({ prs, history = [], muscleIntensity = {} }) => {
  const [selectedTab, setSelectedTab] = useState('overview');
  const [expandedPR, setExpandedPR] = useState(null);
  const [showHeatmapBack, setShowHeatmapBack] = useState(false);

  // Statistiken berechnen
  const stats = useMemo(() => calculateWorkoutStats(history), [history]);

  // Volumen-Trend der letzten Wochen
  const volumeTrend = useMemo(() => {
    const weeks = [];
    const now = new Date();

    for (let i = 3; i >= 0; i--) {
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - (i * 7) - now.getDay());
      weekStart.setHours(0, 0, 0, 0);

      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 7);

      let weekVolume = 0;
      history.forEach(workout => {
        const workoutDate = new Date(workout.endTime);
        if (workoutDate >= weekStart && workoutDate < weekEnd) {
          Object.values(workout.logs || {}).forEach(sets => {
            sets.forEach(set => {
              weekVolume += (parseFloat(set.weight) || 0) * (parseInt(set.reps) || 0);
            });
          });
        }
      });

      weeks.push({
        week: i === 0 ? 'Diese W.' : `Vor ${i}W.`,
        dayName: `W${4 - i}`,
        volume: weekVolume,
        kcal: weekVolume, // Für TrendLineChart Kompatibilität
      });
    }

    return weeks;
  }, [history]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.screenTitle}>Statistiken</Text>
      </View>

      {/* Tab Selector */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, selectedTab === 'overview' && styles.tabActive]}
          onPress={() => setSelectedTab('overview')}
        >
          <Text style={[styles.tabText, selectedTab === 'overview' && styles.tabTextActive]}>Übersicht</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, selectedTab === 'prs' && styles.tabActive]}
          onPress={() => setSelectedTab('prs')}
        >
          <Text style={[styles.tabText, selectedTab === 'prs' && styles.tabTextActive]}>Rekorde</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, selectedTab === 'history' && styles.tabActive]}
          onPress={() => setSelectedTab('history')}
        >
          <Text style={[styles.tabText, selectedTab === 'history' && styles.tabTextActive]}>Verlauf</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>

        {/* Übersicht */}
        {selectedTab === 'overview' && (
          <>
            {/* Haupt-Stats */}
            <View style={styles.statsGrid}>
              <StatCard
                icon="dumbbell"
                iconColor={COLORS.primary}
                label="Workouts"
                value={stats.totalWorkouts}
                subValue="Gesamt"
              />
              <StatCard
                icon="fire"
                iconColor={COLORS.danger}
                label="Streak"
                value={stats.streak}
                subValue="Tage"
              />
              <StatCard
                icon="calendar-week"
                iconColor={COLORS.secondary}
                label="Diese Woche"
                value={stats.workoutsThisWeek}
                subValue="Workouts"
              />
              <StatCard
                icon="clock-outline"
                iconColor={COLORS.success}
                label="Ø Dauer"
                value={stats.avgDuration}
                subValue="Minuten"
              />
            </View>

            {/* Volumen-Trend */}
            <Card>
              <Text style={styles.sectionTitle}>Volumen-Trend</Text>
              <Text style={styles.sectionSubtitle}>Gesamtvolumen pro Woche</Text>
              {volumeTrend.length > 0 && volumeTrend.some(w => w.volume > 0) ? (
                <TrendLineChart
                  data={volumeTrend}
                  dataKey="volume"
                  color={COLORS.primary}
                  height={160}
                />
              ) : (
                <Text style={styles.emptyText}>Noch keine Daten verfügbar</Text>
              )}
            </Card>

            {/* Muskel-Verteilung */}
            <Card>
              <Text style={styles.sectionTitle}>Trainierte Muskelgruppen</Text>
              <Text style={styles.sectionSubtitle}>Nach Volumen</Text>
              <MuscleDistributionChart distribution={stats.muscleDistribution} />
            </Card>

            {/* Muskel-Heatmap */}
            <Card>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <Text style={styles.sectionTitle}>Muskel-Aktivität (Letzte 5 Workouts)</Text>
                <TouchableOpacity onPress={() => setShowHeatmapBack(!showHeatmapBack)} style={{ padding: 6, backgroundColor: COLORS.surfaceLight, borderRadius: 8 }}>
                  <Text style={{ color: COLORS.primary, fontSize: 12, fontWeight: 'bold' }}>
                    {showHeatmapBack ? 'Vorne zeigen' : 'Hinten zeigen'}
                  </Text>
                </TouchableOpacity>
              </View>
              <VisualHeatmapBody
                intensityData={aggregateHeatmaps(history, 5)}
                showBack={showHeatmapBack}
              />
            </Card>

            {/* Top PRs */}
            <Card>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Top Rekorde</Text>
                <TouchableOpacity onPress={() => setSelectedTab('prs')}>
                  <Text style={styles.sectionLink}>Alle anzeigen</Text>
                </TouchableOpacity>
              </View>
              <PRTimeline prs={prs} />
            </Card>
          </>
        )}

        {/* Rekorde */}
        {selectedTab === 'prs' && (
          <>
            {Object.keys(prs).length === 0 ? (
              <View style={styles.emptyContainer}>
                <MaterialCommunityIcons name="trophy-outline" size={64} color={COLORS.surfaceLight} />
                <Text style={styles.emptyTitle}>Noch keine Rekorde</Text>
                <Text style={styles.emptySubtitle}>Starte ein Workout um deine ersten PRs zu setzen!</Text>
              </View>
            ) : (
              Object.entries(prs)
                .filter(([_, data]) => data.maxWeight > 0)
                .sort((a, b) => b[1].maxWeight - a[1].maxWeight)
                .map(([exName, prData]) => {
                  const repPrs = Object.entries(prData.repPRs || {}).sort((a, b) => b[0] - a[0]);
                  const exercise = EXERCISE_DB.find(ex => ex.name === exName);
                  const isExpanded = expandedPR === exName;

                  return (
                    <Card
                      key={exName}
                      onPress={() => setExpandedPR(isExpanded ? null : exName)}
                      style={styles.prCard}
                    >
                      <View style={styles.prCardHeader}>
                        <View style={styles.prCardInfo}>
                          <Text style={styles.prCardName}>{exName}</Text>
                          {exercise && (
                            <Text style={styles.prCardMuscle}>{exercise.muscle}</Text>
                          )}
                        </View>
                        <View style={styles.prCardWeight}>
                          <MaterialCommunityIcons name="trophy" size={20} color={COLORS.success} />
                          <Text style={styles.prCardWeightValue}>{prData.maxWeight}kg</Text>
                          <Feather
                            name={isExpanded ? "chevron-up" : "chevron-down"}
                            size={20}
                            color={COLORS.textSec}
                          />
                        </View>
                      </View>

                      {isExpanded && repPrs.length > 0 && (
                        <View style={styles.prCardExpanded}>
                          <Text style={styles.prCardExpandedTitle}>Bestleistungen nach Gewicht:</Text>
                          {repPrs.map(([weight, reps]) => (
                            <View key={weight} style={styles.prCardExpandedRow}>
                              <Text style={styles.prCardExpandedWeight}>{weight} kg</Text>
                              <View style={styles.prCardExpandedBar}>
                                <View
                                  style={[
                                    styles.prCardExpandedBarFill,
                                    { width: `${(reps / Math.max(...repPrs.map(r => r[1]))) * 100}%` }
                                  ]}
                                />
                              </View>
                              <Text style={styles.prCardExpandedReps}>{reps} Wdh</Text>
                            </View>
                          ))}
                        </View>
                      )}
                    </Card>
                  );
                })
            )}
          </>
        )}

        {/* Verlauf */}
        {selectedTab === 'history' && (
          <>
            <Card>
              <Text style={styles.sectionTitle}>Letzte Workouts</Text>
              <WorkoutHistory history={history} />
            </Card>

            {/* Monatliche Übersicht */}
            <Card>
              <Text style={styles.sectionTitle}>Dieser Monat</Text>
              <View style={styles.monthlyStats}>
                <View style={styles.monthlyStatItem}>
                  <Text style={styles.monthlyStatValue}>{stats.workoutsThisMonth}</Text>
                  <Text style={styles.monthlyStatLabel}>Workouts</Text>
                </View>
                <View style={styles.monthlyStatDivider} />
                <View style={styles.monthlyStatItem}>
                  <Text style={styles.monthlyStatValue}>
                    {Math.round(stats.totalVolume / 1000)}k
                  </Text>
                  <Text style={styles.monthlyStatLabel}>Volumen (kg)</Text>
                </View>
                <View style={styles.monthlyStatDivider} />
                <View style={styles.monthlyStatItem}>
                  <Text style={styles.monthlyStatValue}>
                    {Object.keys(prs).filter(k => prs[k].maxWeight > 0).length}
                  </Text>
                  <Text style={styles.monthlyStatLabel}>PRs</Text>
                </View>
              </View>
            </Card>
          </>
        )}

      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, padding: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  screenTitle: { color: COLORS.text, fontSize: 28, fontWeight: 'bold' },

  // Tabs
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 4,
    marginBottom: 20
  },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  tabActive: { backgroundColor: COLORS.primary },
  tabText: { color: COLORS.textSec, fontWeight: '600', fontSize: 13 },
  tabTextActive: { color: COLORS.bg },

  // Stats Grid
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  statCard: {
    width: (SCREEN_WIDTH - 52) / 2,
    alignItems: 'center',
    paddingVertical: 16,
  },
  statIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  statValue: { color: COLORS.text, fontSize: 28, fontWeight: 'bold' },
  statLabel: { color: COLORS.textSec, fontSize: 13, marginTop: 2 },
  statSubValue: { color: COLORS.textSec, fontSize: 11 },
  trendBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginTop: 6,
  },
  trendPositive: { backgroundColor: 'rgba(0,255,148,0.15)' },
  trendNegative: { backgroundColor: 'rgba(255,51,102,0.15)' },
  trendText: { fontSize: 11, fontWeight: '600', marginLeft: 4 },

  // Section
  sectionTitle: { color: COLORS.text, fontSize: 16, fontWeight: 'bold', marginBottom: 4 },
  sectionSubtitle: { color: COLORS.textSec, fontSize: 12, marginBottom: 16 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionLink: { color: COLORS.secondary, fontSize: 13, fontWeight: '500' },

  // Distribution
  distributionContainer: { paddingVertical: 8 },
  distributionRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  distributionLabel: { flexDirection: 'row', alignItems: 'center', width: 90 },
  distributionDot: { width: 10, height: 10, borderRadius: 5, marginRight: 8 },
  distributionMuscle: { color: COLORS.text, fontSize: 13 },
  distributionBarContainer: { flex: 1, marginHorizontal: 10 },
  distributionBar: { height: 12, borderRadius: 6 },
  distributionPercent: { color: COLORS.textSec, fontSize: 12, width: 35, textAlign: 'right' },

  // PR Timeline
  prContainer: { paddingVertical: 8 },
  prRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  prRank: { width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.surfaceLight, alignItems: 'center', justifyContent: 'center' },
  prRankText: { color: COLORS.textSec, fontSize: 14, fontWeight: '600' },
  prRankTextFirst: { fontSize: 18 },
  prInfo: { flex: 1, marginHorizontal: 12 },
  prName: { color: COLORS.text, fontSize: 13, fontWeight: '500', marginBottom: 4 },
  prBarContainer: { height: 6, backgroundColor: COLORS.surfaceLight, borderRadius: 3, overflow: 'hidden' },
  prBar: { height: '100%', borderRadius: 3 },
  prWeight: { color: COLORS.text, fontSize: 16, fontWeight: 'bold', width: 60, textAlign: 'right' },
  prWeightFirst: { color: COLORS.success },

  // History
  historyContainer: { paddingVertical: 8 },
  historyItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  historyDate: {
    width: 50,
    height: 50,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center'
  },
  historyDay: { color: COLORS.text, fontSize: 18, fontWeight: 'bold' },
  historyMonth: { color: COLORS.textSec, fontSize: 10, textTransform: 'uppercase' },
  historyInfo: { flex: 1, marginHorizontal: 12 },
  historyName: { color: COLORS.text, fontSize: 14, fontWeight: '600' },
  historyMeta: { color: COLORS.textSec, fontSize: 12, marginTop: 2 },
  historyStats: { alignItems: 'center' },
  historyVolume: { color: COLORS.primary, fontSize: 16, fontWeight: 'bold' },
  historyVolumeLabel: { color: COLORS.textSec, fontSize: 10 },

  // PR Cards
  prCard: { marginBottom: 8 },
  prCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  prCardInfo: { flex: 1 },
  prCardName: { color: COLORS.text, fontSize: 15, fontWeight: 'bold' },
  prCardMuscle: { color: COLORS.textSec, fontSize: 12, marginTop: 2 },
  prCardWeight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  prCardWeightValue: { color: COLORS.success, fontSize: 18, fontWeight: 'bold' },
  prCardExpanded: { marginTop: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: COLORS.surfaceLight },
  prCardExpandedTitle: { color: COLORS.textSec, fontSize: 12, marginBottom: 10 },
  prCardExpandedRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  prCardExpandedWeight: { color: COLORS.text, fontSize: 13, width: 60 },
  prCardExpandedBar: { flex: 1, height: 6, backgroundColor: COLORS.surfaceLight, borderRadius: 3, marginHorizontal: 10, overflow: 'hidden' },
  prCardExpandedBarFill: { height: '100%', backgroundColor: COLORS.primary, borderRadius: 3 },
  prCardExpandedReps: { color: COLORS.primary, fontSize: 13, fontWeight: '600', width: 60, textAlign: 'right' },

  // Monthly Stats
  monthlyStats: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 20 },
  monthlyStatItem: { alignItems: 'center' },
  monthlyStatValue: { color: COLORS.primary, fontSize: 28, fontWeight: 'bold' },
  monthlyStatLabel: { color: COLORS.textSec, fontSize: 12, marginTop: 4 },
  monthlyStatDivider: { width: 1, backgroundColor: COLORS.surfaceLight },

  // Empty State
  emptyContainer: { alignItems: 'center', paddingVertical: 60 },
  emptyTitle: { color: COLORS.text, fontSize: 18, fontWeight: 'bold', marginTop: 16 },
  emptySubtitle: { color: COLORS.textSec, marginTop: 8, textAlign: 'center' },
  emptyText: { color: COLORS.textSec, textAlign: 'center', paddingVertical: 20 },
});

export default StatsView;
