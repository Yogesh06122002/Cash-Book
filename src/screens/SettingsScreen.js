import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  getAllTransactions, calcSummary, getAllPending,
  clearAllTransactions, clearAllPending,
} from '../utils/storage';
import { COLORS, RADIUS, SHADOW, SPACING } from '../utils/theme';

export default function SettingsScreen() {
  const [stats, setStats] = useState({ total: 0, cashIn: 0, cashOut: 0, balance: 0, pending: 0, pendingCount: 0 });
  const [autoClean, setAutoClean] = useState(true);
  const [notifications, setNotifications] = useState(true);

  useEffect(() => { loadStats(); }, []);

  const loadStats = async () => {
    const all = await getAllTransactions();
    const pending = await getAllPending();
    const s = calcSummary(all);
    const pendingTotal = pending.filter(p => p.status === 'pending').reduce((sum, p) => sum + parseFloat(p.amount || 0), 0);
    setStats({ total: all.length, ...s, pending: pendingTotal, pendingCount: pending.filter(p => p.status === 'pending').length });
  };

  const confirmClear = (title, message, action) =>
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await action(); await loadStats(); } },
    ]);

  const HOW_TO = [
    { icon: 'arrow-up-circle-outline',  label: 'Cash In',      desc: 'Tap + → Select Cash In → Enter amount & save' },
    { icon: 'arrow-down-circle-outline',label: 'Cash Out',     desc: 'Tap + → Select Cash Out → Enter amount & save' },
    { icon: 'hourglass-outline',        label: 'Pending',      desc: 'Pending tab → Add → Mark as received when paid' },
    { icon: 'calendar-outline',         label: 'Date Range',   desc: 'Home/Reports → Select "Range" → Enter from & to' },
    { icon: 'document-text-outline',    label: 'Export PDF',   desc: 'Home or Reports → Export PDF → Share' },
    { icon: 'grid-outline',             label: 'Excel Export', desc: 'Export Excel → Open CSV in Excel / Google Sheets' },
    { icon: 'menu',                     label: 'Sidebar',      desc: 'Tap ☰ in header to open the navigation drawer' },
    { icon: 'refresh-outline',          label: 'Refresh',      desc: 'Pull down on transaction list to reload data' },
  ];

  const TECH_ROWS = [
    ['Framework',    'React Native + Expo',       'code-slash-outline'],
    ['Language',     'JavaScript (ES2022)',        'logo-javascript'],
    ['Storage',      'AsyncStorage (Local)',       'save-outline'],
    ['PDF Export',   'expo-print',                'document-text-outline'],
    ['File Sharing', 'expo-sharing',              'share-social-outline'],
    ['Data Privacy', 'Stored only on device',     'shield-checkmark-outline'],
    ['Internet',     'Not required — 100% offline','cloud-offline-outline'],
  ];

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>

      {/* ── App Banner ── */}
      <View style={styles.banner}>
        <View style={styles.bannerIconBox}>
          <Ionicons name="wallet" size={40} color={COLORS.white} />
        </View>
        <Text style={styles.bannerTitle}>CashBook</Text>
        <Text style={styles.bannerVersion}>Version 1.0.0</Text>
        <Text style={styles.bannerDesc}>Your daily cash manager — offline, private, fast</Text>
        <View style={styles.bannerPills}>
          <InfoPill icon="cloud-offline-outline" label="100% Offline"   color={COLORS.cashIn} />
          <InfoPill icon="time-outline"          label="30-Day History" color={COLORS.primary} />
          <InfoPill icon="document-text-outline" label="PDF & Excel"    color={COLORS.accent} />
        </View>
      </View>

      {/* ── Stats ── */}
      <SectionCard icon="stats-chart-outline" title="Data Overview">
        <View style={styles.statsGrid}>
          <StatTile label="Transactions" value={stats.total}       color={COLORS.primary} icon="receipt-outline" />
          <StatTile label="Cash In"      value={`₹${Math.round(stats.cashIn).toLocaleString('en-IN')}`}  color={COLORS.cashIn}  icon="arrow-up-circle-outline" />
          <StatTile label="Cash Out"     value={`₹${Math.round(stats.cashOut).toLocaleString('en-IN')}`} color={COLORS.cashOut} icon="arrow-down-circle-outline" />
          <StatTile label="Balance"      value={`₹${Math.abs(Math.round(stats.balance)).toLocaleString('en-IN')}`} color={COLORS.accent} icon="swap-vertical-outline" />
          <StatTile label="Pending"      value={`₹${Math.round(stats.pending).toLocaleString('en-IN')}`} color={COLORS.pending} icon="hourglass-outline" />
          <StatTile label="Pending Cnt"  value={stats.pendingCount} color={COLORS.pendingLight} icon="list-outline" />
        </View>
      </SectionCard>

      {/* ── Preferences ── */}
      <SectionCard icon="settings-outline" title="Preferences">
        <ToggleRow
          icon="timer-outline"
          label="Auto-clean old data"
          desc="Remove entries older than 30 days"
          value={autoClean}
          onChange={setAutoClean}
        />
        <ToggleRow
          icon="notifications-outline"
          label="Overdue alerts"
          desc="Show warnings for overdue pending amounts"
          value={notifications}
          onChange={setNotifications}
        />
        <View style={styles.infoBox}>
          <InfoLine icon="time-outline"          text="Data retention: 30 days" />
          <InfoLine icon="phone-portrait-outline" text="Stored locally on device" />
        </View>
      </SectionCard>

      {/* ── Data Management ── */}
      <SectionCard icon="trash-outline" title="Data Management">
        <TouchableOpacity
          style={styles.dangerBtn}
          onPress={() => confirmClear('Clear Transactions', 'Delete all cash transactions permanently?', clearAllTransactions)}
        >
          <Ionicons name="trash-outline" size={17} color={COLORS.cashOutLight} />
          <Text style={styles.dangerBtnText}>Clear All Transactions</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.dangerBtn, { backgroundColor: '#431407', borderColor: COLORS.pendingBorder, marginTop: 8 }]}
          onPress={() => confirmClear('Clear Pending', 'Delete all pending entries permanently?', clearAllPending)}
        >
          <Ionicons name="hourglass-outline" size={17} color={COLORS.pendingLight} />
          <Text style={[styles.dangerBtnText, { color: COLORS.pendingLight }]}>Clear All Pending</Text>
        </TouchableOpacity>
      </SectionCard>

      {/* ── How to Use ── */}
      <SectionCard icon="book-outline" title="How to Use">
        {HOW_TO.map((item, i) => (
          <View key={i} style={styles.howToItem}>
            <View style={styles.howToIconBox}>
              <Ionicons name={item.icon} size={18} color={COLORS.primaryLight} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.howToLabel}>{item.label}</Text>
              <Text style={styles.howToDesc}>{item.desc}</Text>
            </View>
          </View>
        ))}
      </SectionCard>

      {/* ── Technology ── */}
      <SectionCard icon="code-slash-outline" title="Technology">
        {TECH_ROWS.map(([k, v, icon]) => (
          <View key={k} style={styles.techRow}>
            <Ionicons name={icon} size={15} color={COLORS.textMuted} style={{ marginRight: 10 }} />
            <Text style={styles.techKey}>{k}</Text>
            <Text style={styles.techVal}>{v}</Text>
          </View>
        ))}
      </SectionCard>

      <View style={{ height: 60 }} />
    </ScrollView>
  );
}

