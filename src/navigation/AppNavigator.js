import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, SafeAreaView,
  StatusBar, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import HomeScreen from '../screens/HomeScreen';
import AddTransactionScreen from '../screens/AddTransactionScreen';
import ReportScreen from '../screens/ReportScreen';
import PendingScreen from '../screens/PendingScreen';
import SettingsScreen from '../screens/SettingsScreen';
import Sidebar from '../components/Sidebar';
import { getAllTransactions, getAllPending, calcSummary } from '../utils/storage';
import { COLORS, RADIUS, SHADOW, SPACING } from '../utils/theme';

const TABS = [
  { key: 'home',     label: 'Home',    icon: 'home',         iconOff: 'home-outline' },
  { key: 'pending',  label: 'Pending', icon: 'hourglass',    iconOff: 'hourglass-outline' },
  { key: 'add',      label: '',        icon: 'add',          isFab: true },
  { key: 'reports',  label: 'Reports', icon: 'bar-chart',    iconOff: 'bar-chart-outline' },
  { key: 'settings', label: 'More',    icon: 'settings',     iconOff: 'settings-outline' },
];

const TITLES = {
  home:     'Dashboard',
  add:      'Add Entry',
  pending:  'Pending Income',
  reports:  'Reports',
  settings: 'Settings',
};

export default function AppNavigator() {
  const [activeTab, setActiveTab] = useState('home');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarStats, setSidebarStats] = useState(null);

  const loadStats = useCallback(async () => {
    const all = await getAllTransactions();
    const pending = await getAllPending();
    const s = calcSummary(all);
    const pendingTotal = pending
      .filter(p => p.status === 'pending')
      .reduce((sum, p) => sum + parseFloat(p.amount || 0), 0);
    setSidebarStats({ ...s, pendingTotal });
  }, []);

  useEffect(() => { loadStats(); }, [activeTab, loadStats]);

  const renderScreen = () => {
    switch (activeTab) {
      case 'home':     return <HomeScreen />;
      case 'add':      return <AddTransactionScreen onSaved={() => setActiveTab('home')} />;
      case 'pending':  return <PendingScreen />;
      case 'reports':  return <ReportScreen />;
      case 'settings': return <SettingsScreen />;
      default:         return <HomeScreen />;
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />

      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.hamburger} onPress={() => setSidebarOpen(true)}>
          <Ionicons name="menu" size={26} color={COLORS.textSecondary} />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>{TITLES[activeTab]}</Text>
          {activeTab === 'home' && (
            <Text style={styles.headerSub}>
              {new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
            </Text>
          )}
        </View>

        {activeTab !== 'add' ? (
          <TouchableOpacity style={styles.headerAddBtn} onPress={() => setActiveTab('add')}>
            <Ionicons name="add" size={18} color={COLORS.white} />
            <Text style={styles.headerAddText}>Add</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ width: 70 }} />
        )}
      </View>

      {/* ── Screen Content ── */}
      <View style={styles.content}>{renderScreen()}</View>

      {/* ── Bottom Tab Bar ── */}
      <View style={styles.tabBar}>
        {TABS.map((tab) => {
          const isActive = activeTab === tab.key;

          if (tab.isFab) {
            return (
              <TouchableOpacity key="add" style={styles.fabWrap} onPress={() => setActiveTab('add')}>
                <View style={[styles.fab, activeTab === 'add' && styles.fabActive]}>
                  <Ionicons name="add" size={32} color={COLORS.white} />
                </View>
              </TouchableOpacity>
            );
          }

          return (
            <TouchableOpacity
              key={tab.key}
              style={styles.tabItem}
              onPress={() => setActiveTab(tab.key)}
            >
              <Ionicons
                name={isActive ? tab.icon : tab.iconOff}
                size={22}
                color={isActive ? COLORS.primary : COLORS.textMuted}
              />
              <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
                {tab.label}
              </Text>
              {isActive && <View style={styles.tabDot} />}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* ── Sidebar ── */}
      <Sidebar
        visible={sidebarOpen}
        activeTab={activeTab}
        onNavigate={(key) => setActiveTab(key)}
        onClose={() => setSidebarOpen(false)}
        stats={sidebarStats}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },

  header: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.lg,
    paddingTop: Platform.OS === 'android' ? 10 : 4,
    paddingBottom: 10,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  hamburger: { padding: 6, marginRight: SPACING.md },
  headerCenter: { flex: 1 },
  headerTitle: { color: COLORS.text, fontSize: 17, fontWeight: '800' },
  headerSub: { color: COLORS.textMuted, fontSize: 11, marginTop: 1 },
  headerAddBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: COLORS.primary, paddingHorizontal: 12,
    paddingVertical: 7, borderRadius: RADIUS.round,
  },
  headerAddText: { color: COLORS.white, fontWeight: '700', fontSize: 13 },

  content: { flex: 1 },

  tabBar: {
    flexDirection: 'row', backgroundColor: COLORS.surface,
    paddingTop: 6,
    paddingBottom: Platform.OS === 'ios' ? 22 : 8,
    borderTopWidth: 1, borderTopColor: COLORS.border,
    alignItems: 'flex-end',
    ...SHADOW.medium,
  },
  tabItem: { flex: 1, alignItems: 'center', paddingTop: 4, position: 'relative' },
  tabLabel: { color: COLORS.textMuted, fontSize: 10, fontWeight: '600', marginTop: 3 },
  tabLabelActive: { color: COLORS.primary, fontWeight: '800' },
  tabDot: {
    position: 'absolute', bottom: -8, width: 20, height: 3,
    borderRadius: 2, backgroundColor: COLORS.primary,
  },

  // FAB
  fabWrap: { flex: 1, alignItems: 'center', marginTop: -20 },
  fab: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: COLORS.primary,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 3, borderColor: COLORS.background,
    ...SHADOW.glow,
  },
  fabActive: { backgroundColor: COLORS.primaryDark },
});
