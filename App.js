import React, { useEffect, useReducer, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Platform,
  StatusBar as RNStatusBar,
} from 'react-native';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';


import { COLORS } from './src/logic/theme';
import { initialState, appReducer } from './src/logic/reducer';
import { loadWorkoutPresets, saveWorkoutPresets } from './src/logic/workoutPresetsStorage';
import { loadCustomExercises, saveCustomExercises } from './src/logic/customExercisesStorage';

import HomeView from './src/views/HomeView';
import NutritionView from './src/views/NutritionView';
import PlannerView from './src/views/PlannerView';
import StatsView from './src/views/StatsView';
import ActiveSession from './src/views/ActiveSession';
import WorkoutReportModal from './src/components/WorkoutReportModal';


export default function App() {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const [view, setView] = useState('home');
  const [presetsHydrated, setPresetsHydrated] = useState(false);
  const [customExercisesHydrated, setCustomExercisesHydrated] = useState(false);
  const tabs = [
    { id: 'home', label: 'Home', icon: <Feather name="home" size={20} color={view === 'home' ? COLORS.bg : COLORS.textSec} /> },
    { id: 'planner', label: 'Plan', icon: <Feather name="calendar" size={20} color={view === 'planner' ? COLORS.bg : COLORS.textSec} /> },
    { id: 'nutrition', label: 'Food', icon: <MaterialCommunityIcons name="food-apple-outline" size={22} color={view === 'nutrition' ? COLORS.bg : COLORS.textSec} /> },
    { id: 'stats', label: 'Stats', icon: <Feather name="bar-chart-2" size={20} color={view === 'stats' ? COLORS.bg : COLORS.textSec} /> },
  ];

  useEffect(() => {
    let mounted = true;

    loadWorkoutPresets()
      .then((presets) => {
        if (!mounted) return;
        dispatch({ type: 'HYDRATE_WORKOUT_PRESETS', payload: presets });
      })
      .finally(() => {
        if (mounted) setPresetsHydrated(true);
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;

    loadCustomExercises()
      .then((items) => {
        if (!mounted) return;
        dispatch({ type: 'HYDRATE_CUSTOM_EXERCISES', payload: items });
      })
      .finally(() => {
        if (mounted) setCustomExercisesHydrated(true);
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!presetsHydrated) return;
    saveWorkoutPresets(state.workoutPresets);
  }, [presetsHydrated, state.workoutPresets]);

  useEffect(() => {
    if (!customExercisesHydrated) return;
    saveCustomExercises(state.customExercises);
  }, [customExercisesHydrated, state.customExercises]);

  return (
    <SafeAreaProvider>
      <ExpoStatusBar style="light" backgroundColor={COLORS.bg} />
      {state.activeWorkout ? (
        <ActiveSession workout={state.activeWorkout} dispatch={dispatch} history={state.history} customExercises={state.customExercises} />
      ) : (
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.content}>
            {view === 'home' && <HomeView state={state} dispatch={dispatch} setView={setView} />}
            {view === 'nutrition' && <NutritionView state={state} dispatch={dispatch} />}
            {view === 'planner' && <PlannerView state={state} dispatch={dispatch} onStart={(t) => dispatch({ type: 'START_WORKOUT', payload: t })} />}
            {view === 'stats' && <StatsView prs={state.prs} />}
          </View>
          <View style={styles.tabBar}>
            {tabs.map((tab) => {
              const active = view === tab.id;
              return (
                <TouchableOpacity key={tab.id} onPress={() => setView(tab.id)} style={[styles.tabItem, active && styles.tabItemActive]} activeOpacity={0.85}>
                  {tab.icon}
                  <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{tab.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <WorkoutReportModal
            visible={state.workoutReportVisible}
            report={state.lastWorkoutReport}
            onClose={() => dispatch({ type: 'CLOSE_WORKOUT_REPORT' })}
          />
        </SafeAreaView>
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.bg, paddingTop: Platform.OS === 'android' ? RNStatusBar.currentHeight : 0 },
  content: { flex: 1 },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    minHeight: 78,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 12,
  },
  tabItem: {
    minWidth: 68,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabItemActive: {
    backgroundColor: COLORS.primary,
  },
  tabLabel: {
    marginTop: 4,
    color: COLORS.textSec,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  tabLabelActive: {
    color: COLORS.bg,
  },
});
