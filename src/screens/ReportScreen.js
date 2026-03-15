import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, ActivityIndicator, TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  getAllTransactions, filterByPeriod, filterByDateRange,
  calcSummary, formatCurrency, formatDateShort, todayString,
} from '../utils/storage';
import { exportPDF, exportCSV } from '../utils/export';
import { COLORS, RADIUS, SHADOW, SPACING } from '../utils/theme';

const PERIODS = [
  { key: 'daily',   label: 'Today'  },
  { key: 'weekly',  label: 'Week'   },
  { key: 'monthly', label: 'Month'  },
  { key: 'yearly',  label: 'Year'   },
  { key: 'all',     label: 'All'    },
  { key: 'custom',  label: 'Range'  },
];

export default function ReportScreen() {
  const [transactions, setTransactions] = useState([]);
  const [period, setPeriod] = useState('monthly');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState(todayString());
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    const all = await getAllTransactions();
    setTransactions(all);
  }, []);

  useEffect(() => { load(); }, [load]);

  const getFiltered = () =>
    period === 'custom'
      ? filterByDateRange(transactions, fromDate, toDate)
      : filterByPeriod(transactions, period);

  const filtered = getFiltered();
  const summary = calcSummary(filtered);

  const buildChart = () => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const label = d.toLocaleDateString('en-IN', { weekday: 'short' });
      const start = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      const end   = new Date(start.getTime() + 86400000);
      const dayTxs = transactions.filter(t => { const td = new Date(t.date); return td >= start && td < end; });
      const s = calcSummary(dayTxs);
      days.push({ label, cashIn: s.cashIn, cashOut: s.cashOut });
    }
    return days;
  };

  const chartData = buildChart();
  const maxVal = Math.max(...chartData.map(d => Math.max(d.cashIn, d.cashOut)), 1);

  const groupByDate = () => {
    const groups = {};
    filtered.forEach(tx => {
      const key = formatDateShort(tx.date);
      if (!groups[key]) groups[key] = [];
      groups[key].push(tx);
    });
    return Object.entries(groups);
  };

  const handleExportPDF = async () => {
    setExporting(true);
    const r = await exportPDF(filtered, period, summary);
    setExporting(false);
    if (!r.success) Alert.alert('Error', r.error || 'Export failed');
  };

  const handleExportCSV = async () => {
    setExporting(true);
    const r = await exportCSV(filtered, period, summary);
    setExporting(false);
    if (!r.success) Alert.alert('Error', r.error || 'Export failed');
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>

      {/* ── Period Chips ── */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}
        style={styles.chipRow} contentContainerStyle={{ paddingHorizontal: SPACING.lg }}>
        {PERIODS.map(p => (
          <TouchableOpacity
            key={p.key}
            style={[styles.chip, period === p.key && styles.chipActive]}
            onPress={() => setPeriod(p.key)}
          >
            {p.key === 'custom' && (
              <Ionicons name="calendar-outline" size={12}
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
                style={styles.dateInput} placeholder="DD/MM/YYYY"
                placeholderTextColor={COLORS.textMuted} value={fromDate}
                onChangeText={setFromDate} keyboardType="numeric" maxLength={10}
              />
            </View>
          </View>
          <Ionicons name="arrow-forward" size={16} color={COLORS.textMuted} style={{ marginTop: 18 }} />
          <View style={styles.dateInputWrap}>
            <Text style={styles.dateInputLabel}>To</Text>
            <View style={styles.dateInputRow}>
              <Ionicons name="calendar-outline" size={14} color={COLORS.textMuted} />
              <TextInput
                style={styles.dateInput} placeholder="DD/MM/YYYY"
                placeholderTextColor={COLORS.textMuted} value={toDate}
                onChangeText={setToDate} keyboardType="numeric" maxLength={10}
              />
            </View>
          </View>
        </View>
      )}

      {/* ── Summary Pills ── */}
      <View style={styles.summaryRow}>
        <SummaryPill icon="arrow-up-circle" label="Cash In" value={summary.cashIn} color={COLORS.cashIn} bg={COLORS.cashInBg} />
        <SummaryPill icon="arrow-down-circle" label="Cash Out" value={summary.cashOut} color={COLORS.cashOut} bg={COLORS.cashOutBg} />
        <SummaryPill
          icon="swap-vertical"
          label="Balance"
          value={summary.balance}
          color={summary.balance >= 0 ? COLORS.cashIn : COLORS.cashOut}
          bg={summary.balance >= 0 ? COLORS.cashInBg : COLORS.cashOutBg}
        />
      </View>

      {/* ── Bar Chart ── */}
      <View style={styles.chartCard}>
        <View style={styles.chartHeader}>
          <Ionicons name="stats-chart" size={18} color={COLORS.primary} />
          <Text style={styles.chartTitle}>Last 7 Days Activity</Text>
        </View>
        <View style={styles.barsRow}>
          {chartData.map((d, i) => {
            const isToday = i === 6;
            return (
              <View key={i} style={styles.barCol}>
                <View style={styles.barsStack}>
                  <View style={[styles.bar, { height: Math.max((d.cashIn / maxVal) * 90, 2), backgroundColor: COLORS.cashIn, opacity: isToday ? 1 : 0.6 }]} />
                  <View style={[styles.bar, { height: Math.max((d.cashOut / maxVal) * 90, 2), backgroundColor: COLORS.cashOut, opacity: isToday ? 1 : 0.6 }]} />
                </View>
                <Text style={[styles.barLabel, isToday && { color: COLORS.primaryLight, fontWeight: '800' }]}>{d.label}</Text>
              </View>
            );
          })}
        </View>
        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <Ionicons name="arrow-up-circle" size={14} color={COLORS.cashIn} />
            <Text style={styles.legendText}>Cash In</Text>
          </View>
          <View style={styles.legendItem}>
            <Ionicons name="arrow-down-circle" size={14} color={COLORS.cashOut} />
            <Text style={styles.legendText}>Cash Out</Text>
          </View>
        </View>
      </View>

      {/* ── Export Buttons ── */}
      <View style={styles.exportRow}>
        <TouchableOpacity style={styles.exportBtn} onPress={handleExportCSV} disabled={exporting}>
          <Ionicons name="grid-outline" size={17} color={COLORS.white} />
          <Text style={styles.exportText}>Excel / CSV</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.exportBtn, { backgroundColor: COLORS.cashOut }]} onPress={handleExportPDF} disabled={exporting}>
          <Ionicons name="document-text-outline" size={17} color={COLORS.white} />
          <Text style={styles.exportText}>PDF Report</Text>
        </TouchableOpacity>
        {exporting && <ActivityIndicator color={COLORS.primary} size="small" />}
      </View>

      {/* ── Transaction History ── */}
      <View style={styles.historyHeader}>
        <Ionicons name="time-outline" size={16} color={COLORS.textSecondary} />
        <Text style={styles.historyTitle}>Transaction History</Text>
      </View>

      {groupByDate().length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="bar-chart-outline" size={48} color={COLORS.textMuted} />
          <Text style={styles.emptyText}>No data for this period</Text>
        </View>
      ) : (
        groupByDate().map(([date, txs]) => {
          const s = calcSummary(txs);
          return (
            <View key={date} style={styles.dateGroup}>
              <View style={styles.dateGroupHeader}>
                <Ionicons name="calendar-outline" size={13} color={COLORS.textMuted} />
                <Text style={styles.dateGroupTitle}>{date}</Text>
                <View style={{ flex: 1 }} />
                <Text style={{ color: COLORS.cashIn, fontSize: 11, fontWeight: '700' }}>+{formatCurrency(s.cashIn)}</Text>
                <Text style={{ color: COLORS.textMuted, marginHorizontal: 4, fontSize: 11 }}>·</Text>
                <Text style={{ color: COLORS.cashOut, fontSize: 11, fontWeight: '700' }}>−{formatCurrency(s.cashOut)}</Text>
              </View>
              {txs.map(tx => {
                const isIn = tx.type === 'in';
                return (
                  <View key={tx.id} style={styles.txRow}>
                    <Ionicons
                      name={isIn ? 'arrow-up-circle-outline' : 'arrow-down-circle-outline'}
                      size={18}
                      color={isIn ? COLORS.cashIn : COLORS.cashOut}
                    />
                    <Text style={styles.txRowRemarks} numberOfLines={1}>
                      {tx.remarks || (isIn ? 'Cash In' : 'Cash Out')}
                    </Text>
                    <Text style={[styles.txRowAmount, { color: isIn ? COLORS.cashIn : COLORS.cashOut }]}>
                      {isIn ? '+' : '−'}{formatCurrency(tx.amount)}
                    </Text>
                  </View>
                );
              })}
            </View>
          );
        })
      )}

      <View style={{ height: 80 }} />
    </ScrollView>
  );
}

