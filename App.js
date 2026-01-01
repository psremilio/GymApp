import React, { useState, useReducer, useEffect } from 'react';
import {
  StyleSheet,
  View,
  TouchableOpacity,
  Platform,
  StatusBar as RNStatusBar,
  Text,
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


export default function App() {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const [view, setView] = useState('home');

  // Tab Items mit Labels
  const tabs = [
    { key: 'home', icon: 'home', label: 'Home' },
    { key: 'planner', icon: 'calendar', label: 'Planer' },
    { key: 'nutrition', icon: 'food-apple-outline', label: 'Food', isMaterial: true },
    { key: 'stats', icon: 'bar-chart-2', label: 'Stats' },
  ];

  return (
    <SafeAreaProvider>
      <ExpoStatusBar style="light" backgroundColor={COLORS.bg} />
      {state.activeWorkout ? (
        <ActiveSession workout={state.activeWorkout} dispatch={dispatch} history={state.history} />
      ) : (
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.content}>
            {view === 'home' && <HomeView state={state} dispatch={dispatch} setView={setView} />}
            {view === 'nutrition' && <NutritionView state={state} dispatch={dispatch} />}
            {view === 'planner' && <PlannerView state={state} onStart={(t) => dispatch({ type: 'START_WORKOUT', payload: t })} />}
            {view === 'stats' && <StatsView prs={state.prs} history={state.history} muscleIntensity={state.muscleIntensity} />}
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
                  style={[styles.tabItem, isActive && styles.tabItemActive]}
                  activeOpacity={0.7}
                >
                  <View style={[styles.tabIconContainer, isActive && styles.tabIconContainerActive]}>
                    <IconComponent
                      name={tab.icon}
                      size={tab.isMaterial ? 26 : 22}
                      color={isActive ? COLORS.bg : COLORS.textSec}
                    />
                  </View>
                  <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
                    {tab.label}
                  </Text>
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
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    height: 80,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 10,
    paddingBottom: Platform.OS === 'ios' ? 20 : 10,
    paddingTop: 8,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    minWidth: 60,
  },
  tabItemActive: {},
  tabIconContainer: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  tabIconContainerActive: {
    backgroundColor: COLORS.primary,
  },
  tabLabel: {
    color: COLORS.textSec,
    fontSize: 11,
    fontWeight: '500',
  },
  tabLabelActive: {
    color: COLORS.primary,
    fontWeight: '600',
  },
});
