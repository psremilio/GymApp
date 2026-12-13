import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Modal,
  Alert,
  TextInput,
  TouchableOpacity,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Easing,
} from 'react-native';
import { Camera, CameraView } from 'expo-camera';
import { Feather } from '@expo/vector-icons';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import { COLORS, DESIGN, MICROS_COLORS } from '../logic/theme';
import { BARCODE_DB, MICRO_RDA } from '../logic/database';
import {
  cleanBarcode,
  fetchFoodByBarcode,
  isBarcodeQuery,
  searchFoodsByQuery,
} from '../logic/foodApi';
import { getNutritionTermById } from '../logic/nutritionGlossary';
import { calculateExerciseCaloriesForDate, getNutritionCalorieTarget } from '../logic/activityCalories';
import { buildFeedbackTarget, useFeedbackCapture } from '../logic/feedbackCaptureContext';
import Card from '../components/Card';
import Button from '../components/Button';
import WeeklySummaryChart from '../components/WeeklySummaryChart';
import { CountUpText, GrowBarFill, isReduceMotionEnabled } from '../components/motion';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const SCANNER_OVERLAY_TEXT = '#FFFFFF';
const SCANNER_OVERLAY_TEXT_MUTED = '#D8DEE3';

const parseAmount = (value) => {
  const normalized = String(value || '').replace(',', '.');
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
};

const isNonNegativeAmountInput = (value) => {
  const normalized = String(value || '').trim().replace(',', '.');
  if (!normalized) return false;
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) && parsed >= 0;
};

const isPositiveAmountInput = (value) => {
  const normalized = String(value || '').trim().replace(',', '.');
  if (!normalized) return false;
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) && parsed > 0;
};

const roundMacro = (value) => Math.round(value * 10) / 10;

const getBaseGrams = (food = {}) => {
  const label = String(food.servingLabel || '');
  const match = label.match(/(\d+(?:[,.]\d+)?)\s*g/i);
  if (match) return Math.max(parseAmount(match[1]), 1);
  return 100;
};

const QUICK_GRAM_DEFAULTS = ['50', '100', '150', '200', '250', '300'];

const DEFAULT_PORTION_RULES = [
  { grams: 30, pattern: /\b(almond|almonds|mandel|mandeln|walnut|walnuts|walnuss|walnuesse|hazelnut|hazelnuts|haselnuss|haselnuesse|cashew|cashews|peanut|peanuts|erdnuss|erdnuesse|pistachio|pistachios|pistazie|pistazien)\b/ },
  { grams: 30, pattern: /\b(chia|flaxseed|flaxseeds|leinsamen|sesame|sesam|sunflower seed|sunflower seeds|sonnenblumenkerne|pumpkin seed|pumpkin seeds|kuerbiskerne)\b/ },
  { grams: 35, pattern: /\b(bread crispbread|crispbread|knackebrot)\b/ },
  { grams: 40, pattern: /\b(slice of bread|bread slice|toast|toastbrot|brotscheibe|scheibe brot)\b/ },
  { grams: 50, pattern: /\b(cucumber|cucumbers|gurke|gurken|bell pepper|bell peppers|paprika|pepper raw|peppers raw|carrot|carrots|karotte|karotten|moehre|moehren|celery|sellerie)\b/ },
  { grams: 60, pattern: /\b(egg|eggs|ei|eier)\b/ },
  { grams: 60, pattern: /\b(tomato|tomatoes|tomate|tomaten)\b/ },
  { grams: 65, pattern: /\b(plum|plums|pflaume|pflaumen|apricot|apricots|aprikose|aprikosen)\b/ },
  { grams: 80, pattern: /\b(banana|banane|bananas|bananen)\b/ },
  { grams: 75, pattern: /\b(kiwi|kiwis)\b/ },
  { grams: 100, pattern: /\b(berries|berry|beeren|strawberry|strawberries|erdbeere|erdbeeren|blueberry|blueberries|heidelbeere|heidelbeeren|raspberry|raspberries|himbeere|himbeeren|blackberry|blackberries|brombeere|brombeeren|grapes|trauben|cherry|cherries|kirsche|kirschen)\b/ },
  { grams: 100, pattern: /\b(potato|potatoes|kartoffel|kartoffeln|sweet potato|sweet potatoes|suesskartoffel|suesskartoffeln)\b/ },
  { grams: 125, pattern: /\b(avocado|avocados)\b/ },
  { grams: 130, pattern: /\b(orange|oranges|mandarine|mandarinen|clementine|clementinen|nectarine|nectarines|nektarine|nektarinen)\b/ },
  { grams: 150, pattern: /\b(apple|apples|apfel|aepfel|apfels|pear|pears|birne|birnen|peach|peaches|pfirsich|pfirsiche|mango|mangos|pineapple|ananas|melon|melone)\b/ },
  { grams: 150, pattern: /\b(fruits and fruit juices|fruit raw|fruits raw|obst)\b/ },
  { grams: 150, pattern: /\b(vegetables and vegetable products|vegetable raw|vegetables raw|gemuese|gemuse)\b/ },
  { grams: 200, pattern: /\b(yogurt|yoghurt|joghurt|skyr|quark|cottage cheese|huettenkaese|hüttenkäse)\b/ },
  { grams: 250, pattern: /\b(milk|milch|juice|saft|smoothie)\b/ },
];

const PACKAGED_PORTION_TEXT_PATTERN = /\b(bar|riegel|shake|pudding|protein|powder|pulver|chips|cookie|keks|cake|kuchen|muesli|musli|granola|cereal|drink|dessert|spread|aufstrich|schoko|chocolate)\b/;

const normalizePortionText = (value = '') => (
  String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
);

const isProductFood = (food = {}) => (
  !!food.barcode ||
  food.source === 'Open Food Facts' ||
  food.sourceLabel === 'Barcode/Produkt' ||
  food.sourceLabel === 'Barcode/Lokal' ||
  (food.tags || []).includes('open-food-facts')
);

const getDefaultPortionRule = (food = {}) => {
  const text = normalizePortionText([
    food.name,
    food.originalName,
    food.category,
    food.searchText,
  ].filter(Boolean).join(' '));
  const rule = DEFAULT_PORTION_RULES.find((item) => item.pattern.test(text));
  if (!rule) return null;
  if (!isProductFood(food) || !PACKAGED_PORTION_TEXT_PATTERN.test(text)) return rule;
  return null;
};

const getDefaultPortionGrams = (food = {}) => {
  // Zuletzt gewaehlte Menge zuerst: wer 150 g Haehnchen isst, will nicht jedes Mal 100 g korrigieren.
  const lastPortion = parseAmount(food.lastPortionGrams);
  if (lastPortion > 0) return lastPortion;
  const explicitDefault = parseAmount(food.defaultGrams || food.defaultPortionGrams);
  if (explicitDefault > 0) return explicitDefault;

  const rule = getDefaultPortionRule(food);
  if (rule) return rule.grams;
  return getBaseGrams(food);
};

const getQuickGramOptions = (defaultGrams) => (
  Array.from(new Set([...QUICK_GRAM_DEFAULTS, String(defaultGrams)]))
    .map((value) => String(Math.round(parseAmount(value))))
    .filter((value) => parseAmount(value) > 0)
    .sort((a, b) => parseAmount(a) - parseAmount(b))
);

const formatServingLabel = (label = '100g') => (
  String(label || '100g').replace(/(\d+(?:[,.]\d+)?)\s*g\b/gi, '$1 g')
);

const buildPortionFood = (food, grams) => {
  const safeGrams = Math.max(parseAmount(grams), 0);
  const baseGrams = getBaseGrams(food);
  const multiplier = safeGrams / baseGrams;
  const portionLabel = `${safeGrams}g`;

  return {
    ...food,
    id: `${food.id || 'food'}-${Date.now()}-${Math.round(safeGrams)}`,
    baseFoodId: food.id,
    grams: safeGrams,
    kcal: Math.round((food.kcal || 0) * multiplier),
    p: roundMacro((food.p || 0) * multiplier),
    c: roundMacro((food.c || 0) * multiplier),
    f: roundMacro((food.f || 0) * multiplier),
    micros: Object.keys(food.micros || {}).reduce((acc, key) => {
      acc[key] = roundMacro((food.micros[key] || 0) * multiplier);
      return acc;
    }, {}),
    servingLabel: portionLabel,
  };
};

const formatLogTime = (timestamp) => {
  if (!timestamp) return '';
  return new Date(timestamp).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
};

const getLocalDateKey = (timestamp = Date.now()) => {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const isValidLocalDateKey = (value = '') => {
  const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const [, year, month, day] = match.map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
};

const formatLogDate = (dateKey = getLocalDateKey()) => {
  if (!isValidLocalDateKey(dateKey)) return dateKey;
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('de-DE', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
  }).replace('.', '');
};

const getPreviousDateKey = (dateKey = getLocalDateKey()) => {
  const [year, month, day] = isValidLocalDateKey(dateKey)
    ? dateKey.split('-').map(Number)
    : getLocalDateKey().split('-').map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() - 1);
  return getLocalDateKey(date.getTime());
};

const formatTimeInput = (timestamp = Date.now()) => {
  const date = new Date(timestamp);
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
};

const isValidTimeInput = (value = '') => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(value || '').trim());

const buildTimestampFromDateTime = (dateKey = getLocalDateKey(), timeValue = formatTimeInput()) => {
  const safeDateKey = isValidLocalDateKey(dateKey) ? dateKey : getLocalDateKey();
  const safeTime = isValidTimeInput(timeValue) ? timeValue : formatTimeInput();
  const [year, month, day] = safeDateKey.split('-').map(Number);
  const [hour, minute] = safeTime.split(':').map(Number);
  return new Date(year, month - 1, day, hour, minute, 0, 0).getTime();
};

const MICRO_SUMMARY_KEYS = ['zn', 'mg', 'salt'];
const CUSTOM_MICRO_KEYS = ['zn', 'mg', 'salt'];

const formatMicroValue = (key, value = 0) => {
  const info = MICRO_RDA[key] || { unit: 'mg' };
  const numeric = Number(value) || 0;
  const decimals = info.unit === 'g' ? 1 : numeric < 10 ? 1 : 0;
  return `${numeric.toFixed(decimals)} ${info.unit}`;
};

const formatGramValue = (value = 0) => `${value} g`;
const formatRoundedGramValue = (value = 0) => formatGramValue(Math.round(value));
const formatAverageGramValue = (value = 0) => {
  const numeric = Number(value) || 0;
  if (numeric > 0 && numeric < 1) return '<1 g';
  return formatRoundedGramValue(numeric);
};
const formatNutritionProgressPercent = (value = 0) => (
  `${Math.round(Math.min(1, Math.max(0, Number(value) || 0)) * 100)} Prozent`
);

const getMicroGoal = (goals = {}, key) => goals[key] || MICRO_RDA[key]?.rda || 1;

const formatMacroDetailProgressLabel = ({ item, value, goal, progress, periodDays }) => {
  const safeDays = Math.max(Number(periodDays) || 1, 1);
  const dailyAverage = value / safeDays;
  const dailyGoal = goal / safeDays;
  return `${item.label}: ${formatRoundedGramValue(value)} von ${formatRoundedGramValue(goal)} im Zeitraum, im Schnitt ${formatAverageGramValue(dailyAverage)} pro Tag von ${formatAverageGramValue(dailyGoal)} pro Tag, ${formatNutritionProgressPercent(progress)} erreicht.`;
};

const formatMicroDetailProgressLabel = (item = {}) => {
  const label = item.info?.name || item.info?.shortName || item.key;
  return `${label}: heute ${formatMicroValue(item.key, item.value)} von ${formatMicroValue(item.key, item.goal)}, ${formatNutritionProgressPercent(item.progress)} erreicht.`;
};

const getNutritionProgress = (value = 0, goal = 1) => (
  Math.min(1, (Number(value) || 0) / Math.max(Number(goal) || 1, 1))
);

