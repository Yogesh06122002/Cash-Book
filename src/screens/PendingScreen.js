import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput,
  Alert, Modal, KeyboardAvoidingView, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  savePending, getAllPending, deletePending, updatePending,
  saveTransaction, generateId, formatCurrency, formatDateShort,
  isOverdue, todayString,
} from '../utils/storage';
import { COLORS, RADIUS, SHADOW, SPACING } from '../utils/theme';

const QUICK_REMARKS = ['Salary Pending', 'Payment Due', 'Loan Given', 'Sales Pending', 'Commission Due', 'Rent Pending', 'Freelance Work', 'Refund Expected'];

export default function PendingScreen() {
  const [entries, setEntries] = useState([]);
  const [filter, setFilter] = useState('all');
  const [modalVisible, setModalVisible] = useState(false);
  const [fromPerson, setFromPerson] = useState('');
  const [amount, setAmount] = useState('');
  const [remarks, setRemarks] = useState('');
  const [dueDate, setDueDate] = useState(todayString());
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const all = await getAllPending();
    setEntries(all);
  }, []);

  useEffect(() => { load(); }, [load]);

  const getFiltered = () => {
    switch (filter) {
      case 'overdue':  return entries.filter(e => isOverdue(e.dueDate) && e.status === 'pending');
      case 'upcoming': return entries.filter(e => !isOverdue(e.dueDate) && e.status === 'pending');
      case 'received': return entries.filter(e => e.status === 'received');
      default:         return entries.filter(e => e.status !== 'received');
    }
  };

  const filtered = getFiltered();
  const totalPending = entries.filter(e => e.status === 'pending').reduce((s, e) => s + parseFloat(e.amount || 0), 0);
  const overdueCount = entries.filter(e => isOverdue(e.dueDate) && e.status === 'pending').length;

  const resetForm = () => { setFromPerson(''); setAmount(''); setRemarks(''); setDueDate(todayString()); };

  const handleAdd = async () => {
    if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      Alert.alert('Invalid Amount', 'Enter a valid positive amount.'); return;
    }
    setSaving(true);
    await savePending({
      id: generateId(), fromPerson: fromPerson.trim(),
      amount: parseFloat(amount), remarks: remarks.trim(),
      dueDate, addedDate: new Date().toISOString(), status: 'pending',
    });
    setSaving(false);
    resetForm(); setModalVisible(false); await load();
  };

  const handleMarkReceived = (entry) => {
    Alert.alert('✅ Mark as Received?',
      `Convert ₹${entry.amount.toLocaleString('en-IN')}${entry.fromPerson ? ` from ${entry.fromPerson}` : ''} to Cash In?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Mark Received',
          onPress: async () => {
            await saveTransaction({
              id: generateId(), type: 'in', amount: entry.amount,
              remarks: `[Pending Received] ${entry.fromPerson ? entry.fromPerson + ' — ' : ''}${entry.remarks || ''}`.trim(),
              date: new Date().toISOString(),
            });
            await updatePending({ ...entry, status: 'received', receivedDate: new Date().toISOString() });
            await load();
            Alert.alert('✅ Received!', 'Added to Cash In and marked received.');
          },
        },
      ]
    );
  };

  const handleDelete = (entry) => {
    Alert.alert('Delete Entry', `Remove pending entry of ₹${entry.amount}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await deletePending(entry.id); await load(); } },
    ]);
  };

  const FILTER_BTNS = [
    { key: 'all',      label: 'Active',   icon: 'hourglass-outline' },
    { key: 'overdue',  label: `Overdue${overdueCount > 0 ? ` (${overdueCount})` : ''}`, icon: 'warning-outline' },
    { key: 'upcoming', label: 'Upcoming', icon: 'calendar-outline' },
    { key: 'received', label: 'Received', icon: 'checkmark-circle-outline' },
  ];

  return (
    <View style={styles.container}>

      {/* ── Hero ── */}
      <View style={styles.heroCard}>
        <View style={styles.heroLeft}>
          <View style={styles.heroIconRow}>
            <Ionicons name="hourglass" size={18} color={COLORS.pending} />
            <Text style={styles.heroLabel}>TOTAL PENDING</Text>
          </View>
          <Text style={styles.heroAmount}>{formatCurrency(totalPending)}</Text>
          <Text style={styles.heroSub}>
            {entries.filter(e => e.status === 'pending').length} pending · {overdueCount} overdue
          </Text>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => setModalVisible(true)}>
          <Ionicons name="add" size={20} color={COLORS.black} />
          <Text style={styles.addBtnText}>Add</Text>
        </TouchableOpacity>
      </View>

      {/* ── Filter Chips ── */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}
        style={styles.filterRow} contentContainerStyle={{ paddingHorizontal: SPACING.lg }}>
        {FILTER_BTNS.map(f => (
          <TouchableOpacity
            key={f.key}
            style={[styles.filterChip, filter === f.key && styles.filterChipActive]}
            onPress={() => setFilter(f.key)}
          >
            <Ionicons name={f.icon} size={13}
              color={filter === f.key ? COLORS.black : COLORS.textSecondary}
              style={{ marginRight: 4 }} />
            <Text style={[styles.filterText, filter === f.key && styles.filterTextActive]}>{f.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* ── List ── */}
      <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
        {filtered.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyIconBox}>
              <Ionicons name="hourglass-outline" size={48} color={COLORS.textMuted} />
            </View>
            <Text style={styles.emptyTitle}>No Pending Entries</Text>
            <Text style={styles.emptySub}>Tap "Add" to track a pending amount</Text>
            <TouchableOpacity style={styles.emptyAddBtn} onPress={() => setModalVisible(true)}>
              <Ionicons name="add-circle" size={18} color={COLORS.black} />
              <Text style={styles.emptyAddBtnText}>Add Pending Income</Text>
            </TouchableOpacity>
          </View>
        ) : (
          filtered.map(entry => (
            <PendingCard key={entry.id} entry={entry} onMarkReceived={handleMarkReceived} onDelete={handleDelete} />
          ))
        )}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* ── Add Modal ── */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalBox}>
              <View style={styles.modalHeader}>
                <Ionicons name="hourglass" size={22} color={COLORS.pending} />
                <Text style={styles.modalTitle}>Add Pending Income</Text>
                <TouchableOpacity onPress={() => { resetForm(); setModalVisible(false); }} style={styles.modalCloseBtn}>
                  <Ionicons name="close" size={20} color={COLORS.textSecondary} />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                <FormField icon="cash-outline" label="Amount (₹) *">
                  <TextInput style={styles.input} placeholder="0.00" placeholderTextColor={COLORS.textMuted}
                    keyboardType="decimal-pad" value={amount} onChangeText={setAmount} maxLength={12} />
                </FormField>

                <FormField icon="person-outline" label="From (Person / Company)">
                  <TextInput style={styles.input} placeholder="Who owes you?" placeholderTextColor={COLORS.textMuted}
                    value={fromPerson} onChangeText={setFromPerson} maxLength={60} />
                </FormField>

                <FormField icon="calendar-outline" label="Due Date (DD/MM/YYYY)">
                  <TextInput style={styles.input} placeholder="DD/MM/YYYY" placeholderTextColor={COLORS.textMuted}
                    keyboardType="numeric" value={dueDate} onChangeText={setDueDate} maxLength={10} />
                </FormField>

                <FormField icon="chatbubble-outline" label="Remarks">
                  <TextInput style={[styles.input, { minHeight: 50 }]} placeholder="Note (optional)"
                    placeholderTextColor={COLORS.textMuted} value={remarks} onChangeText={setRemarks}
                    maxLength={100} multiline />
                </FormField>

                <View style={styles.tagWrap}>
                  {QUICK_REMARKS.map(r => (
                    <TouchableOpacity
                      key={r}
                      style={[styles.tag, remarks === r && styles.tagActive]}
                      onPress={() => setRemarks(r)}
                    >
                      <Text style={[styles.tagText, remarks === r && styles.tagTextActive]}>{r}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <TouchableOpacity style={[styles.saveBtn, saving && { opacity: 0.6 }]} onPress={handleAdd} disabled={saving}>
                  <Ionicons name={saving ? 'hourglass-outline' : 'add-circle'} size={20} color={COLORS.black} />
                  <Text style={styles.saveBtnText}>{saving ? 'Saving…' : 'Add Pending Entry'}</Text>
                </TouchableOpacity>

                <View style={{ height: 20 }} />
              </ScrollView>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

function PendingCard({ entry, onMarkReceived, onDelete }) {
  const overdue   = isOverdue(entry.dueDate) && entry.status === 'pending';
  const received  = entry.status === 'received';
  const stripColor = received ? COLORS.cashIn : overdue ? COLORS.cashOut : COLORS.pending;

  return (
    <View style={[styles.card, overdue && styles.cardOverdue, received && styles.cardReceived]}>
      <View style={[styles.cardStrip, { backgroundColor: stripColor }]} />
      <View style={styles.cardContent}>
        <View style={styles.cardTop}>
          <View style={[styles.cardIconBox, { backgroundColor: stripColor + '20' }]}>
            <Ionicons
              name={received ? 'checkmark-circle' : overdue ? 'warning' : 'hourglass'}
              size={22}
              color={stripColor}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardPerson} numberOfLines={1}>{entry.fromPerson || 'Unknown'}</Text>
            {entry.remarks ? <Text style={styles.cardRemarks} numberOfLines={1}>{entry.remarks}</Text> : null}
          </View>
          <Text style={[styles.cardAmount, { color: stripColor }]}>{formatCurrency(entry.amount)}</Text>
        </View>

        <View style={styles.cardMeta}>
          <Ionicons name="calendar-outline" size={11} color={overdue ? COLORS.cashOut : COLORS.pending} />
          <Text style={[styles.cardDue, overdue && { color: COLORS.cashOut }]}>
            {overdue ? 'Overdue · ' : received ? 'Received · ' : 'Due · '}{entry.dueDate || 'No date'}
          </Text>
          <Text style={styles.cardAdded}>· Added {entry.addedDate ? formatDateShort(entry.addedDate) : ''}</Text>
        </View>

        {!received ? (
          <View style={styles.cardBtns}>
            <TouchableOpacity style={styles.receivedBtn} onPress={() => onMarkReceived(entry)}>
              <Ionicons name="checkmark-circle-outline" size={16} color={COLORS.cashIn} />
              <Text style={styles.receivedBtnText}>Mark Received</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.deleteBtn} onPress={() => onDelete(entry)}>
              <Ionicons name="trash-outline" size={16} color={COLORS.cashOut} />
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.cardBtns}>
            <View style={styles.receivedLabel}>
              <Ionicons name="checkmark-circle" size={14} color={COLORS.cashIn} />
              <Text style={styles.receivedLabelText}>Converted to Cash In</Text>
            </View>
            <TouchableOpacity style={styles.deleteBtn} onPress={() => onDelete(entry)}>
              <Ionicons name="trash-outline" size={16} color={COLORS.cashOut} />
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
}

function FormField({ icon, label, children }) {
  return (
    <View style={styles.formGroup}>
      <View style={styles.formLabelRow}>
        <Ionicons name={icon} size={13} color={COLORS.textMuted} />
        <Text style={styles.formLabel}>{label}</Text>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },

  heroCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    margin: SPACING.lg, backgroundColor: COLORS.pendingBg,
    borderRadius: RADIUS.xl, padding: SPACING.lg,
    borderWidth: 1, borderColor: COLORS.pendingBorder, ...SHADOW.cashOut,
  },
  heroLeft: { flex: 1 },
  heroIconRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  heroLabel: { color: COLORS.pending, fontSize: 10, fontWeight: '700', letterSpacing: 1.5, textTransform: 'uppercase' },
  heroAmount: { color: COLORS.pendingLight, fontSize: 30, fontWeight: '900', marginVertical: 4 },
  heroSub: { color: COLORS.textMuted, fontSize: 12 },
  addBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: COLORS.pending, paddingHorizontal: 16,
    paddingVertical: 10, borderRadius: RADIUS.round,
  },
  addBtnText: { color: COLORS.black, fontWeight: '800', fontSize: 13 },

  filterRow: { maxHeight: 48 },
  filterChip: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: RADIUS.round,
    backgroundColor: COLORS.surface, marginRight: 8,
    borderWidth: 1, borderColor: COLORS.border,
  },
  filterChipActive: { backgroundColor: COLORS.pending, borderColor: COLORS.pending },
  filterText: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '600' },
  filterTextActive: { color: COLORS.black, fontWeight: '700' },

  list: { flex: 1, marginTop: SPACING.md },

  card: {
    flexDirection: 'row', marginHorizontal: SPACING.lg, marginBottom: SPACING.sm,
    backgroundColor: COLORS.surface, borderRadius: RADIUS.md,
    borderWidth: 1, borderColor: COLORS.border, overflow: 'hidden',
  },
  cardOverdue: { borderColor: COLORS.cashOutBorder },
  cardReceived: { borderColor: COLORS.cashInBorder, opacity: 0.78 },
  cardStrip: { width: 4 },
  cardContent: { flex: 1, padding: SPACING.md },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  cardIconBox: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  cardPerson: { color: COLORS.text, fontSize: 14, fontWeight: '700' },
  cardRemarks: { color: COLORS.textMuted, fontSize: 11, marginTop: 2 },
  cardAmount: { fontSize: 16, fontWeight: '900' },

  cardMeta: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 10 },
  cardDue: { color: COLORS.pending, fontSize: 12, fontWeight: '600' },
  cardAdded: { color: COLORS.textMuted, fontSize: 11 },

  cardBtns: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  receivedBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, backgroundColor: COLORS.cashInBg, borderRadius: RADIUS.sm,
    paddingVertical: 8, borderWidth: 1, borderColor: COLORS.cashInBorder,
  },
  receivedBtnText: { color: COLORS.cashIn, fontSize: 13, fontWeight: '700' },
  receivedLabel: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 5 },
  receivedLabelText: { color: COLORS.cashIn, fontSize: 12, fontWeight: '600' },
  deleteBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: COLORS.cashOutBg,
    alignItems: 'center', justifyContent: 'center',
  },

  empty: { alignItems: 'center', paddingTop: 60, paddingHorizontal: 20 },
  emptyIconBox: {
    width: 88, height: 88, borderRadius: 44,
    backgroundColor: COLORS.surface,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 16, borderWidth: 1, borderColor: COLORS.border,
  },
  emptyTitle: { color: COLORS.text, fontSize: 18, fontWeight: '700', marginBottom: 6 },
  emptySub: { color: COLORS.textMuted, fontSize: 14, textAlign: 'center', marginBottom: 20 },
  emptyAddBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: COLORS.pending, paddingHorizontal: 20,
    paddingVertical: 12, borderRadius: RADIUS.round,
  },
  emptyAddBtnText: { color: COLORS.black, fontWeight: '800', fontSize: 14 },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'flex-end' },
  modalBox: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl, borderTopRightRadius: RADIUS.xl,
    padding: SPACING.xl, maxHeight: '90%',
    borderTopWidth: 1, borderColor: COLORS.border,
  },
  modalHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 20 },
  modalTitle: { flex: 1, color: COLORS.text, fontSize: 17, fontWeight: '800' },
  modalCloseBtn: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: COLORS.surface2, alignItems: 'center', justifyContent: 'center',
  },
  formGroup: { marginBottom: 4 },
  formLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6, marginTop: 12 },
  formLabel: { color: COLORS.textMuted, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  input: {
    backgroundColor: COLORS.surface2, borderRadius: RADIUS.md,
    borderWidth: 1, borderColor: COLORS.border, color: COLORS.text, padding: 12, fontSize: 15,
  },
  tagWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  tag: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADIUS.round,
    backgroundColor: COLORS.surface2, borderWidth: 1, borderColor: COLORS.border,
  },
  tagActive: { backgroundColor: COLORS.pending, borderColor: COLORS.pending },
  tagText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '600' },
  tagTextActive: { color: COLORS.black, fontWeight: '700' },
  saveBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, backgroundColor: COLORS.pending, borderRadius: RADIUS.md,
    paddingVertical: 15, marginTop: 20,
  },
  saveBtnText: { color: COLORS.black, fontWeight: '800', fontSize: 16 },
});