function SummaryPill({ icon, label, value, color, bg }) {
  return (
    <View style={[styles.pill, { backgroundColor: bg, borderColor: color + '50' }]}>
      <Ionicons name={icon} size={18} color={color} />
      <Text style={styles.pillLabel}>{label}</Text>
      <Text style={[styles.pillValue, { color }]} numberOfLines={1} adjustsFontSizeToFit>
        {formatCurrency(Math.abs(value))}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },

  chipRow: { marginTop: 12, maxHeight: 48 },
  chip: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: RADIUS.round,
    backgroundColor: COLORS.surface, marginRight: 8,
    borderWidth: 1, borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: COLORS.white, fontWeight: '700' },

  dateRangeBox: {
    flexDirection: 'row', alignItems: 'flex-end',
    marginHorizontal: SPACING.lg, marginTop: SPACING.md, gap: 8,
  },
  dateInputWrap: { flex: 1 },
  dateInputLabel: { color: COLORS.textMuted, fontSize: 10, marginBottom: 5, fontWeight: '600' },
  dateInputRow: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: COLORS.surface, borderRadius: RADIUS.sm,
    borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 10, paddingVertical: 9,
  },
  dateInput: { flex: 1, color: COLORS.text, fontSize: 13, padding: 0 },

  summaryRow: { flexDirection: 'row', gap: 8, padding: SPACING.lg },
  pill: {
    flex: 1, borderRadius: RADIUS.md, padding: 10,
    alignItems: 'center', borderWidth: 1, gap: 4,
  },
  pillLabel: { color: COLORS.textMuted, fontSize: 10, fontWeight: '600', textTransform: 'uppercase' },
  pillValue: { fontSize: 12, fontWeight: '800' },

  // Chart
  chartCard: {
    marginHorizontal: SPACING.lg, marginBottom: SPACING.md,
    backgroundColor: COLORS.surface, borderRadius: RADIUS.lg,
    padding: SPACING.lg, borderWidth: 1, borderColor: COLORS.border,
  },
  chartHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  chartTitle: { color: COLORS.text, fontSize: 14, fontWeight: '700' },
  barsRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 110 },
  barCol: { flex: 1, alignItems: 'center' },
  barsStack: { flexDirection: 'row', gap: 2, alignItems: 'flex-end', height: 90 },
  bar: { width: 9, borderRadius: 5 },
  barLabel: { color: COLORS.textMuted, fontSize: 9, marginTop: 6, fontWeight: '600' },
  legendRow: { flexDirection: 'row', gap: 16, marginTop: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendText: { color: COLORS.textSecondary, fontSize: 11 },

  exportRow: {
    flexDirection: 'row', gap: 8, alignItems: 'center',
    marginHorizontal: SPACING.lg, marginBottom: SPACING.md,
  },
  exportBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, backgroundColor: COLORS.primary, borderRadius: RADIUS.md, paddingVertical: 11,
  },
  exportText: { color: COLORS.white, fontWeight: '700', fontSize: 13 },

  historyHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: SPACING.lg, marginBottom: SPACING.sm,
  },
  historyTitle: { color: COLORS.text, fontSize: 15, fontWeight: '800' },

  dateGroup: {
    marginHorizontal: SPACING.lg, marginBottom: SPACING.sm,
    backgroundColor: COLORS.surface, borderRadius: RADIUS.md,
    borderWidth: 1, borderColor: COLORS.border, overflow: 'hidden',
  },
  dateGroupHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: COLORS.surface2, paddingHorizontal: 12, paddingVertical: 9,
  },
  dateGroupTitle: { color: COLORS.text, fontWeight: '700', fontSize: 13 },
  txRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: 12, paddingVertical: 9,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  txRowRemarks: { flex: 1, color: COLORS.textSecondary, fontSize: 13 },
  txRowAmount: { fontSize: 13, fontWeight: '700' },

  empty: { alignItems: 'center', paddingVertical: 40, gap: 10 },
  emptyText: { color: COLORS.textMuted, fontSize: 15 },
});
