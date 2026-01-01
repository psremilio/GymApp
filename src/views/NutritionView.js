import React, { useState, useEffect, useMemo } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  Modal,
  Alert,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  Dimensions,
  FlatList,
} from 'react-native';
import { Camera } from 'expo-camera';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS } from '../logic/theme';
import { BARCODE_DB, MICRO_RDA } from '../logic/database';
import {
  calculateWeeklySummary,
  calculateMonthlySummary,
  calculateYearlySummary,
  calculateDailySummary,
  analyzeDeficiencies,
} from '../logic/reducer';
import Card from '../components/Card';
import Button from '../components/Button';
import {
  WeeklySummaryChart,
  MacrosPieChart,
  MicronutrientChart,
  ProgressRing,
  TrendLineChart,
  YearlyHeatmap,
} from '../components/WeeklySummaryChart';
import { EnhancedAddFoodModal, FoodDetailModal } from '../components/FoodModals';
import { MuscleHeatmap, MicronutrientDetailGraph, MacroDetailGraph } from '../components/AdvancedCharts';


const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Zeitraum Tabs
const TIME_PERIODS = [
  { key: 'day', label: 'Tag' },
  { key: 'week', label: 'Woche' },
  { key: 'month', label: 'Monat' },
  { key: 'year', label: 'Jahr' },
];

