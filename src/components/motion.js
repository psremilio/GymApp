import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Text } from 'react-native';

// Zentrale Micro-Motion-Bausteine.
// Regeln: kurz (<= 360ms), zweckgebunden, keine Dauerschleifen.
// Bei aktivierter Systemeinstellung "Bewegung reduzieren" wird alles uebersprungen.

const reduceMotionListeners = new Set();
const USE_NATIVE_DRIVER = Platform.OS !== 'web';
let reduceMotionEnabled = false;
let reduceMotionSourceCleanup = null;
let preferenceRevision = 0;

const getWebReduceMotionQuery = () => {
  try {
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
  } catch {
    return null;
  }
};

const updateReduceMotion = (enabled) => {
  const nextValue = Boolean(enabled);
  if (nextValue === reduceMotionEnabled) return;
  reduceMotionEnabled = nextValue;
  reduceMotionListeners.forEach((listener) => listener(nextValue));
};

const readNativeReduceMotion = () => {
  const revisionAtRequest = preferenceRevision;
  try {
    const request = AccessibilityInfo.isReduceMotionEnabled?.();
    if (!request || typeof request.then !== 'function') return;
    request
      .then((enabled) => {
        if (revisionAtRequest === preferenceRevision) updateReduceMotion(enabled);
      })
      .catch(() => {});
  } catch {
    // The API is optional on older native/web runtimes.
  }
};

const attachReduceMotionSource = () => {
  if (reduceMotionSourceCleanup) return;

  const webQuery = getWebReduceMotionQuery();
  if (webQuery) {
    updateReduceMotion(webQuery.matches);
    const handleWebChange = (event) => {
      preferenceRevision += 1;
      updateReduceMotion(event.matches);
    };

    if (typeof webQuery.addEventListener === 'function') {
      webQuery.addEventListener('change', handleWebChange);
      reduceMotionSourceCleanup = () => webQuery.removeEventListener?.('change', handleWebChange);
    } else if (typeof webQuery.addListener === 'function') {
      webQuery.addListener(handleWebChange);
      reduceMotionSourceCleanup = () => webQuery.removeListener?.(handleWebChange);
    } else {
      reduceMotionSourceCleanup = () => {};
    }
    return;
  }

  const handleNativeChange = (enabled) => {
    preferenceRevision += 1;
    updateReduceMotion(enabled);
  };

  try {
    const subscription = AccessibilityInfo.addEventListener?.(
      'reduceMotionChanged',
      handleNativeChange
    );
    reduceMotionSourceCleanup = () => {
      if (typeof subscription?.remove === 'function') {
        subscription.remove();
      } else {
        AccessibilityInfo.removeEventListener?.('reduceMotionChanged', handleNativeChange);
      }
    };
  } catch {
    reduceMotionSourceCleanup = () => {};
  }
  readNativeReduceMotion();
};

const detachReduceMotionSource = () => {
  reduceMotionSourceCleanup?.();
  reduceMotionSourceCleanup = null;
};

const subscribeToReduceMotion = (listener) => {
  reduceMotionListeners.add(listener);
  attachReduceMotionSource();
  listener(reduceMotionEnabled);

  return () => {
    reduceMotionListeners.delete(listener);
    if (reduceMotionListeners.size === 0) detachReduceMotionSource();
  };
};

const initialWebQuery = getWebReduceMotionQuery();
if (initialWebQuery) {
  reduceMotionEnabled = Boolean(initialWebQuery.matches);
} else {
  readNativeReduceMotion();
}

export const isReduceMotionEnabled = () => reduceMotionEnabled;

/** Reactively follows the native or web reduced-motion preference. */
export const useReducedMotion = () => {
  const [enabled, setEnabled] = useState(reduceMotionEnabled);

  useEffect(() => subscribeToReduceMotion(setEnabled), []);

  return enabled;
};

/**
 * Blendet Inhalt beim Mounten weich ein (Opacity + leichter Slide nach oben).
 */
export const FadeSlideIn = ({
  children,
  style,
  delay = 0,
  duration = 260,
  distance = 12,
}) => {
  const reduceMotion = useReducedMotion();
  const progress = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;

  useEffect(() => {
    progress.stopAnimation();
    if (reduceMotion) {
      progress.setValue(1);
      return undefined;
    }
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: USE_NATIVE_DRIVER,
    });
    animation.start();
    return () => animation.stop();
  }, [delay, duration, progress, reduceMotion]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: progress,
          transform: [{
            translateY: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [distance, 0],
            }),
          }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
};

