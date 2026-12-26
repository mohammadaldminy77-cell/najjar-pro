import { useState } from 'react';
import { Printer, Download } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { formatMoney, formatDate, exportToCSV } from '../utils/format';
import { tafqeet } from '../utils/tafqeet';

export function ReportsPage() {
  const { data, computed, openDocument } = useApp();
  const [tab, setTab] = useState('financial');
  const [selectedCus, setSelectedCus] = useState('');
  const [selectedSup, setSelectedSup] = useState('');

  if (!data || !computed) return null;
  const base = data.company.baseCurrency || 'YER';
  const cusId = selectedCus || data.customers[0]?.id;
  const supId = selectedSup || data.suppliers[0]?.id;

  const exportFinancialCSV = () => {
    exportToCSV(
      'financial-report.csv',
      ['البند', 'المبلغ'],
      [
        ['إجمالي المبيعات', computed.totalSales],
        ['إجمالي المشتريات', computed.totalPurchases],
        ['المصروفات التشغيلية', computed.totalExpenses],
        ['الأجور والرواتب', computed.totalWages],
        ['صافي الربح التقديري', computed.netProfit],
        ['رصيد الصناديق والبنوك', computed.totalCashInBase],
        ['ذمم العملاء', computed.totalReceivables],
        ['مستحقات الموردين', computed.totalPayables],
      ]
    );
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>التقارير والميزانية وكشوف الحسابات</h1>
          <p className="page-subtitle">تقارير مالية ومخزنية شاملة وكشوف حسابات العملاء والموردين مع الرصيد التراكمي والتفقيط</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-secondary btn-sm" onClick={exportFinancialCSV}><Download size={14} /> تصدير CSV</button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              if (tab === 'financial') openDocument('financial_report');
              else if (tab === 'inventory') openDocument('inventory_report');
              else if (tab === 'customer') openDocument('customer_statement', cusId);
              else if (tab === 'supplier') openDocument('supplier_statement', supId);
              else openDocument('project_report', data.projects[0]?.id);
            }}
          >
            <Printer size={14} /> طباعة في مصمم المستندات
          </button>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="tabs-bar">
            <button type="button" className={`tab-btn ${tab === 'financial' ? 'active' : ''}`} onClick={() => setTab('financial')}>التقرير المالي</button>
            <button type="button" className={`tab-btn ${tab === 'inventory' ? 'active' : ''}`} onClick={() => setTab('inventory')}>تقرير المخزون</button>
            <button type="button" className={`tab-btn ${tab === 'customer' ? 'active' : ''}`} onClick={() => setTab('customer')}>كشف حساب عميل</button>
            <button type="button" className={`tab-btn ${tab === 'supplier' ? 'active' : ''}`} onClick={() => setTab('supplier')}>كشف حساب مورد</button>
            <button type="button" className={`tab-btn ${tab === 'projects' ? 'active' : ''}`} onClick={() => setTab('projects')}>تقرير المشاريع</button>
          </div>
        </div>

        <div className="card-padded">
          {tab === 'financial' && (
            <div className="grid-2">
              <div className="summary-box">
                <h4 style={{ color: 'var(--primary)', marginBottom: 6 }}>ملخص الأرباح والخسائر ({base})</h4>
                <div className="summary-row"><span>إجمالي المبيعات</span><strong className="num" style={{ color: 'var(--cedar)' }}>{formatMoney(computed.totalSales, base, data.currencies)}</strong></div>
                <div className="summary-row"><span>إجمالي المشتريات</span><strong className="num">{formatMoney(computed.totalPurchases, base, data.currencies)}</strong></div>
                <div className="summary-row"><span>المصروفات التشغيلية</span><strong className="num">{formatMoney(computed.totalExpenses, base, data.currencies)}</strong></div>
                <div className="summary-row"><span>الأجور والسُلف</span><strong className="num">{formatMoney(computed.totalWages, base, data.currencies)}</strong></div>
                <div className="summary-row total"><span>صافي الربح التقديري</span><span className="num" style={{ color: computed.netProfit >= 0 ? 'var(--cedar)' : 'var(--danger)' }}>{formatMoney(computed.netProfit, base, data.currencies)}</span></div>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{tafqeet(computed.netProfit, base)}</div>
              </div>

              <div className="summary-box">
                <h4 style={{ color: 'var(--primary)', marginBottom: 6 }}>ملخص المركز المالي</h4>
                <div className="summary-row"><span>السيولة بالصناديق والبنوك</span><strong className="num">{formatMoney(computed.totalCashInBase, base, data.currencies)}</strong></div>
                <div className="summary-row"><span>ذمم العملاء (المدينون)</span><strong className="num">{formatMoney(computed.totalReceivables, base, data.currencies)}</strong></div>
                <div className="summary-row"><span>قيمة المخزون الحالية</span><strong className="num">{formatMoney(computed.inventoryValue, base, data.currencies)}</strong></div>
                <div className="summary-row"><span>مستحقات الموردين (الدائنون)</span><strong className="num" style={{ color: 'var(--danger)' }}>{formatMoney(computed.totalPayables, base, data.currencies)}</strong></div>
                <div className="summary-row total">
                  <span>صافي حقوق النشاط التقديري</span>
                  <span className="num">{formatMoney(computed.totalCashInBase + computed.totalReceivables + computed.inventoryValue - computed.totalPayables, base, data.currencies)}</span>
                </div>
              </div>
            </div>
          )}

          {tab === 'inventory' && (
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>الكود</th><th>الصنف</th><th>الرصيد</th><th>التكلفة</th><th>القيمة الإجمالية</th></tr></thead>
                <tbody>
                  {data.products.filter((p) => p.type !== 'service').map((p) => (
                    <tr key={p.id}>
                      <td>{p.sku}</td>
                      <td><strong>{p.name}</strong></td>
                      <td className="num">{p.stock} {p.unit}</td>
                      <td className="num">{formatMoney(p.purchasePrice, base, data.currencies)}</td>
                      <td className="num"><strong>{formatMoney(p.stock * p.purchasePrice, base, data.currencies)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'customer' && (() => {
            const cus = data.customers.find((c) => c.id === cusId);
            const entries = [];
            if (cus && Number(cus.openingBalance) > 0) entries.push({ date: '—', ref: 'افتتاحي', desc: 'رصيد افتتاحي', d: Number(cus.openingBalance), c: 0 });
            data.invoices.filter((i) => i.customerId === cusId).forEach((i) => entries.push({ date: i.date, ref: i.number, desc: 'فاتورة مبيعات', d: computed.toBase(i.total, i.currency), c: 0 }));
            data.vouchers.filter((v) => v.type === 'receipt' && v.partyId === cusId).forEach((v) => entries.push({ date: v.date, ref: v.number, desc: v.note || 'سند قبض', d: 0, c: computed.toBase(v.amount, v.currency) }));
            let run = 0;
            const rows = entries.map((e) => { run += e.d - e.c; return { ...e, bal: run }; });
            return (
              <div>
                <select className="select" style={{ maxWidth: 320, marginBottom: 14 }} value={cusId} onChange={(e) => setSelectedCus(e.target.value)}>
                  {data.customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead><tr><th>التاريخ</th><th>المرجع</th><th>البيان</th><th>مدين</th><th>دائن</th><th>الرصيد التراكمي</th></tr></thead>
                    <tbody>
                      {rows.map((r, i) => (
                        <tr key={i}><td>{r.date === '—' ? '—' : formatDate(r.date)}</td><td><strong>{r.ref}</strong></td><td>{r.desc}</td><td className="num">{r.d ? formatMoney(r.d, base, data.currencies) : '—'}</td><td className="num">{r.c ? formatMoney(r.c, base, data.currencies) : '—'}</td><td className="num"><strong>{formatMoney(r.bal, base, data.currencies)}</strong></td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="summary-box" style={{ marginTop: 12 }}>
                  <strong>الرصيد النهائي: {formatMoney(run, base, data.currencies)}</strong>
                  <span>{tafqeet(run, base)}</span>
                </div>
              </div>
            );
          })()}

          {tab === 'supplier' && (() => {
            const sup = data.suppliers.find((s) => s.id === supId);
            const entries = [];
            if (sup && Number(sup.openingBalance) > 0) entries.push({ date: '—', ref: 'افتتاحي', desc: 'رصيد افتتاحي', c: Number(sup.openingBalance), d: 0 });
            data.purchases.filter((p) => p.supplierId === supId).forEach((p) => entries.push({ date: p.date, ref: p.number, desc: 'فاتورة شراء', c: computed.toBase(p.total, p.currency), d: 0 }));
            data.vouchers.filter((v) => v.type === 'payment' && v.partyId === supId).forEach((v) => entries.push({ date: v.date, ref: v.number, desc: v.note || 'سند صرف', c: 0, d: computed.toBase(v.amount, v.currency) }));
            let run = 0;
            const rows = entries.map((e) => { run += e.c - e.d; return { ...e, bal: run }; });
            return (
              <div>
                <select className="select" style={{ maxWidth: 320, marginBottom: 14 }} value={supId} onChange={(e) => setSelectedSup(e.target.value)}>
                  {data.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead><tr><th>التاريخ</th><th>المرجع</th><th>البيان</th><th>له (مشتريات)</th><th>مدفوع</th><th>الرصيد التراكمي</th></tr></thead>
                    <tbody>
                      {rows.map((r, i) => (
                        <tr key={i}><td>{r.date === '—' ? '—' : formatDate(r.date)}</td><td><strong>{r.ref}</strong></td><td>{r.desc}</td><td className="num">{r.c ? formatMoney(r.c, base, data.currencies) : '—'}</td><td className="num">{r.d ? formatMoney(r.d, base, data.currencies) : '—'}</td><td className="num"><strong>{formatMoney(r.bal, base, data.currencies)}</strong></td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="summary-box" style={{ marginTop: 12 }}>
                  <strong>الرصيد النهائي للمورد: {formatMoney(run, base, data.currencies)}</strong>
                  <span>{tafqeet(run, base)}</span>
                </div>
              </div>
            );
          })()}

          {tab === 'projects' && (
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>الكود</th><th>المشروع</th><th>الإنجاز</th><th>قيمة العقد</th><th>التكلفة المقدرة</th><th>هامش الربح المتوقع</th></tr></thead>
                <tbody>
                  {data.projects.map((prj) => (
                    <tr key={prj.id}>
                      <td><strong>{prj.code}</strong></td>
                      <td>{prj.title}</td>
                      <td className="num">{prj.progress}%</td>
                      <td className="num">{formatMoney(prj.budget, base, data.currencies)}</td>
                      <td className="num">{formatMoney(prj.estimatedCost, base, data.currencies)}</td>
                      <td className="num" style={{ color: 'var(--cedar)' }}><strong>{formatMoney(prj.budget - prj.estimatedCost, base, data.currencies)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