// Manuelles Hinzufügen Modal
const AddFoodModal = ({ visible, onClose, onSave, foodDB }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [customMode, setCustomMode] = useState(false);
  const [name, setName] = useState('');
  const [kcal, setKcal] = useState('');
  const [p, setP] = useState('');
  const [c, setC] = useState('');
  const [f, setF] = useState('');
  const [portion, setPortion] = useState('1');

  // Mikronährstoffe
  const [showMicros, setShowMicros] = useState(false);
  const [micros, setMicros] = useState({});

  const filteredFoods = useMemo(() => {
    if (!searchQuery) return foodDB.slice(0, 10);
    return foodDB.filter(food =>
      food.name.toLowerCase().includes(searchQuery.toLowerCase())
    ).slice(0, 15);
  }, [searchQuery, foodDB]);

  const handleSaveCustom = () => {
    if (!name || !kcal || !p || !c || !f) {
      Alert.alert('Fehler', 'Bitte alle Pflichtfelder ausfüllen.');
      return;
    }
    const portionMultiplier = parseFloat(portion) || 1;
    onSave({
      name,
      kcal: parseFloat(kcal) * portionMultiplier,
      p: parseFloat(p) * portionMultiplier,
      c: parseFloat(c) * portionMultiplier,
      f: parseFloat(f) * portionMultiplier,
      micros: Object.keys(micros).reduce((acc, key) => {
        acc[key] = (parseFloat(micros[key]) || 0) * portionMultiplier;
        return acc;
      }, {}),
    });
    resetForm();
  };

  const handleSelectFood = (food) => {
    const portionMultiplier = parseFloat(portion) || 1;
    onSave({
      ...food,
      kcal: food.kcal * portionMultiplier,
      p: food.p * portionMultiplier,
      c: food.c * portionMultiplier,
      f: food.f * portionMultiplier,
      micros: Object.keys(food.micros || {}).reduce((acc, key) => {
        acc[key] = (food.micros[key] || 0) * portionMultiplier;
        return acc;
      }, {}),
    });
    resetForm();
  };

  const resetForm = () => {
    setName(''); setKcal(''); setP(''); setC(''); setF('');
    setSearchQuery(''); setCustomMode(false); setPortion('1');
    setMicros({}); setShowMicros(false);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.modalContainer}>
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {customMode ? 'Neues Lebensmittel' : 'Lebensmittel hinzufügen'}
            </Text>
            <TouchableOpacity onPress={() => { resetForm(); onClose(); }}>
              <Feather name="x" size={24} color={COLORS.textSec} />
            </TouchableOpacity>
          </View>

          {/* Toggle */}
          <View style={styles.toggleRow}>
            <TouchableOpacity
              style={[styles.toggleBtn, !customMode && styles.toggleBtnActive]}
              onPress={() => setCustomMode(false)}
            >
              <Text style={[styles.toggleText, !customMode && styles.toggleTextActive]}>Suchen</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.toggleBtn, customMode && styles.toggleBtnActive]}
              onPress={() => setCustomMode(true)}
            >
              <Text style={[styles.toggleText, customMode && styles.toggleTextActive]}>Manuell</Text>
            </TouchableOpacity>
          </View>

          {/* Portionsgröße */}
          <View style={styles.portionRow}>
            <Text style={styles.portionLabel}>Portionen:</Text>
            <View style={styles.portionBtns}>
              {['0.5', '1', '1.5', '2'].map(p => (
                <TouchableOpacity
                  key={p}
                  style={[styles.portionBtn, portion === p && styles.portionBtnActive]}
                  onPress={() => setPortion(p)}
                >
                  <Text style={[styles.portionBtnText, portion === p && styles.portionBtnTextActive]}>{p}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {customMode ? (
            // Custom Mode
            <ScrollView style={styles.formScroll}>
              <TextInput
                style={styles.input}
                placeholder="Name (z.B. Apfel)"
                placeholderTextColor="#777"
                value={name}
                onChangeText={setName}
              />
              <TextInput
                style={styles.input}
                placeholder="Kalorien"
                placeholderTextColor="#777"
                keyboardType="numeric"
                value={kcal}
                onChangeText={setKcal}
              />
              <View style={styles.macroInputRow}>
                <TextInput style={styles.inputMacro} placeholder="Protein (g)" placeholderTextColor="#777" keyboardType="numeric" value={p} onChangeText={setP} />
                <TextInput style={styles.inputMacro} placeholder="Carbs (g)" placeholderTextColor="#777" keyboardType="numeric" value={c} onChangeText={setC} />
                <TextInput style={styles.inputMacro} placeholder="Fett (g)" placeholderTextColor="#777" keyboardType="numeric" value={f} onChangeText={setF} />
              </View>

              {/* Mikronährstoffe */}
              <TouchableOpacity
                style={styles.microsToggle}
                onPress={() => setShowMicros(!showMicros)}
              >
                <Text style={styles.microsToggleText}>Mikronährstoffe hinzufügen</Text>
                <Feather name={showMicros ? "chevron-up" : "chevron-down"} size={20} color={COLORS.textSec} />
              </TouchableOpacity>

              {showMicros && (
                <View style={styles.microsGrid}>
                  {Object.keys(MICRO_RDA).map(key => (
                    <TextInput
                      key={key}
                      style={styles.inputMicro}
                      placeholder={`${MICRO_RDA[key].name} (${MICRO_RDA[key].unit})`}
                      placeholderTextColor="#777"
                      keyboardType="numeric"
                      value={micros[key] || ''}
                      onChangeText={(val) => setMicros({ ...micros, [key]: val })}
                    />
                  ))}
                </View>
              )}

              <Button label="Speichern & Hinzufügen" onPress={handleSaveCustom} style={{ marginTop: 16, marginBottom: 10 }} />
            </ScrollView>
          ) : (
            // Search Mode
            <>
              <View style={styles.searchContainer}>
                <Feather name="search" size={20} color={COLORS.textSec} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Lebensmittel suchen..."
                  placeholderTextColor={COLORS.textSec}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchQuery('')}>
                    <Feather name="x" size={18} color={COLORS.textSec} />
                  </TouchableOpacity>
                )}
              </View>

              <FlatList
                data={filteredFoods}
                keyExtractor={(item) => item.id}
                style={styles.foodList}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.foodListItem}
                    onPress={() => handleSelectFood(item)}
                  >
                    <View style={styles.foodListInfo}>
                      <Text style={styles.foodListName}>{item.name}</Text>
                      <Text style={styles.foodListMacros}>
                        P: {item.p}g • C: {item.c}g • F: {item.f}g
                      </Text>
                    </View>
                    <View style={styles.foodListKcal}>
                      <Text style={styles.foodListKcalValue}>{Math.round(item.kcal * parseFloat(portion || 1))}</Text>
                      <Text style={styles.foodListKcalUnit}>kcal</Text>
                    </View>
                  </TouchableOpacity>
                )}
              />
            </>
          )}

          <Button label="Abbrechen" variant="secondary" onPress={() => { resetForm(); onClose(); }} style={{ marginTop: 10 }} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

