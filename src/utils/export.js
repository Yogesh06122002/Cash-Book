import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import { formatDateShort, formatCurrency } from './storage';

const PERIOD_LABELS = {
  all:     'All Time',
  daily:   'Today',
  weekly:  'This Week',
  monthly: 'This Month',
  yearly:  'This Year',
  custom:  'Custom Range',
};

// ──────────────────────────────────────────────
//  PDF EXPORT
// ──────────────────────────────────────────────
export const exportPDF = async (transactions, period, summary) => {
  const label = PERIOD_LABELS[period] || 'All Time';
  const rows = transactions.map(t => `
    <tr>
      <td>${formatDateShort(t.date)}</td>
      <td>${t.remarks || '-'}</td>
      <td style="color:${t.type === 'in' ? '#16a34a' : '#dc2626'}; text-align:right">
        ${t.type === 'in' ? '+' : '-'} ${formatCurrency(t.amount).replace('₹ ', '')}
      </td>
      <td style="text-align:center">
        <span style="background:${t.type === 'in' ? '#dcfce7' : '#fee2e2'};
          color:${t.type === 'in' ? '#16a34a' : '#dc2626'};
          padding:2px 8px; border-radius:10px; font-size:11px">
          ${t.type === 'in' ? 'Cash In' : 'Cash Out'}
        </span>
      </td>
    </tr>
  `).join('');

  const html = `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="UTF-8"/>
    <style>
      * { margin:0; padding:0; box-sizing:border-box; font-family: Arial, sans-serif; }
      body { padding: 30px; background:#fff; color:#1e293b; }
      .header { text-align:center; margin-bottom:20px; border-bottom:2px solid #1e40af; padding-bottom:15px; }
      .header h1 { font-size:28px; color:#1e40af; letter-spacing:1px; }
      .header p  { color:#64748b; font-size:13px; margin-top:4px; }
      .badge { display:inline-block; background:#dbeafe; color:#1e40af; padding:3px 12px; border-radius:20px; font-size:12px; margin-top:6px; }
      .summary { display:flex; gap:10px; margin:20px 0; }
      .card { flex:1; padding:14px 16px; border-radius:10px; text-align:center; }
      .card.in  { background:#dcfce7; border:1px solid #86efac; }
      .card.out { background:#fee2e2; border:1px solid #fca5a5; }
      .card.bal { background:#dbeafe; border:1px solid #93c5fd; }
      .card-label { font-size:11px; font-weight:600; text-transform:uppercase; letter-spacing:.5px; }
      .card.in  .card-label { color:#166534; }
      .card.out .card-label { color:#991b1b; }
      .card.bal .card-label { color:#1e40af; }
      .card-value { font-size:18px; font-weight:700; margin-top:4px; }
      .card.in  .card-value { color:#16a34a; }
      .card.out .card-value { color:#dc2626; }
      .card.bal .card-value { color:#1d4ed8; }
      table { width:100%; border-collapse:collapse; margin-top:10px; }
      thead th { background:#1e40af; color:#fff; padding:9px 12px; text-align:left; font-size:12px; }
      tbody tr:nth-child(even) { background:#f8fafc; }
      tbody td { padding:8px 12px; font-size:12px; border-bottom:1px solid #e2e8f0; }
      .footer { margin-top:20px; text-align:center; font-size:10px; color:#94a3b8; }
    </style>
  </head>
  <body>
    <div class="header">
      <h1>📒 CashBook Report</h1>
      <p>Generated on ${new Date().toLocaleDateString('en-IN', { dateStyle: 'full' })}</p>
      <span class="badge">${label}</span>
    </div>
    <div class="summary">
      <div class="card in">
        <div class="card-label">Cash In</div>
        <div class="card-value">₹ ${summary.cashIn.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
      </div>
      <div class="card out">
        <div class="card-label">Cash Out</div>
        <div class="card-value">₹ ${summary.cashOut.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
      </div>
      <div class="card bal">
        <div class="card-label">Balance</div>
        <div class="card-value">₹ ${summary.balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
      </div>
    </div>
    <table>
      <thead>
        <tr>
          <th>Date</th>
          <th>Remarks</th>
          <th style="text-align:right">Amount</th>
          <th style="text-align:center">Type</th>
        </tr>
      </thead>
      <tbody>
        ${rows || '<tr><td colspan="4" style="text-align:center;padding:20px;color:#94a3b8">No transactions found</td></tr>'}
      </tbody>
    </table>
    <div class="footer">
      <p>CashBook App &mdash; Total: ${transactions.length} transactions &mdash; ${label}</p>
    </div>
  </body>
  </html>`;

  try {
    const { uri } = await Print.printToFileAsync({ html, base64: false });
    const fileName = `CashBook_${period}_${Date.now()}.pdf`;
    const dest = FileSystem.documentDirectory + fileName;
    await FileSystem.moveAsync({ from: uri, to: dest });
    await Sharing.shareAsync(dest, { mimeType: 'application/pdf', dialogTitle: 'Export PDF' });
    return { success: true };
  } catch (e) {
    console.error('PDF error:', e);
    return { success: false, error: e.message };
  }
};

// ──────────────────────────────────────────────
//  CSV / EXCEL EXPORT
// ──────────────────────────────────────────────
export const exportCSV = async (transactions, period, summary) => {
  const label = PERIOD_LABELS[period] || 'All Time';
  const header = 'Date,Time,Type,Amount,Remarks\n';
  const rows = transactions.map(t => {
    const d = new Date(t.date);
    const date = formatDateShort(t.date);
    const time = `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
    const type = t.type === 'in' ? 'Cash In' : 'Cash Out';
    const amount = parseFloat(t.amount).toFixed(2);
    const remarks = `"${(t.remarks || '').replace(/"/g, '""')}"`;
    return `${date},${time},${type},${amount},${remarks}`;
  }).join('\n');

  const summarySection = [
    '',
    'SUMMARY',
    `Period,${label}`,
    `Total Cash In,${summary.cashIn.toFixed(2)}`,
    `Total Cash Out,${summary.cashOut.toFixed(2)}`,
    `Balance,${summary.balance.toFixed(2)}`,
    `Total Transactions,${transactions.length}`,
    `Generated,${new Date().toLocaleString('en-IN')}`,
  ].join('\n');

  const csvContent = header + rows + summarySection;

  try {
    const fileName = `CashBook_${period}_${Date.now()}.csv`;
    const fileUri = FileSystem.documentDirectory + fileName;
    await FileSystem.writeAsStringAsync(fileUri, csvContent, {
      encoding: FileSystem.EncodingType.UTF8,
    });
    await Sharing.shareAsync(fileUri, {
      mimeType: 'text/csv',
      dialogTitle: 'Export CSV/Excel',
      UTI: 'public.comma-separated-values-text',
    });
    return { success: true };
  } catch (e) {
    console.error('CSV error:', e);
    return { success: false, error: e.message };
  }
};
