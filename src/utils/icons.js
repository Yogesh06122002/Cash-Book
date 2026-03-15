/**
 * Centralized icon definitions using Expo's built-in @expo/vector-icons (Ionicons)
 * No install needed — ships with every Expo project.
 */
import React from 'react';
import { Ionicons } from '@expo/vector-icons';

// Re-export for convenience
export { Ionicons };

// Named icon keys used across the app
export const ICON = {
  // Navigation / Tab
  home:       'home',
  homeOff:    'home-outline',
  reports:    'bar-chart',
  reportsOff: 'bar-chart-outline',
  pending:    'hourglass',
  pendingOff: 'hourglass-outline',
  settings:   'settings',
  settingsOff:'settings-outline',
  add:        'add',
  menu:       'menu',

  // Transactions
  cashIn:     'arrow-up-circle',
  cashInOff:  'arrow-up-circle-outline',
  cashOut:    'arrow-down-circle',
  cashOutOff: 'arrow-down-circle-outline',
  trendUp:    'trending-up',
  trendDown:  'trending-down',

  // Actions
  trash:      'trash-outline',
  edit:       'create-outline',
  close:      'close',
  check:      'checkmark-circle',
  checkOff:   'checkmark-circle-outline',
  share:      'share-social-outline',
  download:   'download-outline',

  // Export
  pdf:        'document-text-outline',
  excel:      'grid-outline',
  calendar:   'calendar-outline',
  refresh:    'refresh-outline',
  filter:     'funnel-outline',

  // Info / UI
  wallet:     'wallet-outline',
  cash:       'cash-outline',
  stats:      'stats-chart-outline',
  info:       'information-circle-outline',
  alert:      'warning-outline',
  time:       'time-outline',
  person:     'person-outline',
  search:     'search-outline',
  chevronRight: 'chevron-forward',
  shield:     'shield-checkmark-outline',
  cloud:      'cloud-offline-outline',
  moon:       'moon-outline',
  phone:      'phone-portrait-outline',
};

// Helper component for quick icon rendering
export function Icon({ name, size = 22, color, style }) {
  return <Ionicons name={name} size={size} color={color} style={style} />;
}