// Mangelanalyse Modal
const DeficiencyModal = ({ visible, onClose, deficiencyData }) => {
  if (!deficiencyData) return null;

  const { deficiencies, averages, totalDays } = deficiencyData;

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Nährstoffanalyse</Text>
            <TouchableOpacity onPress={onClose}>
              <Feather name="x" size={24} color={COLORS.textSec} />
            </TouchableOpacity>
          </View>

          <Text style={styles.analysisSubtitle}>
            Basierend auf den letzten {totalDays} Tagen
          </Text>

          <ScrollView style={styles.deficiencyList}>
            {deficiencies.length === 0 ? (
              <View style={styles.noDeficiency}>
                <MaterialCommunityIcons name="check-circle" size={48} color={COLORS.success} />
                <Text style={styles.noDeficiencyText}>Keine Mängel erkannt! 🎉</Text>
                <Text style={styles.noDeficiencySubtext}>
                  Du nimmst alle Nährstoffe ausreichend zu dir.
                </Text>
              </View>
            ) : (
              deficiencies.map((def, i) => (
                <View
                  key={i}
                  style={[
                    styles.deficiencyItem,
                    def.severity === 'kritisch' && styles.deficiencyItemCritical
                  ]}
                >
                  <View style={styles.deficiencyHeader}>
                    <View style={styles.deficiencyLeft}>
                      <MaterialCommunityIcons
                        name={def.severity === 'kritisch' ? 'alert-circle' : 'alert'}
                        size={20}
                        color={def.severity === 'kritisch' ? COLORS.danger : COLORS.warning}
                      />
                      <Text style={styles.deficiencyName}>{def.name}</Text>
                    </View>
                    <Text style={[
                      styles.deficiencyPercent,
                      { color: def.severity === 'kritisch' ? COLORS.danger : COLORS.warning }
                    ]}>
                      {def.percentage}%
                    </Text>
                  </View>

                  <View style={styles.deficiencyBar}>
                    <View
                      style={[
                        styles.deficiencyBarFill,
                        {
                          width: `${def.percentage}%`,
                          backgroundColor: def.severity === 'kritisch' ? COLORS.danger : COLORS.warning
                        }
                      ]}
                    />
                  </View>

                  <Text style={styles.deficiencyValues}>
                    Ø {def.average}{def.unit} / Ziel: {def.goal}{def.unit}
                  </Text>

                  <View style={styles.deficiencySuggestion}>
                    <Feather name="info" size={14} color={COLORS.secondary} />
                    <Text style={styles.deficiencySuggestionText}>{def.suggestion}</Text>
                  </View>
                </View>
              ))
            )}
          </ScrollView>

          <Button label="Schließen" variant="secondary" onPress={onClose} style={{ marginTop: 16 }} />
        </View>
      </View>
    </Modal>
  );
};

