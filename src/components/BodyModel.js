import React, { useState } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, ScrollView } from 'react-native';
import Svg, { Path, Circle, G, Ellipse, Rect, Defs, LinearGradient, Stop } from 'react-native-svg';
import { COLORS } from '../logic/theme';

// Realistischeres menschliches Körpermodell mit detaillierten Muskelgruppen
const musclePathsFront = {
  // Kopf
  Kopf: "M120,25 C140,25 155,45 155,70 C155,95 140,110 120,110 C100,110 85,95 85,70 C85,45 100,25 120,25",

  // Hals
  Hals: "M110,110 L130,110 L135,130 L105,130 Z",

  // Schultern (links und rechts)
  Schulter: "M55,130 C45,135 40,155 50,170 L80,160 L80,130 L55,130 M185,130 C195,135 200,155 190,170 L160,160 L160,130 L185,130",

  // Brust (Pectoralis)
  Brust: "M80,130 L160,130 L165,170 L155,190 L120,195 L85,190 L75,170 Z",

  // Bizeps (links und rechts)
  Bizeps: "M50,170 L75,160 L80,200 L70,230 L45,220 Z M190,170 L165,160 L160,200 L170,230 L195,220 Z",

  // Unterarme (links und rechts)
  Unterarm: "M45,220 L70,230 L65,290 L40,280 Z M195,220 L170,230 L175,290 L200,280 Z",

  // Core/Bauch
  Core: "M85,195 L155,195 L150,280 L90,280 Z",

  // Oberschenkel (Quadrizeps) - links und rechts
  Beine: "M90,280 L115,280 L110,400 L75,400 L80,320 Z M150,280 L125,280 L130,400 L165,400 L160,320 Z",

  // Waden - links und rechts  
  Waden: "M75,400 L110,400 L105,480 L80,480 Z M165,400 L130,400 L135,480 L160,480 Z",
};

const musclePathsBack = {
  // Trapezius
  Trapez: "M80,130 L160,130 L150,160 L120,170 L90,160 Z",

  // Rücken (Latissimus)
  Rücken: "M75,160 L90,160 L95,220 L80,240 L60,200 Z M165,160 L150,160 L145,220 L160,240 L180,200 Z",

  // Trizeps (links und rechts)
  Trizeps: "M45,170 L60,165 L55,225 L40,215 Z M195,170 L180,165 L185,225 L200,215 Z",

  // Unterer Rücken
  "Unterer Rücken": "M90,220 L150,220 L145,280 L95,280 Z",

  // Gesäß
  Gesäß: "M90,280 L150,280 L155,320 L85,320 Z",

  // Hintere Oberschenkel (Hamstrings)
  Hamstrings: "M85,320 L110,320 L105,400 L75,400 Z M155,320 L130,320 L135,400 L165,400 Z",
};

// Simple hex color interpolation
const interpolateColor = (color1, color2, factor) => {
  const result = color1.slice();
  for (let i = 0; i < 3; i++) {
    result[i] = Math.round(result[i] + factor * (color2[i] - result[i]));
  }
  return `rgb(${result[0]}, ${result[1]}, ${result[2]})`;
};

const hexToRgb = (hex) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? [
    parseInt(result[1], 16),
    parseInt(result[2], 16),
    parseInt(result[3], 16)
  ] : [30, 30, 30];
};

// Mapping von Muskelgruppen zu Übungen für die Anzeige
const MUSCLE_EXERCISES_MAP = {
  'Brust': ['Bankdrücken', 'Schrägbank', 'Cable Flys', 'Dips', 'Liegestütze'],
  'Schulter': ['Military Press', 'Seitheben', 'Face Pulls', 'Arnold Press'],
  'Bizeps': ['Hammer Curls', 'Langhantel Curls', 'Preacher Curls'],
  'Trizeps': ['Trizepsdrücken', 'French Press', 'Dips', 'Kickbacks'],
  'Rücken': ['Kreuzheben', 'Latzug', 'Klimmzüge', 'Rudern'],
  'Core': ['Plank', 'Crunches', 'Beinheben', 'Russian Twist'],
  'Beine': ['Kniebeugen', 'Beinpresse', 'Ausfallschritte', 'Beinstrecker'],
  'Waden': ['Wadenheben'],
  'Trapez': ['Shrugs', 'Face Pulls'],
  'Unterarm': ['Wrist Curls', 'Farmer Walks'],
  'Unterer Rücken': ['Kreuzheben', 'Hyperextensions'],
  'Gesäß': ['Hip Thrusts', 'Squats'],
  'Hamstrings': ['Romanian Deadlift', 'Beinbeuger'],
};

