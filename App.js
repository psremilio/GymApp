import React, { useState, useReducer, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  View,
  TouchableOpacity,
  Platform,
  StatusBar as RNStatusBar,
  Text,
  ActivityIndicator,
} from 'react-native';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';


import { COLORS } from './src/logic/theme';
import { initialState, appReducer } from './src/logic/reducer';

import HomeView from './src/views/HomeView';
import NutritionView from './src/views/NutritionView';
import PlannerView from './src/views/PlannerView';
import StatsView from './src/views/StatsView';
import ActiveSession from './src/views/ActiveSession';
import SettingsView from './src/views/SettingsView';


import { Database } from './src/services/Database';
import Storage from './src/services/Storage';

export default function App() {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const [view, setView] = useState('home');
  const [dbReady, setDbReady] = useState(false);
  const [loading, setLoading] = useState(true);

  // Initiale Daten laden
  useEffect(() => {
    async function prepare() {
      try {
        await Database.init();

        // Lade gespeicherte Daten
        const savedData = await Storage.loadAllData();

        if (savedData) {
          // Dispatch action zum Laden der gespeicherten Daten
          dispatch({ type: 'LOAD_SAVED_DATA', payload: savedData });
        }

        setDbReady(true);
      } catch (e) {
        console.warn('Initialization error:', e);
        setDbReady(true); // Trotzdem fortfahren
      } finally {
        setLoading(false);
      }
    }
    prepare();
  }, []);

  // Speichere Daten wenn sich der State ändert
  useEffect(() => {
    if (!dbReady) return;

    // Debounce um nicht bei jeder kleinen Änderung zu speichern
    const saveTimeout = setTimeout(async () => {
      try {
        await Promise.all([
          Storage.saveUser(state.user),
          Storage.saveNutritionHistory(state.nutritionHistory),
          Storage.saveFoodLog(state.foodLog),
          Storage.saveWorkoutHistory(state.history),
          Storage.savePRs(state.prs),
          Storage.saveTrainingPlan(state.trainingPlan),
          Storage.saveMuscleIntensity(state.muscleIntensity),
        ]);
      } catch (e) {
        console.warn('Save error:', e);
      }
    }, 1000);

    return () => clearTimeout(saveTimeout);
  }, [dbReady, state.user, state.nutritionHistory, state.foodLog, state.history, state.prs, state.trainingPlan, state.muscleIntensity]);

  // Tab Items mit Labels
  const tabs = [
    { key: 'home', icon: 'home', label: 'Home' },
    { key: 'planner', icon: 'calendar', label: 'Planer' },
    { key: 'nutrition', icon: 'food-apple-outline', label: 'Food', isMaterial: true },
    { key: 'stats', icon: 'bar-chart-2', label: 'Stats' },
    { key: 'settings', icon: 'settings', label: 'Settings' },
  ];

  if (loading) {
    return (
      <SafeAreaProvider>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Lade Daten...</Text>
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <ExpoStatusBar style="light" backgroundColor={COLORS.bg} />
      {state.activeWorkout ? (
        <ActiveSession
          workout={state.activeWorkout}
          dispatch={dispatch}
          history={state.history}
          state={state}
        />
      ) : (
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.content}>
            {view === 'home' && <HomeView state={state} dispatch={dispatch} setView={setView} />}
            {view === 'nutrition' && <NutritionView state={state} dispatch={dispatch} />}
            {view === 'planner' && <PlannerView state={state} dispatch={dispatch} onStart={(t) => dispatch({ type: 'START_WORKOUT', payload: t })} />}
            {view === 'stats' && <StatsView prs={state.prs} history={state.history} muscleIntensity={state.muscleIntensity} />}
            {view === 'settings' && <SettingsView state={state} dispatch={dispatch} />}
          </View>

          {/* Modern Tab Bar */}
          <View style={styles.tabBar}>
            {tabs.map(tab => {
              const isActive = view === tab.key;
              const IconComponent = tab.isMaterial ? MaterialCommunityIcons : Feather;

              return (
                <TouchableOpacity
                  key={tab.key}
                  onPress={() => setView(tab.key)}
                  style={[styles.tabItem]}
                  activeOpacity={0.7}
                >
                  <View style={[
                    styles.tabIconContainer,
                    isActive && { backgroundColor: COLORS.surfaceLight }
                  ]}>
                    <IconComponent
                      name={tab.icon}
                      size={22}
                      color={isActive ? COLORS.primary : COLORS.textSec}
                    />
                  </View>
                  {isActive && <View style={styles.activeDot} />}
                </TouchableOpacity>
              );
            })}
          </View>
        </SafeAreaView>
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.bg,
    paddingTop: Platform.OS === 'android' ? RNStatusBar.currentHeight : 0
  },
  content: { flex: 1 },
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: COLORS.textSec,
    marginTop: 16,
    fontSize: 14,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    height: 70,
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 10,
    paddingBottom: Platform.OS === 'ios' ? 20 : 0,
    borderTopWidth: 0,
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -5 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 60,
    width: 56,
  },
  tabIconContainer: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.primary,
    marginTop: 4,
  }
});
