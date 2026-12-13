import React, { useState } from 'react';
import { Animated, Pressable, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { COLORS, DESIGN } from '../logic/theme';
import { buildFeedbackTarget, useFeedbackCapture } from '../logic/feedbackCaptureContext';
import { usePressScale } from './motion';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const Button = ({
  label,
  onPress,
  onLongPress,
  variant = 'primary',
  icon,
  style,
  disabled,
  accessibilityLabel,
  accessibilityHint,
  accessibilityState,
  feedbackTarget,
}) => {
  const feedbackCapture = useFeedbackCapture();
  const pressScale = usePressScale(0.97);
  const isPrimary = variant === 'primary';
  const isDanger = variant === 'danger';
  const isGhost = variant === 'ghost';
  const mergedAccessibilityState = { ...(accessibilityState || {}), disabled: !!disabled };
  const iconColor = isPrimary ? COLORS.bg : isDanger ? COLORS.danger : COLORS.text;
  const textColor = isPrimary ? COLORS.bg : isDanger ? COLORS.danger : COLORS.text;
  const handleLongPress = () => {
    if (feedbackCapture.enabled && !disabled) {
      feedbackCapture.captureTarget(buildFeedbackTarget({
        kind: 'button',
        screen: feedbackCapture.currentView,
        label: accessibilityLabel || label,
        ...feedbackTarget,
      }));
      return;
    }

    if (onLongPress) onLongPress();
  };
  const hasLongPress = feedbackCapture.enabled || onLongPress;

  const [interaction, setInteraction] = useState({ hovered: false, pressed: false, focused: false });
  const setFlag = (key, value) => setInteraction((current) => (current[key] === value ? current : { ...current, [key]: value }));
  const { hovered, pressed, focused } = interaction;

  // Hinweis: Animated-Pressable verwirft auf Web eine Style-Funktion. Deshalb Zustand selbst fuehren
  // und ein flaches Style-Array uebergeben.
  return (
    <AnimatedPressable
      onPressIn={() => { setFlag('pressed', true); pressScale.onPressIn(); }}
      onPressOut={() => { setFlag('pressed', false); pressScale.onPressOut(); }}
      onHoverIn={() => setFlag('hovered', true)}
      onHoverOut={() => setFlag('hovered', false)}
      onFocus={() => setFlag('focused', true)}
      onBlur={() => setFlag('focused', false)}
      style={[
        styles.button,
        { transform: [{ scale: pressScale.scale }] },
        isPrimary && styles.btnPrimary,
        !isPrimary && !isDanger && !isGhost && styles.btnSecondary,
        isDanger && styles.btnDanger,
        isGhost && styles.btnGhost,
        hovered && !disabled && styles.buttonHover,
        pressed && !disabled && styles.buttonPressed,
        focused && styles.buttonFocus,
        disabled && styles.buttonDisabled,
        style,
      ]}
      onPress={onPress}
      onLongPress={hasLongPress ? handleLongPress : undefined}
      delayLongPress={650}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityHint={accessibilityHint}
      accessibilityState={mergedAccessibilityState}
      hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
    >
      {icon && <Feather name={icon} size={18} color={iconColor} style={styles.icon} />}
      <Text style={[styles.btnText, { color: textColor }]}>{label}</Text>
    </AnimatedPressable>
  );
};

const styles = StyleSheet.create({
  button: {
    minHeight: DESIGN.controlHeight,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: DESIGN.buttonRadius,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    borderWidth: 1,
  },
  btnPrimary: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  btnSecondary: {
    backgroundColor: COLORS.surfaceAlt,
    borderColor: COLORS.borderStrong,
  },
  btnGhost: {
    backgroundColor: 'transparent',
    borderColor: COLORS.border,
  },
  btnDanger: {
    backgroundColor: COLORS.surfaceAlt,
    borderColor: COLORS.danger,
  },
  buttonHover: {
    borderColor: COLORS.primary,
  },
  buttonPressed: {
    opacity: DESIGN.pressOpacity,
  },
  buttonFocus: {
    borderColor: COLORS.secondary,
  },
  buttonDisabled: {
    opacity: DESIGN.disabledOpacity,
  },
  icon: {
    marginRight: 8,
  },
  btnText: {
    fontWeight: '800',
    fontSize: 13,
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
});

export default Button;
