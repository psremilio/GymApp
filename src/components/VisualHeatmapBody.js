import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Path, G, Defs, LinearGradient, Stop } from 'react-native-svg';
import { COLORS } from '../logic/theme';

// Geometrische Daten für Muskelgruppen (Front)
const musclePathsFront = {
    Kopf: "M120,25 C140,25 155,45 155,70 C155,95 140,110 120,110 C100,110 85,95 85,70 C85,45 100,25 120,25",
    Hals: "M110,110 L130,110 L135,130 L105,130 Z",
    Schulter: "M55,130 C45,135 40,155 50,170 L80,160 L80,130 L55,130 M185,130 C195,135 200,155 190,170 L160,160 L160,130 L185,130",
    Brust: "M80,130 L160,130 L165,170 L155,190 L120,195 L85,190 L75,170 Z",
    Bizeps: "M50,170 L75,160 L80,200 L70,230 L45,220 Z M190,170 L165,160 L160,200 L170,230 L195,220 Z",
    Unterarm: "M45,220 L70,230 L65,290 L40,280 Z M195,220 L170,230 L175,290 L200,280 Z",
    Core: "M85,195 L155,195 L150,280 L90,280 Z",
    Beine: "M90,280 L115,280 L110,400 L75,400 L80,320 Z M150,280 L125,280 L130,400 L165,400 L160,320 Z",
    Waden: "M75,400 L110,400 L105,480 L80,480 Z M165,400 L130,400 L135,480 L160,480 Z",
};

// Geometrische Daten für Muskelgruppen (Back)
const musclePathsBack = {
    Trapez: "M80,130 L160,130 L150,160 L120,170 L90,160 Z",
    Rücken: "M75,160 L90,160 L95,220 L80,240 L60,200 Z M165,160 L150,160 L145,220 L160,240 L180,200 Z",
    Trizeps: "M45,170 L60,165 L55,225 L40,215 Z M195,170 L180,165 L185,225 L200,215 Z",
    "Unterer Rücken": "M90,220 L150,220 L145,280 L95,280 Z",
    Gesäß: "M90,280 L150,280 L155,320 L85,320 Z",
    Hamstrings: "M85,320 L110,320 L105,400 L75,400 Z M155,320 L130,320 L135,400 L165,400 Z",
};

// Mapping von komplexen Muskelnamen auf SVG Pfade
const MUSCLE_MAPPING = {
    // Front Mapping
    'Obere Brust': 'Brust', 'Mittlere Brust': 'Brust', 'Untere Brust': 'Brust',
    'Vordere Schulter': 'Schulter', 'Seitliche Schulter': 'Schulter', 'Hintere Schulter': 'Schulter',
    'Langer Kopf': 'Bizeps', 'Kurzer Kopf': 'Bizeps', 'Brachialis': 'Bizeps',
    'Unterarm-Beuger': 'Unterarm', 'Unterarm-Strecker': 'Unterarm',
    'Obere Bauchmuskeln': 'Core', 'Untere Bauchmuskeln': 'Core', 'Seitliche Bauchmuskeln': 'Core', 'Tiefe Core-Muskeln': 'Core',
    'Quadrizeps': 'Beine', 'Adduktoren': 'Beine', 'Abduktoren': 'Beine',

    // Back Mapping
    'Latissimus': 'Rücken', 'Mittlerer Rücken': 'Rücken',
    'Oberer Rücken': 'Trapez',
    'Langer Trizeps-Kopf': 'Trizeps', 'Seitlicher Trizeps-Kopf': 'Trizeps', 'Mittlerer Trizeps-Kopf': 'Trizeps',
    'Erector Spinae': 'Unterer Rücken',

    // Generic
    'Waden': 'Waden', 'Gesäß': 'Gesäß', 'Hamstrings': 'Hamstrings'
};

// Helfer für Farben
const hexToRgb = (hex) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? [
        parseInt(result[1], 16),
        parseInt(result[2], 16),
        parseInt(result[3], 16)
    ] : [30, 30, 30];
};

const interpolateColor = (color1, color2, factor) => {
    const c1 = hexToRgb(color1);
    const c2 = hexToRgb(color2);
    const result = c1.map((c, i) => Math.round(c + factor * (c2[i] - c)));
    return `rgb(${result[0]}, ${result[1]}, ${result[2]})`;
};

export const VisualHeatmapBody = ({ intensityData = {}, showBack = false }) => {

    const getMappedIntensity = (svgMuscleName) => {
        let maxIntensity = 0;
        // Direkter Match Key checken
        if (intensityData[svgMuscleName]) maxIntensity = intensityData[svgMuscleName];

        // Sub-Muskel Matches checken
        Object.entries(intensityData).forEach(([dataKey, value]) => {
            const mappedTarget = MUSCLE_MAPPING[dataKey];
            // Wenn der Datensatz auf MICH zeigt (den aktuellen SVG Muskel)
            if (mappedTarget === svgMuscleName) {
                if (value > maxIntensity) maxIntensity = value;
            }
        });
        return maxIntensity;
    };

    const getHeatmapColor = (muscle) => {
        let intensity = getMappedIntensity(muscle);

        if (intensity > 1) intensity = 1;
        if (intensity < 0.05) return COLORS.surfaceLight;

        // Aggressiverer Heatmap Gradient
        if (intensity < 0.3) {
            return interpolateColor('#3b82f6', '#10b981', intensity / 0.3); // Blau -> Grün
        } else if (intensity < 0.6) {
            return interpolateColor('#10b981', '#f59e0b', (intensity - 0.3) / 0.3); // Grün -> Gelb
        } else {
            return interpolateColor('#f59e0b', '#ef4444', (intensity - 0.6) / 0.4); // Gelb -> Rot
        }
    };

    const getOpacity = (muscle) => {
        const intensity = getMappedIntensity(muscle);
        if (intensity > 0.6) return 1;
        if (intensity < 0.05) return 0.5; // Weniger transparent für Grundform
        return 0.8;
    };

    const musclePaths = showBack ? musclePathsBack : musclePathsFront;

    return (
        <View style={styles.container}>
            <Svg width={220} height={420} viewBox="0 0 240 520">
                <G>
                    {Object.entries(musclePaths).map(([muscle, path]) => (
                        <Path
                            key={muscle}
                            d={path}
                            fill={getHeatmapColor(muscle)}
                            stroke={COLORS.bg}
                            strokeWidth="1.5"
                            opacity={getOpacity(muscle)}
                        />
                    ))}
                </G>
            </Svg>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        justifyContent: 'center',
        marginVertical: 10,
    },
});

export default VisualHeatmapBody;