// Hauptkomponente
const NutritionView = ({ state, dispatch }) => {
  const [scannerOpen, setScannerOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [deficiencyModalOpen, setDeficiencyModalOpen] = useState(false);
  const [hasPermission, setHasPermission] = useState(null);
  const [timePeriod, setTimePeriod] = useState('day');
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  useEffect(() => {
    (async () => {
      if (Platform.OS !== 'web') {
        const { status } = await Camera.requestCameraPermissionsAsync();
        setHasPermission(status === 'granted');
      } else {
        setHasPermission(true);
      }
    })();
  }, []);

  // Berechnungen
  const todaySummary = useMemo(() =>
    calculateDailySummary(state.foodLog), [state.foodLog]);

  const weeklyData = useMemo(() =>
    calculateWeeklySummary(state.nutritionHistory), [state.nutritionHistory]);

  const monthlyData = useMemo(() =>
    calculateMonthlySummary(state.nutritionHistory, selectedYear, selectedMonth),
    [state.nutritionHistory, selectedYear, selectedMonth]);

  const yearlyData = useMemo(() =>
    calculateYearlySummary(state.nutritionHistory, selectedYear),
    [state.nutritionHistory, selectedYear]);

  const deficiencyData = useMemo(() =>
    analyzeDeficiencies(state.nutritionHistory, state.user.goals, 7),
    [state.nutritionHistory, state.user.goals]);

  const hasDeficiencies = deficiencyData.deficiencies && deficiencyData.deficiencies.length > 0;

  const handleBarCodeScanned = ({ type, data }) => {
    const product = BARCODE_DB[data];
    if (product) {
      dispatch({ type: 'ADD_FOOD', payload: product });
      setScannerOpen(false);
      Alert.alert('Erfolg', `${product.name} hinzugefügt!`);
    } else {
      Alert.alert('Nicht gefunden', 'Produkt nicht in der Datenbank. Füge es manuell hinzu.');
      setScannerOpen(false);
      setModalOpen(true);
    }
  };

  const handleSaveFood = (food) => {
    dispatch({ type: 'ADD_CUSTOM_FOOD', payload: food });
    setModalOpen(false);
    Alert.alert('Erfolg', `${food.name} wurde hinzugefügt!`);
  };

  const handleRemoveFood = (index) => {
    Alert.alert(
      'Eintrag löschen',
      'Möchtest du diesen Eintrag wirklich löschen?',
      [
        { text: 'Abbrechen', style: 'cancel' },
        {
          text: 'Löschen',
          style: 'destructive',
          onPress: () => dispatch({ type: 'REMOVE_FOOD', payload: { index } })
        }
      ]
    );
  };

  // Progress-Berechnung
  const kcalProgress = todaySummary.kcal / state.user.goals.kcal;
  const pProgress = todaySummary.p / state.user.goals.p;
  const cProgress = todaySummary.c / state.user.goals.c;
  const fProgress = todaySummary.f / state.user.goals.f;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.screenTitle}>Ernährung</Text>
        {hasDeficiencies && (
          <TouchableOpacity
            style={styles.warningBadge}
            onPress={() => setDeficiencyModalOpen(true)}
          >
            <MaterialCommunityIcons name="alert" size={18} color={COLORS.warning} />
            <Text style={styles.warningBadgeText}>{deficiencyData.deficiencies.length}</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Zeitraum Tabs */}
      <View style={styles.tabContainer}>
        {TIME_PERIODS.map(period => (
          <TouchableOpacity
            key={period.key}
            style={[styles.tab, timePeriod === period.key && styles.tabActive]}
            onPress={() => setTimePeriod(period.key)}
          >
            <Text style={[styles.tabText, timePeriod === period.key && styles.tabTextActive]}>
              {period.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>

        {/* Tagesansicht */}
        {timePeriod === 'day' && (
          <>
            {/* Kalorien-Ring & Makros */}
            <Card>
              <View style={styles.dailySummaryRow}>
                <View style={styles.calorieSection}>
                  <ProgressRing
                    value={todaySummary.kcal}
                    maxValue={state.user.goals.kcal}
                    size={100}
                    color={kcalProgress >= 0.9 ? COLORS.success : COLORS.primary}
                  />
                  <Text style={styles.calorieText}>
                    {todaySummary.kcal} / {state.user.goals.kcal}
                  </Text>
                  <Text style={styles.calorieLabel}>kcal</Text>
                </View>

                <View style={styles.macroSection}>
                  <View style={styles.macroProgressItem}>
                    <Text style={styles.macroProgressLabel}>Protein</Text>
                    <View style={styles.macroProgressBar}>
                      <View style={[styles.macroProgressFill, { width: `${Math.min(pProgress * 100, 100)}%`, backgroundColor: COLORS.chart.p }]} />
                    </View>
                    <Text style={styles.macroProgressValue}>{Math.round(todaySummary.p)}g / {state.user.goals.p}g</Text>
                  </View>
                  <View style={styles.macroProgressItem}>
                    <Text style={styles.macroProgressLabel}>Carbs</Text>
                    <View style={styles.macroProgressBar}>
                      <View style={[styles.macroProgressFill, { width: `${Math.min(cProgress * 100, 100)}%`, backgroundColor: COLORS.chart.c }]} />
                    </View>
                    <Text style={styles.macroProgressValue}>{Math.round(todaySummary.c)}g / {state.user.goals.c}g</Text>
                  </View>
                  <View style={styles.macroProgressItem}>
                    <Text style={styles.macroProgressLabel}>Fett</Text>
                    <View style={styles.macroProgressBar}>
                      <View style={[styles.macroProgressFill, { width: `${Math.min(fProgress * 100, 100)}%`, backgroundColor: COLORS.chart.f }]} />
                    </View>
                    <Text style={styles.macroProgressValue}>{Math.round(todaySummary.f)}g / {state.user.goals.f}g</Text>
                  </View>
                </View>
              </View>
            </Card>

            {/* Makro-Verteilung */}
            <Card>
              <Text style={styles.sectionTitle}>Makro-Verteilung</Text>
              <View style={styles.pieRow}>
                <MacrosPieChart
                  protein={todaySummary.p}
                  carbs={todaySummary.c}
                  fat={todaySummary.f}
                  size={110}
                />
                <View style={styles.pieLegend}>
                  <View style={styles.pieLegendItem}>
                    <View style={[styles.pieLegendDot, { backgroundColor: COLORS.chart.p }]} />
                    <Text style={styles.pieLegendText}>Protein: {Math.round(todaySummary.p)}g</Text>
                  </View>
                  <View style={styles.pieLegendItem}>
                    <View style={[styles.pieLegendDot, { backgroundColor: COLORS.chart.c }]} />
                    <Text style={styles.pieLegendText}>Carbs: {Math.round(todaySummary.c)}g</Text>
                  </View>
                  <View style={styles.pieLegendItem}>
                    <View style={[styles.pieLegendDot, { backgroundColor: COLORS.chart.f }]} />
                    <Text style={styles.pieLegendText}>Fett: {Math.round(todaySummary.f)}g</Text>
                  </View>
                </View>
              </View>
            </Card>

            {/* Mikronährstoffe */}
            <Card>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Mikronährstoffe</Text>
                <TouchableOpacity onPress={() => setDeficiencyModalOpen(true)}>
                  <Text style={styles.sectionLink}>Analyse</Text>
                </TouchableOpacity>
              </View>
              <MicronutrientChart
                micros={todaySummary.micros}
                goals={state.user.goals}
                showAll={false}
              />
            </Card>

            {/* Quick Add Buttons */}
            <Card style={styles.quickAddCard}>
              <Button label="Scannen" onPress={() => setScannerOpen(true)} icon="camera" style={{ flex: 1, marginRight: 8 }} />
              <Button label="Hinzufügen" onPress={() => setModalOpen(true)} icon="plus" style={{ flex: 1 }} variant="secondary" />
            </Card>

            {/* Heutige Einträge */}
            <Text style={styles.sectionTitle}>Heutige Einträge</Text>
            {state.foodLog.length === 0 ? (
              <Text style={styles.emptyText}>Noch keine Einträge heute.</Text>
            ) : (
              state.foodLog.slice().reverse().map((item, i) => (
                <TouchableOpacity
                  key={i}
                  style={styles.foodItem}
                  onLongPress={() => handleRemoveFood(state.foodLog.length - 1 - i)}
                >
                  <View style={styles.foodItemLeft}>
                    <Text style={styles.foodName}>{item.name}</Text>
                    <Text style={styles.foodMacros}>
                      P: {item.p}g • C: {item.c}g • F: {item.f}g
                    </Text>
                  </View>
                  <Text style={styles.foodKcal}>{item.kcal} kcal</Text>
                </TouchableOpacity>
              ))
            )}
          </>
        )}

        {/* Wochenansicht */}
        {timePeriod === 'week' && (
          <>
            <WeeklySummaryChart data={weeklyData} goals={state.user.goals} />

            <Card>
              <Text style={styles.sectionTitle}>Mikronährstoffe (Ø/Tag)</Text>
              <MicronutrientChart
                micros={weeklyData.reduce((acc, day) => {
                  Object.keys(day.micros || {}).forEach(key => {
                    acc[key] = (acc[key] || 0) + (day.micros[key] || 0) / 7;
                  });
                  return acc;
                }, {})}
                goals={state.user.goals}
                showAll={true}
              />
              <View style={{ marginTop: 20, paddingTop: 20, borderTopWidth: 1, borderTopColor: COLORS.surfaceLight }}>
                <Text style={[styles.sectionTitle, { fontSize: 14 }]}>Verlauf & Details</Text>
                <MicronutrientDetailGraph
                  history={state.nutritionHistory}
                  timeRange={timePeriod}
                  goals={state.user.goals}
                />
              </View>
            </Card>
            <Card>
              <MacroDetailGraph history={state.nutritionHistory} timeRange={timePeriod} goals={state.user.goals} />
            </Card>

            {/* Trend-Chart */}
            <Card>
              <Text style={styles.sectionTitle}>Kalorien-Trend</Text>
              <TrendLineChart data={weeklyData} dataKey="kcal" color={COLORS.primary} />
            </Card>
          </>
        )}

        {/* Monatsansicht */}
        {timePeriod === 'month' && (
          <>
            {/* Monat Selector */}
            <View style={styles.monthSelector}>
              <TouchableOpacity
                onPress={() => {
                  if (selectedMonth === 0) {
                    setSelectedMonth(11);
                    setSelectedYear(selectedYear - 1);
                  } else {
                    setSelectedMonth(selectedMonth - 1);
                  }
                }}
              >
                <Feather name="chevron-left" size={24} color={COLORS.text} />
              </TouchableOpacity>
              <Text style={styles.monthText}>
                {['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'][selectedMonth]} {selectedYear}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  if (selectedMonth === 11) {
                    setSelectedMonth(0);
                    setSelectedYear(selectedYear + 1);
                  } else {
                    setSelectedMonth(selectedMonth + 1);
                  }
                }}
              >
                <Feather name="chevron-right" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <Card>
              <Text style={styles.sectionTitle}>Wöchentliche Durchschnitte</Text>
              {monthlyData.length === 0 ? (
                <Text style={styles.emptyText}>Keine Daten für diesen Monat.</Text>
              ) : (
                monthlyData.map((week, i) => (
                  <View key={i} style={styles.weekSummary}>
                    <Text style={styles.weekLabel}>Woche {week.week}</Text>
                    <View style={styles.weekStats}>
                      <Text style={styles.weekStat}>Ø {week.avgKcal} kcal</Text>
                      <Text style={styles.weekStat}>P: {week.avgP}g</Text>
                      <Text style={styles.weekStat}>C: {week.avgC}g</Text>
                      <Text style={styles.weekStat}>F: {week.avgF}g</Text>
                    </View>
                  </View>
                ))
              )}
            </Card>

            {monthlyData.length > 0 && (
              <>
                <Card>
                  <Text style={styles.sectionTitle}>Monatstrend</Text>
                  <TrendLineChart data={monthlyData} dataKey="avgKcal" color={COLORS.secondary} />
                </Card>

                <Card>
                  <MacroDetailGraph history={state.nutritionHistory} timeRange={timePeriod} goals={state.user.goals} />
                </Card>

                <Card>
                  <Text style={styles.sectionTitle}>Mikronährstoff-Verlauf</Text>
                  <MicronutrientDetailGraph history={state.nutritionHistory} timeRange={timePeriod} goals={state.user.goals} />
                </Card>
              </>
            )}
          </>
        )}

        {/* Jahresansicht */}
        {timePeriod === 'year' && (
          <>
            {/* Jahr Selector */}
            <View style={styles.monthSelector}>
              <TouchableOpacity onPress={() => setSelectedYear(selectedYear - 1)}>
                <Feather name="chevron-left" size={24} color={COLORS.text} />
              </TouchableOpacity>
              <Text style={styles.monthText}>{selectedYear}</Text>
              <TouchableOpacity onPress={() => setSelectedYear(selectedYear + 1)}>
                <Feather name="chevron-right" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <Card>
              <YearlyHeatmap data={yearlyData} dataKey="kcal" year={selectedYear} />
            </Card>

            <Card>
              <Text style={styles.sectionTitle}>Monatliche Durchschnitte</Text>
              <TrendLineChart data={yearlyData} dataKey="avgKcal" color={COLORS.primary} height={180} />
            </Card>

            <Card>
              <Text style={styles.sectionTitle}>Mikronährstoff-Verlauf</Text>
              <MicronutrientDetailGraph
                history={state.nutritionHistory}
                timeRange={timePeriod}
                goals={state.user.goals}
              />
            </Card>

            <Card>
              <MacroDetailGraph history={state.nutritionHistory} timeRange={timePeriod} goals={state.user.goals} />
            </Card>

            <Card>
              <Text style={styles.sectionTitle}>Jahresstatistik</Text>
              <View style={styles.yearStats}>
                <View style={styles.yearStatItem}>
                  <Text style={styles.yearStatValue}>
                    {Math.round(yearlyData.reduce((acc, m) => acc + m.avgKcal, 0) / 12)}
                  </Text>
                  <Text style={styles.yearStatLabel}>Ø kcal/Tag</Text>
                </View>
                <View style={styles.yearStatItem}>
                  <Text style={styles.yearStatValue}>
                    {yearlyData.reduce((acc, m) => acc + m.totalDays, 0)}
                  </Text>
                  <Text style={styles.yearStatLabel}>Tage geloggt</Text>
                </View>
                <View style={styles.yearStatItem}>
                  <Text style={styles.yearStatValue}>
                    {Math.round(yearlyData.reduce((acc, m) => acc + m.avgP, 0) / 12)}g
                  </Text>
                  <Text style={styles.yearStatLabel}>Ø Protein/Tag</Text>
                </View>
              </View>
            </Card>
          </>
        )}

      </ScrollView>

      {/* Modals */}
      <EnhancedAddFoodModal
        visible={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveFood}
        foodDB={state.foodDB}
      />

      <DeficiencyModal
        visible={deficiencyModalOpen}
        onClose={() => setDeficiencyModalOpen(false)}
        deficiencyData={deficiencyData}
      />

      <Modal visible={scannerOpen} animationType="slide">
        <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
          {hasPermission === null && <Text style={styles.emptyText}>Kamerazugriff wird angefordert...</Text>}
          {hasPermission === false && <Text style={styles.emptyText}>Kein Zugriff auf Kamera.</Text>}
          {hasPermission && (
            Platform.OS === 'web' ? (
              <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <Text style={styles.emptyText}>Scanner nicht im Web verfügbar</Text>
              </View>
            ) : (
              <Camera
                onBarCodeScanned={handleBarCodeScanned}
                style={StyleSheet.absoluteFillObject}
              />
            )
          )}
          <Button
            label="Abbrechen"
            variant="secondary"
            onPress={() => setScannerOpen(false)}
            style={{ position: 'absolute', bottom: 40, left: 20, right: 20 }}
          />
        </View>
      </Modal>
    </View>
  );
};

const baseInput = {
  backgroundColor: COLORS.surfaceLight,
  color: COLORS.text,
  height: 50,
  borderRadius: 12,
  paddingHorizontal: 15,
  marginBottom: 12,
  borderWidth: 1,
  borderColor: COLORS.bg
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, padding: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  screenTitle: { color: COLORS.text, fontSize: 28, fontWeight: 'bold' },
  warningBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,184,0,0.15)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20
  },
  warningBadgeText: { color: COLORS.warning, fontWeight: 'bold', marginLeft: 4 },

  // Tabs
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 4,
    marginBottom: 20
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10
  },
  tabActive: { backgroundColor: COLORS.primary },
  tabText: { color: COLORS.textSec, fontWeight: '600', fontSize: 14 },
  tabTextActive: { color: COLORS.bg },

  // Daily Summary
  dailySummaryRow: { flexDirection: 'row', alignItems: 'center' },
  calorieSection: { alignItems: 'center', marginRight: 24 },
  calorieText: { color: COLORS.text, fontSize: 16, fontWeight: 'bold', marginTop: 8 },
  calorieLabel: { color: COLORS.textSec, fontSize: 12 },
  macroSection: { flex: 1 },
  macroProgressItem: { marginBottom: 12 },
  macroProgressLabel: { color: COLORS.textSec, fontSize: 12, marginBottom: 4 },
  macroProgressBar: { height: 8, backgroundColor: COLORS.surfaceLight, borderRadius: 4, overflow: 'hidden' },
  macroProgressFill: { height: '100%', borderRadius: 4 },
  macroProgressValue: { color: COLORS.text, fontSize: 11, marginTop: 2 },

  // Pie Chart
  pieRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' },
  pieLegend: { marginLeft: 20 },
  pieLegendItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  pieLegendDot: { width: 10, height: 10, borderRadius: 5, marginRight: 8 },
  pieLegendText: { color: COLORS.text, fontSize: 13 },

  // Section
  sectionTitle: { color: COLORS.text, fontSize: 16, fontWeight: 'bold', marginBottom: 12, marginTop: 10 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionLink: { color: COLORS.secondary, fontSize: 13, fontWeight: '600' },

  // Quick Add
  quickAddCard: { flexDirection: 'row', justifyContent: 'space-between' },

  // Food Items
  foodItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceLight
  },
  foodItemLeft: { flex: 1 },
  foodName: { color: COLORS.text, fontSize: 15, fontWeight: '500' },
  foodMacros: { color: COLORS.textSec, fontSize: 12, marginTop: 2 },
  foodKcal: { color: COLORS.success, fontWeight: 'bold', fontSize: 15 },
  emptyText: { color: COLORS.textSec, textAlign: 'center', marginTop: 20, marginBottom: 20 },

  // Month Selector
  monthSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 16
  },
  monthText: { color: COLORS.text, fontSize: 18, fontWeight: 'bold' },

  // Week Summary
  weekSummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceLight,
  },
  weekLabel: { color: COLORS.text, fontWeight: '600' },
  weekStats: { flexDirection: 'row', gap: 12 },
  weekStat: { color: COLORS.textSec, fontSize: 12 },

  // Year Stats
  yearStats: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 16 },
  yearStatItem: { alignItems: 'center' },
  yearStatValue: { color: COLORS.primary, fontSize: 24, fontWeight: 'bold' },
  yearStatLabel: { color: COLORS.textSec, fontSize: 12, marginTop: 4 },

  // Modal
  modalContainer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'flex-end' },
  modalContent: {
    backgroundColor: COLORS.surface,
    padding: 24,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { color: COLORS.text, fontSize: 20, fontWeight: 'bold' },

  // Toggle
  toggleRow: { flexDirection: 'row', backgroundColor: COLORS.surfaceLight, borderRadius: 10, padding: 4, marginBottom: 16 },
  toggleBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8 },
  toggleBtnActive: { backgroundColor: COLORS.primary },
  toggleText: { color: COLORS.textSec, fontWeight: '600' },
  toggleTextActive: { color: COLORS.bg },

  // Portion
  portionRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  portionLabel: { color: COLORS.textSec, marginRight: 12 },
  portionBtns: { flexDirection: 'row', gap: 8 },
  portionBtn: { backgroundColor: COLORS.surfaceLight, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 },
  portionBtnActive: { backgroundColor: COLORS.primary },
  portionBtnText: { color: COLORS.textSec, fontWeight: '600' },
  portionBtnTextActive: { color: COLORS.bg },

  // Search
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 50,
    marginBottom: 12,
  },
  searchInput: { flex: 1, color: COLORS.text, marginLeft: 10, fontSize: 15 },

  // Food List
  foodList: { maxHeight: 300 },
  foodListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceLight,
  },
  foodListInfo: { flex: 1 },
  foodListName: { color: COLORS.text, fontSize: 15, fontWeight: '500' },
  foodListMacros: { color: COLORS.textSec, fontSize: 12, marginTop: 2 },
  foodListKcal: { alignItems: 'flex-end' },
  foodListKcalValue: { color: COLORS.primary, fontSize: 18, fontWeight: 'bold' },
  foodListKcalUnit: { color: COLORS.textSec, fontSize: 11 },

  // Form
  formScroll: { maxHeight: 400 },
  input: baseInput,
  macroInputRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  inputMacro: { flex: 1, ...baseInput },
  microsToggle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    marginBottom: 8,
  },
  microsToggleText: { color: COLORS.secondary, fontWeight: '500' },
  microsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  inputMicro: { ...baseInput, width: '48%' },

  // Deficiency
  analysisSubtitle: { color: COLORS.textSec, marginBottom: 16, textAlign: 'center' },
  deficiencyList: { maxHeight: 400 },
  noDeficiency: { alignItems: 'center', paddingVertical: 40 },
  noDeficiencyText: { color: COLORS.text, fontSize: 18, fontWeight: 'bold', marginTop: 16 },
  noDeficiencySubtext: { color: COLORS.textSec, marginTop: 8, textAlign: 'center' },
  deficiencyItem: {
    backgroundColor: COLORS.surfaceLight,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.warning,
  },
  deficiencyItemCritical: { borderLeftColor: COLORS.danger },
  deficiencyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  deficiencyLeft: { flexDirection: 'row', alignItems: 'center' },
  deficiencyName: { color: COLORS.text, fontWeight: 'bold', marginLeft: 8 },
  deficiencyPercent: { fontWeight: 'bold', fontSize: 18 },
  deficiencyBar: { height: 6, backgroundColor: COLORS.surface, borderRadius: 3, overflow: 'hidden', marginBottom: 8 },
  deficiencyBarFill: { height: '100%', borderRadius: 3 },
  deficiencyValues: { color: COLORS.textSec, fontSize: 12, marginBottom: 8 },
  deficiencySuggestion: { flexDirection: 'row', alignItems: 'flex-start' },
  deficiencySuggestionText: { color: COLORS.secondary, fontSize: 12, marginLeft: 6, flex: 1 },
});

export default NutritionView;