/**
 * Laesst ein Element mit einem kurzen Spring "aufploppen" (z.B. Erfolgs-Icon).
 */
export const PopIn = ({ children, style, delay = 0 }) => {
  const reduceMotion = useReducedMotion();
  const scale = useRef(new Animated.Value(reduceMotion ? 1 : 0.4)).current;
  const opacity = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;

  useEffect(() => {
    scale.stopAnimation();
    opacity.stopAnimation();
    if (reduceMotion) {
      scale.setValue(1);
      opacity.setValue(1);
      return undefined;
    }
    const animation = Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        delay,
        friction: 5,
        tension: 140,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 160,
        delay,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [delay, opacity, reduceMotion, scale]);

  return (
    <Animated.View style={[style, { opacity, transform: [{ scale }] }]}>
      {children}
    </Animated.View>
  );
};

/**
 * Zaehlt eine Zahl beim Erscheinen hoch, statt sie statisch zu zeigen.
 * `formatter` erlaubt eigene Darstellung (Default: gerundete Ganzzahl).
 */
export const CountUpText = ({
  value = 0,
  duration = 700,
  delay = 0,
  formatter,
  style,
  ...textProps
}) => {
  const reduceMotion = useReducedMotion();
  const target = Number(value) || 0;
  const animated = useRef(new Animated.Value(reduceMotion ? target : 0)).current;
  const [display, setDisplay] = useState(reduceMotion ? target : 0);

  useEffect(() => {
    animated.stopAnimation();
    if (reduceMotion) {
      animated.setValue(target);
      setDisplay(target);
      return undefined;
    }
    const id = animated.addListener(({ value: current }) => {
      setDisplay(current);
    });
    const animation = Animated.timing(animated, {
      toValue: target,
      duration,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    animation.start();
    return () => {
      animation.stop();
      animated.removeListener(id);
    };
  }, [animated, delay, duration, reduceMotion, target]);

  const formatted = formatter
    ? formatter(display)
    : String(Math.round(display));

  return <Text style={style} {...textProps}>{formatted}</Text>;
};

/**
 * Fortschrittsbalken-Fuellung, die weich auf den Zielwert waechst.
 * percent: 0-100. Style der Fuellung kommt von aussen (Farbe, Hoehe, Radius).
 */
export const GrowBarFill = ({ percent = 0, style, delay = 0, duration = 600 }) => {
  const reduceMotion = useReducedMotion();
  const safePercent = Math.max(0, Math.min(100, Number(percent) || 0));
  const progress = useRef(new Animated.Value(reduceMotion ? safePercent : 0)).current;

  useEffect(() => {
    progress.stopAnimation();
    if (reduceMotion) {
      progress.setValue(safePercent);
      return undefined;
    }
    const animation = Animated.timing(progress, {
      toValue: safePercent,
      duration,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    animation.start();
    return () => animation.stop();
  }, [delay, duration, progress, reduceMotion, safePercent]);

  return (
    <Animated.View
      style={[
        style,
        {
          width: progress.interpolate({
            inputRange: [0, 100],
            outputRange: ['0%', '100%'],
          }),
        },
      ]}
    />
  );
};

/**
 * Hook fuer Press-Feedback per Spring-Scale (Buttons, Tabs, Karten).
 * Liefert { scale, onPressIn, onPressOut } fuer eine Animated-Transform.
 */
export const usePressScale = (pressedScale = 0.97) => {
  const reduceMotion = useReducedMotion();
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!reduceMotion) return;
    scale.stopAnimation();
    scale.setValue(1);
  }, [reduceMotion, scale]);

  const animateTo = (toValue) => {
    if (reduceMotion) {
      scale.setValue(1);
      return;
    }
    Animated.spring(scale, {
      toValue,
      friction: 6,
      tension: 220,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  };

  return {
    scale,
    onPressIn: () => animateTo(pressedScale),
    onPressOut: () => animateTo(1),
  };
};

export default {
  FadeSlideIn,
  PopIn,
  CountUpText,
  GrowBarFill,
  usePressScale,
  useReducedMotion,
  isReduceMotionEnabled,
};
