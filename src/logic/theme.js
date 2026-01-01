export const COLORS = {
  bg: '#0F1115',        // Modernes, tiefes Anthrazit (statt #050505)
  surface: '#181A20',   // Leicht hellere Surface
  surfaceLight: '#262A35',

  // Hauptfarben - Modern & Energetisch aber nicht billig
  primary: '#D4FF00',   // Acid Green (sehr modern im Sportbereich)
  secondary: '#00F0FF', // Cyan
  accent: '#7B61FF',    // Modern Purple

  text: '#FFFFFF',
  textSec: '#8F95A3',   // Kühles Grau für Sekundärtext

  success: '#00E096',
  danger: '#FF4D6D',
  warning: '#FFB900',

  border: '#2E323D',

  // Chart-Farben (auch in COLORS für direkten Zugriff)
  chart: {
    p: '#00F0FF',  // Protein - Cyan
    c: '#D4FF00',  // Carbs - Acid Green
    f: '#FF4D6D',  // Fat - Rot
  },
};

export const SPACING = {
  xs: 4,
  s: 8,
  m: 16,
  l: 24,
  xl: 32,
};

export const RADIUS = {
  s: 8,
  m: 16,
  l: 24,
  xl: 32,
  pill: 999,
};

export const SHADOWS = {
  small: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3.84,
    elevation: 2,
  },
  medium: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  }
};

export const CHART_COLORS = {
  p: '#00F0FF',
  c: '#D4FF00',
  f: '#FF4D6D'
};

export const MICROS_COLORS = {
  zn: '#9B59B6',
  mg: '#3498DB',
  ca: '#E67E22',
  fe: '#E74C3C',
  vitD: '#F1C40F',
  vitC: '#2ECC71',
  vitB12: '#E91E63',
  omega3: '#00BCD4',
};
