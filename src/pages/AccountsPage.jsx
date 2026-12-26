import { Printer } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { formatMoney, formatDate } from '../utils/format';

export function AccountsPage() {
  const { data, computed, openDocument } = useApp();
  if (!data || !computed) return null;
  const base = data.company.baseCurrency || 'YER';

  // Auto-linked unified journal of all financial operations
  const journal = [];
  data.invoices.forEach((i) => {
    const cus = data.customers.find((c) => c.id === i.customerId);
    journal.push({ date: i.date, ref: i.number, type: 'فاتورة مبيعات', party: cus?.name || 'عميل', amount: computed.toBase(i.total, i.currency), direction: 'in' });
  });
  data.purchases.forEach((p) => {
    const sup = data.suppliers.find((s) => s.id === p.supplierId);
    journal.push({ date: p.date, ref: p.number, type: 'فاتورة شراء', party: sup?.name || 'مورد', amount: computed.toBase(p.total, p.currency), direction: 'out' });
  });
  data.vouchers.forEach((v) => {
    const party = v.partyType === 'customer'
      ? data.customers.find((c) => c.id === v.partyId)?.name
      : data.suppliers.find((s) => s.id === v.partyId)?.name;
    journal.push({ date: v.date, ref: v.number, type: v.type === 'receipt' ? 'سند قبض' : 'سند صرف', party: party || '—', amount: computed.toBase(v.amount, v.currency), direction: v.type === 'receipt' ? 'in' : 'out' });
  });
  data.expenses.forEach((e) => {
    journal.push({ date: e.date, ref: 'EXP', type: `مصروف: ${e.category}`, party: e.description, amount: computed.toBase(e.amount, e.currency), direction: 'out' });
  });
  journal.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>الحسابات المالية والأرصدة</h1>
          <p className="page-subtitle">المديونية والدائنية والربط المحاسبي التلقائي بين الفواتير والمقبوضات والمدفوعات والمصروفات</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-primary" onClick={() => openDocument('financial_report')}>
            <Printer size={16} /> طباعة التقرير المالي
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">إجمالي المدينين (لنا عند العملاء)</span>
          <div className="kpi-value num" style={{ color: 'var(--info)' }}>{formatMoney(computed.totalReceivables, base, data.currencies)}</div>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">إجمالي الدائنين (علينا للموردين)</span>
          <div className="kpi-value num" style={{ color: 'var(--warning)' }}>{formatMoney(computed.totalPayables, base, data.currencies)}</div>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">السيولة النقدية والبنكية</span>
          <div className="kpi-value num" style={{ color: 'var(--cedar)' }}>{formatMoney(computed.totalCashInBase, base, data.currencies)}</div>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">صافي الربح التقديري</span>
          <div className="kpi-value num" style={{ color: computed.netProfit >= 0 ? 'var(--cedar)' : 'var(--danger)' }}>
            {formatMoney(computed.netProfit, base, data.currencies)}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>دفتر القيود والعمليات المرتبطة تلقائياً</h3>
          <span className="badge badge-neutral">{journal.length} عملية</span>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>التاريخ</th><th>المرجع</th><th>نوع العملية</th><th>الطرف / البيان</th><th>القيمة ({base})</th><th>الأثر</th></tr></thead>
            <tbody>
              {journal.map((row, idx) => (
                <tr key={idx}>
                  <td>{formatDate(row.date)}</td>
                  <td><strong>{row.ref}</strong></td>
                  <td><span className="badge badge-neutral">{row.type}</span></td>
                  <td>{row.party}</td>
                  <td className="num"><strong>{formatMoney(row.amount, base, data.currencies)}</strong></td>
                  <td>
                    <span className={`badge ${row.direction === 'in' ? 'badge-success' : 'badge-warning'}`}>
                      {row.direction === 'in' ? 'وارد / مستحق لنا' : 'صادر / مستحق علينا'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
