import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { COLORS } from '../logic/theme';

const Button = ({ label, onPress, variant = 'primary', icon, style, disabled }) => {
  const isPrimary = variant === 'primary';
  const opacity = disabled ? 0.5 : 1;
  return (
    <TouchableOpacity
      style={[styles.button, isPrimary ? styles.btnPrimary : styles.btnSecondary, { opacity }, style]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.85}
    >
      {icon && <Feather name={icon} size={18} color={isPrimary ? COLORS.bg : COLORS.text} style={styles.icon} />}
      <Text style={[styles.btnText, { color: isPrimary ? COLORS.bg : COLORS.text }]}>{label}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    minHeight: 54,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 16,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  btnPrimary: {
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: '#E7FF85',
  },
  btnSecondary: {
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  icon: {
    marginRight: 8,
  },
  btnText: {
    fontWeight: '800',
    fontSize: 15,
    letterSpacing: 0.2,
  },
});

export default Button;
