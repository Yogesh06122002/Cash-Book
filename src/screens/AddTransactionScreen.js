import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, Alert, KeyboardAvoidingView, Platform, Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { saveTransaction, generateId, formatDateShort, formatTimeShort } from '../utils/storage';
import { COLORS, RADIUS, SHADOW, SPACING } from '../utils/theme';

const QUICK_AMOUNTS = [100, 200, 500, 1000, 2000, 5000];
const QUICK_REMARKS_IN  = ['Salary', 'Sales', 'Loan Received', 'Investment', 'Rent Received', 'Gift', 'Refund', 'Commission'];
const QUICK_REMARKS_OUT = ['Rent', 'Grocery', 'Electricity', 'Transport', 'Medical', 'Shopping', 'Food', 'Loan Given', 'Fuel', 'Internet'];

export default function AddTransactionScreen({ onSaved }) {
  const [type, setType] = useState('in');
  const [amount, setAmount] = useState('');
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);

  const now = new Date();
  const [txDate, setTxDate] = useState(formatDateShort(now.toISOString()));
  const [txTime, setTxTime] = useState(formatTimeShort(now.toISOString()));
  const [showDateModal, setShowDateModal] = useState(false);

  const quickRemarks = type === 'in' ? QUICK_REMARKS_IN : QUICK_REMARKS_OUT;
  const isIn = type === 'in';
  const accentColor = isIn ? COLORS.cashIn : COLORS.cashOut;
  const accentBg    = isIn ? COLORS.cashInBg : COLORS.cashOutBg;

  const buildDate = () => {
    try {
      const [d, m, y] = txDate.split('/').map(Number);
      const [h, min]  = txTime.split(':').map(Number);
      const dt = new Date(y, m - 1, d, h, min);
      if (isNaN(dt.getTime())) throw new Error();
      return dt.toISOString();
    } catch { return new Date().toISOString(); }
  };

  const handleSave = async () => {
    const parsed = parseFloat(amount);
    if (!amount || isNaN(parsed) || parsed <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid positive amount.');
      return;
    }
    setSaving(true);
    const ok = await saveTransaction({
      id: generateId(), type,
      amount: parsed,
      remarks: remarks.trim(),
      date: buildDate(),
    });
    setSaving(false);
    if (ok) {
      setAmount(''); setRemarks('');
      Alert.alert('✅ Saved!', `${isIn ? 'Cash In' : 'Cash Out'} of ₹${parsed.toLocaleString('en-IN')} recorded.`, [
        { text: 'Add More' },
        { text: 'Go Home', onPress: onSaved },
      ]);
    } else {
      Alert.alert('Error', 'Could not save. Try again.');
    }
  };

  return (
    <KeyboardAvoidingView style={styles.wrapper} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

        {/* ── Type Toggle ── */}
        <View style={styles.typeRow}>
          <TouchableOpacity
            style={[styles.typeBtn, isIn && { backgroundColor: COLORS.cashIn, borderColor: COLORS.cashIn }]}
            onPress={() => setType('in')}
          >
            <Ionicons name="arrow-up-circle" size={22} color={isIn ? COLORS.white : COLORS.textMuted} />
            <Text style={[styles.typeBtnText, { color: isIn ? COLORS.white : COLORS.textSecondary }]}>Cash In</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.typeBtn, !isIn && { backgroundColor: COLORS.cashOut, borderColor: COLORS.cashOut }]}
            onPress={() => setType('out')}
          >
            <Ionicons name="arrow-down-circle" size={22} color={!isIn ? COLORS.white : COLORS.textMuted} />
            <Text style={[styles.typeBtnText, { color: !isIn ? COLORS.white : COLORS.textSecondary }]}>Cash Out</Text>
          </TouchableOpacity>
        </View>

        {/* ── Amount Input ── */}
        <View style={[styles.amountCard, { borderColor: accentColor + '80' }]}>
          <Text style={[styles.rupeePre, { color: accentColor }]}>₹</Text>
          <TextInput
            style={[styles.amountInput, { color: accentColor }]}
            placeholder="0.00"
            placeholderTextColor={COLORS.textMuted}
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={setAmount}
            maxLength={12}
          />
          {amount !== '' && (
            <TouchableOpacity onPress={() => setAmount('')} style={styles.clearBtn}>
              <Ionicons name="close-circle" size={22} color={COLORS.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {/* ── Quick Amounts ── */}
        <SectionLabel icon="flash-outline" label="Quick Amount" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickRow}>
          {QUICK_AMOUNTS.map(a => (
            <TouchableOpacity
              key={a}
              style={[styles.quickChip, amount === String(a) && { backgroundColor: accentColor, borderColor: accentColor }]}
              onPress={() => setAmount(String(a))}
            >
              <Text style={[styles.quickChipText, amount === String(a) && { color: COLORS.white }]}>
                ₹{a.toLocaleString('en-IN')}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* ── Remarks ── */}
        <SectionLabel icon="chatbubble-outline" label="Remarks" />
        <View style={styles.remarksCard}>
          <Ionicons name="create-outline" size={16} color={COLORS.textMuted} style={styles.remarksIcon} />
          <TextInput
            style={styles.remarksInput}
            placeholder="Add a note (optional)…"
            placeholderTextColor={COLORS.textMuted}
            value={remarks}
            onChangeText={setRemarks}
            maxLength={120}
            multiline
            numberOfLines={2}
          />
        </View>

        {/* ── Quick Remarks Tags ── */}
        <View style={styles.tagWrap}>
          {quickRemarks.map(r => (
            <TouchableOpacity
              key={r}
              style={[styles.tag, remarks === r && { backgroundColor: accentColor, borderColor: accentColor }]}
              onPress={() => setRemarks(r)}
            >
              <Text style={[styles.tagText, remarks === r && { color: COLORS.white }]}>{r}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Date & Time ── */}
        <SectionLabel icon="calendar-outline" label="Date & Time" />
        <TouchableOpacity style={styles.dateCard} onPress={() => setShowDateModal(true)}>
          <Ionicons name="calendar-outline" size={18} color={COLORS.primary} />
          <Text style={styles.dateValue}>{txDate}  ·  {txTime}</Text>
          <View style={styles.editTag}>
            <Ionicons name="create-outline" size={13} color={COLORS.primary} />
            <Text style={styles.editTagText}>Edit</Text>
          </View>
        </TouchableOpacity>

        {/* ── Save Button ── */}
        <TouchableOpacity
          style={[styles.saveBtn, { backgroundColor: accentColor }, saving && styles.saveBtnDimmed]}
          onPress={handleSave}
          disabled={saving}
        >
          <Ionicons
            name={saving ? 'hourglass-outline' : isIn ? 'arrow-up-circle' : 'arrow-down-circle'}
            size={22} color={COLORS.white}
          />
          <Text style={styles.saveBtnText}>
            {saving ? 'Saving…' : isIn ? 'Add Cash In' : 'Add Cash Out'}
          </Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* ── Date/Time Modal ── */}
      <Modal visible={showDateModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <Ionicons name="calendar" size={22} color={COLORS.primary} />
              <Text style={styles.modalTitle}>Edit Date & Time</Text>
              <TouchableOpacity onPress={() => setShowDateModal(false)} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={20} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalField}>
              <Ionicons name="calendar-outline" size={16} color={COLORS.textMuted} style={{ marginRight: 8 }} />
              <Text style={styles.modalFieldLabel}>Date</Text>
            </View>
            <TextInput style={styles.modalInput} value={txDate} onChangeText={setTxDate}
              keyboardType="numeric" maxLength={10} placeholder="DD/MM/YYYY"
              placeholderTextColor={COLORS.textMuted} />

            <View style={styles.modalField}>
              <Ionicons name="time-outline" size={16} color={COLORS.textMuted} style={{ marginRight: 8 }} />
              <Text style={styles.modalFieldLabel}>Time</Text>
            </View>
            <TextInput style={styles.modalInput} value={txTime} onChangeText={setTxTime}
              keyboardType="numeric" maxLength={5} placeholder="HH:MM"
              placeholderTextColor={COLORS.textMuted} />

            <View style={styles.modalBtnRow}>
              <TouchableOpacity style={styles.modalCancel} onPress={() => setShowDateModal(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalConfirm} onPress={() => setShowDateModal(false)}>
                <Ionicons name="checkmark" size={18} color={COLORS.white} />
                <Text style={styles.modalConfirmText}>Confirm</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

function SectionLabel({ icon, label }) {
  return (
    <View style={styles.sectionLabelRow}>
      <Ionicons name={icon} size={13} color={COLORS.textMuted} />
      <Text style={styles.sectionLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1, backgroundColor: COLORS.background },
  container: { flex: 1 },

  typeRow: { flexDirection: 'row', margin: SPACING.lg, gap: 10 },
  typeBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: 13, borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface, borderWidth: 1.5, borderColor: COLORS.border,
  },
  typeBtnText: { fontSize: 15, fontWeight: '700' },

  amountCard: {
    flexDirection: 'row', alignItems: 'center',
    marginHorizontal: SPACING.lg, marginBottom: SPACING.md,
    backgroundColor: COLORS.surface, borderRadius: RADIUS.lg,
    paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md,
    borderWidth: 1.5, ...SHADOW.small,
  },
  rupeePre: { fontSize: 32, fontWeight: '900', marginRight: 6 },
  amountInput: { flex: 1, fontSize: 40, fontWeight: '900', padding: 0 },
  clearBtn: { padding: 4 },

  quickRow: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.sm },
  quickChip: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: RADIUS.round,
    backgroundColor: COLORS.surface, marginRight: 8,
    borderWidth: 1, borderColor: COLORS.border,
  },
  quickChipText: { color: COLORS.textSecondary, fontWeight: '700', fontSize: 13 },

  sectionLabelRow: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    marginHorizontal: SPACING.lg, marginTop: SPACING.lg, marginBottom: SPACING.sm,
  },
  sectionLabel: {
    color: COLORS.textMuted, fontSize: 11, fontWeight: '700',
    textTransform: 'uppercase', letterSpacing: 1,
  },

  remarksCard: {
    flexDirection: 'row', alignItems: 'flex-start',
    marginHorizontal: SPACING.lg, backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md, padding: SPACING.md,
    borderWidth: 1, borderColor: COLORS.border,
  },
  remarksIcon: { marginRight: 8, marginTop: 2 },
  remarksInput: { flex: 1, color: COLORS.text, fontSize: 15, minHeight: 50 },

  tagWrap: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: SPACING.md, gap: 8, marginTop: 4 },
  tag: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADIUS.round,
    backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border,
  },
  tagText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '600' },

  dateCard: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    marginHorizontal: SPACING.lg, backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md, padding: SPACING.md,
    borderWidth: 1, borderColor: COLORS.border,
  },
  dateValue: { flex: 1, color: COLORS.text, fontSize: 14, fontWeight: '600' },
  editTag: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: COLORS.primaryBg, paddingHorizontal: 10,
    paddingVertical: 5, borderRadius: RADIUS.round,
  },
  editTagText: { color: COLORS.primary, fontSize: 12, fontWeight: '700' },

  saveBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, margin: SPACING.lg, borderRadius: RADIUS.md,
    paddingVertical: 16, ...SHADOW.medium,
  },
  saveBtnDimmed: { opacity: 0.6 },
  saveBtnText: { color: COLORS.white, fontSize: 17, fontWeight: '800', letterSpacing: 0.5 },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalBox: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl, borderTopRightRadius: RADIUS.xl,
    padding: SPACING.xl, borderTopWidth: 1, borderColor: COLORS.border,
  },
  modalHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    marginBottom: 20,
  },
  modalTitle: { flex: 1, color: COLORS.text, fontSize: 17, fontWeight: '800' },
  modalCloseBtn: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: COLORS.surface2, alignItems: 'center', justifyContent: 'center',
  },
  modalField: { flexDirection: 'row', alignItems: 'center', marginBottom: 6, marginTop: 12 },
  modalFieldLabel: { color: COLORS.textMuted, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  modalInput: {
    backgroundColor: COLORS.surface2, borderRadius: RADIUS.md,
    borderWidth: 1, borderColor: COLORS.border,
    color: COLORS.text, padding: 13, fontSize: 16, fontWeight: '600',
  },
  modalBtnRow: { flexDirection: 'row', gap: 10, marginTop: 20 },
  modalCancel: {
    flex: 1, paddingVertical: 13, borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface2, borderWidth: 1, borderColor: COLORS.border,
    alignItems: 'center',
  },
  modalCancelText: { color: COLORS.textSecondary, fontWeight: '700' },
  modalConfirm: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingVertical: 13, borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
  },
  modalConfirmText: { color: COLORS.white, fontWeight: '800' },
});
