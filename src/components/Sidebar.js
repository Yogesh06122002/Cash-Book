import React, { useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Animated,
  Dimensions, TouchableWithoutFeedback, ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SHADOW, SPACING } from '../utils/theme';

const { width } = Dimensions.get('window');
const SIDEBAR_WIDTH = 280;

const MENU_ITEMS = [
  { key: 'home',     icon: 'home-outline',       activeIcon: 'home',       label: 'Dashboard',     desc: 'Overview & balance' },
  { key: 'add',      icon: 'add-circle-outline',  activeIcon: 'add-circle', label: 'Add Entry',     desc: 'Record cash in/out' },
  { key: 'pending',  icon: 'hourglass-outline',   activeIcon: 'hourglass',  label: 'Pending Income',desc: 'Track owed amounts' },
  { key: 'reports',  icon: 'bar-chart-outline',   activeIcon: 'bar-chart',  label: 'Reports',       desc: 'Charts & analytics' },
  { key: 'settings', icon: 'settings-outline',    activeIcon: 'settings',   label: 'Settings',      desc: 'App preferences' },
];

export default function Sidebar({ visible, activeTab, onNavigate, onClose, stats }) {
  const slideAnim = useRef(new Animated.Value(-SIDEBAR_WIDTH)).current;
  const overlayAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideAnim, { toValue: 0, useNativeDriver: true, tension: 80, friction: 12 }),
        Animated.timing(overlayAnim, { toValue: 1, duration: 250, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, { toValue: -SIDEBAR_WIDTH, duration: 220, useNativeDriver: true }),
        Animated.timing(overlayAnim, { toValue: 0, duration: 220, useNativeDriver: true }),
      ]).start();
    }
  }, [visible]);

  if (!visible && slideAnim._value === -SIDEBAR_WIDTH) return null;

  return (
    <View style={styles.root} pointerEvents={visible ? 'auto' : 'none'}>
      <TouchableWithoutFeedback onPress={onClose}>
        <Animated.View style={[styles.overlay, { opacity: overlayAnim }]} />
      </TouchableWithoutFeedback>

      <Animated.View style={[styles.panel, { transform: [{ translateX: slideAnim }] }]}>

        {/* ── Panel Header ── */}
        <View style={styles.panelHeader}>
          <View style={styles.appLogoBox}>
            <Ionicons name="wallet" size={26} color={COLORS.white} />
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.appName}>CashBook</Text>
            <Text style={styles.appTagline}>Daily Cash Manager</Text>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* ── Balance Strip ── */}
        {stats && (
          <View style={styles.statsRow}>
            <StatBox label="In" value={stats.cashIn} color={COLORS.cashIn} icon="trending-up" />
            <View style={styles.statsDivider} />
            <StatBox label="Out" value={stats.cashOut} color={COLORS.cashOut} icon="trending-down" />
            <View style={styles.statsDivider} />
            <StatBox label="Balance" value={stats.balance} color={COLORS.accent} icon="swap-vertical-outline" />
          </View>
        )}

        <Text style={styles.menuHeading}>NAVIGATION</Text>

        {/* ── Menu Items ── */}
        <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
          {MENU_ITEMS.map((item) => {
            const isActive = activeTab === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                style={[styles.menuItem, isActive && styles.menuItemActive]}
                onPress={() => { onNavigate(item.key); onClose(); }}
              >
                <View style={[styles.menuIconBox, isActive && styles.menuIconBoxActive]}>
                  <Ionicons
                    name={isActive ? item.activeIcon : item.icon}
                    size={20}
                    color={isActive ? COLORS.white : COLORS.textSecondary}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.menuLabel, isActive && styles.menuLabelActive]}>{item.label}</Text>
                  <Text style={styles.menuDesc}>{item.desc}</Text>
                </View>
                {isActive && <Ionicons name="chevron-forward" size={16} color={COLORS.primary} />}
              </TouchableOpacity>
            );
          })}

          <View style={styles.divider} />

          {/* ── Footer info ── */}
          <View style={styles.footerBox}>
            <InfoRow icon="calendar-outline" text="Data kept for 30 days" />
            <InfoRow icon="phone-portrait-outline" text="Stored locally on device" />
            <InfoRow icon="cloud-offline-outline" text="100% offline — no internet" />
            <InfoRow icon="shield-checkmark-outline" text="Your data stays private" />
            <Text style={styles.footerVersion}>CashBook v1.0.0</Text>
          </View>
        </ScrollView>
      </Animated.View>
    </View>
  );
}