const NutritionProgressRing = ({
  progress = 0,
  size = 96,
  stroke = 8,
  color = COLORS.primary,
  label,
  centerValue,
  centerLabel,
}) => {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const safeProgress = Math.max(0, Math.min(1, Number(progress) || 0));
  const animatedProgress = useRef(new Animated.Value(isReduceMotionEnabled() ? safeProgress : 0)).current;

  useEffect(() => {
    if (isReduceMotionEnabled()) {
      animatedProgress.setValue(safeProgress);
      return;
    }

    Animated.timing(animatedProgress, {
      toValue: safeProgress,
      duration: 760,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [animatedProgress, safeProgress]);

  return (
    <View style={[styles.progressRingShell, { width: size, height: size, pointerEvents: 'none' }]}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={COLORS.surfaceLight}
          strokeWidth={stroke}
          fill="none"
        />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={animatedProgress.interpolate({
            inputRange: [0, 1],
            outputRange: [circumference, 0],
          })}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={styles.progressRingCenter}>
        {centerValue !== undefined ? (
          <>
            <CountUpText value={centerValue} duration={720} style={styles.progressRingBigValue} />
            {centerLabel ? <Text style={styles.progressRingLabel}>{centerLabel}</Text> : null}
          </>
        ) : (
        <>
        <CountUpText
          value={Math.round(safeProgress * 100)}
          duration={720}
          formatter={(current) => `${Math.round(current)}%`}
          style={[styles.progressRingValue, size <= 78 && styles.progressRingValueSmall]}
        />
        {label ? <Text style={styles.progressRingLabel}>{label}</Text> : null}
        </>
        )}
      </View>
    </View>
  );
};

const NutritionLineChart = ({ item, timeline = [], period }) => {
  const values = timeline.map((day) => item.getValue(day));
  const bucketGoal = item.getBucketGoal ? item.getBucketGoal(period) : 0;
  const maxValue = Math.max(1, bucketGoal || 0, ...values);
  const plotWidth = LINE_CHART_WIDTH - LINE_CHART_PADDING_X * 2;
  const plotHeight = LINE_CHART_HEIGHT - LINE_CHART_PADDING_TOP - LINE_CHART_PADDING_BOTTOM;
  const pointCount = Math.max(values.length - 1, 1);
  const points = values.map((value, index) => {
    const x = LINE_CHART_PADDING_X + (index / pointCount) * plotWidth;
    const y = LINE_CHART_PADDING_TOP + (1 - Math.min(Math.max(value / maxValue, 0), 1)) * plotHeight;
    return `${x},${y}`;
  }).join(' ');
  const goalY = bucketGoal > 0
    ? LINE_CHART_PADDING_TOP + (1 - Math.min(bucketGoal / maxValue, 1)) * plotHeight
    : null;
  const latestValue = values[values.length - 1] || 0;
  const totalValue = values.reduce((sum, value) => sum + value, 0);
  const hasData = values.some((value) => value > 0);
  const labelItems = timeline.filter((day, index) => (
    index === 0 || index === timeline.length - 1 || day.isToday
  ));
  const chartAccessibilityLabel = `${item.label}-Verlauf ${period.label}: aktuell ${item.formatValue(latestValue)}, Summe ${item.formatValue(totalValue)}.`;

  return (
    <View
      style={styles.lineChartCard}
      accessible
      accessibilityLabel={chartAccessibilityLabel}
    >
      <View style={styles.lineChartHeader}>
        <View style={styles.lineChartTitleWrap}>
          <Text style={styles.lineChartTitle}>{item.label}</Text>
          <Text style={styles.lineChartMeta}>
            Aktuell {item.formatValue(latestValue)}
            {bucketGoal > 0 ? ` · Ziel ${item.formatValue(bucketGoal)}` : ''}
          </Text>
        </View>
        <View style={[styles.lineChartDot, { backgroundColor: item.color }]} />
      </View>

      <Svg
        width="100%"
        height={LINE_CHART_HEIGHT}
        viewBox={`0 0 ${LINE_CHART_WIDTH} ${LINE_CHART_HEIGHT}`}
        style={styles.lineChartSvg}
      >
        <Line
          x1={LINE_CHART_PADDING_X}
          y1={LINE_CHART_PADDING_TOP + plotHeight}
          x2={LINE_CHART_WIDTH - LINE_CHART_PADDING_X}
          y2={LINE_CHART_PADDING_TOP + plotHeight}
          stroke={COLORS.border}
          strokeWidth="1"
        />
        <Line
          x1={LINE_CHART_PADDING_X}
          y1={LINE_CHART_PADDING_TOP + Math.round(plotHeight / 2)}
          x2={LINE_CHART_WIDTH - LINE_CHART_PADDING_X}
          y2={LINE_CHART_PADDING_TOP + Math.round(plotHeight / 2)}
          stroke={COLORS.border}
          strokeWidth="1"
          opacity="0.55"
        />
        {goalY !== null ? (
          <Line
            x1={LINE_CHART_PADDING_X}
            y1={goalY}
            x2={LINE_CHART_WIDTH - LINE_CHART_PADDING_X}
            y2={goalY}
            stroke={COLORS.textMuted}
            strokeWidth="1"
            strokeDasharray="4 5"
          />
        ) : null}
        <Polyline
          points={points}
          fill="none"
          stroke={item.color}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {values.map((value, index) => {
          if (index !== values.length - 1 && index !== 0 && value <= 0) return null;
          const x = LINE_CHART_PADDING_X + (index / pointCount) * plotWidth;
          const y = LINE_CHART_PADDING_TOP + (1 - Math.min(Math.max(value / maxValue, 0), 1)) * plotHeight;
          return (
            <Circle
              key={`${item.key}-${index}`}
              cx={x}
              cy={y}
              r={index === values.length - 1 ? 3.8 : 2.7}
              fill={COLORS.bg}
              stroke={item.color}
              strokeWidth="2"
            />
          );
        })}
      </Svg>

      <View style={styles.lineChartFooter}>
        {labelItems.map((day) => (
          <Text key={`${item.key}-${day.dateKey}`} style={[styles.lineChartFooterLabel, day.isToday && styles.lineChartFooterLabelToday]}>
            {day.label}
          </Text>
        ))}
      </View>
      {!hasData ? <Text style={styles.lineChartEmpty}>Noch keine Einträge im Zeitraum.</Text> : null}
    </View>
  );
};

const formatMicroSummaryAccessibilityLabel = (items = []) => (
  `Mikro-Überblick heute: ${items.map(formatMicroDetailProgressLabel).join(' ')}`
);

const getSourceLabel = (food = {}) => {
  if (food.sourceLabel) return food.sourceLabel;
  if (food.barcode) return 'Barcode/Produkt';
  if (food.source === 'USDA Foundation') return 'Basislebensmittel';
  return food.source || 'Eigene Liste';
};

const normalizeFoodSearchText = (value = '') => String(value || '')
  .toLowerCase()
  .replace(/ä/g, 'ae')
  .replace(/ö/g, 'oe')
  .replace(/ü/g, 'ue')
  .replace(/ß/g, 'ss')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, ' ')
  .trim();

const getFoodSearchTerms = (value = '') => normalizeFoodSearchText(value)
  .split(' ')
  .filter((term) => term.length > 1);

const compactFoodSearchText = (value = '') => normalizeFoodSearchText(value).replace(/\s+/g, '');

const foodSearchTokenMatchesTerm = (tokens = [], term = '') => {
  const stem = term.replace(/(ern|er|en|es|e|n|s)$/i, '');
  return tokens.some((token) => (
    token === term ||
    (term.length >= 4 && token.startsWith(term)) ||
    (stem.length >= 4 && token === stem)
  ));
};

const countFoodQueryTermMatches = (text = '', terms = []) => {
  const normalizedText = normalizeFoodSearchText(text);
  const compactText = compactFoodSearchText(text);
  const tokens = getFoodSearchTerms(text);
  return terms.filter((term) => (
    (term.length >= 5 && compactText.includes(compactFoodSearchText(term))) ||
    foodSearchTokenMatchesTerm(tokens, term) ||
    (term.length >= 4 && normalizedText.includes(term))
  )).length;
};

const scoreSavedFoodMatch = (food = {}, query = '') => {
  const normalizedQuery = normalizeFoodSearchText(query);
  if (!normalizedQuery) return 0;
  const name = normalizeFoodSearchText(food.name);
  const searchableText = [
    food.name,
    Array.isArray(food.tags) ? food.tags.join(' ') : '',
  ].filter(Boolean).join(' ');
  const terms = getFoodSearchTerms(normalizedQuery);
  const matchedTerms = countFoodQueryTermMatches(searchableText, terms);
  const queryHasMultipleTerms = terms.length > 1;
  let hasTextMatch = false;
  let score = 0;

  if (name === normalizedQuery) {
    score += 120;
    hasTextMatch = true;
  }
  if (name.startsWith(normalizedQuery)) {
    score += 80;
    hasTextMatch = true;
  }
  if (name.includes(normalizedQuery)) {
    score += 54;
    hasTextMatch = true;
  }
  if (matchedTerms > 0) {
    score += matchedTerms * 22;
    hasTextMatch = true;
  }
  if (queryHasMultipleTerms && matchedTerms < terms.length && !name.includes(normalizedQuery)) return 0;
  if (queryHasMultipleTerms && matchedTerms >= terms.length) score += 72;
  if (!hasTextMatch) return 0;
  if (food.favorite) score += 18;
  if (food.isCustom) score += 12;
  if (Number(food.kcal) > 0) score += 4;
  return score;
};

const searchSavedFoodsByQuery = (foodDB = [], query = '') => (
  foodDB
    .map((food) => ({ food, score: scoreSavedFoodMatch(food, query) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.food.name.localeCompare(b.food.name))
    .slice(0, 8)
    .map((entry) => ({
      ...entry.food,
      sourceLabel: entry.food.sourceLabel || (entry.food.isCustom ? 'Eigene Liste' : getSourceLabel(entry.food)),
      searchScore: entry.score,
    }))
);

const mergeSearchResults = (...groups) => {
  const byId = new Map();
  groups.flat().forEach((food) => {
    if (!food?.id) return;
    const previous = byId.get(food.id);
    if (!previous || (food.searchScore || 0) > (previous.searchScore || 0)) {
      byId.set(food.id, food);
    }
  });
  return Array.from(byId.values())
    .sort((a, b) => (b.searchScore || 0) - (a.searchScore || 0) || a.name.localeCompare(b.name))
    .slice(0, 16);
};

const getFoodMicroChips = (food = {}, limit = 3) => (
  Object.entries(food.micros || {})
    .filter(([, value]) => Number(value) > 0)
    .slice(0, limit)
    .map(([key, value]) => ({
      key,
      label: MICRO_RDA[key]?.name || MICRO_RDA[key]?.shortName || key.toUpperCase(),
      value: formatMicroValue(key, value),
    }))
);

const hasMacroData = (food = {}) => (
  Number(food.kcal) > 0 &&
  [food.p, food.c, food.f].some((value) => Number(value) > 0)
);

const getFoodQualityChips = (food = {}) => {
  if (hasMacroData(food)) return [];
  return [{ key: 'check', label: 'Werte prüfen', tone: 'warning' }];
};

const buildQuickFoods = (foodLog = [], foodDB = []) => {
  const usageById = new Map();
  const byId = new Map();

  foodLog.forEach((entry) => {
    const key = entry.baseFoodId || entry.id;
    if (!key) return;
    const previous = usageById.get(key) || { count: 0, lastUsedAt: 0 };
    usageById.set(key, {
      count: previous.count + 1,
      lastUsedAt: Math.max(previous.lastUsedAt, Number(entry.timestamp) || 0),
    });
  });

  const addFood = (food) => {
    if (!food?.id || byId.has(food.id)) return;
    const usage = usageById.get(food.id) || { count: 0, lastUsedAt: 0 };
    const quickLabel = food.favorite
      ? usage.count > 0
        ? `Favorit · ${usage.count}x gegessen`
        : 'Favorit'
      : usage.count > 1
        ? `${usage.count}x gegessen`
        : usage.count === 1
          ? 'Zuletzt gegessen'
          : getSourceLabel(food);
    byId.set(food.id, {
      ...food,
      quickLabel,
      lastUsedAt: usage.lastUsedAt,
      usageCount: usage.count,
    });
  };

  foodLog
    .slice()
    .sort((a, b) => (Number(b.timestamp) || 0) - (Number(a.timestamp) || 0))
    .forEach((entry) => {
      const key = entry.baseFoodId || entry.id;
      addFood(foodDB.find((item) => item.id === key) || entry);
    });

  foodDB.forEach((food) => {
    addFood(food);
  });

  return Array.from(byId.values())
    .sort((a, b) => Number(b.favorite) - Number(a.favorite) || b.usageCount - a.usageCount || b.lastUsedAt - a.lastUsedAt || a.name.localeCompare(b.name))
    .slice(0, 8);
};

const DETAIL_PERIODS = [
  { id: 'week', label: '7 Tage', days: 7, bucketDays: 1 },
  { id: 'month', label: '4 Wochen', days: 28, bucketDays: 1 },
  { id: 'quarter', label: '3 Monate', days: 84, bucketDays: 7 },
];

const MACRO_DETAIL_ITEMS = [
  { key: 'p', label: 'Protein', color: COLORS.primary },
  { key: 'c', label: 'Kohlenhydrate', color: COLORS.secondary },
  { key: 'f', label: 'Fett', color: COLORS.warning },
];

const LINE_CHART_WIDTH = 280;
const LINE_CHART_HEIGHT = 104;
const LINE_CHART_PADDING_X = 10;
const LINE_CHART_PADDING_TOP = 12;
const LINE_CHART_PADDING_BOTTOM = 18;

const buildNutritionTimeline = (foodLog = [], periodOrDays = 7) => {
  const period = typeof periodOrDays === 'number'
    ? { days: periodOrDays, bucketDays: 1 }
    : periodOrDays;
  const days = Math.max(Number(period?.days) || 7, 1);
  const bucketDays = Math.max(Number(period?.bucketDays) || 1, 1);
  const byDate = new Map();
  foodLog.forEach((item) => {
    const dateKey = item.dateKey || getLocalDateKey(item.timestamp);
    const current = byDate.get(dateKey) || { kcal: 0, p: 0, c: 0, f: 0, micros: {} };
    const nextMicros = { ...(current.micros || {}) };
    Object.entries(item.micros || {}).forEach(([key, value]) => {
      nextMicros[key] = (nextMicros[key] || 0) + (Number(value) || 0);
    });
    byDate.set(dateKey, {
      kcal: current.kcal + (Number(item.kcal) || 0),
      p: current.p + (Number(item.p) || 0),
      c: current.c + (Number(item.c) || 0),
      f: current.f + (Number(item.f) || 0),
      micros: nextMicros,
    });
  });

  const dailyTimeline = Array.from({ length: days }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (days - 1 - index));
    const dateKey = getLocalDateKey(date.getTime());
    const dateLabel = date.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
    const totals = byDate.get(dateKey) || { kcal: 0, p: 0, c: 0, f: 0, micros: {} };
    return {
      ...totals,
      dateKey,
      dateLabel,
      index,
      isToday: index === days - 1,
      label: index === days - 1
        ? 'Heute'
        : date.toLocaleDateString('de-DE', { weekday: 'short' }).replace('.', ''),
    };
  });

  if (bucketDays <= 1) return dailyTimeline;

  return Array.from({ length: Math.ceil(dailyTimeline.length / bucketDays) }, (_, bucketIndex) => {
    const chunk = dailyTimeline.slice(bucketIndex * bucketDays, (bucketIndex + 1) * bucketDays);
    const first = chunk[0];
    const last = chunk[chunk.length - 1];
    const totals = sumNutritionTimeline(chunk);
    return {
      ...totals,
      dateKey: `${first.dateKey}-${last.dateKey}`,
      index: bucketIndex,
      isToday: chunk.some((day) => day.isToday),
      label: chunk.some((day) => day.isToday) ? 'Heute' : `W${bucketIndex + 1}`,
      accessibilityLabel: chunk.some((day) => day.isToday)
        ? `Aktuelle Woche ${first.dateLabel} bis ${last.dateLabel}`
        : `Woche ${bucketIndex + 1}, ${first.dateLabel} bis ${last.dateLabel}`,
    };
  });
};

const sumNutritionTimeline = (timeline = []) => (
  timeline.reduce((acc, day) => ({
    kcal: acc.kcal + day.kcal,
    p: acc.p + day.p,
    c: acc.c + day.c,
    f: acc.f + day.f,
    micros: Object.entries(day.micros || {}).reduce((micros, [key, value]) => ({
      ...micros,
      [key]: (micros[key] || 0) + (Number(value) || 0),
    }), acc.micros || {}),
  }), { kcal: 0, p: 0, c: 0, f: 0, micros: {} })
);

const buildNutritionNeeds = (totals = {}, goals = {}, days = 7, microRows = []) => {
  const safeDays = Math.max(Number(days) || 1, 1);
  const averageKcal = (Number(totals.kcal) || 0) / safeDays;
  const dailyKcalGoal = Number(goals.kcal) || 0;
  const hasMacroData = ['p', 'c', 'f'].some((key) => (Number(totals[key]) || 0) > 0);

  if (!averageKcal && !hasMacroData) {
    return [{
      id: 'empty',
      title: 'Noch keine Daten',
      body: 'Erfasse ein paar Mahlzeiten, dann zeigt die App hier Bedarf und Muster.',
    }];
  }

  const needs = [];

  if (dailyKcalGoal > 0) {
    const kcalDelta = Math.round(averageKcal - dailyKcalGoal);
    if (kcalDelta < -150) {
      needs.push({
        id: 'kcal-low',
        title: 'Kalorien nachziehen',
        body: `Im Schnitt ${Math.abs(kcalDelta)} kcal pro Tag unter Ziel.`,
      });
    } else if (kcalDelta > 150) {
      needs.push({
        id: 'kcal-high',
        title: 'Kalorien hoch',
        body: `Im Schnitt ${kcalDelta} kcal pro Tag über Ziel.`,
      });
    } else {
      needs.push({
        id: 'kcal-ok',
        title: 'Kalorien im Ziel',
        body: `Im Schnitt ${Math.round(averageKcal)} kcal pro Tag, nah am Ziel.`,
      });
    }
  }

  const macroGaps = MACRO_DETAIL_ITEMS
    .map((item) => {
      const average = (Number(totals[item.key]) || 0) / safeDays;
      const goal = Number(goals[item.key]) || 0;
      return {
        ...item,
        average,
        goal,
        gap: goal - average,
        ratio: goal > 0 ? average / goal : 1,
      };
    })
    .filter((item) => item.goal > 0)
    .sort((a, b) => a.ratio - b.ratio);
  const weakestMacro = macroGaps[0];

  if (weakestMacro?.gap > 8) {
    needs.push({
      id: `macro-${weakestMacro.key}`,
      title: `${weakestMacro.label} Bedarf`,
      body: `Im Schnitt fehlen ${formatRoundedGramValue(weakestMacro.gap)} pro Tag.`,
    });
  } else if (weakestMacro) {
    needs.push({
      id: 'macro-ok',
      title: 'Makros stabil',
      body: 'Protein, Kohlenhydrate und Fett liegen im betrachteten Zeitraum nah am Ziel.',
    });
  }

  const weakestMicro = microRows
    .filter((item) => item.goal > 0)
    .slice()
    .sort((a, b) => a.progress - b.progress)[0];

  if (weakestMicro && weakestMicro.progress < 0.75) {
    const label = weakestMicro.info.name || weakestMicro.info.shortName;
    needs.push({
      id: `micro-${weakestMicro.key}`,
      title: 'Mikro-Bedarf',
      body: `${label} liegt bei ${Math.round(weakestMicro.progress * 100)}% des Tagesziels.`,
    });
  } else if (weakestMicro) {
    needs.push({
      id: 'micro-ok',
      title: 'Mikros solide',
      body: 'Die kompakten Mikros liegen heute grob im Zielbereich.',
    });
  }

  return needs.slice(0, 3);
};

const NutritionTermModal = ({ term, onClose }) => (
  <Modal visible={!!term} animationType="fade" transparent onRequestClose={onClose}>
    <View style={styles.termModalContainer}>
      <View style={styles.termModal} accessibilityViewIsModal>
        <View style={styles.termHeader}>
          <View style={styles.termTitleWrap}>
            <Text style={styles.termEyebrow}>Ernährungsbegriff</Text>
            <Text style={styles.termTitle} accessibilityRole="header">{term?.label || ''}</Text>
          </View>
          <Pressable
            style={styles.termCloseButton}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Ernährungsbegriff schließen"
            accessibilityHint="Schließt die aktuelle Begriffserklärung"
            hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
          >
            <Feather name="x" size={18} color={COLORS.text} />
          </Pressable>
        </View>

        <Text style={styles.termShort}>{term?.short || ''}</Text>
        <Text style={styles.termBody}>{term?.body || ''}</Text>
        {term?.example ? (
          <View
            style={styles.termExample}
            accessible
            accessibilityLabel={`Beispiel zu ${term?.label || 'Ernährungsbegriff'}: ${term.example}`}
          >
            <Text style={styles.termExampleLabel}>Beispiel</Text>
            <Text style={styles.termExampleText}>{term.example}</Text>
          </View>
        ) : null}

        <Button
          label="Verstanden"
          variant="secondary"
          onPress={onClose}
          style={{ marginTop: 16 }}
          accessibilityLabel="Ernährungsbegriff verstanden"
          accessibilityHint="Schließt die aktuelle Begriffserklärung"
        />
      </View>
    </View>
  </Modal>
);

const NutritionDetailModal = ({ visible, onClose, log = [], goals = {}, todayMicros = {} }) => {
  const [periodId, setPeriodId] = useState('week');
  const [selectedMicroGraphKey, setSelectedMicroGraphKey] = useState(null);
  const period = DETAIL_PERIODS.find((item) => item.id === periodId) || DETAIL_PERIODS[0];
  const timeline = useMemo(() => buildNutritionTimeline(log, period), [log, period]);
  const totals = useMemo(() => sumNutritionTimeline(timeline), [timeline]);

  useEffect(() => {
    if (!visible) setSelectedMicroGraphKey(null);
  }, [visible]);

  const microRows = Object.entries(MICRO_RDA).map(([key, info]) => {
    const goal = getMicroGoal(goals, key);
    const value = todayMicros[key] || 0;
    return {
      key,
      info,
      value,
      goal,
      progress: Math.min(1, value / Math.max(goal, 1)),
    };
  }).filter((item) => item.goal > 0 || item.value > 0 || MICRO_SUMMARY_KEYS.includes(item.key));
  const needs = buildNutritionNeeds(totals, goals, period.days, microRows);
  const periodDays = Math.max(Number(period.days) || 1, 1);
  const macroLineItems = MACRO_DETAIL_ITEMS.map((item) => ({
    ...item,
    getValue: (day) => Number(day[item.key]) || 0,
    getBucketGoal: (currentPeriod) => (Number(goals[item.key]) || 0) * Math.max(Number(currentPeriod?.bucketDays) || 1, 1),
    formatValue: formatRoundedGramValue,
  }));
  const microLineItems = Object.entries(MICRO_RDA).map(([key, info]) => ({
    key,
    label: info.name,
    color: MICROS_COLORS[key] || COLORS.secondary,
    getValue: (day) => Number(day.micros?.[key]) || 0,
    getBucketGoal: (currentPeriod) => getMicroGoal(goals, key) * Math.max(Number(currentPeriod?.bucketDays) || 1, 1),
    formatValue: (value) => formatMicroValue(key, value),
  }));
  const selectedMicroLineItem = microLineItems.find((item) => item.key === selectedMicroGraphKey);

  return (
    <Modal visible={visible} animationType={Platform.OS === 'web' ? 'none' : 'slide'} transparent onRequestClose={onClose}>
      <View style={styles.detailOverlay}>
        <View style={styles.detailSheet} accessibilityViewIsModal>
          <View style={styles.detailHeader}>
            <View style={styles.detailHeaderCopy}>
              <Text style={styles.detailEyebrow}>Ernährung</Text>
              <Text style={styles.detailTitle} accessibilityRole="header">Ernährungsdetails</Text>
            </View>
            <Pressable
              style={styles.detailCloseButton}
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Ernährungsdetails schließen"
              hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
            >
              <Feather name="x" size={18} color={COLORS.text} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.detailScroll}
            contentContainerStyle={styles.detailScrollContent}
            showsVerticalScrollIndicator
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled
          >
            <View style={styles.detailPeriodRow}>
              {DETAIL_PERIODS.map((item) => {
                const active = periodId === item.id;
                return (
                  <Pressable
                    key={item.id}
                    style={[styles.detailPeriodChip, active && styles.detailPeriodChipActive]}
                    onPress={() => setPeriodId(item.id)}
                    accessibilityRole="tab"
                    accessibilityLabel={`Ernährungszeitraum ${item.label} anzeigen`}
                    accessibilityState={{ selected: active }}
                    aria-selected={active}
                  >
                    <Text style={[styles.detailPeriodText, active && styles.detailPeriodTextActive]}>{item.label}</Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.detailSectionTitle}>Bedarf</Text>
            <View style={styles.detailNeedGrid}>
              {needs.map((item) => (
                <View
                  key={item.id}
                  style={styles.detailNeedCard}
                  accessible
                  accessibilityLabel={`${item.title}: ${item.body}`}
                >
                  <Text style={styles.detailNeedTitle}>{item.title}</Text>
                  <Text style={styles.detailNeedBody}>{item.body}</Text>
                </View>
              ))}
            </View>

            <Text style={styles.detailSectionTitle}>Makro-Verläufe</Text>
            <View style={styles.lineChartList}>
              {macroLineItems.map((item) => (
                <NutritionLineChart
                  key={item.key}
                  item={item}
                  timeline={timeline}
                  period={period}
                />
              ))}
            </View>

            <View style={styles.detailMacroGrid}>
              {MACRO_DETAIL_ITEMS.map((item) => {
                const goal = Math.max((Number(goals[item.key]) || 0) * period.days, 1);
                const value = totals[item.key] || 0;
                const progress = Math.min(1, value / goal);
                const averageValue = value / periodDays;
                const averageGoal = goal / periodDays;
                return (
                  <View
                    key={item.key}
                    style={styles.detailMacroRow}
                    accessible
                    accessibilityLabel={formatMacroDetailProgressLabel({ item, value, goal, progress, periodDays })}
                  >
                    <View style={styles.detailMacroHeader}>
                      <Text style={styles.detailMacroName}>{item.label}</Text>
                      <Text style={styles.detailMacroValue}>
                        <CountUpText value={value} formatter={formatRoundedGramValue} style={styles.detailMacroValue} /> / <CountUpText value={goal} formatter={formatRoundedGramValue} style={styles.detailMacroValue} />
                      </Text>
                    </View>
                    <Text style={styles.detailMacroMeta}>
                      Schnitt {formatAverageGramValue(averageValue)}/Tag von {formatAverageGramValue(averageGoal)}/Tag
                    </Text>
                    <View style={styles.detailProgressTrack}>
                      <GrowBarFill percent={progress * 100} style={[styles.detailProgressFill, { backgroundColor: item.color }]} />
                    </View>
                  </View>
                );
              })}
            </View>

            <Text style={styles.detailSectionTitle}>Mikros heute</Text>
            <Text style={styles.detailMicroHint}>Tippe einen Mikronährstoff an, um seinen Verlauf zu sehen.</Text>
            <View style={styles.detailMicroGrid}>
              {microRows.map((item) => {
                const isSelected = selectedMicroGraphKey === item.key;
                const color = MICROS_COLORS[item.key] || COLORS.secondary;
                return (
                  <Pressable
                    key={item.key}
                    style={[styles.detailMicroRow, isSelected && styles.detailMicroRowActive]}
                    onPress={() => setSelectedMicroGraphKey(isSelected ? null : item.key)}
                    accessibilityRole="button"
                    accessibilityLabel={`${formatMicroDetailProgressLabel(item)} Verlauf ${isSelected ? 'ausblenden' : 'anzeigen'}`}
                    accessibilityHint="Zeigt den durchgehenden Verlauf für diesen Mikronährstoff"
                    accessibilityState={{ selected: isSelected }}
                  >
                    <Text style={styles.detailMicroName}>{item.info.name || item.info.shortName}</Text>
                    <Text style={styles.detailMicroValue}>
                      <CountUpText value={item.value} formatter={(current) => formatMicroValue(item.key, current)} style={styles.detailMicroValue} /> / <CountUpText value={item.goal} formatter={(current) => formatMicroValue(item.key, current)} style={styles.detailMicroValue} />
                    </Text>
                    <View style={styles.detailProgressTrack}>
                      <GrowBarFill percent={item.progress * 100} style={[styles.detailProgressFill, { backgroundColor: color }]} />
                    </View>
                  </Pressable>
                );
              })}
            </View>
            {selectedMicroLineItem ? (
              <View style={styles.microLineChartWrap}>
                <NutritionLineChart
                  item={selectedMicroLineItem}
                  timeline={timeline}
                  period={period}
                />
              </View>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const AddFoodModal = ({ visible, initialBarcode = '', onClose, onSave }) => {
  const [name, setName] = useState('');
  const [barcode, setBarcode] = useState('');
  const [kcal, setKcal] = useState('');
  const [p, setP] = useState('');
  const [c, setC] = useState('');
  const [f, setF] = useState('');
  const [grams, setGrams] = useState('100');
  const [showMicros, setShowMicros] = useState(false);
  const [micros, setMicros] = useState({});
  const cleanCustomBarcode = cleanBarcode(barcode);
  const canSaveCustomFood = (
    name.trim().length > 0 &&
    (barcode.length === 0 || cleanCustomBarcode.length >= 8) &&
    [kcal, p, c, f].every(isNonNegativeAmountInput) &&
    isPositiveAmountInput(grams)
  );

  useEffect(() => {
    if (visible) {
      setBarcode(cleanBarcode(initialBarcode));
    }
  }, [visible, initialBarcode]);

  const handleSave = () => {
    const gramsNum = parseAmount(grams);
    if (!canSaveCustomFood) {
      Alert.alert('Fehler', 'Bitte alle Felder ausfüllen.');
      return;
    }

    const hasCustomBarcode = cleanCustomBarcode.length >= 8;
    const barcodeFoodFields = hasCustomBarcode
      ? {
        id: `custom-barcode-${cleanCustomBarcode}`,
        barcode: cleanCustomBarcode,
        sourceLabel: 'Barcode/Lokal',
        tags: ['manuell', 'barcode'],
      }
      : {
        id: `custom-food-${Date.now()}`,
        sourceLabel: 'Eigene Liste',
        tags: ['manuell'],
      };

    onSave({
      ...barcodeFoodFields,
      name: name.trim(),
      kcal: parseAmount(kcal),
      p: parseAmount(p),
      c: parseAmount(c),
      f: parseAmount(f),
      micros: Object.entries(micros).reduce((acc, [key, value]) => {
        const numeric = parseAmount(value);
        if (numeric > 0) acc[key] = numeric;
        return acc;
      }, {}),
      source: hasCustomBarcode ? 'Manuell/Barcode' : 'Manuell',
      servingLabel: '100g',
      isCustom: true,
    }, gramsNum);

    setName('');
    setBarcode('');
    setKcal('');
    setP('');
    setC('');
    setF('');
    setGrams('100');
    setMicros({});
    setShowMicros(false);
  };

  return (
    <Modal visible={visible} animationType={Platform.OS === 'web' ? 'none' : 'slide'} transparent onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalContainer}>
        <View style={[styles.modalContent, styles.manualFoodModalContent]} accessibilityViewIsModal>
          <Text style={styles.modalTitle} accessibilityRole="header">Neues Lebensmittel</Text>
          <Text style={styles.modalHint}>Trage die Werte pro 100 g ein und darunter die gegessene Menge.</Text>
          <ScrollView
            style={styles.manualFoodScroll}
            contentContainerStyle={styles.manualFoodScrollContent}
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled
            showsVerticalScrollIndicator
          >
          <TextInput
            style={styles.input}
            placeholder="Name, z. B. Apfel"
            placeholderTextColor={COLORS.textMuted}
            value={name}
            onChangeText={setName}
            accessibilityLabel="Name des Lebensmittels"
          />
          <TextInput
            style={styles.input}
            placeholder="Barcode optional"
            placeholderTextColor={COLORS.textMuted}
            keyboardType="numeric"
            value={barcode}
            onChangeText={(value) => setBarcode(cleanBarcode(value))}
            accessibilityLabel="Barcode optional speichern"
            accessibilityHint="Wenn hier ein Barcode steht, wird dieses Lebensmittel beim naechsten Scan lokal gefunden"
          />
          <TextInput
            style={styles.input}
            placeholder="Kalorien pro 100 g"
            placeholderTextColor={COLORS.textMuted}
            keyboardType="decimal-pad"
            value={kcal}
            onChangeText={setKcal}
            accessibilityLabel="Kalorien pro 100 Gramm"
          />
          <View style={styles.macroInputRow}>
            <TextInput
              style={styles.inputMacro}
              placeholder="Protein pro 100 g"
              placeholderTextColor={COLORS.textMuted}
              keyboardType="decimal-pad"
              value={p}
              onChangeText={setP}
              accessibilityLabel="Protein pro 100 Gramm"
            />
            <TextInput
              style={styles.inputMacro}
              placeholder="Kohlenhydrate pro 100 g"
              placeholderTextColor={COLORS.textMuted}
              keyboardType="decimal-pad"
              value={c}
              onChangeText={setC}
              accessibilityLabel="Kohlenhydrate pro 100 Gramm"
            />
            <TextInput
              style={styles.inputMacro}
              placeholder="Fett pro 100 g"
              placeholderTextColor={COLORS.textMuted}
              keyboardType="decimal-pad"
              value={f}
              onChangeText={setF}
              accessibilityLabel="Fett pro 100 Gramm"
            />
          </View>
          <TouchableOpacity
            style={styles.microToggleRow}
            onPress={() => setShowMicros((current) => !current)}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={`Mikros und Salz (optional) ${showMicros ? 'ausblenden' : 'einblenden'}`}
            accessibilityState={{ expanded: showMicros }}
            aria-expanded={showMicros}
          >
            <Text style={styles.microToggleText}>Mikros und Salz (optional)</Text>
            <Feather name={showMicros ? 'chevron-up' : 'chevron-down'} size={18} color={COLORS.secondary} />
          </TouchableOpacity>
          {showMicros && (
            <View style={styles.customMicrosGrid}>
              {CUSTOM_MICRO_KEYS.map((key) => {
                const info = MICRO_RDA[key];
                return (
                  <View key={key} style={styles.customMicroInputWrap}>
                    <Text style={styles.customMicroLabel}>{info.name || info.shortName}</Text>
                    <TextInput
                      style={styles.inputMacro}
                      placeholder={info.unit}
                      placeholderTextColor={COLORS.textMuted}
                      keyboardType="decimal-pad"
                      value={micros[key] || ''}
                      onChangeText={(value) => setMicros((current) => ({ ...current, [key]: value }))}
                      accessibilityLabel={`${info.name} (optional) eintragen`}
                    />
                  </View>
                );
              })}
            </View>
          )}
          <TextInput
            style={styles.input}
            placeholder="Gegessene Menge in Gramm"
            placeholderTextColor={COLORS.textMuted}
            keyboardType="decimal-pad"
            value={grams}
            onChangeText={setGrams}
            accessibilityLabel="Gegessene Menge in Gramm"
          />
          <Button
            label="Speichern und hinzufügen"
            onPress={handleSave}
            style={{ marginBottom: 10 }}
            accessibilityLabel="Manuelles Lebensmittel speichern und hinzufügen"
            accessibilityHint={canSaveCustomFood ? 'Speichert das Lebensmittel und fügt die angegebene Menge zum Tageslog hinzu' : 'Fülle Name, Kalorien, Makros und eine gültige Grammmenge aus'}
            disabled={!canSaveCustomFood}
          />
          <Button
            label="Abbrechen"
            variant="secondary"
            onPress={onClose}
            accessibilityLabel="Manuelles Lebensmittel abbrechen"
          />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const PortionModal = ({ visible, food, onClose, onConfirm }) => {
  const [grams, setGrams] = useState('100');

  useEffect(() => {
    if (visible) setGrams(String(getDefaultPortionGrams(food)));
  }, [visible, food]);

  if (!food) return null;

  const defaultPortionGrams = getDefaultPortionGrams(food);
  const defaultPortionRule = getDefaultPortionRule(food);
  const quickGramOptions = getQuickGramOptions(defaultPortionGrams);
  const canSavePortion = isPositiveAmountInput(grams);
  const gramsNum = parseAmount(grams);
  const preview = canSavePortion ? buildPortionFood(food, gramsNum) : null;

  const save = () => {
    if (!canSavePortion || !preview) {
      Alert.alert('Fehler', 'Bitte gib eine gültige Grammzahl ein.');
      return;
    }
    onConfirm(food, gramsNum);
  };

  return (
    <Modal visible={visible} animationType={Platform.OS === 'web' ? 'none' : 'slide'} transparent onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalContainer}>
        <View style={[styles.modalContent, styles.portionModalContent]} accessibilityViewIsModal>
          <ScrollView
            style={styles.portionModalScroll}
            contentContainerStyle={styles.portionModalScrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.modalTitle} accessibilityRole="header">Menge eintragen</Text>
            <Text style={styles.portionFoodName}>{food.name}</Text>
            <Text style={styles.modalHint}>
              Basis: {food.kcal} kcal, Protein {food.p} g, Kohlenhydrate {food.c} g, Fett {food.f} g pro {formatServingLabel(food.servingLabel || '100g')}.
            </Text>
            <Text style={styles.portionDefaultHint}>
              Startwert: {defaultPortionGrams} g{parseAmount(food.lastPortionGrams) > 0 ? ' wie beim letzten Mal. Du kannst den Wert direkt anpassen.' : defaultPortionRule ? ' als typische Portion. Du kannst den Wert direkt anpassen.' : '. Du kannst den Wert direkt anpassen.'}
            </Text>

            <View style={styles.gramsRow}>
              <TextInput
                style={styles.gramsInput}
                value={grams}
                onChangeText={setGrams}
                keyboardType="numeric"
                placeholder={String(defaultPortionGrams)}
                placeholderTextColor={COLORS.textMuted}
                accessibilityLabel="Menge in Gramm"
              />
              <Text style={styles.gramsUnit}>g</Text>
            </View>

            <View style={styles.quickGramRow}>
              {quickGramOptions.map((value) => {
                const active = grams === value;
                return (
                  <TouchableOpacity
                    key={value}
                    style={[styles.quickGramChip, active && styles.quickGramChipActive]}
                    onPress={() => setGrams(value)}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel={`${value} Gramm auswählen`}
                    accessibilityState={{ selected: active }}
                    aria-pressed={active}
                  >
                    <Text style={[styles.quickGramText, active && styles.quickGramTextActive]}>{value} g</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {preview ? (
              <View style={styles.portionPreview}>
                <Text style={styles.portionPreviewKcal}>{preview.kcal} kcal</Text>
                <Text style={styles.portionPreviewText}>
                  Protein {formatGramValue(preview.p)} | Kohlenhydrate {formatGramValue(preview.c)} | Fett {formatGramValue(preview.f)}
                </Text>
              </View>
            ) : null}

            <Button
              label="Zum Tageslog hinzufügen"
              icon="plus"
              onPress={save}
              style={{ marginTop: 16, marginBottom: 10 }}
              accessibilityLabel="Portion zum Tageslog hinzufügen"
              accessibilityHint={canSavePortion ? 'Fügt diese Portion zum Tageslog hinzu' : 'Gib eine gültige Grammmenge größer als null ein'}
              disabled={!canSavePortion}
            />
            <Button
              label="Abbrechen"
              variant="secondary"
              onPress={onClose}
              accessibilityLabel="Portionseingabe abbrechen"
            />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const EditFoodLogModal = ({ visible, entry, sourceFood, onClose, onSave }) => {
  const [grams, setGrams] = useState('100');
  const [dateKey, setDateKey] = useState(getLocalDateKey());
  const [timeValue, setTimeValue] = useState(formatTimeInput());

  useEffect(() => {
    if (!visible || !entry) return;
    setGrams(String(entry.grams || getBaseGrams(entry)));
    setDateKey(entry.dateKey || getLocalDateKey(entry.timestamp));
    setTimeValue(formatTimeInput(entry.timestamp || Date.now()));
  }, [visible, entry]);

  if (!entry) return null;

  const canSaveEdit = (
    isPositiveAmountInput(grams) &&
    isValidLocalDateKey(dateKey) &&
    isValidTimeInput(timeValue)
  );
  const previewSource = sourceFood || entry;
  const preview = canSaveEdit ? buildPortionFood(previewSource, parseAmount(grams)) : null;

  const save = () => {
    if (!canSaveEdit || !preview) {
      Alert.alert('Fehler', 'Bitte Menge, Datum und Uhrzeit pruefen.');
      return;
    }
    onSave({
      ...entry,
      ...preview,
      id: entry.id,
      logId: entry.logId,
      baseFoodId: entry.baseFoodId || sourceFood?.id || preview.baseFoodId,
      timestamp: buildTimestampFromDateTime(dateKey, timeValue),
      dateKey,
      updatedAt: Date.now(),
    });
  };

  return (
    <Modal visible={visible} animationType={Platform.OS === 'web' ? 'none' : 'slide'} transparent onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalContainer}>
        <View style={[styles.modalContent, styles.portionModalContent]} accessibilityViewIsModal>
          <ScrollView
            style={styles.portionModalScroll}
            contentContainerStyle={styles.portionModalScrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.modalTitle} accessibilityRole="header">Tageslog-Eintrag bearbeiten</Text>
            <Text style={styles.portionFoodName}>{entry.name}</Text>
            <Text style={styles.modalHint}>Passe Menge, Datum oder Uhrzeit an. Die Naehrwerte werden direkt neu berechnet.</Text>

            <View style={styles.gramsRow}>
              <TextInput
                style={styles.gramsInput}
                value={grams}
                onChangeText={setGrams}
                keyboardType="decimal-pad"
                placeholder="100"
                placeholderTextColor={COLORS.textMuted}
                accessibilityLabel="Bearbeitete Menge in Gramm"
              />
              <Text style={styles.gramsUnit}>g</Text>
            </View>

            <View style={styles.editDateTimeRow}>
              <View style={styles.editDateInputWrap}>
                <Text style={styles.editInputLabel}>Datum</Text>
                <TextInput
                  style={styles.input}
                  value={dateKey}
                  onChangeText={setDateKey}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={COLORS.textMuted}
                  accessibilityLabel="Datum fuer Tageslog-Eintrag"
                />
              </View>
              <View style={styles.editTimeInputWrap}>
                <Text style={styles.editInputLabel}>Uhrzeit</Text>
                <TextInput
                  style={styles.input}
                  value={timeValue}
                  onChangeText={setTimeValue}
                  placeholder="HH:MM"
                  placeholderTextColor={COLORS.textMuted}
                  accessibilityLabel="Uhrzeit fuer Tageslog-Eintrag"
                />
              </View>
            </View>

            {preview ? (
              <View style={styles.portionPreview}>
                <Text style={styles.portionPreviewKcal}>{preview.kcal} kcal</Text>
                <Text style={styles.portionPreviewText}>
                  Protein {formatGramValue(preview.p)} | Kohlenhydrate {formatGramValue(preview.c)} | Fett {formatGramValue(preview.f)}
                </Text>
              </View>
            ) : null}

            <Button
              label="Eintrag speichern"
              icon="check"
              onPress={save}
              style={{ marginTop: 16, marginBottom: 10 }}
              accessibilityLabel="Tageslog-Eintrag speichern"
              accessibilityHint={canSaveEdit ? 'Speichert Menge, Datum und Uhrzeit fuer diesen Tageslog-Eintrag' : 'Gib eine gueltige Menge, ein Datum und eine Uhrzeit ein'}
              disabled={!canSaveEdit}
            />
            <Button
              label="Abbrechen"
              variant="secondary"
              onPress={onClose}
              accessibilityLabel="Tageslog-Bearbeitung abbrechen"
            />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const NutritionView = ({ state, dispatch }) => {
  const feedbackCapture = useFeedbackCapture();
  const [scannerOpen, setScannerOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [hasPermission, setHasPermission] = useState(null);
  const [remoteQuery, setRemoteQuery] = useState('');
  const [manualBarcode, setManualBarcode] = useState('');
  const [manualFoodBarcode, setManualFoodBarcode] = useState('');
  const [remoteLoading, setRemoteLoading] = useState(false);
  const [remoteError, setRemoteError] = useState('');
  const [remoteResults, setRemoteResults] = useState([]);
  const [scannerBusy, setScannerBusy] = useState(false);
  const [scannerStatus, setScannerStatus] = useState('Richte Barcode-Scanner aus.');
  const [scannerTorchOn, setScannerTorchOn] = useState(false);
  const [scannerSessionId, setScannerSessionId] = useState(0);
  const [scannerCameraActive, setScannerCameraActive] = useState(false);
  const [cameraMountError, setCameraMountError] = useState('');
  const [portionFood, setPortionFood] = useState(null);
  const [editLogEntry, setEditLogEntry] = useState(null);
  const [portionSuccessText, setPortionSuccessText] = useState('');
  const [logNotice, setLogNotice] = useState('');
  const [selectedTerm, setSelectedTerm] = useState(null);
  const [nutritionDetailsOpen, setNutritionDetailsOpen] = useState(false);
  const [quickFoodsExpanded, setQuickFoodsExpanded] = useState(true);
  const [selectedLogDateKey, setSelectedLogDateKey] = useState(getLocalDateKey());
  const [logDateInput, setLogDateInput] = useState(getLocalDateKey());
  const remoteLookupIdRef = useRef(0);
  const scannerBusyRef = useRef(false);
  const scannerOpenRef = useRef(false);
  const scannerSessionRef = useRef(0);
  const scannerStartTimerRef = useRef(null);
  const scannerUnlockTimerRef = useRef(null);
  const scrollRef = useRef(null);
  const captureOffsetRef = useRef(0);
  const remoteSearchQuery = remoteQuery.trim();
  const remoteSearchBarcode = cleanBarcode(remoteSearchQuery);
  const canRunRemoteLookup = remoteSearchQuery.length >= 2 && !remoteLoading;
  const canLoadManualBarcode = cleanBarcode(manualBarcode).length >= 8 && !scannerBusy;
  const canSaveScannerBarcode = cleanBarcode(manualBarcode).length >= 8 && !scannerBusy;
  const remoteMissingBarcode = (
    remoteError === 'Kein Produkt zu diesem Barcode gefunden.' &&
    remoteSearchBarcode.length >= 8
  );
  const showNoResultsActions = remoteError === 'Keine Treffer gefunden.' && !remoteLoading;
  const showLookupEmptyActions = showNoResultsActions || (remoteMissingBarcode && !remoteLoading);
  const foodSearchActive = remoteSearchQuery.length >= 2 || remoteLoading || remoteResults.length > 0 || remoteError.length > 0;
  const scrollToFoodCapture = () => {
    scrollRef.current?.scrollTo?.({
      y: Math.max(captureOffsetRef.current - 12, 0),
      animated: true,
    });
  };

  const selectLogDate = (dateKey) => {
    const nextDateKey = isValidLocalDateKey(dateKey) ? dateKey : getLocalDateKey();
    setSelectedLogDateKey(nextDateKey);
    setLogDateInput(nextDateKey);
  };

  useEffect(() => {
    (async () => {
      if (Platform.OS === 'web') {
        setHasPermission(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (!logNotice) return undefined;
    const timeout = setTimeout(() => setLogNotice(''), 2600);
    return () => clearTimeout(timeout);
  }, [logNotice]);

  useEffect(() => () => {
    if (scannerStartTimerRef.current) {
      clearTimeout(scannerStartTimerRef.current);
    }
    if (scannerUnlockTimerRef.current) {
      clearTimeout(scannerUnlockTimerRef.current);
    }
  }, []);

  const todayDateKey = getLocalDateKey();
  const todayFoodLog = useMemo(
    () => state.foodLog.filter((item) => (item.dateKey || getLocalDateKey(item.timestamp)) === todayDateKey),
    [state.foodLog, todayDateKey]
  );
  const selectedFoodLog = useMemo(
    () => state.foodLog.filter((item) => (item.dateKey || getLocalDateKey(item.timestamp)) === selectedLogDateKey),
    [state.foodLog, selectedLogDateKey]
  );
  const selectedLogDateLabel = formatLogDate(selectedLogDateKey);

  const micros = todayFoodLog.reduce((acc, item) => {
    Object.keys(item.micros || {}).forEach((key) => {
      acc[key] = (acc[key] || 0) + item.micros[key];
    });
    return acc;
  }, {});

  const macroTotals = useMemo(
    () => todayFoodLog.reduce((acc, item) => ({
      p: acc.p + (item.p || 0),
      c: acc.c + (item.c || 0),
      f: acc.f + (item.f || 0),
    }), { p: 0, c: 0, f: 0 }),
    [todayFoodLog]
  );
  const todayCalories = todayFoodLog.reduce((acc, item) => acc + (item.kcal || 0), 0);
  const calorieGoal = getNutritionCalorieTarget(state.user.goals.kcal);
  const activityCalories = calculateExerciseCaloriesForDate(state.history, state.user, todayDateKey, state.cardioSessions);
  const caloriesLeft = Math.max(calorieGoal - todayCalories, 0);
  const calorieProgress = Math.min(todayCalories / calorieGoal, 1);
  const quickFoods = useMemo(
    () => buildQuickFoods(state.foodLog, state.foodDB),
    [state.foodLog, state.foodDB]
  );
  const microSummary = useMemo(() => (
    MICRO_SUMMARY_KEYS.map((key) => {
      const value = micros[key] || 0;
      const goal = getMicroGoal(state.user.goals, key);
      return {
        key,
        info: MICRO_RDA[key],
        value,
        goal,
        progress: getNutritionProgress(value, goal),
      };
    })
  ), [micros, state.user.goals]);
  const calorieRingAccessibilityLabel = `Kalorienring: ${todayCalories} von ${calorieGoal} kcal, ${formatNutritionProgressPercent(calorieProgress)} erreicht. ${todayFoodLog.length} ${todayFoodLog.length === 1 ? 'Eintrag' : 'Einträge'} heute.`;
  const macroProgressItems = [
    {
      key: 'p',
      label: 'Protein',
      termId: 'protein',
      value: macroTotals.p,
      goal: state.user.goals.p || 1,
      color: COLORS.primary,
      meta: 'Eiweiß',
    },
    {
      key: 'c',
      label: 'Kohlenhydrate',
      termId: 'carbs',
      value: macroTotals.c,
      goal: state.user.goals.c || 1,
      color: COLORS.secondary,
      meta: 'Energie',
    },
    {
      key: 'f',
      label: 'Fett',
      termId: 'fat',
      value: macroTotals.f,
      goal: state.user.goals.f || 1,
      color: COLORS.warning,
      meta: 'Fette',
    },
  ].map((item) => ({
    ...item,
    progress: getNutritionProgress(item.value, item.goal),
  }));
  const heroMicroAccessibilityLabel = formatMicroSummaryAccessibilityLabel(microSummary);
  const nutritionDetailAccessibilityLabel = `Ernährungsdetails anzeigen: ${todayCalories} kcal erfasst, ${formatRoundedGramValue(macroTotals.p)} Protein, ${formatRoundedGramValue(macroTotals.c)} Kohlenhydrate, ${formatRoundedGramValue(macroTotals.f)} Fett. ${heroMicroAccessibilityLabel}`;
  const editLogSourceFood = useMemo(() => {
    if (!editLogEntry) return null;
    return state.foodDB.find((food) => (
      food.id === editLogEntry.baseFoodId ||
      food.id === editLogEntry.id ||
      (editLogEntry.barcode && food.barcode === editLogEntry.barcode)
    )) || null;
  }, [editLogEntry, state.foodDB]);

  const captureNutritionFeedbackTarget = (label, kind = 'card') => {
    if (!feedbackCapture.enabled) return;
    feedbackCapture.captureTarget(buildFeedbackTarget({
      kind,
      screen: feedbackCapture.currentView || 'nutrition',
      label,
    }));
  };

  const openNutritionTerm = (termId) => {
    const term = getNutritionTermById(termId);
    if (term) setSelectedTerm(term);
  };

  const openPortionModal = (food, successText) => {
    const storedFood = state.foodDB.find((item) => (
      item.id === (food.baseFoodId || food.id) || (food.barcode && item.barcode === food.barcode)
    ));
    setPortionFood(storedFood?.lastPortionGrams && !food.lastPortionGrams
      ? { ...food, lastPortionGrams: storedFood.lastPortionGrams }
      : food);
    setPortionSuccessText(successText || `${food.name} wurde hinzugefügt.`);
  };

  const isFoodFavorite = (food = {}) => {
    const foodId = food.baseFoodId || food.id;
    const storedFood = state.foodDB.find((item) => item.id === foodId);
    return !!storedFood?.favorite || !!food.favorite;
  };

  const toggleFoodFavorite = (food = {}) => {
    const currentlyFavorite = isFoodFavorite(food);
    dispatch({ type: 'TOGGLE_FOOD_FAVORITE', payload: food });
    setLogNotice(currentlyFavorite ? `${food.name} aus Schnellwahl-Favoriten entfernt.` : `${food.name} als Schnellwahl-Favorit gespeichert.`);
  };

  const clearScannerStartTimer = () => {
    if (scannerStartTimerRef.current) {
      clearTimeout(scannerStartTimerRef.current);
      scannerStartTimerRef.current = null;
    }
  };

  const clearScannerUnlockTimer = () => {
    if (scannerUnlockTimerRef.current) {
      clearTimeout(scannerUnlockTimerRef.current);
      scannerUnlockTimerRef.current = null;
    }
  };

  const unlockScannerAfterDelay = (delayMs = 1300) => {
    clearScannerUnlockTimer();
    scannerUnlockTimerRef.current = setTimeout(() => {
      scannerBusyRef.current = false;
      setScannerBusy(false);
      scannerUnlockTimerRef.current = null;
    }, delayMs);
  };

  const beginScannerSession = () => {
    const nextSessionId = scannerSessionRef.current + 1;
    scannerSessionRef.current = nextSessionId;
    setScannerSessionId(nextSessionId);
    return nextSessionId;
  };

  const isCurrentScannerSession = (sessionId) => (
    scannerOpenRef.current && scannerSessionRef.current === sessionId
  );

  const endScannerSession = () => {
    clearScannerStartTimer();
    clearScannerUnlockTimer();
    scannerOpenRef.current = false;
    const nextSessionId = scannerSessionRef.current + 1;
    scannerSessionRef.current = nextSessionId;
    setScannerSessionId(nextSessionId);
    setScannerCameraActive(false);
    setScannerOpen(false);
  };

  const activateScannerCamera = (sessionId) => {
    clearScannerStartTimer();
    scannerStartTimerRef.current = setTimeout(() => {
      if (scannerOpenRef.current && scannerSessionRef.current === sessionId) {
        setScannerCameraActive(true);
      }
      scannerStartTimerRef.current = null;
    }, 180);
  };

  const openScanner = async () => {
    scannerBusyRef.current = false;
    scannerOpenRef.current = true;
    clearScannerStartTimer();
    clearScannerUnlockTimer();
    setScannerBusy(false);
    setScannerCameraActive(false);
    setScannerOpen(true);
    setManualBarcode('');
    setScannerTorchOn(false);
    setCameraMountError('');
    setScannerStatus('Richte Barcode-Scanner aus.');
    const sessionId = beginScannerSession();
    let canStartCamera = Platform.OS !== 'web';
    if (Platform.OS !== 'web' && hasPermission !== true) {
      try {
        const { status } = await Camera.requestCameraPermissionsAsync();
        canStartCamera = status === 'granted';
        setHasPermission(canStartCamera);
      } catch {
        canStartCamera = false;
        setHasPermission(false);
        setScannerStatus('Kamerazugriff konnte nicht angefragt werden.');
      }
    }
    if (canStartCamera) {
      activateScannerCamera(sessionId);
    }
  };

  const closeScanner = () => {
    scannerBusyRef.current = false;
    clearScannerUnlockTimer();
    endScannerSession();
    setManualBarcode('');
    setScannerBusy(false);
    setScannerTorchOn(false);
    setCameraMountError('');
    setScannerStatus('Richte Barcode-Scanner aus.');
  };

  const openManualFoodModal = (barcode = '') => {
    setManualFoodBarcode(cleanBarcode(barcode));
    setModalOpen(true);
  };

  const closeManualFoodModal = () => {
    setModalOpen(false);
    setManualFoodBarcode('');
  };

  const openManualFoodFromScanner = () => {
    const barcode = cleanBarcode(manualBarcode);
    if (barcode.length < 8) return;
    scannerBusyRef.current = false;
    clearScannerUnlockTimer();
    endScannerSession();
    setManualBarcode('');
    setScannerBusy(false);
    setScannerTorchOn(false);
    setCameraMountError('');
    setScannerStatus('Richte Barcode-Scanner aus.');
    openManualFoodModal(barcode);
  };

  const addFoodToLog = (food, grams, successText) => {
    const timestamp = buildTimestampFromDateTime(selectedLogDateKey, formatTimeInput());
    const logEntry = {
      ...buildPortionFood(food, grams),
      timestamp,
      dateKey: selectedLogDateKey,
    };
    dispatch({ type: 'ADD_FOOD', payload: { food: { ...food, lastPortionGrams: Math.round(parseAmount(grams)) }, logEntry } });
    setPortionFood(null);
    setPortionSuccessText('');
    const dateSuffix = selectedLogDateKey === todayDateKey ? '' : ` fuer ${selectedLogDateLabel}`;
    setLogNotice(successText || `${logEntry.name} (${formatServingLabel(logEntry.servingLabel)}) wurde${dateSuffix} hinzugefuegt.`);
  };

  const resolveFoodByBarcode = async (barcode) => {
    const cleanCode = cleanBarcode(barcode);
    const cachedFood = state.foodDB.find(
      (food) => food.barcode === cleanCode || food.id === `off-${cleanCode}`
    );
    if (cachedFood) return cachedFood;
    if (BARCODE_DB[cleanCode]) {
      return {
        ...BARCODE_DB[cleanCode],
        barcode: cleanCode,
        sourceLabel: 'Barcode/Lokal',
        servingLabel: BARCODE_DB[cleanCode].servingLabel || '100g',
      };
    }
    return fetchFoodByBarcode(cleanCode);
  };

  const handleSaveCustomFood = (food, grams) => {
    const timestamp = buildTimestampFromDateTime(selectedLogDateKey, formatTimeInput());
    const logEntry = {
      ...buildPortionFood(food, grams),
      timestamp,
      dateKey: selectedLogDateKey,
    };
    const savedBarcode = cleanBarcode(food.barcode);
    const dateSuffix = selectedLogDateKey === todayDateKey ? '' : ` fuer ${selectedLogDateLabel}`;
    dispatch({ type: 'ADD_CUSTOM_FOOD', payload: { food, logEntry } });
    setModalOpen(false);
    setManualFoodBarcode('');
    if (savedBarcode) {
      setLogNotice(`${food.name} wurde fuer Barcode ${savedBarcode} gespeichert und${dateSuffix} hinzugefuegt.`);
      return;
    }
    setLogNotice(`${food.name} (${formatServingLabel(logEntry.servingLabel)}) wurde gespeichert und${dateSuffix} hinzugefuegt.`);
  };

  const updateFoodLogEntry = (entry) => {
    dispatch({ type: 'UPDATE_FOOD_LOG_ENTRY', payload: entry });
    setEditLogEntry(null);
    selectLogDate(entry.dateKey || getLocalDateKey(entry.timestamp));
    setLogNotice(`${entry.name} wurde aktualisiert.`);
  };

  const deleteFoodLogEntry = (entry) => {
    dispatch({ type: 'DELETE_FOOD_LOG_ENTRY', payload: entry.logId });
    setLogNotice(`${entry.name} wurde entfernt.`);
  };

  const invalidateRemoteLookup = () => {
    remoteLookupIdRef.current += 1;
    setRemoteLoading(false);
  };

  const handleRemoteQueryChange = (value) => {
    invalidateRemoteLookup();
    setRemoteQuery(value);
    setRemoteResults([]);
    setRemoteError('');
  };

  const runRemoteLookup = async (input = remoteQuery) => {
    const query = input.trim();
    const lookupId = remoteLookupIdRef.current + 1;
    remoteLookupIdRef.current = lookupId;
    const isCurrentLookup = () => remoteLookupIdRef.current === lookupId;
    if (query.length < 2) {
      setRemoteError('Bitte Namen oder Barcode eingeben.');
      setRemoteResults([]);
      return;
    }

    setRemoteLoading(true);
    setRemoteError('');
    setRemoteResults([]);

    try {
      if (isBarcodeQuery(query)) {
        const match = await resolveFoodByBarcode(query);
        if (!isCurrentLookup()) return;
        if (!match) {
          setRemoteResults([]);
          setRemoteError('Kein Produkt zu diesem Barcode gefunden.');
        } else {
          setRemoteResults([match]);
        }
      } else {
        const savedResults = searchSavedFoodsByQuery(state.foodDB, query);
        if (savedResults.length) {
          setRemoteResults(savedResults);
        }
        const onlineResults = await searchFoodsByQuery(query);
        const results = mergeSearchResults(savedResults, onlineResults);
        if (!isCurrentLookup()) return;
        setRemoteResults(results);
        if (!results.length) {
          setRemoteError('Keine Treffer gefunden.');
        }
      }
    } catch (error) {
      if (!isCurrentLookup()) return;
      setRemoteResults([]);
      setRemoteError('Lebensmittelsuche aktuell nicht verfügbar.');
    } finally {
      if (isCurrentLookup()) setRemoteLoading(false);
    }
  };

  const handleBarCodeScanned = async (scanResult = {}, sessionId = scannerSessionRef.current) => {
    if (!isCurrentScannerSession(sessionId)) return;
    if (scannerBusyRef.current) return;
    const data = scanResult.data || scanResult.nativeEvent?.data;
    if (!data) {
      setScannerStatus('Barcode erkannt, aber ohne lesbaren Inhalt. Halte ihn erneut in den Rahmen.');
      return;
    }

    const barcode = cleanBarcode(data);
    if (barcode.length < 8) {
      const compactCode = String(data || '').trim().replace(/[^a-z0-9]/gi, '');
      const looksLikeManufacturerCode = compactCode.length >= 8 && /[a-z]/i.test(compactCode);
      setScannerStatus(
        looksLikeManufacturerCode
          ? 'Hersteller-Code erkannt, aber kein EAN/GTIN-Zahlencode. Scanne den reinen Zahlencode oder speichere das Lebensmittel manuell.'
          : 'Code zu kurz erkannt. Halte nur den Strichcode ruhig in den Rahmen.'
      );
      return;
    }

    scannerBusyRef.current = true;
    setScannerBusy(true);
    setManualBarcode(barcode);
    setScannerStatus(`Suche Produkt ${barcode}...`);
    let keepScannerLocked = false;
    let shouldResetScannerStatus = true;

    try {
      const food = await resolveFoodByBarcode(barcode);
      if (!isCurrentScannerSession(sessionId)) return;
      if (!food) {
        shouldResetScannerStatus = false;
        setScannerStatus(`Kein Produkt zu ${barcode} gefunden. Du kannst weiter scannen oder den Code ueber die Suche eingeben.`);
      } else {
        keepScannerLocked = true;
        endScannerSession();
        setScannerTorchOn(false);
        setManualBarcode('');
        openPortionModal(food, `${food.name} wurde per Barcode hinzugefügt.`);
      }
    } catch (error) {
      if (!isCurrentScannerSession(sessionId)) return;
      shouldResetScannerStatus = false;
      setScannerStatus(`Barcode ${barcode} erkannt, aber online gerade nicht geladen. Pruefe Internet oder suche das Produkt per Name.`);
    } finally {
      if (!isCurrentScannerSession(sessionId) && !keepScannerLocked) return;
      if (!keepScannerLocked) {
        unlockScannerAfterDelay(1500);
      } else {
        setScannerBusy(false);
      }
      if (shouldResetScannerStatus) {
        setScannerStatus('Richte Barcode-Scanner aus.');
      }
    }
  };

  const lookupManualBarcode = async () => {
    const sessionId = scannerSessionRef.current;
    if (!isCurrentScannerSession(sessionId) || scannerBusyRef.current) return;
    const barcode = cleanBarcode(manualBarcode);
    if (barcode.length < 8) {
      Alert.alert('Fehler', 'Bitte einen gültigen Barcode eingeben.');
      return;
    }

    scannerBusyRef.current = true;
    setScannerBusy(true);
    setScannerStatus(`Suche Produkt ${barcode}...`);
    let keepScannerLocked = false;

    try {
      const food = await resolveFoodByBarcode(barcode);
      if (!isCurrentScannerSession(sessionId)) return;
      if (!food) {
        Alert.alert('Kein Treffer', 'Zu diesem Barcode wurden keine Produktdaten gefunden.');
      } else {
        keepScannerLocked = true;
        endScannerSession();
        setManualBarcode('');
        setScannerTorchOn(false);
        openPortionModal(food, `${food.name} wurde hinzugefügt.`);
      }
    } catch (error) {
      if (!isCurrentScannerSession(sessionId)) return;
      Alert.alert('Fehler', 'Barcode konnte gerade nicht geladen werden.');
    } finally {
      if (!isCurrentScannerSession(sessionId) && !keepScannerLocked) return;
      if (!keepScannerLocked) {
        scannerBusyRef.current = false;
      }
      setScannerBusy(false);
      setScannerStatus('Richte Barcode-Scanner aus.');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.screenTitle}>Ernährung</Text>
        <Text style={styles.subtitle}>Suchen, Menge wählen, direkt ins Tageslog.</Text>
      </View>

      <ScrollView ref={scrollRef} contentContainerStyle={styles.content}>
        <View style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <View style={styles.heroTopCopy}>
              <Text style={styles.heroLabel}>Heute</Text>
              <Text style={styles.heroTitle}>{todayCalories} kcal erfasst</Text>
            </View>
            <Pressable
              style={styles.heroBadge}
              onPress={(event) => {
                event?.stopPropagation?.();
                openNutritionTerm('calories');
              }}
              accessibilityRole="button"
              accessibilityLabel="Kalorien erklären"
              hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
            >
              <Feather name="help-circle" size={15} color={COLORS.primary} />
              <Text style={styles.heroBadgeText}>Ziel {state.user.goals.kcal} kcal</Text>
            </Pressable>
          </View>

          {todayFoodLog.length === 0 ? (
            <View style={styles.emptyHeroActions}>
              <Button
                label="Lebensmittel suchen"
                icon="search"
                onPress={scrollToFoodCapture}
                style={styles.emptyHeroButton}
                accessibilityHint="Springt zur Lebensmittelsuche unter dem Tagesziel"
              />
              <Button
                label="Manuell"
                icon="edit-3"
                variant="secondary"
                onPress={() => openManualFoodModal()}
                style={styles.emptyHeroButton}
                accessibilityLabel="Lebensmittel manuell erfassen"
              />
            </View>
          ) : null}

          <View
            style={styles.calorieRingRow}
            accessible
            accessibilityLabel={calorieRingAccessibilityLabel}
          >
            <NutritionProgressRing
              progress={calorieProgress}
              size={136}
              stroke={12}
              color={todayCalories > calorieGoal ? COLORS.danger : COLORS.primary}
              centerValue={Math.abs(calorieGoal - todayCalories)}
              centerLabel={todayCalories > calorieGoal ? 'kcal drüber' : 'kcal übrig'}
            />
            <View style={styles.calorieRingCopy}>
              <Text style={styles.calorieRingTitle}>Tagesziel</Text>
              <Text style={styles.calorieRingValueText}>
                <CountUpText value={todayCalories} style={styles.calorieRingValueText} /> / <CountUpText value={calorieGoal} style={styles.calorieRingValueText} /> kcal
              </Text>
              <Text style={styles.calorieRingMeta}>
                {todayFoodLog.length} {todayFoodLog.length === 1 ? 'Eintrag' : 'Einträge'} heute · {Math.round(calorieProgress * 100)} % erreicht
              </Text>
              {activityCalories > 0 ? (
                <View
                  style={styles.activityCreditRow}
                  accessible
                  accessibilityLabel={`Training und Cardio heute: ${activityCalories} kcal Aktivität. Das Tagesziel bleibt ${calorieGoal} kcal.`}
                >
                  <Feather name="activity" size={13} color={COLORS.secondary} />
                  <Text style={styles.activityCreditText}>Training/Cardio heute</Text>
                  <Text style={styles.activityCreditValue}>{activityCalories} kcal</Text>
                </View>
              ) : null}
            </View>
          </View>

          <View style={styles.macroRingGrid}>
            {macroProgressItems.map((item) => (
              <Pressable
                key={item.key}
                style={styles.macroRingCard}
                onPress={(event) => {
                  event?.stopPropagation?.();
                  openNutritionTerm(item.termId);
                }}
                accessibilityRole="button"
                accessibilityLabel={`${item.label}-Ring erklären: ${formatRoundedGramValue(item.value)} von ${formatGramValue(item.goal)}, ${formatNutritionProgressPercent(item.progress)} erreicht.`}
                hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
              >
                <NutritionProgressRing
                  progress={item.progress}
                  size={68}
                  stroke={7}
                  color={item.color}
                />
                <View style={styles.macroRingText}>
                  <Text style={styles.macroRingLabel}>{item.label}</Text>
                  <CountUpText
                    value={item.value}
                    formatter={formatRoundedGramValue}
                    style={[styles.macroRingValue, { color: item.color }]}
                  />
                  <Text style={styles.macroRingMeta}>von {formatGramValue(item.goal)}</Text>
                </View>
              </Pressable>
            ))}
          </View>
          <View
            style={styles.heroMicroRow}
            accessible
            accessibilityLabel={heroMicroAccessibilityLabel}
          >
            {microSummary.map(({ key, info, value, goal, progress }) => (
              <View key={key} style={styles.heroMicroPill}>
                <Text style={styles.heroMicroLabel} numberOfLines={1}>{info.name || info.shortName}</Text>
                <CountUpText
                  value={value}
                  formatter={(current) => formatMicroValue(key, current)}
                  style={styles.heroMicroValue}
                />
                <Text style={styles.heroMicroMeta}>von {formatMicroValue(key, goal)}</Text>
                <View style={styles.heroMicroTrack}>
                  <GrowBarFill
                    percent={progress * 100}
                    style={[
                      styles.heroMicroFill,
                      {
                        backgroundColor: MICROS_COLORS[key] || COLORS.secondary,
                      },
                    ]}
                  />
                </View>
              </View>
            ))}
          </View>
          <Pressable
            style={styles.heroDetailHint}
            onPress={() => setNutritionDetailsOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={nutritionDetailAccessibilityLabel}
            accessibilityHint="Öffnet Makro- und Mikro-Verläufe für Woche, Monat und 3-Monats-Blick"
          >
            <Text style={styles.heroDetailHintText}>Details, Graphen und Bedarf anzeigen</Text>
            <Feather name="chevron-right" size={16} color={COLORS.secondary} />
          </Pressable>
        </View>

        {logNotice.length > 0 && (
          <View style={styles.notice}>
            <Feather name="check-circle" size={17} color={COLORS.success} />
            <Text style={styles.noticeText}>{logNotice}</Text>
          </View>
        )}

        <Card
          style={styles.captureCard}
          onLayout={(event) => {
            captureOffsetRef.current = event.nativeEvent.layout.y;
          }}
        >
          <View style={styles.captureHeader}>
            <View style={styles.captureTopLine}>
              <Text style={styles.captureEyebrow}>Lebensmittel erfassen</Text>
            </View>
            <Text style={styles.captureTitle}>Lebensmittel hinzufügen</Text>
            <Text style={styles.cardText}>Suchen, scannen oder eigene Werte speichern - alles in einem Arbeitsbereich.</Text>
          </View>

          <View style={styles.captureGrid}>
            <Pressable
              style={styles.captureMethod}
              onPress={openScanner}
              accessibilityRole="button"
              accessibilityLabel="Barcode erfassen"
              accessibilityHint="Öffnet Scanner oder Web-Barcode-Eingabe"
            >
              <View style={styles.captureMethodIcon}>
                <Feather name="camera" size={17} color={COLORS.bg} />
              </View>
              <View style={styles.captureMethodCopy}>
                <Text style={styles.captureMethodTitle}>Barcode</Text>
                <Text style={styles.captureMethodText}>Produkt scannen</Text>
              </View>
            </Pressable>
            <Pressable
              style={styles.captureMethod}
              onPress={() => openManualFoodModal()}
              accessibilityRole="button"
              accessibilityLabel="Lebensmittel manuell hinzufügen"
              accessibilityHint="Öffnet den Dialog für eigene Lebensmittelwerte"
            >
              <View style={[styles.captureMethodIcon, styles.captureMethodIconSecondary]}>
                <Feather name="edit-3" size={17} color={COLORS.secondary} />
              </View>
              <View style={styles.captureMethodCopy}>
                <Text style={styles.captureMethodTitle}>Manuell</Text>
                <Text style={styles.captureMethodText}>Eigene Werte</Text>
              </View>
            </Pressable>
          </View>

          <View style={styles.searchWorkbench}>
            <View style={styles.searchHeaderRow}>
              <View style={styles.searchHeaderCopy}>
                <Text style={styles.searchLabel}>Datenbank-Suche</Text>
              </View>
              <View style={styles.lookupSourceRow}>
                <View style={styles.lookupSourceChip}>
                  <Feather name="shopping-bag" size={12} color={COLORS.secondary} />
                  <Text style={styles.lookupSourceText}>Produkte</Text>
                </View>
                <View style={styles.lookupSourceChip}>
                  <Feather name="database" size={12} color={COLORS.success} />
                  <Text style={styles.lookupSourceText}>Basis</Text>
                </View>
              </View>
            </View>

            <View style={styles.searchInputShell}>
              <Feather name="search" size={17} color={COLORS.textMuted} />
              <TextInput
                style={styles.searchInput}
                placeholder="z. B. Skyr, Hähnchenbrust oder 3274080005003"
                placeholderTextColor={COLORS.textMuted}
                value={remoteQuery}
                onChangeText={handleRemoteQueryChange}
                autoCapitalize="none"
                returnKeyType="search"
                onSubmitEditing={() => {
                  if (canRunRemoteLookup) runRemoteLookup();
                }}
                accessibilityLabel="Lebensmittel oder Barcode suchen"
              />
            </View>
          </View>

          <View style={styles.lookupActionsRow}>
            <Button
              label={isBarcodeQuery(remoteQuery) ? 'Barcode laden' : 'Lebensmittel suchen'}
              icon="search"
              onPress={() => runRemoteLookup()}
              style={styles.lookupButton}
              disabled={!canRunRemoteLookup}
              accessibilityLabel={isBarcodeQuery(remoteQuery) ? 'Barcode aus Suchfeld laden' : 'Lebensmittel aus Suchfeld suchen'}
              accessibilityHint={canRunRemoteLookup ? 'Startet die Suche mit dem aktuellen Feldinhalt' : 'Gib mindestens zwei Zeichen oder einen Barcode ein'}
            />
            <Button
              label="Leeren"
              variant="secondary"
              onPress={() => {
                invalidateRemoteLookup();
                setRemoteQuery('');
                setRemoteResults([]);
                setRemoteError('');
              }}
              style={styles.lookupButton}
              accessibilityLabel="Lebensmittelsuche leeren"
            />
          </View>

          {remoteLoading && (
            <View style={styles.lookupStateRow}>
              <ActivityIndicator color={COLORS.primary} />
              <Text style={styles.lookupStateText}>Lade Produktdaten...</Text>
            </View>
          )}

          {remoteError.length > 0 && !remoteLoading && (
            showLookupEmptyActions ? (
              <View style={styles.lookupEmptyState}>
                <Text style={styles.lookupEmptyTitle}>Keine passenden Treffer</Text>
                <Text style={styles.lookupEmptyText}>Barcode scannen oder Lebensmittel manuell speichern.</Text>
                <View style={styles.lookupEmptyActions}>
                  <Button
                    label="Barcode scannen"
                    icon="camera"
                    onPress={openScanner}
                    style={styles.lookupEmptyActionButton}
                    accessibilityLabel="Nach fehlendem Treffer Barcode scannen"
                    accessibilityHint="Öffnet den Barcode-Scanner mit manueller Eingabe als Fallback"
                  />
                  <Button
                    label="Manuell speichern"
                    icon="edit-3"
                    variant="secondary"
                    onPress={() => openManualFoodModal(remoteMissingBarcode ? remoteSearchBarcode : '')}
                    style={styles.lookupEmptyActionButton}
                    accessibilityLabel="Nach fehlendem Treffer Lebensmittel manuell speichern"
                    accessibilityHint="Öffnet den Dialog für ein eigenes Lebensmittel"
                  />
                </View>
              </View>
            ) : (
              <Text style={styles.lookupError}>{remoteError}</Text>
            )
          )}

          {remoteResults.length > 0 && (
            <View style={styles.resultList}>
              <View style={styles.resultListHeader}>
                <Text style={styles.resultListTitle}>Beste Treffer</Text>
                <Text style={styles.resultListMeta}>{remoteResults.length} sortiert</Text>
              </View>
              {remoteResults.map((item, index) => {
                const microChips = getFoodMicroChips(item, 2);
                const qualityChips = getFoodQualityChips(item);
                return (
                <Card
                  key={`${item.id}-${item.barcode || item.name}`}
                  style={styles.resultCard}
                  testID="food-search-result-card"
                >
                  <View style={styles.resultTopRow}>
                    <View style={styles.resultContent}>
                      <View style={styles.resultNameBlock}>
                        <Text style={[styles.cardTitle, styles.resultCardTitle]} numberOfLines={3}>{item.name}</Text>
                        {index === 0 ? (
                          <View style={styles.resultBadgeRow}>
                            <View style={styles.bestMatchBadge}>
                              <Text style={styles.bestMatchText}>Bester Treffer</Text>
                            </View>
                          </View>
                        ) : null}
                      </View>
                      {item.originalName && item.originalName !== item.name && (
                        <Text style={styles.originalFoodName}>{item.originalName}</Text>
                      )}
                      <View style={styles.foodMetaRow}>
                        <View style={styles.foodMetaChip}>
                          <Text style={styles.foodMetaText}>{getSourceLabel(item)}</Text>
                        </View>
                        {item.servingLabel && (
                          <View style={styles.foodMetaChip}>
                            <Text style={styles.foodMetaText}>{formatServingLabel(item.servingLabel)}</Text>
                          </View>
                        )}
                        {qualityChips.map((chip) => (
                          <View key={`${item.id}-${chip.key}`} style={[styles.qualityChip, styles[`qualityChip${chip.tone}`]]}>
                            <Text style={[styles.qualityChipText, styles[`qualityChipText${chip.tone}`]]}>{chip.label}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                    <View style={styles.resultActionColumn}>
                      <TouchableOpacity
                        style={[styles.favoriteFoodButton, isFoodFavorite(item) && styles.favoriteFoodButtonActive]}
                        onPress={() => toggleFoodFavorite(item)}
                        activeOpacity={0.85}
                        accessibilityRole="button"
                        accessibilityLabel={isFoodFavorite(item) ? `${item.name} aus Schnellwahl-Favoriten entfernen` : `${item.name} als Schnellwahl-Favorit merken`}
                        hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
                      >
                        <Feather name="star" size={17} color={isFoodFavorite(item) ? COLORS.bg : COLORS.primary} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.addFoodButton}
                        onPress={() => openPortionModal(item)}
                        activeOpacity={0.85}
                        accessibilityRole="button"
                        accessibilityLabel={`${item.name} zum Tageslog hinzufügen`}
                        hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
                      >
                        <Feather name="plus" size={18} color={COLORS.bg} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={styles.foodMetaRow}>
                    <View style={styles.foodMetaChip}>
                      <Text style={styles.foodMetaText}>{item.kcal} kcal</Text>
                    </View>
                    <View style={styles.foodMetaChip}>
                      <Text style={styles.foodMetaText}>Protein {formatGramValue(item.p)}</Text>
                    </View>
                    <View style={styles.foodMetaChip}>
                      <Text style={styles.foodMetaText}>Kohlenhydrate {formatGramValue(item.c)}</Text>
                    </View>
                    <View style={styles.foodMetaChip}>
                      <Text style={styles.foodMetaText}>Fett {formatGramValue(item.f)}</Text>
                    </View>
                    {microChips.map((micro) => (
                      <View key={`${item.id}-${micro.key}`} style={[styles.foodMetaChip, styles.microDataChip]}>
                        <Text style={styles.microDataText}>{micro.label} {micro.value}</Text>
                      </View>
                    ))}
                  </View>
                </Card>
                );
              })}
            </View>
          )}
        </Card>

        {!foodSearchActive && (
          <View style={styles.quickPanel}>
            <Pressable
              style={styles.quickPanelHeader}
              onPress={() => setQuickFoodsExpanded((current) => !current)}
              accessibilityRole="button"
              accessibilityLabel={`Schnell hinzufügen ${quickFoodsExpanded ? 'zuklappen' : 'aufklappen'}`}
              accessibilityState={{ expanded: quickFoodsExpanded }}
              aria-expanded={quickFoodsExpanded}
            >
              <Text style={styles.sectionTitle}>Schnell hinzufügen</Text>
              <View style={styles.sectionMetaButton}>
                <Text style={styles.sectionMeta}>{quickFoods.length} verfügbar</Text>
                <Feather name={quickFoodsExpanded ? 'chevron-up' : 'chevron-down'} size={16} color={COLORS.secondary} />
              </View>
            </Pressable>
            {quickFoodsExpanded && (
              <View style={styles.quickFoodGrid}>
                {quickFoods.map((item) => {
                  const favorite = isFoodFavorite(item);
                  return (
                    <View
                      key={item.id}
                      style={[styles.quickFoodCard, favorite && styles.quickFoodCardFavorite]}
                    >
                      <Pressable
                        style={styles.quickFoodMainAction}
                        onPress={() => openPortionModal(item)}
                        onLongPress={feedbackCapture.enabled ? () => captureNutritionFeedbackTarget(`Schnell hinzufügen: ${item.name}`) : undefined}
                        delayLongPress={650}
                        accessibilityRole="button"
                        accessibilityLabel={`${item.name} schnell hinzufügen`}
                        accessibilityHint={feedbackCapture.enabled ? 'Langes Drücken hält Feedback zu dieser Schnellkarte fest' : 'Öffnet die Portionseingabe für dieses Lebensmittel'}
                      >
                        <View style={styles.quickFoodTopRow}>
                          <View style={styles.quickFoodIcon}>
                            <Feather name="plus" size={15} color={COLORS.bg} />
                          </View>
                          <Text style={styles.quickFoodKcal}>{item.kcal} kcal</Text>
                        </View>
                        <Text style={styles.quickFoodName} numberOfLines={2}>{item.name}</Text>
                        <Text style={styles.quickFoodSource}>{item.quickLabel || getSourceLabel(item)}</Text>
                        <Text style={styles.quickFoodMeta}>Protein {formatGramValue(item.p)} | Kohlenhydrate {formatGramValue(item.c)} | Fett {formatGramValue(item.f)}</Text>
                      </Pressable>
                      <View style={styles.quickFoodFavoriteSlot}>
                        <TouchableOpacity
                          style={[styles.quickFoodFavoriteButton, favorite && styles.quickFoodFavoriteButtonActive]}
                          onPress={() => toggleFoodFavorite(item)}
                          activeOpacity={0.85}
                          accessibilityRole="button"
                          accessibilityLabel={favorite ? `${item.name} Schnellwahl-Favorit entfernen` : `${item.name} Schnellwahl-Favorit merken`}
                          accessibilityHint={favorite ? 'Entfernt dieses Lebensmittel aus der Schnellwahl' : 'Merkt dieses Lebensmittel oben in der Schnellwahl'}
                          hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
                        >
                          <Feather name="star" size={15} color={favorite ? COLORS.bg : COLORS.primary} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Tageslog</Text>
          <Text style={styles.sectionMeta}>{selectedFoodLog.length} {selectedFoodLog.length === 1 ? 'Eintrag' : 'Einträge'} · {selectedLogDateLabel}</Text>
        </View>

        <Card style={styles.logDateControlCard} testID="food-log-date-control">
          <View style={styles.logDateQuickRow}>
            {[
              { label: 'Heute', value: todayDateKey },
              { label: 'Gestern', value: getPreviousDateKey(todayDateKey) },
            ].map((item) => {
              const active = selectedLogDateKey === item.value;
              return (
                <TouchableOpacity
                  key={item.value}
                  style={[styles.logDateChip, active && styles.logDateChipActive]}
                  onPress={() => selectLogDate(item.value)}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel={`Tageslog ${item.label} anzeigen`}
                  accessibilityState={{ selected: active }}
                  aria-pressed={active}
                >
                  <Text style={[styles.logDateChipText, active && styles.logDateChipTextActive]}>{item.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <View style={styles.logDateInputRow}>
            <TextInput
              style={styles.logDateInput}
              value={logDateInput}
              onChangeText={(value) => {
                setLogDateInput(value);
                if (isValidLocalDateKey(value)) {
                  setSelectedLogDateKey(value);
                }
              }}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={COLORS.textMuted}
              accessibilityLabel="Datum für Tageslog auswählen"
            />
            <TouchableOpacity
              style={[
                styles.logDateApplyButton,
                !isValidLocalDateKey(logDateInput) && styles.logDateApplyButtonDisabled,
              ]}
              onPress={() => selectLogDate(logDateInput)}
              activeOpacity={0.85}
              disabled={!isValidLocalDateKey(logDateInput)}
              accessibilityRole="button"
              accessibilityLabel="Tageslog-Datum laden"
              accessibilityState={{ disabled: !isValidLocalDateKey(logDateInput) }}
            >
              <Feather name="calendar" size={16} color={isValidLocalDateKey(logDateInput) ? COLORS.bg : COLORS.textMuted} />
            </TouchableOpacity>
          </View>
        </Card>

        {selectedFoodLog.length === 0 ? (
          <Card outlined>
            <Text style={styles.cardTitle}>Noch keine Lebensmittel im Tageslog</Text>
            <Text style={styles.cardText}>Keine Einträge für {selectedLogDateLabel}. Suche oben ein Lebensmittel oder nutze einen manuellen Eintrag.</Text>
          </Card>
        ) : (
          selectedFoodLog.slice().reverse().map((item, index) => (
            <Card key={item.logId || `${item.name}-${item.timestamp}-${index}`} style={styles.foodCard}>
              {(() => {
                return (
                  <>
              <View style={styles.foodTopRow}>
                <View style={styles.foodTitleWrap}>
                  <Text style={styles.foodName}>{item.name}</Text>
                  <Text style={styles.foodTime}>{formatLogTime(item.timestamp)}</Text>
                </View>
                <View style={styles.foodRightWrap}>
                  <Text style={styles.foodKcal}>{item.kcal} kcal</Text>
                  <View style={styles.foodLogActionRow}>
                  <TouchableOpacity
                    style={[styles.favoriteFoodButtonSmall, isFoodFavorite(item) && styles.favoriteFoodButtonActive]}
                    onPress={() => toggleFoodFavorite(item)}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel={isFoodFavorite(item) ? `${item.name} aus Schnellwahl-Favoriten entfernen` : `${item.name} als Schnellwahl-Favorit merken`}
                    hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
                  >
                    <Feather name="star" size={14} color={isFoodFavorite(item) ? COLORS.bg : COLORS.primary} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.editFoodButton}
                    onPress={() => setEditLogEntry(item)}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel={`${item.name} bearbeiten`}
                    hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
                  >
                    <Feather name="edit-3" size={15} color={COLORS.secondary} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.deleteFoodButton}
                    onPress={() => deleteFoodLogEntry(item)}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel={`${item.name} aus Tageslog entfernen`}
                    hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
                  >
                    <Feather name="trash-2" size={15} color={COLORS.danger} />
                  </TouchableOpacity>
                  </View>
                </View>
              </View>
              <Text style={styles.foodLogMetaLine} numberOfLines={2}>
                {[
                  `Protein ${formatGramValue(item.p)}`,
                  `Kohlenhydrate ${formatGramValue(item.c)}`,
                  `Fett ${formatGramValue(item.f)}`,
                  item.servingLabel ? formatServingLabel(item.servingLabel) : null,
                ].filter(Boolean).join(' · ')}
              </Text>
                  </>
                );
              })()}
            </Card>
          ))
        )}

        <WeeklySummaryChart log={state.foodLog} goals={state.user.goals} />
      </ScrollView>

      <NutritionDetailModal
        visible={nutritionDetailsOpen}
        onClose={() => setNutritionDetailsOpen(false)}
        log={state.foodLog}
        goals={state.user.goals}
        todayMicros={micros}
      />
      <NutritionTermModal term={selectedTerm} onClose={() => setSelectedTerm(null)} />
      <AddFoodModal
        visible={modalOpen}
        initialBarcode={manualFoodBarcode}
        onClose={closeManualFoodModal}
        onSave={handleSaveCustomFood}
      />
      <PortionModal
        visible={!!portionFood}
        food={portionFood}
        onClose={() => {
          setPortionFood(null);
          setPortionSuccessText('');
        }}
        onConfirm={(food, grams) => addFoodToLog(food, grams, portionSuccessText)}
      />
      <EditFoodLogModal
        visible={!!editLogEntry}
        entry={editLogEntry}
        sourceFood={editLogSourceFood}
        onClose={() => setEditLogEntry(null)}
        onSave={updateFoodLogEntry}
      />

      <Modal visible={scannerOpen} animationType="slide" onRequestClose={closeScanner}>
        <View style={styles.scannerScreen} accessibilityViewIsModal>
          {hasPermission === null && <Text style={styles.emptyText}>Kamerazugriff wird angefordert...</Text>}
          {hasPermission === false && <Text style={styles.emptyText}>Kein Zugriff auf Kamera.</Text>}

          {hasPermission && (
            Platform.OS === 'web' ? (
              <View style={styles.scannerFallback}>
                <Card style={styles.webBarcodeCard}>
                  <Text style={styles.cardTitle} accessibilityRole="header">Web-Fallback für Barcode</Text>
                  <Text style={styles.cardText}>Im Web ist der Live-Scanner hier eingeschränkt. Gib den Barcode direkt ein.</Text>
                  <View
                    style={styles.scannerFallbackStatus}
                    accessible
                    accessibilityLiveRegion="polite"
                    accessibilityState={{ busy: scannerBusy }}
                    aria-live="polite"
                    aria-busy={scannerBusy}
                  >
                    {scannerBusy ? (
                      <ActivityIndicator color={COLORS.primary} />
                    ) : (
                      <Feather name="info" size={16} color={COLORS.primary} />
                    )}
                    <Text
                      style={styles.scannerFallbackStatusText}
                      accessibilityLabel={`Barcode-Status: ${scannerStatus}`}
                    >
                      {scannerStatus}
                    </Text>
                  </View>
                  <TextInput
                    style={styles.input}
                    placeholder="Barcode eingeben"
                    placeholderTextColor={COLORS.textMuted}
                    keyboardType="numeric"
                    value={manualBarcode}
                    onChangeText={setManualBarcode}
                    returnKeyType="search"
                    onSubmitEditing={() => {
                      if (canLoadManualBarcode) lookupManualBarcode();
                    }}
                    accessibilityLabel="Barcode manuell eingeben"
                  />
                  <Button
                    label="Barcode laden"
                    icon="search"
                    onPress={lookupManualBarcode}
                    disabled={!canLoadManualBarcode}
                    accessibilityLabel="Barcode-Fallback laden"
                    accessibilityHint={canLoadManualBarcode ? 'Sucht das Produkt zu diesem Barcode' : 'Gib mindestens acht Ziffern ein'}
                  />
                  {canSaveScannerBarcode ? (
                    <Button
                      label="Manuell speichern"
                      icon="edit-3"
                      variant="secondary"
                      onPress={openManualFoodFromScanner}
                      style={styles.scannerFallbackManualButton}
                      accessibilityLabel="Barcode manuell als Lebensmittel speichern"
                      accessibilityHint="Oeffnet das manuelle Lebensmittel-Formular und merkt sich den Barcode fuer spaetere Scans"
                    />
                  ) : null}
                </Card>
              </View>
            ) : (
              <>
                {scannerCameraActive && !cameraMountError ? (
                  <CameraView
                    key={`barcode-scanner-${scannerSessionId}`}
                    style={StyleSheet.absoluteFillObject}
                    facing="back"
                    enableTorch={scannerTorchOn}
                    onBarcodeScanned={(result) => handleBarCodeScanned(result, scannerSessionId)}
                    onMountError={(event) => {
                      const message = event?.nativeEvent?.message || event?.message || 'Kamera konnte nicht gestartet werden.';
                      setCameraMountError(message);
                      setScannerCameraActive(false);
                      setScannerStatus('Kamera konnte nicht gestartet werden. Nutze die manuelle Eingabe.');
                    }}
                    barcodeScannerSettings={{
                      barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'itf14'],
                    }}
                  />
                ) : null}
                <View style={styles.scannerOverlay}>
                  <View style={styles.scannerToolRow}>
                    <TouchableOpacity
                      style={[styles.scannerToolButton, scannerTorchOn && styles.scannerToolButtonActive]}
                      onPress={() => setScannerTorchOn((current) => !current)}
                      activeOpacity={0.85}
                      accessibilityRole="button"
                      accessibilityLabel={scannerTorchOn ? 'Scanner-Blitz ausschalten' : 'Scanner-Blitz einschalten'}
                      accessibilityState={{ selected: scannerTorchOn }}
                    >
                      <Feather name="zap" size={16} color={scannerTorchOn ? COLORS.bg : SCANNER_OVERLAY_TEXT} />
                      <Text style={[styles.scannerToolButtonText, scannerTorchOn && styles.scannerToolButtonTextActive]}>
                        {scannerTorchOn ? 'Blitz an' : 'Blitz aus'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {cameraMountError ? (
                    <View style={styles.scannerErrorCard}>
                      <Text style={styles.scannerErrorTitle}>Scanner nicht gestartet</Text>
                      <Text style={styles.scannerErrorText}>Gib den Barcode manuell ein oder prüfe die Kameraberechtigung.</Text>
                      <TextInput
                        style={styles.scannerErrorInput}
                        placeholder="Barcode eingeben"
                        placeholderTextColor={COLORS.textMuted}
                        keyboardType="numeric"
                        value={manualBarcode}
                        onChangeText={setManualBarcode}
                        returnKeyType="search"
                        onSubmitEditing={() => {
                          if (canLoadManualBarcode) lookupManualBarcode();
                        }}
                        accessibilityLabel="Barcode manuell eingeben"
                      />
                      <Button
                        label="Barcode laden"
                        icon="search"
                        onPress={lookupManualBarcode}
                        disabled={!canLoadManualBarcode}
                        accessibilityLabel="Barcode nach Scannerfehler laden"
                        accessibilityHint={canLoadManualBarcode ? 'Sucht das Produkt zu diesem Barcode' : 'Gib mindestens acht Ziffern ein'}
                      />
                      {canSaveScannerBarcode ? (
                        <Button
                          label="Manuell speichern"
                          icon="edit-3"
                          variant="secondary"
                          onPress={openManualFoodFromScanner}
                          style={styles.scannerFallbackManualButton}
                          accessibilityLabel="Barcode nach Scannerfehler manuell speichern"
                          accessibilityHint="Oeffnet das manuelle Lebensmittel-Formular und merkt sich den Barcode fuer spaetere Scans"
                        />
                      ) : null}
                    </View>
                  ) : null}

                  <View style={styles.scanFrame} />
                  <View
                    style={styles.scannerInfoCard}
                    accessible
                    accessibilityLiveRegion="polite"
                    accessibilityState={{ busy: scannerBusy }}
                    aria-live="polite"
                    aria-busy={scannerBusy}
                  >
                    {scannerBusy ? <ActivityIndicator color={SCANNER_OVERLAY_TEXT} /> : <Feather name="camera" size={18} color={SCANNER_OVERLAY_TEXT} />}
                    <Text
                      style={styles.scannerInfoText}
                      accessibilityLabel={`Barcode-Status: ${scannerStatus}`}
                    >
                      {scannerStatus}
                    </Text>
                  </View>
                  {canSaveScannerBarcode ? (
                    <Button
                      label="Produkt manuell speichern"
                      icon="edit-3"
                      variant="secondary"
                      onPress={openManualFoodFromScanner}
                      style={styles.scannerManualSaveButton}
                      accessibilityLabel="Erkannten Barcode manuell als Lebensmittel speichern"
                      accessibilityHint="Oeffnet das manuelle Lebensmittel-Formular und merkt sich den Barcode fuer spaetere Scans"
                    />
                  ) : null}
                </View>
              </>
            )
          )}

          <Button
            label="Abbrechen"
            variant="secondary"
            onPress={closeScanner}
            style={styles.scannerCloseBtn}
            accessibilityLabel="Barcode-Erfassung abbrechen"
          />
        </View>
      </Modal>
    </View>
  );
};

const baseInput = {
  backgroundColor: COLORS.surfaceRaised,
  color: COLORS.text,
  height: 52,
  borderRadius: 16,
  paddingHorizontal: 15,
  marginBottom: 12,
  borderWidth: 1,
  borderColor: COLORS.border,
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    padding: 20,
  },
  header: {
    marginBottom: 20,
  },
  screenTitle: {
    color: COLORS.text,
    fontSize: 28,
    fontWeight: '900',
  },
  subtitle: {
    color: COLORS.textSec,
    marginTop: 4,
    fontSize: 13,
  },
  content: {
    paddingBottom: 156,
  },
  heroCard: {
    backgroundColor: COLORS.surfaceRaised,
    borderRadius: DESIGN.cardRadius,
    padding: DESIGN.cardPadding,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    ...Platform.select({
      web: {
        boxShadow: DESIGN.cardShadowWeb,
      },
      default: {
        shadowColor: '#000000',
        shadowOpacity: DESIGN.shadowOpacity,
        shadowRadius: DESIGN.shadowRadius,
        shadowOffset: { width: 0, height: 8 },
        elevation: 3,
      },
    }),
  },
  macroInfoCard: {
    backgroundColor: COLORS.surfaceRaised,
  },
  heroTopRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 18,
  },
  heroTopCopy: {
    flexShrink: 1,
    minWidth: 0,
  },
  heroLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0,
  },
  heroTitle: {
    color: COLORS.text,
    fontSize: 28,
    fontWeight: '900',
    marginTop: 6,
  },
  heroSubtitle: {
    color: COLORS.textSec,
    fontSize: 13,
    marginTop: 5,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 40,
    backgroundColor: COLORS.primaryMuted,
    borderRadius: DESIGN.buttonRadius,
    paddingHorizontal: 10,
    justifyContent: 'center',
  },
  heroBadgeText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '800',
    marginLeft: 6,
  },
  emptyHeroActions: {
    gap: 10,
    marginBottom: 14,
  },
  emptyHeroButton: {
    width: '100%',
  },
  calorieRingRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 4,
    marginBottom: 16,
  },
  calorieRingCopy: {
    flex: 1,
    minWidth: 150,
  },
  calorieRingTitle: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  calorieRingValueText: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '900',
    marginTop: 5,
  },
  calorieRingMeta: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 5,
  },
  progressRingShell: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressRingCenter: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  progressRingValue: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '900',
  },
  progressRingBigValue: {
    color: COLORS.text,
    fontSize: 28,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  progressRingValueSmall: {
    fontSize: 14,
  },
  progressRingLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '900',
    marginTop: 2,
    textTransform: 'uppercase',
  },
  macroRingGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  macroRingCard: {
    flex: 1,
    minWidth: 0,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: DESIGN.buttonRadius,
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 12,
  },
  macroRingText: {
    alignItems: 'center',
    marginTop: 8,
    minWidth: 0,
  },
  macroRingLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  macroRingValue: {
    fontSize: 18,
    fontWeight: '900',
    marginTop: 5,
    textAlign: 'center',
  },
  macroRingMeta: {
    color: COLORS.textSec,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 3,
    textAlign: 'center',
  },
  heroMicroRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  heroMicroPill: {
    flex: 1,
    minWidth: 0,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: DESIGN.buttonRadius,
    padding: 10,
  },
  heroMicroLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
  },
  heroMicroValue: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
    marginTop: 6,
  },
  heroMicroMeta: {
    color: COLORS.textSec,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 3,
  },
  heroMicroTrack: {
    height: 4,
    borderRadius: 3,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceLight,
    marginTop: 8,
  },
  heroMicroFill: {
    height: '100%',
    borderRadius: 3,
  },
  heroDetailHint: {
    minHeight: 44,
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroDetailHintText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '900',
  },
  activityCreditRow: {
    alignSelf: 'flex-start',
    minHeight: 32,
    borderRadius: DESIGN.buttonRadius,
    backgroundColor: COLORS.secondaryMuted,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    marginTop: 8,
  },
  activityCreditIcon: {
    width: 26,
    height: 26,
    borderRadius: 9,
    backgroundColor: COLORS.secondaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 9,
  },
  activityCreditText: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '800',
  },
  activityCreditValue: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '900',
  },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 22,
    marginBottom: 12,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
  },
  sectionTitleWithHelp: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  sectionHelpButton: {
    width: 32,
    height: 32,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
    backgroundColor: COLORS.secondaryMuted,
    borderWidth: 1,
    borderColor: COLORS.secondary,
  },
  sectionMeta: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  sectionMetaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  logDateControlCard: {
    backgroundColor: COLORS.surfaceRaised,
    marginBottom: 10,
  },
  logDateQuickRow: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  logDateChip: {
    minHeight: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  logDateChipActive: {
    backgroundColor: COLORS.primaryMuted,
    borderColor: COLORS.primary,
  },
  logDateChipText: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '900',
  },
  logDateChipTextActive: {
    color: COLORS.primary,
  },
  logDateInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logDateInput: {
    ...baseInput,
    flex: 1,
    marginBottom: 0,
    marginRight: 10,
  },
  logDateApplyButton: {
    width: 52,
    height: 52,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logDateApplyButtonDisabled: {
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sectionAction: {
    color: COLORS.secondary,
    fontSize: 13,
    fontWeight: '900',
  },
  microSummaryCard: {
    backgroundColor: COLORS.surfaceRaised,
  },
  microsRow: {
    flexDirection: 'row',
    marginTop: 12,
  },
  microMiniCard: {
    flex: 1,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 12,
    marginRight: 8,
  },
  microLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  microValue: {
    color: COLORS.secondary,
    fontSize: 16,
    fontWeight: '900',
    marginTop: 8,
    fontVariant: ['tabular-nums'],
  },
  microMeta: {
    color: COLORS.textSec,
    fontSize: 11,
    marginTop: 4,
  },
  microDetailsGrid: {
    marginTop: 14,
  },
  microDetailRow: {
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 15,
    padding: 12,
    marginBottom: 8,
  },
  microDetailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  microDetailName: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
  },
  microDetailValue: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  microProgressTrack: {
    height: 7,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  microProgressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: COLORS.secondary,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.success,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
  },
  noticeText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
    marginLeft: 9,
    flex: 1,
  },
  actionsCard: {
    backgroundColor: COLORS.surfaceRaised,
  },
  captureCard: {
    backgroundColor: COLORS.surfaceRaised,
    borderColor: COLORS.borderStrong,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
    borderRadius: 8,
    overflow: 'hidden',
  },
  captureHeader: {
    marginBottom: 14,
  },
  captureTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 2,
  },
  captureEyebrow: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0,
  },
  captureTitle: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '900',
    marginTop: 4,
    marginBottom: 4,
  },
  captureGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  captureMethod: {
    flex: 1,
    minHeight: 78,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 12,
  },
  captureMethodIcon: {
    width: 38,
    height: 38,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    marginRight: 10,
  },
  captureMethodIconSecondary: {
    backgroundColor: COLORS.secondaryMuted,
    borderWidth: 1,
    borderColor: COLORS.secondary,
  },
  captureMethodCopy: {
    flex: 1,
  },
  captureMethodTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
  },
  captureMethodText: {
    color: COLORS.textSec,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 3,
  },
  searchWorkbench: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  searchHeaderRow: {
    marginBottom: 10,
  },
  searchHeaderCopy: {
    minWidth: 0,
  },
  searchLabel: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
  },
  searchHint: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 3,
  },
  searchInputShell: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    paddingHorizontal: 14,
  },
  searchInput: {
    flex: 1,
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
    minHeight: 50,
    marginLeft: 10,
  },
  actionTextWrap: {
    marginBottom: 14,
  },
  actionButtonsRow: {
    flexDirection: 'row',
  },
  actionBtn: {
    flex: 1,
    marginRight: 8,
  },
  lookupCard: {
    backgroundColor: COLORS.surfaceRaised,
  },
  lookupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  lookupBadge: {
    minHeight: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.secondary,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  lookupBadgeText: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '800',
  },
  lookupSourceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
    marginBottom: 0,
  },
  lookupSourceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginRight: 8,
    marginBottom: 6,
  },
  lookupSourceText: {
    color: COLORS.textSec,
    fontSize: 11,
    fontWeight: '800',
    marginLeft: 5,
  },
  lookupActionsRow: {
    flexDirection: 'row',
  },
  lookupButton: {
    flex: 1,
    marginRight: 8,
  },
  lookupStateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },
  lookupStateText: {
    color: COLORS.textSec,
    marginLeft: 10,
    fontSize: 13,
  },
  lookupError: {
    color: COLORS.warning,
    marginTop: 12,
    fontSize: 13,
    fontWeight: '700',
  },
  lookupEmptyState: {
    marginTop: 12,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 12,
  },
  lookupEmptyTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
  },
  lookupEmptyText: {
    color: COLORS.textSec,
    fontSize: 12,
    marginTop: 4,
  },
  lookupEmptyActions: {
    flexDirection: 'row',
    marginTop: 10,
  },
  lookupEmptyActionButton: {
    flex: 1,
    marginRight: 8,
  },
  resultList: {
    marginTop: 14,
  },
  resultListHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  resultListTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
  },
  resultListMeta: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '800',
  },
  resultCard: {
    backgroundColor: COLORS.surfaceAlt,
  },
  resultTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  resultActionColumn: {
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  resultContent: {
    flex: 1,
    marginRight: 12,
    minWidth: 0,
  },
  resultNameBlock: {
    minWidth: 0,
  },
  resultBadgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 6,
  },
  bestMatchBadge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.primaryMuted,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
    flexShrink: 0,
  },
  bestMatchText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '900',
  },
  originalFoodName: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '700',
    marginTop: -1,
  },
  qualityChip: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 6,
    marginRight: 8,
    marginBottom: 8,
  },
  qualityChipsuccess: {
    backgroundColor: COLORS.surfaceAlt,
    borderColor: COLORS.success,
  },
  qualityChipprimary: {
    backgroundColor: COLORS.primaryMuted,
    borderColor: COLORS.primary,
  },
  qualityChipwarning: {
    backgroundColor: COLORS.surfaceAlt,
    borderColor: COLORS.warning,
  },
  qualityChipsecondary: {
    backgroundColor: COLORS.secondaryMuted,
    borderColor: COLORS.secondary,
  },
  qualityChipText: {
    fontSize: 12,
    fontWeight: '900',
  },
  qualityChipTextsuccess: {
    color: COLORS.success,
  },
  qualityChipTextprimary: {
    color: COLORS.primary,
  },
  qualityChipTextwarning: {
    color: COLORS.warning,
  },
  qualityChipTextsecondary: {
    color: COLORS.secondary,
  },
  addFoodButton: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
  },
  favoriteFoodButton: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  favoriteFoodButtonSmall: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.primary,
    marginTop: 8,
  },
  favoriteFoodButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  editFoodButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.secondary,
    backgroundColor: COLORS.secondaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  quickFoodGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  quickPanel: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 24,
    padding: 12,
    marginTop: 16,
  },
  quickPanelHeader: {
    minHeight: 40,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  quickFoodCard: {
    width: '48.5%',
    minHeight: 116,
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 14,
    marginBottom: 10,
  },
  quickFoodCardFavorite: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryMuted,
  },
  quickFoodMainAction: {
    flex: 1,
  },
  quickFoodTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: 38,
    marginBottom: 10,
  },
  quickFoodIcon: {
    width: 28,
    height: 28,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickFoodFavoriteSlot: {
    position: 'absolute',
    right: 10,
    top: 10,
    zIndex: 2,
  },
  quickFoodFavoriteButton: {
    width: 40,
    height: 40,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  quickFoodFavoriteButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  quickFoodKcal: {
    color: COLORS.success,
    fontSize: 12,
    fontWeight: '800',
  },
  quickFoodName: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 18,
    minHeight: 36,
  },
  quickFoodMeta: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 8,
  },
  quickFoodSource: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '900',
    marginTop: 6,
  },
  foodCard: {
    backgroundColor: COLORS.surfaceRaised,
    padding: 12,
    marginBottom: 8,
  },
  foodTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  foodName: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '700',
  },
  foodTitleWrap: {
    flex: 1,
    marginRight: 12,
  },
  foodTime: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
  },
  foodRightWrap: {
    alignItems: 'flex-end',
  },
  foodLogActionRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 6,
  },
  foodLogMetaLine: {
    color: COLORS.textSec,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 8,
  },
  deleteFoodButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.danger,
    backgroundColor: COLORS.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  foodKcal: {
    color: COLORS.success,
    fontWeight: '800',
  },
  foodMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 14,
  },
  foodLogMetaRow: {
    marginTop: 10,
  },
  foodMetaChip: {
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginRight: 8,
    marginBottom: 8,
  },
  foodLogMetaChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 6,
    marginBottom: 6,
  },
  foodMetaText: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '700',
  },
  microDataChip: {
    backgroundColor: COLORS.secondaryMuted,
    borderColor: COLORS.secondary,
  },
  microDataText: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '800',
  },
  cardTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 4,
  },
  resultCardTitle: {
    flex: 1,
    minWidth: 0,
  },
  cardText: {
    color: COLORS.textSec,
    fontSize: 13,
    lineHeight: 19,
  },
  emptyText: {
    color: COLORS.textSec,
    textAlign: 'center',
    marginTop: 40,
  },
  termModalContainer: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'center',
    padding: 22,
    ...Platform.select({
      web: {
        position: 'fixed',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        minHeight: '100vh',
        zIndex: 1000,
      },
      default: {},
    }),
  },
  termModal: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 24,
    padding: 22,
  },
  termHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  termTitleWrap: {
    flex: 1,
    marginRight: 12,
  },
  termEyebrow: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0,
    marginBottom: 4,
  },
  termTitle: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '900',
  },
  termCloseButton: {
    width: 36,
    height: 36,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  termShort: {
    color: COLORS.primary,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '900',
    marginBottom: 10,
  },
  termBody: {
    color: COLORS.textSec,
    fontSize: 14,
    lineHeight: 22,
  },
  termExample: {
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 14,
    marginTop: 14,
  },
  termExampleLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0,
    marginBottom: 5,
  },
  termExampleText: {
    color: COLORS.text,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '800',
  },
  detailOverlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'center',
    padding: 18,
    ...Platform.select({
      web: {
        position: 'fixed',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        minHeight: '100vh',
        zIndex: 1000,
      },
      default: {},
    }),
  },
  detailSheet: {
    width: '100%',
    maxHeight: '92%',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 24,
    padding: 20,
    ...Platform.select({
      web: {},
      default: {
        height: '92%',
      },
    }),
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  detailHeaderCopy: {
    flex: 1,
    marginRight: 12,
  },
  detailEyebrow: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0,
    marginBottom: 4,
  },
  detailTitle: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '900',
  },
  detailCloseButton: {
    width: 36,
    height: 36,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  detailPeriodRow: {
    flexDirection: 'row',
    marginBottom: 14,
  },
  detailScroll: {
    flex: 1,
    minHeight: 0,
  },
  detailScrollContent: {
    flexGrow: 1,
    paddingBottom: 28,
  },
  detailPeriodChip: {
    minHeight: 36,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 13,
    marginRight: 8,
  },
  detailPeriodChipActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryMuted,
  },
  detailPeriodText: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '800',
  },
  detailPeriodTextActive: {
    color: COLORS.primary,
  },
  detailSectionTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
    marginTop: 8,
    marginBottom: 10,
  },
  detailNeedGrid: {
    marginBottom: 4,
  },
  detailNeedCard: {
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 15,
    padding: 12,
    marginBottom: 8,
  },
  detailNeedTitle: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '900',
    marginBottom: 5,
  },
  detailNeedBody: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '800',
    lineHeight: 17,
  },
  lineChartList: {
    marginTop: 2,
  },
  lineChartCard: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceRaised,
    padding: 12,
    marginBottom: 10,
  },
  lineChartHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  lineChartTitleWrap: {
    flex: 1,
    minWidth: 0,
    marginRight: 10,
  },
  lineChartTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
  },
  lineChartMeta: {
    color: COLORS.textSec,
    fontSize: 11,
    fontWeight: '800',
    lineHeight: 16,
    marginTop: 3,
  },
  lineChartDot: {
    width: 12,
    height: 12,
    borderRadius: 999,
    marginTop: 4,
  },
  lineChartSvg: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 14,
  },
  lineChartFooter: {
    minHeight: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  lineChartFooterLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
  },
  lineChartFooterLabelToday: {
    color: COLORS.primary,
  },
  lineChartEmpty: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    marginTop: 5,
  },
  detailMacroGrid: {
    marginTop: 4,
  },
  detailMacroRow: {
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 15,
    padding: 12,
    marginBottom: 8,
  },
  detailMacroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  detailMacroName: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
  },
  detailMacroValue: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '800',
  },
  detailMacroMeta: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    marginBottom: 8,
  },
  detailProgressTrack: {
    height: 7,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  detailProgressFill: {
    height: '100%',
    borderRadius: 999,
  },
  detailMicroGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -4,
  },
  detailMicroHint: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '800',
    lineHeight: 18,
    marginTop: -4,
    marginBottom: 10,
  },
  detailMicroRow: {
    width: '48%',
    minWidth: 140,
    flexGrow: 1,
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 15,
    padding: 11,
    marginHorizontal: 4,
    marginBottom: 8,
  },
  detailMicroRowActive: {
    borderColor: COLORS.secondary,
    backgroundColor: COLORS.primaryMuted,
  },
  detailMicroName: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  detailMicroValue: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '900',
    marginTop: 7,
    marginBottom: 8,
  },
  microLineChartWrap: {
    marginTop: 2,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'center',
    padding: 20,
    ...Platform.select({
      web: {
        position: 'fixed',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        minHeight: '100vh',
        zIndex: 1000,
      },
      default: {},
    }),
  },
  modalContent: {
    backgroundColor: COLORS.surface,
    padding: 24,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  portionModalContent: {
    maxHeight: '88%',
  },
  portionModalScroll: {
    flexGrow: 0,
  },
  portionModalScrollContent: {
    paddingBottom: 4,
  },
  manualFoodModalContent: {
    width: '100%',
    maxHeight: '90%',
    ...Platform.select({
      web: {},
      default: {
        height: '90%',
      },
    }),
  },
  manualFoodScroll: {
    flex: 1,
    minHeight: 0,
  },
  manualFoodScrollContent: {
    paddingBottom: 4,
  },
  modalTitle: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 20,
    textAlign: 'center',
  },
  modalHint: {
    color: COLORS.textSec,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 14,
    textAlign: 'center',
  },
  portionFoodName: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: -10,
    marginBottom: 8,
  },
  portionDefaultHint: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 18,
    marginTop: -4,
    marginBottom: 12,
  },
  gramsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  gramsInput: {
    flex: 1,
    backgroundColor: COLORS.surfaceRaised,
    color: COLORS.text,
    height: 62,
    borderRadius: 16,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    textAlign: 'center',
    fontSize: 28,
    fontWeight: '900',
  },
  gramsUnit: {
    color: COLORS.textSec,
    fontSize: 22,
    fontWeight: '800',
    marginLeft: 10,
  },
  quickGramRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 12,
    marginBottom: 12,
  },
  quickGramChip: {
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    marginBottom: 8,
  },
  quickGramChipActive: {
    backgroundColor: COLORS.primaryMuted,
    borderColor: COLORS.primary,
  },
  quickGramText: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '800',
  },
  quickGramTextActive: {
    color: COLORS.primary,
  },
  editDateTimeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 12,
    marginBottom: 4,
  },
  editDateInputWrap: {
    flex: 1,
    marginRight: 10,
  },
  editTimeInputWrap: {
    width: 118,
  },
  editInputLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  portionPreview: {
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 14,
    alignItems: 'center',
  },
  portionPreviewKcal: {
    color: COLORS.success,
    fontSize: 24,
    fontWeight: '900',
  },
  portionPreviewText: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 6,
    textAlign: 'center',
  },
  input: baseInput,
  macroInputRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    marginBottom: 15,
    gap: 10,
  },
  inputMacro: {
    flex: 1,
    minWidth: 0,
    ...baseInput,
  },
  microToggleRow: {
    minHeight: 44,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 15,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  microToggleText: {
    color: COLORS.textSec,
    fontSize: 13,
    fontWeight: '800',
  },
  customMicrosGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 12,
  },
  customMicroInputWrap: {
    flexGrow: 1,
    flexBasis: '30%',
    minWidth: 90,
  },
  customMicroLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '900',
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  scannerScreen: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scannerFallback: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  webBarcodeCard: {
    width: '100%',
    backgroundColor: COLORS.surfaceRaised,
  },
  scannerFallbackStatus: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 12,
    marginBottom: 12,
  },
  scannerFallbackStatusText: {
    color: COLORS.textSec,
    fontSize: 13,
    fontWeight: '800',
    marginLeft: 9,
  },
  scannerFallbackManualButton: {
    marginTop: 10,
  },
  scannerOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  scannerToolRow: {
    position: 'absolute',
    top: 48,
    left: 24,
    right: 24,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  scannerToolButton: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(5, 5, 5, 0.82)',
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  scannerToolButtonActive: {
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondary,
  },
  scannerToolButtonText: {
    color: SCANNER_OVERLAY_TEXT,
    fontSize: 12,
    fontWeight: '900',
    marginLeft: 7,
  },
  scannerToolButtonTextActive: {
    color: COLORS.bg,
  },
  scanFrame: {
    width: '82%',
    maxWidth: 320,
    aspectRatio: 1.55,
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderRadius: 28,
    backgroundColor: 'transparent',
  },
  scannerInfoCard: {
    position: 'absolute',
    bottom: 166,
    left: 24,
    right: 24,
    backgroundColor: 'rgba(5, 5, 5, 0.88)',
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scannerInfoText: {
    color: SCANNER_OVERLAY_TEXT,
    fontSize: 13,
    fontWeight: '700',
    marginLeft: 10,
  },
  scannerManualSaveButton: {
    position: 'absolute',
    bottom: 102,
    left: 24,
    right: 24,
  },
  scannerErrorCard: {
    position: 'absolute',
    top: 108,
    left: 24,
    right: 24,
    backgroundColor: 'rgba(5, 5, 5, 0.92)',
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 18,
    padding: 14,
  },
  scannerErrorTitle: {
    color: SCANNER_OVERLAY_TEXT,
    fontSize: 14,
    fontWeight: '900',
    marginBottom: 5,
  },
  scannerErrorText: {
    color: SCANNER_OVERLAY_TEXT_MUTED,
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 17,
    marginBottom: 10,
  },
  scannerErrorInput: {
    ...baseInput,
    marginBottom: 10,
  },
  scannerCloseBtn: {
    position: 'absolute',
    bottom: 40,
    left: 20,
    right: 20,
  },
});

export default NutritionView;
