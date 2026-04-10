import React, { useEffect, useMemo, useState } from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { COLORS } from '../logic/theme';
import {
  MUSCLE_ORDER,
  MUSCLE_TO_BODY_PARTS,
  SUBMUSCLE_ID_TO_LABEL,
  SUBMUSCLE_TO_BODY_PARTS,
  SUBMUSCLE_TO_PARENT,
} from '../logic/muscleMap';
import { bodyFront } from 'react-native-body-highlighter/dist/assets/bodyFront';
import { bodyBack } from 'react-native-body-highlighter/dist/assets/bodyBack';
import { SvgMaleWrapper } from 'react-native-body-highlighter/dist/components/SvgMaleWrapper';

const ALL_SLUGS = [
  'abs', 'adductors', 'ankles', 'biceps', 'calves', 'chest', 'deltoids', 'feet',
  'forearm', 'gluteal', 'hamstring', 'hands', 'hair', 'head', 'knees', 'lower-back',
  'neck', 'obliques', 'quadriceps', 'tibialis', 'trapezius', 'triceps', 'upper-back',
];

const BODY_PART_LABELS = {
  chest: 'Brust',
  'upper-back': 'Oberer Ruecken',
  'lower-back': 'Unterer Ruecken',
  trapezius: 'Trapez',
  deltoids: 'Schulter',
  biceps: 'Bizeps',
  triceps: 'Trizeps',
  forearm: 'Unterarm',
  quadriceps: 'Quadrizeps',
  hamstring: 'Hamstrings',
  gluteal: 'Gesaess',
  adductors: 'Adduktoren',
  calves: 'Waden',
  tibialis: 'Schienbeinmuskel',
  abs: 'Bauch',
  obliques: 'Seitliche Bauchmuskeln',
  neck: 'Nacken',
};

const HEAT_START = '#2A0B0B';
const HEAT_MID = '#9E1F14';
const HEAT_END = '#FF5A36';
const HOVER_FILL = '#1A3642';
const HOVER_STROKE = '#6CE3FF';

const FRONT_SLUGS = new Set(bodyFront.map((part) => part.slug));
const BACK_SLUGS = new Set(bodyBack.map((part) => part.slug));

const normalizePart = (part) => (typeof part === 'string' ? { slug: part } : part);
const makePartKey = (slug, side) => `${slug}:${side || 'both'}`;
const clamp01 = (value) => Math.max(0, Math.min(1, value));

const hexToRgb = (hex) => {
  const safeHex = hex.replace('#', '');
  return {
    r: parseInt(safeHex.slice(0, 2), 16),
    g: parseInt(safeHex.slice(2, 4), 16),
    b: parseInt(safeHex.slice(4, 6), 16),
  };
};

const mixColor = (from, to, progress) => {
  const start = hexToRgb(from);
  const end = hexToRgb(to);
  const ratio = clamp01(progress);
  const mix = (startValue, endValue) => Math.round(startValue + (endValue - startValue) * ratio);
  return `rgb(${mix(start.r, end.r)}, ${mix(start.g, end.g)}, ${mix(start.b, end.b)})`;
};

const heatColor = (intensity) => {
  const safeIntensity = clamp01(intensity);
  if (safeIntensity < 0.55) {
    return mixColor(HEAT_START, HEAT_MID, safeIntensity / 0.55);
  }
  return mixColor(HEAT_MID, HEAT_END, (safeIntensity - 0.55) / 0.45);
};

const intensityToLevel = (intensity = 0) => {
  if (intensity >= 0.72) return 3;
  if (intensity >= 0.42) return 2;
  if (intensity > 0) return 1;
  return 0;
};

const getBreakdownIntensity = (breakdown, subMuscleId) => {
  const match = breakdown.find((entry) => entry.subMuscleId === subMuscleId);
  return match ? match.intensity : 0;
};

const buildGradientStops = (slug, breakdown, overallIntensity, side) => {
  const base = clamp01(overallIntensity);
  const soft = Math.max(base * 0.18, 0.03);

  if (slug === 'chest') {
    const upper = getBreakdownIntensity(breakdown, 'chest-upper') || base;
    const middle = Math.max(getBreakdownIntensity(breakdown, 'chest-middle'), base * 0.68);
    const lower = getBreakdownIntensity(breakdown, 'chest-lower') || base * 0.45;
    return [
      { offset: '0%', color: heatColor(Math.max(soft, upper)) },
      { offset: '52%', color: heatColor(Math.max(soft, middle)) },
      { offset: '100%', color: heatColor(Math.max(soft, lower)) },
    ];
  }

  if (slug === 'deltoids') {
    const front = getBreakdownIntensity(breakdown, 'delts-front');
    const sideDelt = getBreakdownIntensity(breakdown, 'delts-side');
    const rear = getBreakdownIntensity(breakdown, 'delts-rear');
    const top = side === 'back' ? Math.max(rear, base * 0.55) : Math.max(front, base * 0.55);
    const mid = Math.max(sideDelt, base * 0.7);
    const bottom = side === 'back' ? Math.max(rear, base * 0.4) : Math.max(front, base * 0.4);
    return [
      { offset: '0%', color: heatColor(Math.max(soft, top)) },
      { offset: '55%', color: heatColor(Math.max(soft, mid)) },
      { offset: '100%', color: heatColor(Math.max(soft, bottom)) },
    ];
  }

  return [
    { offset: '0%', color: heatColor(Math.max(soft, base * 0.55)) },
    { offset: '100%', color: heatColor(base) },
  ];
};

