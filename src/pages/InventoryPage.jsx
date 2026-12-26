import { useState } from 'react';
import { Printer, SlidersHorizontal, ArrowDownLeft, ArrowUpRight, AlertTriangle } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { Modal } from '../components/Modal';
import { formatMoney, formatDate, genId, todayISO } from '../utils/format';

export function InventoryPage() {
  const { data, computed, mutate, notify, openDocument } = useApp();
  const [tab, setTab] = useState('stock');
  const [adjustItem, setAdjustItem] = useState(null);
  const [adjustQty, setAdjustQty] = useState(0);
  const [adjustNote, setAdjustNote] = useState('جرد فعلي للمستودع');

  if (!data || !computed) return null;
  const base = data.company.baseCurrency || 'YER';
  const stockItems = data.products.filter((p) => p.type !== 'service');

  const applyAdjustment = () => {
    if (!adjustItem) return;
    const oldQty = Number(adjustItem.stock) || 0;
    const newQty = Math.max(0, Number(adjustQty) || 0);
    const diff = newQty - oldQty;
    mutate((p) => ({
      ...p,
      products: p.products.map((x) => (x.id === adjustItem.id ? { ...x, stock: newQty } : x)),
      stockMovements: diff !== 0 ? [{
        id: genId('sm'),
        date: todayISO(),
        productId: adjustItem.id,
        type: diff > 0 ? 'in' : 'out',
        qty: Math.abs(diff),
        ref: 'جرد يدوي',
        note: adjustNote,
      }, ...p.stockMovements] : p.stockMovements,
    }));
    notify('تم تحديث رصيد المخزون وتسجيل حركة الجرد');
    setAdjustItem(null);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>المخزون والجرد والأرصدة</h1>
          <p className="page-subtitle">متابعة أرصدة الأخشاب والألواح والإكسسوارات وحركات الإدخال والإخراج وتقارير الجرد</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-primary" onClick={() => openDocument('inventory_report')}>
            <Printer size={16} /> طباعة تقرير المخزون
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">إجمالي قيمة المخزون</span>
          <div className="kpi-value num">{formatMoney(computed.inventoryValue, base, data.currencies)}</div>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">الأصناف المخزنية</span>
          <div className="kpi-value num">{stockItems.length}</div>
        </div>
        <div className="kpi-card">
          <span className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <AlertTriangle size={15} style={{ color: 'var(--warning)' }} /> أصناف وصلت لحد الطلب
          </span>
          <div className="kpi-value num" style={{ color: computed.lowStockProducts.length ? 'var(--warning)' : 'var(--cedar)' }}>
            {computed.lowStockProducts.length}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="tabs-bar">
            <button type="button" className={`tab-btn ${tab === 'stock' ? 'active' : ''}`} onClick={() => setTab('stock')}>أرصدة المواد والخامات</button>
            <button type="button" className={`tab-btn ${tab === 'movements' ? 'active' : ''}`} onClick={() => setTab('movements')}>سجل حركات المخزون</button>
          </div>
        </div>

        {tab === 'stock' ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>الكود</th><th>المادة / المنتج</th><th>الرصيد المتاح</th><th>الحد الأدنى</th><th>متوسط التكلفة</th><th>إجمالي القيمة</th><th>الحالة</th><th>جرد</th></tr></thead>
              <tbody>
                {stockItems.map((p) => {
                  const val = (Number(p.stock) || 0) * (Number(p.purchasePrice) || 0);
                  const low = p.minStock > 0 && p.stock <= p.minStock;
                  return (
                    <tr key={p.id}>
                      <td><span className="badge badge-neutral">{p.sku}</span></td>
                      <td><strong>{p.name}</strong><div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{p.woodType}</div></td>
                      <td className="num"><strong>{p.stock} {p.unit}</strong></td>
                      <td className="num">{p.minStock} {p.unit}</td>
                      <td className="num">{formatMoney(p.purchasePrice, base, data.currencies)}</td>
                      <td className="num"><strong>{formatMoney(val, base, data.currencies)}</strong></td>
                      <td><span className={`badge ${low ? 'badge-danger' : 'badge-success'}`}>{low ? 'ناقص' : 'متوفر'}</span></td>
                      <td>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setAdjustItem(p); setAdjustQty(p.stock); }}>
                          <SlidersHorizontal size={13} /> تعديل جرد
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>التاريخ</th><th>النوع</th><th>الصنف</th><th>الكمية</th><th>المرجع</th><th>ملاحظة</th></tr></thead>
              <tbody>
                {data.stockMovements.map((m) => {
                  const prd = data.products.find((x) => x.id === m.productId);
                  return (
                    <tr key={m.id}>
                      <td>{formatDate(m.date)}</td>
                      <td>
                        <span className={`badge ${m.type === 'in' ? 'badge-success' : 'badge-warning'}`}>
                          {m.type === 'in' ? <><ArrowDownLeft size={12} /> إدخال</> : <><ArrowUpRight size={12} /> إخراج</>}
                        </span>
                      </td>
                      <td><strong>{prd?.name || '—'}</strong></td>
                      <td className="num">{m.qty} {prd?.unit || ''}</td>
                      <td>{m.ref}</td>
                      <td>{m.note}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={Boolean(adjustItem)}
        onClose={() => setAdjustItem(null)}
        size="narrow"
        title="تسوية جرد المخزون"
        subtitle={adjustItem?.name || ''}
        footer={<><button type="button" className="btn btn-primary" onClick={applyAdjustment}>اعتماد الرصيد الجديد</button><button type="button" className="btn btn-ghost" onClick={() => setAdjustItem(null)} style={{ marginRight: 'auto' }}>إلغاء</button></>}
      >
        <div className="form-group" style={{ marginBottom: 12 }}>
          <label className="form-label">الرصيد الفعلي الجديد ({adjustItem?.unit})</label>
          <input type="number" step="0.01" className="input" value={adjustQty} onChange={(e) => setAdjustQty(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">سبب التسوية</label>
          <input className="input" value={adjustNote} onChange={(e) => setAdjustNote(e.target.value)} />
        </div>
      </Modal>
    </div>
  );
}
