import React from 'react';
import { Platform, View, Pressable, StyleSheet } from 'react-native';
import { COLORS, DESIGN } from '../logic/theme';
import { buildFeedbackTarget, useFeedbackCapture } from '../logic/feedbackCaptureContext';

const Card = ({
  children,
  style,
  onPress,
  onLongPress,
  outlined,
  feedbackTarget,
  accessibilityLabel,
  ...pressableProps
}) => {
  const feedbackCapture = useFeedbackCapture();
  const devSelectable = feedbackCapture.enabled;
  const Container = onPress || onLongPress || devSelectable ? Pressable : View;
  const handleLongPress = () => {
    if (feedbackCapture.enabled) {
      feedbackCapture.captureTarget(buildFeedbackTarget({
        kind: 'card',
        screen: feedbackCapture.currentView,
        label: accessibilityLabel || 'Karte',
        ...feedbackTarget,
      }));
      return;
    }

    if (onLongPress) onLongPress();
  };
  const pressableHandlers = Container === Pressable
    ? {
      onPress,
      onLongPress: handleLongPress,
      delayLongPress: 650,
    }
    : {};

  return (
    <Container
      style={Container === Pressable
        ? ({ pressed, hovered, focused }) => [
          styles.card,
          (onPress || onLongPress) && styles.cardInteractive,
          outlined && styles.cardOutlined,
          hovered && (onPress || onLongPress) && styles.cardHover,
          pressed && (onPress || onLongPress) && styles.cardPressed,
          focused && styles.cardFocused,
          style,
        ]
        : [styles.card, outlined && styles.cardOutlined, style]}
      accessibilityLabel={accessibilityLabel}
      {...pressableHandlers}
      {...pressableProps}
    >
      {children}
    </Container>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: DESIGN.cardRadius,
    padding: DESIGN.cardPadding,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...Platform.select({
      web: {
        boxShadow: DESIGN.cardShadowWeb,
        transitionProperty: 'transform, border-color, background-color, box-shadow',
        transitionDuration: '160ms',
        transitionTimingFunction: 'ease-out',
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
  cardInteractive: {
    minHeight: 48,
  },
  cardHover: {
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surfaceRaised,
    transform: [{ translateY: -2 }],
  },
  cardPressed: {
    opacity: DESIGN.pressOpacity,
    transform: [{ translateY: 1 }],
  },
  cardFocused: {
    borderColor: COLORS.secondary,
  },
  cardOutlined: {
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surface,
  },
});

export default Card;