const renderBodyPartPaths = ({
  bodyPart,
  renderSide,
  fill,
  fillOpacity,
  stroke,
  strokeWidth,
  onSelect,
  onHoverStart,
  onHoverEnd,
}) => {
  const pathList = bodyPart.path?.[renderSide] || [];
  return pathList.map((pathValue) => (
    <Path
      key={`${bodyPart.slug}-${renderSide}-${pathValue.slice(0, 18)}`}
      d={pathValue}
      fill={fill}
      fillOpacity={fillOpacity}
      stroke={stroke}
      strokeWidth={strokeWidth}
      onPress={onSelect}
      onPressIn={onHoverStart}
      onPressOut={onHoverEnd}
      {...(Platform.OS === 'web' ? { onMouseEnter: onHoverStart, onMouseLeave: onHoverEnd } : {})}
    />
  ));
};

const BodyModel = ({
  selectedMuscles,
  selectedMuscle,
  selectedSubMuscleIds = [],
  onSelectMuscle,
  muscleIntensity = {},
  subMuscleHeatmap = null,
  showLegend = true,
  showHoverBadge = true,
}) => {
  const [side, setSide] = useState('front');
  const [hoveredPartKey, setHoveredPartKey] = useState(null);

  const selected = useMemo(() => {
    if (Array.isArray(selectedMuscles)) return selectedMuscles;
    return selectedMuscle ? [selectedMuscle] : [];
  }, [selectedMuscles, selectedMuscle]);

  const selectedSubParents = useMemo(
    () => new Set(selectedSubMuscleIds.map((subId) => SUBMUSCLE_TO_PARENT[subId]).filter(Boolean)),
    [selectedSubMuscleIds]
  );

  const mappedSlugs = useMemo(
    () => Object.values(MUSCLE_TO_BODY_PARTS).flat().map((part) => normalizePart(part).slug),
    []
  );
  const disabledParts = useMemo(() => ALL_SLUGS.filter((slug) => !mappedSlugs.includes(slug)), [mappedSlugs]);

  const slugToMuscle = useMemo(() => {
    const result = {};
    Object.entries(MUSCLE_TO_BODY_PARTS).forEach(([muscle, parts]) => {
      parts.forEach((part) => {
        result[normalizePart(part).slug] = muscle;
      });
    });
    return result;
  }, []);

  const selectedPartKeys = useMemo(() => {
    const keys = new Set();

    selected.forEach((muscle) => {
      (MUSCLE_TO_BODY_PARTS[muscle] || []).forEach((rawPart) => {
        const part = normalizePart(rawPart);
        keys.add(makePartKey(part.slug, part.side));
      });
    });

    selectedSubMuscleIds.forEach((subMuscleId) => {
      (SUBMUSCLE_TO_BODY_PARTS[subMuscleId] || []).forEach((rawPart) => {
        const part = normalizePart(rawPart);
        keys.add(makePartKey(part.slug, part.side));
      });
    });

    return keys;
  }, [selected, selectedSubMuscleIds]);

  const partHeatmap = useMemo(() => {
    const intensityByKey = {};
    const breakdownByKey = {};

    Object.entries(subMuscleHeatmap || {}).forEach(([subMuscleId, intensity]) => {
      const parts = SUBMUSCLE_TO_BODY_PARTS[subMuscleId] || [];
      parts.forEach((rawPart) => {
        const part = normalizePart(rawPart);
        const key = makePartKey(part.slug, part.side);
        intensityByKey[key] = Math.max(intensityByKey[key] || 0, clamp01(intensity));
        if (!breakdownByKey[key]) breakdownByKey[key] = [];
        breakdownByKey[key].push({
          subMuscleId,
          intensity: clamp01(intensity),
        });
      });
    });

    return { intensityByKey, breakdownByKey };
  }, [subMuscleHeatmap]);

  useEffect(() => {
    const entries = Object.entries(subMuscleHeatmap || {});
    if (!entries.length) return;

    let frontScore = 0;
    let backScore = 0;

    entries.forEach(([subMuscleId, intensity]) => {
      const parts = SUBMUSCLE_TO_BODY_PARTS[subMuscleId] || [];
      parts.forEach((rawPart) => {
        const slug = normalizePart(rawPart).slug;
        if (FRONT_SLUGS.has(slug)) frontScore += intensity;
        if (BACK_SLUGS.has(slug)) backScore += intensity;
      });
    });

    setSide(backScore > frontScore ? 'back' : 'front');
  }, [subMuscleHeatmap]);

  const currentBodyParts = side === 'front' ? bodyFront : bodyBack;

  const gradients = useMemo(() => {
    return currentBodyParts
      .map((bodyPart) => {
        const leftKey = makePartKey(bodyPart.slug, 'left');
        const rightKey = makePartKey(bodyPart.slug, 'right');
        const genericKey = makePartKey(bodyPart.slug);
        const intensity = Math.max(
          partHeatmap.intensityByKey[leftKey] || 0,
          partHeatmap.intensityByKey[rightKey] || 0,
          partHeatmap.intensityByKey[genericKey] || 0
        );

        if (intensity <= 0) return null;

        const breakdown = [
          ...(partHeatmap.breakdownByKey[leftKey] || []),
          ...(partHeatmap.breakdownByKey[rightKey] || []),
          ...(partHeatmap.breakdownByKey[genericKey] || []),
        ];

        return {
          id: `heat-${side}-${bodyPart.slug}`,
          stops: buildGradientStops(bodyPart.slug, breakdown, intensity, side),
        };
      })
      .filter(Boolean);
  }, [currentBodyParts, partHeatmap, side]);

  const hoveredInfo = useMemo(() => {
    if (!hoveredPartKey) return null;
    const breakdown =
      partHeatmap.breakdownByKey[hoveredPartKey] ||
      partHeatmap.breakdownByKey[makePartKey(hoveredPartKey.split(':')[0])] ||
      [];
    const topBreakdown = breakdown.slice().sort((a, b) => b.intensity - a.intensity)[0];
    if (topBreakdown) {
      return {
        label: SUBMUSCLE_ID_TO_LABEL[topBreakdown.subMuscleId] || BODY_PART_LABELS[hoveredPartKey.split(':')[0]],
        intensity: topBreakdown.intensity,
      };
    }

    const slug = hoveredPartKey.split(':')[0];
    const parentMuscle = slugToMuscle[slug];
    return {
      label: BODY_PART_LABELS[slug] || parentMuscle || slug,
      intensity: null,
    };
  }, [hoveredPartKey, partHeatmap, slugToMuscle]);

  const renderBody = () => (
    <SvgMaleWrapper side={side} scale={1.65} border="none">
      <Defs>
        {gradients.map((gradient) => (
          <LinearGradient key={gradient.id} id={gradient.id} x1="0%" y1="0%" x2="0%" y2="100%">
            {gradient.stops.map((stop) => (
              <Stop key={`${gradient.id}-${stop.offset}`} offset={stop.offset} stopColor={stop.color} />
            ))}
          </LinearGradient>
        ))}
      </Defs>

      {currentBodyParts.flatMap((bodyPart) => {
        if (disabledParts.includes(bodyPart.slug)) return [];

        const createPaths = (renderSide) => {
          const exactKey = makePartKey(bodyPart.slug, renderSide === 'common' ? undefined : renderSide);
          const genericKey = makePartKey(bodyPart.slug);
          const isSelected =
            selectedPartKeys.has(exactKey) ||
            (renderSide !== 'common' && selectedPartKeys.has(genericKey));
          const isHovered = hoveredPartKey === exactKey || hoveredPartKey === genericKey;
          const exactIntensity = partHeatmap.intensityByKey[exactKey];
          const genericIntensity = partHeatmap.intensityByKey[genericKey];
          const heatIntensity = typeof exactIntensity === 'number' ? exactIntensity : genericIntensity;
          const hasHeat = typeof heatIntensity === 'number' && heatIntensity > 0;
          const parentMuscle = slugToMuscle[bodyPart.slug];
          const baseFill = '#171717';
          const useRecoveryFill = !subMuscleHeatmap;
          const loadLevel = useRecoveryFill && parentMuscle ? intensityToLevel(muscleIntensity[parentMuscle] || 0) : 0;
          const recoveryFill =
            loadLevel === 3 ? '#00A6C6' :
            loadLevel === 2 ? '#0D3850' :
            loadLevel === 1 ? '#10242F' :
            baseFill;

          let fill = recoveryFill;
          let fillOpacity = 1;
          let stroke = '#252525';
          let strokeWidth = 0.5;

          if (hasHeat) {
            fill = `url(#heat-${side}-${bodyPart.slug})`;
            fillOpacity = 0.32 + (heatIntensity * 0.68);
            stroke = heatIntensity > 0.7 ? '#FFC7A5' : '#6B1E1B';
            strokeWidth = 0.7 + (heatIntensity * 0.7);
          }

          if (isSelected) {
            fill = COLORS.primary;
            fillOpacity = 1;
            stroke = '#F3FFA1';
            strokeWidth = 0.8;
          }

          if (isHovered) {
            fill = hasHeat ? mixColor(heatColor(heatIntensity), HOVER_FILL, 0.18) : HOVER_FILL;
            fillOpacity = 1;
            stroke = HOVER_STROKE;
            strokeWidth = 1.2;
          }

          const hoverKey = renderSide === 'common' ? genericKey : exactKey;
          const handleHoverStart = () => setHoveredPartKey(hoverKey);
          const handleHoverEnd = () => setHoveredPartKey((current) => (current === hoverKey ? null : current));
          const handleSelect = () => {
            const muscle = slugToMuscle[bodyPart.slug];
            if (muscle && onSelectMuscle) onSelectMuscle(muscle);
          };

          return renderBodyPartPaths({
            bodyPart,
            renderSide,
            fill,
            fillOpacity,
            stroke,
            strokeWidth,
            onSelect: handleSelect,
            onHoverStart: handleHoverStart,
            onHoverEnd: handleHoverEnd,
          });
        };

        return [
          ...createPaths('common'),
          ...createPaths('left'),
          ...createPaths('right'),
        ];
      })}
    </SvgMaleWrapper>
  );

  return (
    <View style={styles.wrapper}>
      <View style={styles.topRow}>
        <TouchableOpacity
          style={[styles.switchButton, side === 'front' && styles.switchButtonActive]}
          onPress={() => setSide('front')}
        >
          <Text style={[styles.switchLabel, side === 'front' && styles.switchLabelActive]}>Front</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.switchButton, side === 'back' && styles.switchButtonActive]}
          onPress={() => setSide('back')}
        >
          <Text style={[styles.switchLabel, side === 'back' && styles.switchLabelActive]}>Back</Text>
        </TouchableOpacity>
      </View>

      {showHoverBadge && hoveredInfo && (
        <View style={styles.hoverBadge}>
          <Text style={styles.hoverLabel}>{hoveredInfo.label}</Text>
          {typeof hoveredInfo.intensity === 'number' && (
            <Text style={styles.hoverValue}>{Math.round(hoveredInfo.intensity * 100)}%</Text>
          )}
        </View>
      )}

      <View style={styles.bodyFrame}>{renderBody()}</View>

      {showLegend && (
        <View style={styles.legend}>
          {MUSCLE_ORDER.map((muscle) => {
            const active = selected.includes(muscle) || selectedSubParents.has(muscle);
            return (
              <TouchableOpacity
                key={muscle}
                style={[styles.legendChip, active && styles.legendChipActive]}
                onPress={() => onSelectMuscle && onSelectMuscle(muscle)}
              >
                <View style={[styles.legendDot, { backgroundColor: active ? COLORS.primary : '#00A6C6' }]} />
                <Text style={[styles.legendText, active && styles.legendTextActive]}>{muscle}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginTop: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignSelf: 'center',
    backgroundColor: '#0F0F0F',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#292929',
    padding: 4,
    marginBottom: 10,
  },
  switchButton: {
    paddingVertical: 8,
    paddingHorizontal: 18,
    borderRadius: 8,
  },
  switchButtonActive: {
    backgroundColor: COLORS.primary,
  },
  switchLabel: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  switchLabelActive: {
    color: COLORS.bg,
  },
  hoverBadge: {
    position: 'absolute',
    top: 54,
    alignSelf: 'center',
    zIndex: 2,
    pointerEvents: 'none',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    marginBottom: 10,
  },
  hoverLabel: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
  },
  hoverValue: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '800',
    marginLeft: 8,
  },
  bodyFrame: {
    minHeight: 460,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#242424',
    backgroundColor: '#090909',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 6,
    overflow: 'hidden',
  },
  legend: {
    marginTop: 14,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  legendChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111111',
    borderWidth: 1,
    borderColor: '#292929',
    borderRadius: 16,
    paddingVertical: 7,
    paddingHorizontal: 11,
    margin: 4,
  },
  legendChipActive: {
    borderColor: COLORS.primary,
    backgroundColor: '#1B1F00',
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 7,
  },
  legendText: {
    color: COLORS.textSec,
    fontWeight: '700',
    fontSize: 12,
  },
  legendTextActive: {
    color: COLORS.text,
  },
});

export default BodyModel;
