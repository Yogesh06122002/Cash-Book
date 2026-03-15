// ─── CashBook Design System ───────────────────────────────
// Violet + Emerald + Rose on deep-black dark theme

export const COLORS = {
  // Brand
  primary: '#8b5cf6',       // violet
  primaryLight: '#a78bfa',
  primaryDark: '#6d28d9',
  primaryBg: '#2e1065',

  // Accent
  accent: '#06b6d4',
  accentBg: '#0c4a6e',

  // Semantic
  cashIn: '#10b981',        // emerald green
  cashInLight: '#34d399',
  cashInBg: '#022c22',
  cashInBorder: '#065f46',

  cashOut: '#f43f5e',       // rose red
  cashOutLight: '#fb7185',
  cashOutBg: '#4c0519',
  cashOutBorder: '#9f1239',

  pending: '#f59e0b',       // amber
  pendingLight: '#fbbf24',
  pendingBg: '#431407',
  pendingBorder: '#92400e',

  balance: '#06b6d4',       // cyan
  balanceBg: '#0c4a6e',
  balanceBorder: '#0e7490',

  // Backgrounds
  background: '#09090b',    // near black
  surface: '#18181b',       // dark surface
  surface2: '#27272a',      // card surface
  surface3: '#3f3f46',      // input/chip

  // Borders
  border: '#3f3f46',
  borderLight: '#52525b',

  // Text
  text: '#fafafa',
  textSecondary: '#a1a1aa',
  textMuted: '#71717a',
  textDisabled: '#52525b',

  // Utility
  white: '#ffffff',
  black: '#000000',
  success: '#10b981',
  danger: '#f43f5e',
  warning: '#f59e0b',
  info: '#06b6d4',

  // Gradient stops (used as array in components)
  gradientPrimary: ['#8b5cf6', '#6d28d9'],
  gradientCashIn: ['#10b981', '#059669'],
  gradientCashOut: ['#f43f5e', '#e11d48'],
  gradientPending: ['#f59e0b', '#d97706'],
};

export const RADIUS = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  xxl: 32,
  round: 999,
};

export const SHADOW = {
  small: {
    shadowColor: '#8b5cf6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  medium: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  glow: {
    shadowColor: '#8b5cf6',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 10,
  },
  cashIn: {
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  cashOut: {
    shadowColor: '#f43f5e',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
};