// ── Sub-components ──────────────────────────────────────────
function SectionCard({ icon, title, children }) {
  return (
    <View style={styles.sectionCard}>
      <View style={styles.sectionHeader}>
        <Ionicons name={icon} size={17} color={COLORS.primary} />
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

function StatTile({ label, value, color, icon }) {
  return (
    <View style={[styles.statTile, { borderTopColor: color }]}>
      <Ionicons name={icon} size={16} color={color} style={{ marginBottom: 4 }} />
      <Text style={[styles.statTileVal, { color }]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      <Text style={styles.statTileLabel}>{label}</Text>
    </View>
  );
}

function ToggleRow({ icon, label, desc, value, onChange }) {
  return (
    <View style={styles.toggleRow}>
      <Ionicons name={icon} size={18} color={COLORS.primary} style={{ marginRight: 10 }} />
      <View style={{ flex: 1, marginRight: 12 }}>
        <Text style={styles.toggleLabel}>{label}</Text>
        <Text style={styles.toggleDesc}>{desc}</Text>
      </View>
      <Switch
        value={value} onValueChange={onChange}
        trackColor={{ false: COLORS.border, true: COLORS.primary + '88' }}
        thumbColor={value ? COLORS.primary : COLORS.textMuted}
      />
    </View>
  );
}

function InfoPill({ icon, label, color }) {
  return (
    <View style={[styles.pill, { backgroundColor: color + '22', borderColor: color + '44' }]}>
      <Ionicons name={icon} size={11} color={color} />
      <Text style={[styles.pillText, { color }]}>{label}</Text>
    </View>
  );
}

function InfoLine({ icon, text }) {
  return (
    <View style={styles.infoLine}>
      <Ionicons name={icon} size={13} color={COLORS.textMuted} />
      <Text style={styles.infoLineText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },

  // Banner
  banner: {
    alignItems: 'center', paddingVertical: 28, paddingHorizontal: SPACING.lg,
    backgroundColor: COLORS.surface, borderBottomWidth: 1, borderColor: COLORS.border,
  },
  bannerIconBox: {
    width: 76, height: 76, borderRadius: 20,
    backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center',
    marginBottom: 12, ...SHADOW.glow,
  },
  bannerTitle: { color: COLORS.text, fontSize: 26, fontWeight: '900', letterSpacing: 1 },
  bannerVersion: { color: COLORS.primaryLight, fontSize: 12, fontWeight: '600', marginTop: 2 },
  bannerDesc: { color: COLORS.textMuted, fontSize: 13, marginTop: 6, textAlign: 'center' },
  bannerPills: { flexDirection: 'row', gap: 8, marginTop: 12, flexWrap: 'wrap', justifyContent: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.round, borderWidth: 1 },
  pillText: { fontSize: 11, fontWeight: '700' },

  // Section card
  sectionCard: {
    marginHorizontal: SPACING.lg, marginTop: SPACING.lg,
    backgroundColor: COLORS.surface, borderRadius: RADIUS.lg,
    padding: SPACING.lg, borderWidth: 1, borderColor: COLORS.border,
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  sectionTitle: { color: COLORS.text, fontSize: 15, fontWeight: '800' },

  // Stats grid
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  statTile: {
    width: '30%', flexGrow: 1, borderTopWidth: 3, borderRadius: RADIUS.md,
    backgroundColor: COLORS.background, padding: 10, alignItems: 'center',
  },
  statTileVal: { fontSize: 15, fontWeight: '900' },
  statTileLabel: { color: COLORS.textMuted, fontSize: 10, fontWeight: '600', marginTop: 3 },

  // Toggle
  toggleRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  toggleLabel: { color: COLORS.text, fontSize: 13, fontWeight: '600' },
  toggleDesc: { color: COLORS.textMuted, fontSize: 11, marginTop: 2 },

  infoBox: { backgroundColor: COLORS.background, borderRadius: RADIUS.sm, padding: 10, gap: 6 },
  infoLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  infoLineText: { color: COLORS.textMuted, fontSize: 12 },

  // Danger buttons
  dangerBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: '#3b0a0a', borderRadius: RADIUS.md,
    paddingVertical: 12, borderWidth: 1, borderColor: COLORS.cashOutBorder,
  },
  dangerBtnText: { color: COLORS.cashOutLight, fontWeight: '700', fontSize: 13 },

  // How to use
  howToItem: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  howToIconBox: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: COLORS.primaryBg, alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
  howToLabel: { color: COLORS.text, fontSize: 13, fontWeight: '700' },
  howToDesc: { color: COLORS.textMuted, fontSize: 11, marginTop: 2, lineHeight: 16 },

  // Tech
  techRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  techKey: { flex: 1, color: COLORS.textSecondary, fontSize: 13 },
  techVal: { color: COLORS.text, fontSize: 13, fontWeight: '600' },
});