const BodyModel = ({
  selectedMuscles = [],
  onSelectMuscle,
  muscleIntensity = {},
  showBack = false,
  multiSelect = false,
  showLabels = true,
  size = 'normal', // 'small', 'normal', 'large'
}) => {
  const [hoveredMuscle, setHoveredMuscle] = useState(null);

  const startColorRgb = hexToRgb(COLORS.surfaceLight);
  const endColorRgb = hexToRgb(COLORS.primary);
  const selectedColorRgb = hexToRgb(COLORS.secondary);

  const getColor = (muscle) => {
    const intensity = muscleIntensity[muscle] || 0;

    const isSelected = Array.isArray(selectedMuscles)
      ? selectedMuscles.includes(muscle)
      : selectedMuscles === muscle;

    if (isSelected) return COLORS.secondary;
    if (hoveredMuscle === muscle) return COLORS.primary;

    return interpolateColor(startColorRgb, endColorRgb, intensity);
  };

  const handleMusclePress = (muscle) => {
    if (onSelectMuscle) {
      if (multiSelect) {
        const isSelected = selectedMuscles.includes(muscle);
        if (isSelected) {
          onSelectMuscle(selectedMuscles.filter(m => m !== muscle));
        } else {
          onSelectMuscle([...selectedMuscles, muscle]);
        }
      } else {
        const currentSelected = Array.isArray(selectedMuscles) ? selectedMuscles[0] : selectedMuscles;
        onSelectMuscle(currentSelected === muscle ? null : muscle);
      }
    }
  };

  const musclePaths = showBack ? musclePathsBack : musclePathsFront;

  const dimensions = {
    small: { width: 150, height: 320, viewBox: "0 0 240 520" },
    normal: { width: 220, height: 420, viewBox: "0 0 240 520" },
    large: { width: 280, height: 500, viewBox: "0 0 240 520" },
  };

  const dim = dimensions[size] || dimensions.normal;

  const getMuscleCenter = (pathData) => {
    // Vereinfachte center Berechnung
    const matches = pathData.match(/\d+/g);
    if (!matches) return { x: 120, y: 200 };
    const nums = matches.map(Number);
    const xVals = nums.filter((_, i) => i % 2 === 0);
    const yVals = nums.filter((_, i) => i % 2 === 1);
    return {
      x: xVals.reduce((a, b) => a + b, 0) / xVals.length,
      y: yVals.reduce((a, b) => a + b, 0) / yVals.length,
    };
  };

  return (
    <View style={styles.container}>
      <Svg width={dim.width} height={dim.height} viewBox={dim.viewBox}>
        <Defs>
          <LinearGradient id="bodyGradient" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={COLORS.surfaceLight} />
            <Stop offset="100%" stopColor={COLORS.surface} />
          </LinearGradient>
        </Defs>

        {/* Körper-Umriss für bessere Visualisierung */}
        <G>
          {Object.entries(musclePaths).map(([muscle, path]) => (
            <Path
              key={muscle}
              d={path}
              fill={getColor(muscle)}
              stroke={COLORS.textSec}
              strokeWidth="1.5"
              onPress={() => handleMusclePress(muscle)}
              onPressIn={() => setHoveredMuscle(muscle)}
              onPressOut={() => setHoveredMuscle(null)}
              opacity={0.9}
            />
          ))}
        </G>

        {/* Muskel-Labels */}
        {showLabels && Object.entries(musclePaths).map(([muscle, path]) => {
          const center = getMuscleCenter(path);
          const isSelected = Array.isArray(selectedMuscles)
            ? selectedMuscles.includes(muscle)
            : selectedMuscles === muscle;

          // Nur bei ausgewählten Muskeln Labels anzeigen
          if (!isSelected && !hoveredMuscle) return null;
          if (hoveredMuscle !== muscle && !isSelected) return null;

          return null; // Labels werden extern angezeigt
        })}
      </Svg>

      {/* Legende */}
      {(hoveredMuscle || (selectedMuscles && selectedMuscles.length > 0)) && (
        <View style={styles.legend}>
          <Text style={styles.legendTitle}>
            {hoveredMuscle || (Array.isArray(selectedMuscles) ? selectedMuscles.join(', ') : selectedMuscles)}
          </Text>
          {MUSCLE_EXERCISES_MAP[hoveredMuscle || (Array.isArray(selectedMuscles) ? selectedMuscles[0] : selectedMuscles)] && (
            <Text style={styles.legendSubtitle}>
              {MUSCLE_EXERCISES_MAP[hoveredMuscle || (Array.isArray(selectedMuscles) ? selectedMuscles[0] : selectedMuscles)].slice(0, 3).join(', ')}
            </Text>
          )}
        </View>
      )}
    </View>
  );
};