function StatBox({ label, value, color, icon }) {
  return (
    <View style={styles.statBox}>
      <Ionicons name={icon} size={14} color={color} style={{ marginBottom: 3 }} />
      <Text style={[styles.statVal, { color }]} numberOfLines={1} adjustsFontSizeToFit>
        ₹{Math.abs(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
      </Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function InfoRow({ icon, text }) {
  return (
    <View style={styles.infoRow}>
      <Ionicons name={icon} size={13} color={COLORS.textMuted} style={{ marginRight: 8 }} />
      <Text style={styles.infoText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 999 },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.65)' },
  panel: {
    position: 'absolute', top: 0, left: 0, bottom: 0,
    width: SIDEBAR_WIDTH,
    backgroundColor: COLORS.surface,
    borderRightWidth: 1, borderRightColor: COLORS.border,
    ...SHADOW.medium,
  },

  panelHeader: {
    flexDirection: 'row', alignItems: 'center',
    padding: SPACING.lg, paddingTop: 52,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
    backgroundColor: COLORS.surface2,
  },
  appLogoBox: {
    width: 46, height: 46, borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  appName: { color: COLORS.text, fontSize: 17, fontWeight: '800' },
  appTagline: { color: COLORS.textMuted, fontSize: 11, marginTop: 1 },
  closeBtn: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: COLORS.surface3,
    alignItems: 'center', justifyContent: 'center',
  },

  // Stats strip
  statsRow: {
    flexDirection: 'row', backgroundColor: COLORS.background,
    paddingVertical: 12, paddingHorizontal: 8,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  statBox: { flex: 1, alignItems: 'center' },
  statVal: { fontSize: 13, fontWeight: '800' },
  statLabel: { color: COLORS.textMuted, fontSize: 9, marginTop: 1 },
  statsDivider: { width: 1, backgroundColor: COLORS.border, marginVertical: 4 },

  menuHeading: {
    color: COLORS.textMuted, fontSize: 10, fontWeight: '700',
    letterSpacing: 1.5, paddingHorizontal: SPACING.lg,
    paddingTop: 16, paddingBottom: 6,
  },

  menuItem: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SPACING.md, paddingVertical: 11,
    marginHorizontal: 8, borderRadius: RADIUS.md, marginBottom: 2,
  },
  menuItemActive: { backgroundColor: COLORS.primaryBg },
  menuIconBox: {
    width: 38, height: 38, borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surface3,
    alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
  menuIconBoxActive: { backgroundColor: COLORS.primary },
  menuLabel: { color: COLORS.textSecondary, fontSize: 14, fontWeight: '600' },
  menuLabelActive: { color: COLORS.text, fontWeight: '700' },
  menuDesc: { color: COLORS.textMuted, fontSize: 11, marginTop: 1 },

  divider: { height: 1, backgroundColor: COLORS.border, marginHorizontal: 16, marginVertical: 8 },

  footerBox: { padding: SPACING.lg, gap: 8 },
  infoRow: { flexDirection: 'row', alignItems: 'center' },
  infoText: { color: COLORS.textMuted, fontSize: 11, flex: 1 },
  footerVersion: {
    color: COLORS.textDisabled, fontSize: 10, textAlign: 'center',
    fontWeight: '600', marginTop: 12,
  },
});
