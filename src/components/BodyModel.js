import React, { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { COLORS } from '../logic/theme';
import {
  MUSCLE_ORDER,
  MUSCLE_TO_BODY_PARTS,
  SUBMUSCLE_ID_TO_LABEL,
  SUBMUSCLE_TO_BODY_PARTS,
  SUBMUSCLE_TO_PARENT,
} from '../logic/muscleMap';
import { formatGermanText, formatMuscleLabel } from '../logic/displayLabels';
import { bodyFront } from 'react-native-body-highlighter/dist/assets/bodyFront';
import { bodyBack } from 'react-native-body-highlighter/dist/assets/bodyBack';

const ALL_SLUGS = [
  'abs', 'adductors', 'ankles', 'biceps', 'calves', 'chest', 'deltoids', 'feet',
  'forearm', 'gluteal', 'hamstring', 'hands', 'hair', 'head', 'knees', 'lower-back',
  'neck', 'obliques', 'quadriceps', 'tibialis', 'trapezius', 'triceps', 'upper-back',
];

const BODY_PART_LABELS = {
  chest: 'Brust',
  'upper-back': 'Oberer Rücken',
  'lower-back': 'Unterer Rücken',
  trapezius: 'Trapez',
  deltoids: 'Schulter',
  biceps: 'Bizeps',
  triceps: 'Trizeps',
  forearm: 'Unterarm',
  quadriceps: 'Quadrizeps',
  hamstring: 'Hamstrings',
  gluteal: 'Gesäß',
  adductors: 'Adduktoren',
  calves: 'Waden',
  tibialis: 'Schienbeinmuskel',
  abs: 'Bauch',
  obliques: 'Seitliche Bauchmuskeln',
  neck: 'Nacken',
};

const HEAT_START = '#145346';
const HEAT_MID = '#26B698';
const HEAT_END = '#B9F45C';
const HOVER_FILL = '#204D5B';
const HOVER_STROKE = '#6CE3FF';

const BODY_SIDE_OPTIONS = [
  {
    id: 'front',
    label: 'Vorne',
    accessibilityLabel: 'Vorderseite des Körpermodells anzeigen',
  },
  {
    id: 'back',
    label: 'Hinten',
    accessibilityLabel: 'Rückseite des Körpermodells anzeigen',
  },
];

const BODY_HIT_ZONES = {
  front: [
    { muscle: 'Brust', left: 42, top: 24, width: 16, height: 14 },
    { muscle: 'Schulter', left: 34, top: 24, width: 10, height: 12 },
    { muscle: 'Schulter', left: 56, top: 24, width: 10, height: 12 },
    { muscle: 'Arme', left: 30, top: 35, width: 11, height: 23 },
    { muscle: 'Arme', left: 59, top: 35, width: 11, height: 23 },
    { muscle: 'Core', left: 42, top: 38, width: 16, height: 20 },
    { muscle: 'Beine', left: 37, top: 60, width: 26, height: 30 },
    { muscle: 'Nacken', left: 45, top: 17, width: 10, height: 8 },
  ],
  back: [
    { muscle: 'Ruecken', left: 39, top: 24, width: 22, height: 25 },
    { muscle: 'Schulter', left: 34, top: 24, width: 32, height: 12 },
    { muscle: 'Arme', left: 29, top: 35, width: 12, height: 24 },
    { muscle: 'Arme', left: 59, top: 35, width: 12, height: 24 },
    { muscle: 'Beine', left: 37, top: 60, width: 26, height: 30 },
    { muscle: 'Core', left: 42, top: 42, width: 16, height: 14 },
    { muscle: 'Nacken', left: 44, top: 17, width: 12, height: 8 },
  ],
};

const FRONT_SLUGS = new Set(bodyFront.map((part) => part.slug));
const BACK_SLUGS = new Set(bodyBack.map((part) => part.slug));

const normalizePart = (part) => (typeof part === 'string' ? { slug: part } : part);
const makePartKey = (slug, side) => `${slug}:${side || 'both'}`;
const clamp01 = (value) => Math.max(0, Math.min(1, value));

const SvgBodyWrapper = ({ children, scale, side }) => {
  const viewBox = side === 'front' ? '0 0 724 1448' : '724 0 724 1448';
  return (
    <Svg viewBox={viewBox} height={400 * scale} width={200 * scale}>
      {children}
    </Svg>
  );
};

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

const getSelectableButtonStateProps = (active) => (
  Platform.OS === 'web'
    ? { 'aria-pressed': active }
    : { accessibilityState: { selected: active } }
);

const getPrimaryPartKeyForMuscle = (muscle, side) => {
  const parts = (MUSCLE_TO_BODY_PARTS[muscle] || []).map(normalizePart);
  const sidePart = parts.find((part) => !part.side || part.side === side);
  const part = sidePart || parts[0];
  return part ? makePartKey(part.slug, part.side) : null;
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
  interactive = true,
}) => {
  const pathList = bodyPart.path?.[renderSide] || [];
  const interactionProps = interactive
    ? Platform.OS === 'web'
      ? {
        onMouseEnter: onHoverStart,
        onMouseLeave: onHoverEnd,
      }
      : {
        onPress: onSelect,
        onPressIn: onHoverStart,
        onPressOut: onHoverEnd,
      }
    : {};

  return pathList.flatMap((pathValue) => {
    const keyBase = `${bodyPart.slug}-${renderSide}-${pathValue.slice(0, 18)}`;
    return [
      <Path
        key={`${keyBase}-shape`}
        d={pathValue}
        fill={fill}
        fillOpacity={fillOpacity}
        stroke={stroke}
        strokeWidth={strokeWidth}
        pointerEvents={interactive ? 'auto' : 'none'}
        {...interactionProps}
      />,
      <Path
        key={`${keyBase}-hit`}
        d={pathValue}
        fill="transparent"
        stroke="transparent"
        strokeWidth={18}
        pointerEvents={interactive ? 'auto' : 'none'}
        {...interactionProps}
      />,
    ];
  });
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
  const [touchInfo, setTouchInfo] = useState(null);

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
    if (touchInfo) return touchInfo;
    if (!hoveredPartKey) return null;
    const breakdown =
      partHeatmap.breakdownByKey[hoveredPartKey] ||
      partHeatmap.breakdownByKey[makePartKey(hoveredPartKey.split(':')[0])] ||
      [];
    const topBreakdown = breakdown.slice().sort((a, b) => b.intensity - a.intensity)[0];
    if (topBreakdown) {
      return {
        label: formatGermanText(SUBMUSCLE_ID_TO_LABEL[topBreakdown.subMuscleId] || BODY_PART_LABELS[hoveredPartKey.split(':')[0]]),
        intensity: topBreakdown.intensity,
      };
    }

    const slug = hoveredPartKey.split(':')[0];
    const parentMuscle = slugToMuscle[slug];
    return {
      label: formatGermanText(BODY_PART_LABELS[slug] || parentMuscle || slug),
      intensity: null,
    };
  }, [hoveredPartKey, partHeatmap, slugToMuscle, touchInfo]);

  const renderBody = () => (
    <SvgBodyWrapper side={side} scale={1.65}>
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
          const canInteractWithShape = Platform.OS === 'web' || Boolean(onSelectMuscle);
          const useRecoveryFill = !subMuscleHeatmap;
          const loadLevel = useRecoveryFill && parentMuscle ? intensityToLevel(muscleIntensity[parentMuscle] || 0) : 0;
          const recoveryFill =
            loadLevel === 3 ? '#32D8FF' :
            loadLevel === 2 ? '#176D8E' :
            loadLevel === 1 ? '#174157' :
            baseFill;

          let fill = recoveryFill;
          let fillOpacity = 1;
          let stroke = '#383838';
          let strokeWidth = 0.8;

          if (hasHeat) {
            fill = `url(#heat-${side}-${bodyPart.slug})`;
            fillOpacity = 0.5 + (heatIntensity * 0.5);
            stroke = heatIntensity > 0.7 ? '#F6FFB8' : '#2EBAA0';
            strokeWidth = 1 + (heatIntensity * 0.9);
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
            interactive: canInteractWithShape,
          });
        };

        return [
          ...createPaths('common'),
          ...createPaths('left'),
          ...createPaths('right'),
        ];
      })}
    </SvgBodyWrapper>
  );

  const renderHitZones = () => {
    if (!onSelectMuscle) return null;
    return (
      <View pointerEvents="box-none" style={styles.hitZoneLayer}>
        {(BODY_HIT_ZONES[side] || []).map((zone, index) => {
          const active = selected.includes(zone.muscle) || selectedSubParents.has(zone.muscle);
          const hoverKey = getPrimaryPartKeyForMuscle(zone.muscle, side);
          const showZoneLabel = () => {
            if (hoverKey) setHoveredPartKey(hoverKey);
            setTouchInfo({
              label: formatMuscleLabel(zone.muscle),
              intensity: typeof muscleIntensity[zone.muscle] === 'number' ? muscleIntensity[zone.muscle] : null,
            });
          };
          const clearZoneLabel = () => {
            if (hoverKey) setHoveredPartKey((current) => (current === hoverKey ? null : current));
            setTouchInfo(null);
          };
          return (
            <Pressable
              key={`${side}-${zone.muscle}-${index}`}
              accessibilityRole="button"
              accessibilityLabel={`${formatMuscleLabel(zone.muscle)} am Körpermodell auswählen`}
              {...getSelectableButtonStateProps(active)}
              hitSlop={{ top: 4, right: 4, bottom: 4, left: 4 }}
              onPress={() => onSelectMuscle(zone.muscle)}
              onPressIn={showZoneLabel}
              onLongPress={showZoneLabel}
              onPressOut={clearZoneLabel}
              style={[
                styles.hitZone,
                {
                  left: `${zone.left}%`,
                  top: `${zone.top}%`,
                  width: `${zone.width}%`,
                  height: `${zone.height}%`,
                },
              ]}
            />
          );
        })}
      </View>
    );
  };

  return (
    <View style={styles.wrapper}>
      <View style={styles.topRow}>
        {BODY_SIDE_OPTIONS.map((option) => {
          const active = side === option.id;
          return (
            <TouchableOpacity
              key={option.id}
              style={[styles.switchButton, active && styles.switchButtonActive]}
              onPress={() => setSide(option.id)}
              activeOpacity={0.85}
              accessibilityRole="tab"
              accessibilityLabel={option.accessibilityLabel}
              accessibilityState={{ selected: active }}
              aria-selected={active}
              hitSlop={{ top: 4, right: 6, bottom: 4, left: 6 }}
            >
              <Text style={[styles.switchLabel, active && styles.switchLabelActive]}>{option.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {showHoverBadge && hoveredInfo && (
        <View
          style={styles.hoverBadge}
          accessible
          accessibilityLiveRegion="polite"
          accessibilityLabel={`Körpermodell-Auswahl: ${hoveredInfo.label}${typeof hoveredInfo.intensity === 'number' ? `, ${Math.round(hoveredInfo.intensity * 100)} Prozent Belastung` : ''}`}
          testID="body-model-hover-badge"
        >
          <Text style={styles.hoverLabel}>{hoveredInfo.label}</Text>
          {typeof hoveredInfo.intensity === 'number' && (
            <Text style={styles.hoverValue}>{Math.round(hoveredInfo.intensity * 100)}%</Text>
          )}
        </View>
      )}

      <View style={styles.bodyFrame} testID="body-model-frame">
        {renderBody()}
        {renderHitZones()}
      </View>

      {showLegend && (
        <View style={styles.legend}>
          {MUSCLE_ORDER.map((muscle) => {
            const active = selected.includes(muscle) || selectedSubParents.has(muscle);
            const legendStateProps = onSelectMuscle ? getSelectableButtonStateProps(active) : {};
            return (
              <TouchableOpacity
                key={muscle}
                style={[styles.legendChip, active && styles.legendChipActive]}
                onPress={() => onSelectMuscle && onSelectMuscle(muscle)}
                disabled={!onSelectMuscle}
                activeOpacity={onSelectMuscle ? 0.85 : 1}
                accessibilityRole={onSelectMuscle ? 'button' : undefined}
                accessibilityLabel={onSelectMuscle ? `${formatMuscleLabel(muscle)} über Legende auswählen` : undefined}
                {...legendStateProps}
                hitSlop={onSelectMuscle ? { top: 4, right: 6, bottom: 4, left: 6 } : undefined}
              >
                <View style={[styles.legendDot, { backgroundColor: active ? COLORS.primary : COLORS.secondary }]} />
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
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 4,
    marginBottom: 10,
  },
  switchButton: {
    minHeight: 40,
    paddingVertical: 8,
    paddingHorizontal: 18,
    borderRadius: 8,
    justifyContent: 'center',
  },
  switchButtonActive: {
    backgroundColor: COLORS.primary,
  },
  switchLabel: {
    color: COLORS.textSec,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0,
  },
  switchLabelActive: {
    color: COLORS.bg,
  },
  hoverBadge: {
    position: 'absolute',
    top: 54,
    alignSelf: 'center',
    zIndex: 2,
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
    position: 'relative',
    minHeight: 460,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 6,
    overflow: 'hidden',
  },
  hitZoneLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  hitZone: {
    position: 'absolute',
    backgroundColor: 'transparent',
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
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    paddingVertical: 7,
    paddingHorizontal: 11,
    margin: 4,
  },
  legendChipActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryMuted,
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
