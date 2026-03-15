import AsyncStorage from '@react-native-async-storage/async-storage';

const TRANSACTIONS_KEY = 'cashbook_transactions';
const PENDING_KEY = 'cashbook_pending';
const ONE_MONTH_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

// ── ID Generator ────────────────────────────────────────────
export const generateId = () =>
  `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

// ── TRANSACTIONS ─────────────────────────────────────────────
export const saveTransaction = async (transaction) => {
  try {
    const existing = await getAllTransactions();
    const updated = [transaction, ...existing];
    await AsyncStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(updated));
    return true;
  } catch (e) {
    console.error('Save error:', e);
    return false;
  }
};

export const getAllTransactions = async () => {
  try {
    const data = await AsyncStorage.getItem(TRANSACTIONS_KEY);
    if (!data) return [];
    const parsed = JSON.parse(data);
    const oneMonthAgo = Date.now() - ONE_MONTH_MS;
    const filtered = parsed.filter(
      (t) => new Date(t.date).getTime() >= oneMonthAgo
    );
    if (filtered.length !== parsed.length) {
      await AsyncStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(filtered));
    }
    return filtered;
  } catch (e) {
    console.error('Load error:', e);
    return [];
  }
};

export const deleteTransaction = async (id) => {
  try {
    const existing = await getAllTransactions();
    const updated = existing.filter((t) => t.id !== id);
    await AsyncStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(updated));
    return true;
  } catch (e) {
    return false;
  }
};

export const updateTransaction = async (updatedTx) => {
  try {
    const existing = await getAllTransactions();
    const updated = existing.map((t) => (t.id === updatedTx.id ? updatedTx : t));
    await AsyncStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(updated));
    return true;
  } catch (e) {
    return false;
  }
};

export const clearAllTransactions = async () => {
  try {
    await AsyncStorage.removeItem(TRANSACTIONS_KEY);
    return true;
  } catch (e) {
    return false;
  }
};

// ── PENDING AMOUNTS ──────────────────────────────────────────
export const savePending = async (entry) => {
  try {
    const existing = await getAllPending();
    const updated = [entry, ...existing];
    await AsyncStorage.setItem(PENDING_KEY, JSON.stringify(updated));
    return true;
  } catch (e) {
    return false;
  }
};

export const getAllPending = async () => {
  try {
    const data = await AsyncStorage.getItem(PENDING_KEY);
    if (!data) return [];
    return JSON.parse(data);
  } catch (e) {
    return [];
  }
};

export const deletePending = async (id) => {
  try {
    const existing = await getAllPending();
    const updated = existing.filter((p) => p.id !== id);
    await AsyncStorage.setItem(PENDING_KEY, JSON.stringify(updated));
    return true;
  } catch (e) {
    return false;
  }
};

export const updatePending = async (updatedEntry) => {
  try {
    const existing = await getAllPending();
    const updated = existing.map((p) =>
      p.id === updatedEntry.id ? updatedEntry : p
    );
    await AsyncStorage.setItem(PENDING_KEY, JSON.stringify(updated));
    return true;
  } catch (e) {
    return false;
  }
};

export const clearAllPending = async () => {
  try {
    await AsyncStorage.removeItem(PENDING_KEY);
    return true;
  } catch (e) {
    return false;
  }
};

// ── FILTERS ──────────────────────────────────────────────────
export const filterByPeriod = (transactions, period) => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  switch (period) {
    case 'daily':
      return transactions.filter((t) => new Date(t.date) >= today);
    case 'weekly': {
      const weekStart = new Date(today);
      weekStart.setDate(today.getDate() - today.getDay());
      return transactions.filter((t) => new Date(t.date) >= weekStart);
    }
    case 'monthly': {
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      return transactions.filter((t) => new Date(t.date) >= monthStart);
    }
    case 'yearly': {
      const yearStart = new Date(now.getFullYear(), 0, 1);
      return transactions.filter((t) => new Date(t.date) >= yearStart);
    }
    default:
      return transactions;
  }
};

export const filterByDateRange = (transactions, fromDate, toDate) => {
  if (!fromDate && !toDate) return transactions;
  return transactions.filter((t) => {
    const d = new Date(t.date);
    const from = fromDate ? parseInputDate(fromDate) : null;
    const to = toDate ? parseInputDate(toDate, true) : null;
    if (from && d < from) return false;
    if (to && d > to) return false;
    return true;
  });
};

// Parse DD/MM/YYYY → Date
export const parseInputDate = (str, endOfDay = false) => {
  if (!str) return null;
  const parts = str.split('/');
  if (parts.length !== 3) return null;
  const [d, m, y] = parts.map(Number);
  if (!d || !m || !y) return null;
  const date = new Date(y, m - 1, d);
  if (endOfDay) date.setHours(23, 59, 59, 999);
  return date;
};

// ── CALCULATIONS ─────────────────────────────────────────────
export const calcSummary = (transactions) => {
  let cashIn = 0;
  let cashOut = 0;
  transactions.forEach((t) => {
    const amt = parseFloat(t.amount) || 0;
    if (t.type === 'in') cashIn += amt;
    else cashOut += amt;
  });
  return { cashIn, cashOut, balance: cashIn - cashOut };
};

// ── FORMATTERS ───────────────────────────────────────────────
export const formatCurrency = (amount) =>
  '₹ ' +
  Math.abs(amount).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export const formatDate = (dateStr) => {
  const d = new Date(dateStr);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  const hrs = String(d.getHours()).padStart(2, '0');
  const mins = String(d.getMinutes()).padStart(2, '0');
  return `${day}/${month}/${year}  ${hrs}:${mins}`;
};

export const formatDateShort = (dateStr) => {
  const d = new Date(dateStr);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
};

export const formatTimeShort = (dateStr) => {
  const d = new Date(dateStr);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export const todayString = () => formatDateShort(new Date().toISOString());

export const isOverdue = (dueDateStr) => {
  if (!dueDateStr) return false;
  const due = parseInputDate(dueDateStr);
  return due && due < new Date();
};
