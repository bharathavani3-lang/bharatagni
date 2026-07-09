// ─────────────────────────────────────────────
//  BharatAgni – Neo-brutalist Theme Tokens
// ─────────────────────────────────────────────

import { Platform } from 'react-native';

export const Colors = {
  // Neo-brutalist Brand Palette
  yellow: '#FFC700', // Bright primary yellow background
  yellowLight: '#FFE359',
  cream: '#FFFBE0', // Card background color
  creamDark: '#FFEFA6', // Softer card accent
  crimsonRed: '#B31B1B', // Red alert card / SOS
  crimsonLight: '#E53935',
  black: '#000000',
  white: '#FFFFFF',
  grayLight: '#E9E9E9',
  grayDark: '#1E1E1E',

  // Compatibility overrides
  saffron: '#FFC700', 
  saffron2: '#FFEFA6',
  saffron3: '#FFFBE0',
  saffron4: '#FFC700',
  saffronDark: '#000000',
  saffronDeep: '#000000',

  green: '#00A550',
  green2: '#007A3D',
  green3: '#005229',

  red: '#B31B1B',
  redDark: '#8B0000',
  blue: '#1565C0',
  blueDark: '#0D47A1',
  amber: '#FFC700',

  offWhite: '#FFFBE0',
  dark: '#000000',
  dark2: '#1E1E1E',
  muted: '#666666',
  muted2: '#444444',
  border: '#000000',

  // Gradients (flat color fallbacks)
  gradSaffron: ['#FFC700', '#FFC700'],
  gradSaffronBright: ['#FFC700', '#FFE359'],
  gradGreen: ['#007A3D', '#00A550'],
  gradRed: ['#B31B1B', '#B31B1B'],
  gradBlue: ['#1565C0', '#1565C0'],
  gradGold: ['#FFC700', '#FFEFA6'],
  gradDark: ['#000000', '#1E1E1E'],
  gradPurple: ['#4A148C', '#7B1FA2'],
};

export const Typography = {
  // Use monospace font family (Courier) to mimic the retro theme font style
  display:      Platform.OS === 'ios' ? 'Courier New' : 'monospace',
  displayBold:  Platform.OS === 'ios' ? 'Courier-Bold' : 'monospace',
  body:         Platform.OS === 'ios' ? 'System' : 'sans-serif',
  bodyMedium:   Platform.OS === 'ios' ? 'System' : 'sans-serif-medium',
  bodySemiBold: Platform.OS === 'ios' ? 'System' : 'sans-serif-medium',
  bodyBold:     Platform.OS === 'ios' ? 'System' : 'sans-serif-medium',

  sizes: {
    xs: 10, sm: 11, base: 13, md: 15,
    lg: 17, xl: 19, '2xl': 22, '3xl': 26, '4xl': 32,
  },
};

export const Spacing = {
  xs: 4, sm: 8, md: 12, lg: 16,
  xl: 20, '2xl': 28, '3xl': 40,
};

export const Radius = {
  sm: 4, md: 8, lg: 12, xl: 16, full: 9999, // Neo-brutalism uses slightly less rounded, cleaner corners
};

export const Shadows = {
  // Solid, flat, retro-style shadows
  card: {
    shadowColor: '#000000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  saffron: {
    shadowColor: '#000000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  green: {
    shadowColor: '#000000',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  red: {
    shadowColor: '#000000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
};
