import { useState } from 'react';
import { Plus, Camera, Printer, Trash2, Banknote } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { Modal } from '../components/Modal';
import { formatDate, formatMoney, genId, todayISO } from '../utils/format';

export function PurchasesPage() {
  const { data, mutate, notify, openDocument, setQuickPurchaseOpen, setOcrScannerOpen } = useApp();
  const [search, setSearch] = useState('');
  const [payModal, setPayModal] = useState(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payCashbox, setPayCashbox] = useState('cb_main');

  if (!data) return null;

  const filtered = data.purchases.filter((p) => {
    const sup = data.suppliers.find((s) => s.id === p.supplierId);
    return `${p.number} ${p.supplierInvoiceNo || ''} ${sup?.name || ''}`.toLowerCase().includes(search.toLowerCase());
  });

  const confirmSupplierPayment = () => {
    if (!payModal || Number(payAmount) <= 0) return;
    const amt = Number(payAmount);
    mutate((prev) => ({
      ...prev,
      purchases: prev.purchases.map((p) => {
        if (p.id !== payModal.id) return p;
        const nextPaid = (Number(p.paidAmount) || 0) + amt;
        return { ...p, paidAmount: nextPaid, status: nextPaid >= p.total ? 'paid' : 'partial' };
      }),
      vouchers: [
        {
          id: genId('vch'),
          number: `PAY-${new Date().getFullYear()}-${String(prev.vouchers.filter((v) => v.type === 'payment').length + 1).padStart(3, '0')}`,
          type: 'payment',
          date: todayISO(),
          cashboxId: payCashbox,
          partyType: 'supplier',
          partyId: payModal.supplierId,
          invoiceId: payModal.id,
          amount: amt,
          currency: payModal.currency,
          method: 'نقدي',
          note: `سداد دفعة من فاتورة شراء ${payModal.number}`,
        },
        ...prev.vouchers,
      ],
    }));
    notify('تم تسجيل سند الصرف وخصم المبلغ من الصندوق');
    setPayModal(null);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>المشتريات ومسح الفواتير الضوئي</h1>
          <p className="page-subtitle">تسجيل فواتير شراء الخامات والأخشاب مع زيادة المخزون تلقائياً ومسح فواتير الموردين بالكاميرا أو الصورة</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-secondary" onClick={() => setOcrScannerOpen(true)}>
            <Camera size={16} />
            مسح فاتورة بالكاميرا
          </button>
          <button type="button" className="btn btn-brass" onClick={() => setQuickPurchaseOpen(true)}>
            <Plus size={16} />
            فاتورة شراء جديدة
          </button>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <input className="input input-sm" style={{ maxWidth: 280 }} placeholder="بحث برقم الفاتورة أو المورد..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>عدد الفواتير: {filtered.length}</span>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>رقم القيد</th>
                <th>رقم فاتورة المورد</th>
                <th>المورد</th>
                <th>التاريخ</th>
                <th>الإجمالي</th>
                <th>المدفوع</th>
                <th>المتبقي</th>
                <th>الحالة</th>
                <th>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const sup = data.suppliers.find((s) => s.id === p.supplierId);
                const rem = Math.max(0, Number(p.total) - Number(p.paidAmount || 0));
                return (
                  <tr key={p.id}>
                    <td><strong>{p.number}</strong></td>
                    <td>{p.supplierInvoiceNo || '—'}</td>
                    <td>{sup?.name || '—'}</td>
                    <td>{formatDate(p.date)}</td>
                    <td className="num"><strong>{formatMoney(p.total, p.currency, data.currencies)}</strong></td>
                    <td className="num" style={{ color: 'var(--cedar)' }}>{formatMoney(p.paidAmount || 0, p.currency, data.currencies)}</td>
                    <td className="num" style={{ color: rem > 0 ? 'var(--danger)' : 'var(--text-muted)' }}>{formatMoney(rem, p.currency, data.currencies)}</td>
                    <td>
                      <span className={`badge ${p.status === 'paid' ? 'badge-success' : p.status === 'partial' ? 'badge-warning' : 'badge-danger'}`}>
                        {p.status === 'paid' ? 'مدفوعة' : p.status === 'partial' ? 'جزئية' : 'آجلة'}
                      </span>
                    </td>
                    <td>
                      <div className="actions-cell">
                        <button type="button" className="btn-icon" title="طباعة" onClick={() => openDocument('purchase_invoice', p.id)}><Printer size={15} /></button>
                        {rem > 0 && (
                          <button type="button" className="btn-icon" title="سداد دفعة للمورد" onClick={() => { setPayModal(p); setPayAmount(rem); setPayCashbox(data.cashboxes[0]?.id || ''); }}>
                            <Banknote size={15} />
                          </button>
                        )}
                        <button type="button" className="btn-icon danger" title="حذف" onClick={() => mutate((prev) => ({ ...prev, purchases: prev.purchases.filter((x) => x.id !== p.id) }))}><Trash2 size={15} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={Boolean(payModal)}
        onClose={() => setPayModal(null)}
        size="narrow"
        title="سداد دفعة للمورد (سند صرف)"
        subtitle={payModal ? `فاتورة ${payModal.number}` : ''}
        footer={
          <>
            <button type="button" className="btn btn-primary" onClick={confirmSupplierPayment}>تأكيد الصرف</button>
            <button type="button" className="btn btn-ghost" onClick={() => setPayModal(null)} style={{ marginRight: 'auto' }}>إلغاء</button>
          </>
        }
      >
        <div className="form-group" style={{ marginBottom: 12 }}>
          <label className="form-label">المبلغ المدفوع</label>
          <input type="number" className="input" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">الصرف من صندوق / بنك</label>
          <select className="select" value={payCashbox} onChange={(e) => setPayCashbox(e.target.value)}>
            {data.cashboxes.map((cb) => <option key={cb.id} value={cb.id}>{cb.name}</option>)}
          </select>
        </div>
      </Modal>
    </div>
  );
}
