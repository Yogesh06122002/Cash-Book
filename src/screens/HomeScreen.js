import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, Alert, ActivityIndicator, TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  getAllTransactions, filterByPeriod, filterByDateRange,
  calcSummary, formatCurrency, formatDate, deleteTransaction, todayString,
} from '../utils/storage';
import { exportPDF, exportCSV } from '../utils/export';
import { COLORS, RADIUS, SHADOW, SPACING } from '../utils/theme';

const PERIODS = [
  { key: 'daily',  label: 'Today'  },
  { key: 'weekly', label: 'Week'   },
  { key: 'monthly',label: 'Month'  },
  { key: 'yearly', label: 'Year'   },
  { key: 'all',    label: 'All'    },
  { key: 'custom', label: 'Range'  },
];

export default function HomeScreen() {
  const [transactions, setTransactions] = useState([]);
  const [period, setPeriod] = useState('daily');
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState(todayString());

  const load = useCallback(async () => {
    const all = await getAllTransactions();
    setTransactions(all);
  }, []);

  useEffect(() => { load(); }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const getFiltered = () =>
    period === 'custom'
      ? filterByDateRange(transactions, fromDate, toDate)
      : filterByPeriod(transactions, period);

  const filtered = getFiltered();
  const summary = calcSummary(filtered);

  const handleDelete = (tx) => {
    Alert.alert(
      'Delete Entry',
      `Remove ₹${tx.amount} ${tx.type === 'in' ? 'Cash In' : 'Cash Out'}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive',
          onPress: async () => { await deleteTransaction(tx.id); await load(); },
        },
      ]
    );
  };

  const handleExportPDF = async () => {
    setExporting(true);
    const r = await exportPDF(filtered, period, summary);
    setExporting(false);
    if (!r.success) Alert.alert('Export Failed', r.error || 'Could not export PDF');
  };

  const handleExportCSV = async () => {
    setExporting(true);
    const r = await exportCSV(filtered, period, summary);
    setExporting(false);
    if (!r.success) Alert.alert('Export Failed', r.error || 'Could not export CSV');
  };

  const periodLabel = PERIODS.find(p => p.key === period)?.label || '';
  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
      >
        {/* ── Date strip ── */}
        <View style={styles.dateStrip}>
          <Ionicons name="calendar-outline" size={13} color={COLORS.textMuted} />
          <Text style={styles.dateStripText}>{today}</Text>
        </View>

        {/* ── Hero Balance ── */}
        <View style={styles.heroCard}>
          <Text style={styles.heroLabel}>NET BALANCE</Text>
          <Text style={[styles.heroBalance, { color: summary.balance >= 0 ? COLORS.cashIn : COLORS.cashOut }]}>
            {summary.balance >= 0 ? '' : '−'} {formatCurrency(Math.abs(summary.balance))}
          </Text>
          <Text style={styles.heroSub}>{periodLabel} · {filtered.length} transactions</Text>

          <View style={styles.heroRow}>
            <View style={styles.heroStat}>
              <View style={[styles.heroDot, { backgroundColor: COLORS.cashInBg }]}>
                <Ionicons name="arrow-up" size={14} color={COLORS.cashIn} />
              </View>
              <View>
                <Text style={styles.heroStatLabel}>Cash In</Text>
                <Text style={[styles.heroStatVal, { color: COLORS.cashIn }]}>{formatCurrency(summary.cashIn)}</Text>
              </View>
            </View>
            <View style={styles.heroStatDivider} />
            <View style={styles.heroStat}>
              <View style={[styles.heroDot, { backgroundColor: COLORS.cashOutBg }]}>
                <Ionicons name="arrow-down" size={14} color={COLORS.cashOut} />
              </View>
              <View>
                <Text style={styles.heroStatLabel}>Cash Out</Text>
                <Text style={[styles.heroStatVal, { color: COLORS.cashOut }]}>{formatCurrency(summary.cashOut)}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* ── Period Filter ── */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false}
          style={styles.chipRow} contentContainerStyle={{ paddingHorizontal: SPACING.lg }}>
          {PERIODS.map(p => (
            <TouchableOpacity
              key={p.key}
              style={[styles.chip, period === p.key && styles.chipActive]}
              onPress={() => setPeriod(p.key)}
            >
              {p.key === 'custom' && (
                <Ionicons name="calendar-outline" size={13}
                  color={period === p.key ? COLORS.white : COLORS.textSecondary}
                  style={{ marginRight: 4 }} />
              )}
              <Text style={[styles.chipText, period === p.key && styles.chipTextActive]}>{p.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* ── Date Range ── */}
        {period === 'custom' && (
          <View style={styles.dateRangeBox}>
            <View style={styles.dateInputWrap}>
              <Text style={styles.dateInputLabel}>From</Text>
              <View style={styles.dateInputRow}>
                <Ionicons name="calendar-outline" size={14} color={COLORS.textMuted} />
                <TextInput
                  style={styles.dateInput}
                  placeholder="DD/MM/YYYY"
                  placeholderTextColor={COLORS.textMuted}
                  value={fromDate}
                  onChangeText={setFromDate}
                  keyboardType="numeric"
                  maxLength={10}
                />
              </View>
            </View>
            <Ionicons name="arrow-forward" size={16} color={COLORS.textMuted} style={{ marginTop: 18 }} />
            <View style={styles.dateInputWrap}>
              <Text style={styles.dateInputLabel}>To</Text>
              <View style={styles.dateInputRow}>
                <Ionicons name="calendar-outline" size={14} color={COLORS.textMuted} />
                <TextInput
                  style={styles.dateInput}
                  placeholder="DD/MM/YYYY"
                  placeholderTextColor={COLORS.textMuted}
                  value={toDate}
                  onChangeText={setToDate}
                  keyboardType="numeric"
                  maxLength={10}
                />
              </View>
            </View>
          </View>
        )}

        {/* ── Export Buttons ── */}
        <View style={styles.exportRow}>
          <TouchableOpacity style={styles.exportBtn} onPress={handleExportCSV} disabled={exporting}>
            <Ionicons name="grid-outline" size={16} color={COLORS.white} />
            <Text style={styles.exportText}>Excel</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.exportBtn, { backgroundColor: COLORS.cashOut }]} onPress={handleExportPDF} disabled={exporting}>
            <Ionicons name="document-text-outline" size={16} color={COLORS.white} />
            <Text style={styles.exportText}>PDF</Text>
          </TouchableOpacity>
          {exporting && <ActivityIndicator color={COLORS.primary} size="small" />}
        </View>

        {/* ── List Header ── */}
        <View style={styles.listHeader}>
          <Text style={styles.listTitle}>Transactions</Text>
          <View style={styles.listCountBadge}>
            <Text style={styles.listCount}>{filtered.length}</Text>
          </View>
        </View>

        {filtered.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyIconBox}>
              <Ionicons name="receipt-outline" size={48} color={COLORS.textMuted} />
            </View>
            <Text style={styles.emptyTitle}>No Transactions</Text>
            <Text style={styles.emptySub}>Tap + to add your first entry</Text>
          </View>
        ) : (
          filtered.map(tx => <TxCard key={tx.id} tx={tx} onDelete={handleDelete} />)
        )}

        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

function TxCard({ tx, onDelete }) {
  const isIn = tx.type === 'in';
  return (
    <TouchableOpacity
      style={[styles.txCard, { borderLeftColor: isIn ? COLORS.cashIn : COLORS.cashOut }]}
      onLongPress={() => onDelete(tx)}
      activeOpacity={0.8}
    >
      <View style={[styles.txAvatar, { backgroundColor: isIn ? COLORS.cashInBg : COLORS.cashOutBg }]}>
        <Ionicons
          name={isIn ? 'arrow-up-circle' : 'arrow-down-circle'}
          size={26}
          color={isIn ? COLORS.cashIn : COLORS.cashOut}
        />
      </View>
      <View style={styles.txBody}>
        <Text style={styles.txRemarks} numberOfLines={1}>
          {tx.remarks || (isIn ? 'Cash In' : 'Cash Out')}
        </Text>
        <View style={styles.txDateRow}>
          <Ionicons name="time-outline" size={11} color={COLORS.textMuted} />
          <Text style={styles.txDate}>{formatDate(tx.date)}</Text>
        </View>
        <View style={[styles.txTag, { backgroundColor: isIn ? COLORS.cashInBg : COLORS.cashOutBg }]}>
          <Text style={[styles.txTagText, { color: isIn ? COLORS.cashIn : COLORS.cashOut }]}>
            {isIn ? 'Cash In' : 'Cash Out'}
          </Text>
        </View>
      </View>
      <View style={styles.txRight}>
        <Text style={[styles.txAmount, { color: isIn ? COLORS.cashIn : COLORS.cashOut }]}>
          {isIn ? '+' : '−'}{formatCurrency(tx.amount)}
        </Text>
        <TouchableOpacity style={styles.delBtn} onPress={() => onDelete(tx)}>
          <Ionicons name="trash-outline" size={17} color={COLORS.cashOut} />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },

  dateStrip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: SPACING.lg, paddingTop: 10, paddingBottom: 4,
  },
  dateStripText: { color: COLORS.textMuted, fontSize: 12 },

  // Hero
  heroCard: {
    marginHorizontal: SPACING.lg, marginBottom: SPACING.md,
    backgroundColor: COLORS.surface, borderRadius: RADIUS.xl,
    padding: SPACING.xl, borderWidth: 1, borderColor: COLORS.border,
    ...SHADOW.glow,
  },
  heroLabel: {
    color: COLORS.textMuted, fontSize: 10, fontWeight: '700',
    letterSpacing: 2, textAlign: 'center',
  },
  heroBalance: { fontSize: 34, fontWeight: '900', textAlign: 'center', marginVertical: 8, letterSpacing: -0.5 },
  heroSub: { color: COLORS.textMuted, fontSize: 12, textAlign: 'center', marginBottom: 16 },
  heroRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.background, borderRadius: RADIUS.md, padding: 12,
  },
  heroStat: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  heroDot: {
    width: 32, height: 32, borderRadius: 16,
    alignItems: 'center', justifyContent: 'center',
  },
  heroStatLabel: { color: COLORS.textMuted, fontSize: 11 },
  heroStatVal: { fontSize: 14, fontWeight: '800', marginTop: 1 },
  heroStatDivider: { width: 1, height: 30, backgroundColor: COLORS.border, marginHorizontal: 8 },

  // Period chips
  chipRow: { marginBottom: SPACING.sm, maxHeight: 46 },
  chip: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: RADIUS.round,
    backgroundColor: COLORS.surface, marginRight: 8,
    borderWidth: 1, borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: COLORS.white, fontWeight: '700' },

  // Date range
  dateRangeBox: {
    flexDirection: 'row', alignItems: 'flex-end',
    marginHorizontal: SPACING.lg, marginBottom: SPACING.md, gap: 8,
  },
  dateInputWrap: { flex: 1 },
  dateInputLabel: { color: COLORS.textMuted, fontSize: 10, marginBottom: 5, fontWeight: '600' },
  dateInputRow: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: COLORS.surface, borderRadius: RADIUS.sm,
    borderWidth: 1, borderColor: COLORS.border,
    paddingHorizontal: 10, paddingVertical: 9,
  },
  dateInput: { flex: 1, color: COLORS.text, fontSize: 13, padding: 0 },

  // Export
  exportRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SPACING.lg, marginBottom: SPACING.md, gap: 8,
  },
  exportBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md, paddingVertical: 11,
  },
  exportText: { color: COLORS.white, fontWeight: '700', fontSize: 13 },

  // List header
  listHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: SPACING.lg, marginBottom: SPACING.sm,
  },
  listTitle: { color: COLORS.text, fontSize: 16, fontWeight: '800' },
  listCountBadge: {
    backgroundColor: COLORS.primary + '33',
    paddingHorizontal: 10, paddingVertical: 3,
    borderRadius: RADIUS.round,
  },
  listCount: { color: COLORS.primaryLight, fontSize: 12, fontWeight: '700' },

  // TxCard
  txCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.surface, marginHorizontal: SPACING.lg,
    marginBottom: SPACING.sm, borderRadius: RADIUS.md,
    padding: SPACING.md, borderLeftWidth: 3,
    borderWidth: 1, borderColor: COLORS.border,
  },
  txAvatar: {
    width: 44, height: 44, borderRadius: 22,
    alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
  txBody: { flex: 1 },
  txRemarks: { color: COLORS.text, fontSize: 14, fontWeight: '600' },
  txDateRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  txDate: { color: COLORS.textMuted, fontSize: 11 },
  txTag: {
    alignSelf: 'flex-start', marginTop: 5,
    paddingHorizontal: 8, paddingVertical: 2, borderRadius: RADIUS.round,
  },
  txTagText: { fontSize: 10, fontWeight: '700' },
  txRight: { alignItems: 'flex-end' },
  txAmount: { fontSize: 14, fontWeight: '800' },
  delBtn: {
    marginTop: 8, padding: 6,
    backgroundColor: COLORS.cashOutBg, borderRadius: RADIUS.round,
  },

  // Empty
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyIconBox: {
    width: 88, height: 88, borderRadius: 44,
    backgroundColor: COLORS.surface,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 16, borderWidth: 1, borderColor: COLORS.border,
  },
  emptyTitle: { color: COLORS.text, fontSize: 18, fontWeight: '700', marginBottom: 6 },
  emptySub: { color: COLORS.textMuted, fontSize: 14 },
});