// Interaktives Body-Model mit Vorder- und Rückansicht Toggle
export const InteractiveBodyModel = ({
  selectedMuscles = [],
  onSelectMuscle,
  muscleIntensity = {},
  multiSelect = true,
}) => {
  const [showBack, setShowBack] = useState(false);

  const allMuscles = showBack
    ? Object.keys(musclePathsBack).filter(m => m !== 'Kopf' && m !== 'Hals')
    : Object.keys(musclePathsFront).filter(m => m !== 'Kopf' && m !== 'Hals');

  return (
    <View style={styles.interactiveContainer}>
      <View style={styles.toggleContainer}>
        <TouchableOpacity
          style={[styles.toggleBtn, !showBack && styles.toggleBtnActive]}
          onPress={() => setShowBack(false)}
        >
          <Text style={[styles.toggleText, !showBack && styles.toggleTextActive]}>Vorne</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleBtn, showBack && styles.toggleBtnActive]}
          onPress={() => setShowBack(true)}
        >
          <Text style={[styles.toggleText, showBack && styles.toggleTextActive]}>Hinten</Text>
        </TouchableOpacity>
      </View>

      <BodyModel
        selectedMuscles={selectedMuscles}
        onSelectMuscle={onSelectMuscle}
        muscleIntensity={muscleIntensity}
        showBack={showBack}
        multiSelect={multiSelect}
        size="normal"
      />

      {/* Muskel-Schnellauswahl */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.muscleChips}
        contentContainerStyle={styles.muscleChipsContent}
      >
        {allMuscles.map(muscle => {
          const isSelected = selectedMuscles.includes(muscle);
          return (
            <TouchableOpacity
              key={muscle}
              style={[styles.muscleChip, isSelected && styles.muscleChipSelected]}
              onPress={() => {
                if (multiSelect) {
                  if (isSelected) {
                    onSelectMuscle(selectedMuscles.filter(m => m !== muscle));
                  } else {
                    onSelectMuscle([...selectedMuscles, muscle]);
                  }
                } else {
                  onSelectMuscle(isSelected ? null : muscle);
                }
              }}
            >
              <Text style={[styles.muscleChipText, isSelected && styles.muscleChipTextSelected]}>
                {muscle}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {selectedMuscles.length > 0 && (
        <TouchableOpacity
          style={styles.clearBtn}
          onPress={() => onSelectMuscle([])}
        >
          <Text style={styles.clearBtnText}>Auswahl löschen</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  legend: {
    marginTop: 10,
    alignItems: 'center',
    backgroundColor: COLORS.surfaceLight,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
  },
  legendTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: 'bold',
  },
  legendSubtitle: {
    color: COLORS.textSec,
    fontSize: 12,
    marginTop: 2,
  },
  interactiveContainer: {
    alignItems: 'center',
  },
  toggleContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  toggleBtn: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 10,
  },
  toggleBtnActive: {
    backgroundColor: COLORS.primary,
  },
  toggleText: {
    color: COLORS.textSec,
    fontWeight: '600',
    fontSize: 14,
  },
  toggleTextActive: {
    color: COLORS.bg,
  },
  muscleChips: {
    marginTop: 16,
    maxHeight: 50,
  },
  muscleChipsContent: {
    paddingHorizontal: 8,
    gap: 8,
  },
  muscleChip: {
    backgroundColor: COLORS.surfaceLight,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: COLORS.surfaceLight,
  },
  muscleChipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  muscleChipText: {
    color: COLORS.textSec,
    fontSize: 13,
    fontWeight: '500',
  },
  muscleChipTextSelected: {
    color: COLORS.bg,
  },
  clearBtn: {
    marginTop: 12,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  clearBtnText: {
    color: COLORS.danger,
    fontSize: 13,
    fontWeight: '500',
  },
});

export default BodyModel;
