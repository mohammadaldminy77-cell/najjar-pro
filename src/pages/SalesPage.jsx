import { useState } from 'react';
import { Plus, Trash2, Printer, Paperclip, Banknote, X } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { Modal } from '../components/Modal';
import { genId, todayISO, formatDate, formatMoney, fileToDataUrl, WOOD_TYPES, MEASUREMENT_UNITS } from '../utils/format';

export function SalesPage() {
  const { data, mutate, notify, openDocument, addInvoiceWithLinks } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [payModal, setPayModal] = useState(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payCashbox, setPayCashbox] = useState('cb_main');
  const [lightboxImg, setLightboxImg] = useState(null);

  const emptyItem = () => ({
    id: genId('it'),
    productId: '',
    name: '',
    woodType: WOOD_TYPES[0],
    dimensions: '',
    unit: 'م.ط',
    qty: 1,
    price: 0,
    discount: 0,
  });

  const [form, setForm] = useState({
    customerId: '',
    date: todayISO(),
    dueDate: todayISO(),
    currency: 'YER',
    cashboxId: 'cb_main',
    discount: 0,
    paidAmount: 0,
    notes: '',
    items: [emptyItem()],
    attachments: [],
  });

  if (!data) return null;

  const openNew = () => {
    setForm({
      customerId: data.customers[0]?.id || '',
      date: todayISO(),
      dueDate: new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
      currency: data.company.baseCurrency || 'YER',
      cashboxId: data.cashboxes[0]?.id || '',
      discount: 0,
      paidAmount: 0,
      notes: '',
      items: [emptyItem()],
      attachments: [],
    });
    setModalOpen(true);
  };

  const subtotal = form.items.reduce((s, it) => s + (Number(it.qty) || 0) * (Number(it.price) || 0) - (Number(it.discount) || 0), 0);
  const total = Math.max(0, subtotal - (Number(form.discount) || 0));

  const updateItem = (id, field, val) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((it) => {
        if (it.id !== id) return it;
        if (field === 'productId') {
          const prod = data.products.find((p) => p.id === val);
          if (prod) {
            return {
              ...it,
              productId: prod.id,
              name: prod.name,
              woodType: prod.woodType || it.woodType,
              unit: prod.unit || it.unit,
              price: Number(prod.salePrice) || 0,
            };
          }
        }
        return { ...it, [field]: val };
      }),
    }));
  };

  const handleAttach = async (e) => {
    const files = Array.from(e.target.files || []);
    const added = await Promise.all(
      files.map(async (f) => ({
        id: genId('att'),
        name: f.name,
        type: f.type,
        dataUrl: await fileToDataUrl(f),
      }))
    );
    setForm((prev) => ({ ...prev, attachments: [...prev.attachments, ...added] }));
  };

  const saveInvoice = () => {
    const validItems = form.items.filter((it) => it.name.trim());
    if (!validItems.length) {
      notify('أضف بنداً واحداً على الأقل في الفاتورة', 'warning');
      return;
    }
    const paid = Number(form.paidAmount) || 0;
    const status = paid >= total && total > 0 ? 'paid' : paid > 0 ? 'partial' : 'unpaid';
    const number = `INV-${new Date().getFullYear()}-${String(data.invoices.length + 1).padStart(3, '0')}`;
    addInvoiceWithLinks(
      {
        number,
        date: form.date,
        dueDate: form.dueDate,
        customerId: form.customerId,
        currency: form.currency,
        status,
        discount: Number(form.discount) || 0,
        taxRate: 0,
        notes: form.notes,
        items: validItems,
        paidAmount: paid,
        total,
        attachments: form.attachments,
      },
      form.cashboxId
    );
    setModalOpen(false);
  };

  const confirmPayment = () => {
    if (!payModal || Number(payAmount) <= 0) return;
    const amt = Number(payAmount);
    mutate((prev) => {
      const nextInvoices = prev.invoices.map((i) => {
        if (i.id !== payModal.id) return i;
        const newPaid = (Number(i.paidAmount) || 0) + amt;
        return {
          ...i,
          paidAmount: newPaid,
          status: newPaid >= i.total ? 'paid' : 'partial',
        };
      });
      const vch = {
        id: genId('vch'),
        number: `RCV-${new Date().getFullYear()}-${String(prev.vouchers.filter((v) => v.type === 'receipt').length + 1).padStart(3, '0')}`,
        type: 'receipt',
        date: todayISO(),
        cashboxId: payCashbox,
        partyType: 'customer',
        partyId: payModal.customerId,
        invoiceId: payModal.id,
        amount: amt,
        currency: payModal.currency,
        method: 'نقدي',
        note: `سداد دفعة من فاتورة ${payModal.number}`,
      };
      return { ...prev, invoices: nextInvoices, vouchers: [vch, ...prev.vouchers] };
    });
    notify('تم تسجيل الدفعة وإصدار سند قبض آلي مرتبط بالصندوق');
    setPayModal(null);
  };

  const filtered = data.invoices.filter((inv) => {
    if (statusFilter !== 'all' && inv.status !== statusFilter) return false;
    const cus = data.customers.find((c) => c.id === inv.customerId);
    return `${inv.number} ${cus?.name || ''}`.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>المبيعات والفواتير وأوامر العمل</h1>
          <p className="page-subtitle">إصدار الفواتير مع منتقي المنتجات ومحدد أنواع الأخشاب وإرفاق الصور والملفات والربط المحاسبي التلقائي</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-cedar" onClick={openNew}>
            <Plus size={16} />
            إصدار فاتورة مبيعات
          </button>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="toolbar-group">
            <input className="input input-sm" style={{ width: 250 }} placeholder="بحث برقم الفاتورة أو العميل..." value={search} onChange={(e) => setSearch(e.target.value)} />
            <div className="tabs-bar">
              {[
                { id: 'all', label: 'الكل' },
                { id: 'paid', label: 'مدفوعة' },
                { id: 'partial', label: 'جزئية' },
                { id: 'unpaid', label: 'آجلة' },
              ].map((t) => (
                <button key={t.id} type="button" className={`tab-btn ${statusFilter === t.id ? 'active' : ''}`} onClick={() => setStatusFilter(t.id)}>
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>رقم الفاتورة</th>
                <th>العميل</th>
                <th>التاريخ</th>
                <th>المرفقات</th>
                <th>الإجمالي</th>
                <th>المدفوع</th>
                <th>المتبقي</th>
                <th>الحالة</th>
                <th>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((inv) => {
                const cus = data.customers.find((c) => c.id === inv.customerId);
                const remaining = Math.max(0, Number(inv.total) - Number(inv.paidAmount || 0));
                return (
                  <tr key={inv.id}>
                    <td><strong>{inv.number}</strong></td>
                    <td>{cus?.name || '—'}</td>
                    <td>{formatDate(inv.date)}</td>
                    <td>
                      {(inv.attachments || []).length > 0 ? (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setLightboxImg(inv.attachments[0].dataUrl)}
                        >
                          <Paperclip size={13} /> {inv.attachments.length}
                        </button>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>—</span>
                      )}
                    </td>
                    <td className="num"><strong>{formatMoney(inv.total, inv.currency, data.currencies)}</strong></td>
                    <td className="num" style={{ color: 'var(--cedar)' }}>{formatMoney(inv.paidAmount || 0, inv.currency, data.currencies)}</td>
                    <td className="num" style={{ color: remaining > 0 ? 'var(--danger)' : 'var(--text-muted)' }}>{formatMoney(remaining, inv.currency, data.currencies)}</td>
                    <td>
                      <span className={`badge ${inv.status === 'paid' ? 'badge-success' : inv.status === 'partial' ? 'badge-warning' : 'badge-danger'}`}>
                        {inv.status === 'paid' ? 'مدفوعة' : inv.status === 'partial' ? 'جزئية' : 'آجلة'}
                      </span>
                    </td>
                    <td>
                      <div className="actions-cell">
                        <button type="button" className="btn-icon" title="طباعة / تصميم الفاتورة" onClick={() => openDocument('sales_invoice', inv.id)}><Printer size={15} /></button>
                        {remaining > 0 && (
                          <button
                            type="button"
                            className="btn-icon"
                            title="تسجيل دفعة / سند قبض"
                            onClick={() => {
                              setPayModal(inv);
                              setPayAmount(remaining);
                              setPayCashbox(data.cashboxes[0]?.id || '');
                            }}
                          >
                            <Banknote size={15} />
                          </button>
                        )}
                        <button type="button" className="btn-icon danger" title="حذف" onClick={() => mutate((p) => ({ ...p, invoices: p.invoices.filter((x) => x.id !== inv.id) }))}><Trash2 size={15} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Invoice Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        size="wide"
        title="إصدار فاتورة مبيعات وأمر عمل"
        subtitle="مرتبطة آلياً بحساب العميل والمخزون والصندوق"
        footer={
          <>
            <button type="button" className="btn btn-cedar" onClick={saveInvoice}>اعتماد وحفظ الفاتورة</button>
            <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)} style={{ marginRight: 'auto' }}>إلغاء</button>
          </>
        }
      >
        <div className="form-grid-3" style={{ marginBottom: 14 }}>
          <div className="form-group">
            <label className="form-label">العميل</label>
            <select className="select" value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })}>
              {data.customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">تاريخ الفاتورة</label>
            <input type="date" className="input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">تاريخ الاستحقاق</label>
            <input type="date" className="input" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
          </div>
        </div>

        <div className="items-editor" style={{ marginBottom: 12 }}>
          <table>
            <thead>
              <tr>
                <th>منتقي الصنف / الخدمة</th>
                <th>الوصف</th>
                <th>نوع الخشب</th>
                <th>المقاس</th>
                <th style={{ width: 72 }}>الوحدة</th>
                <th style={{ width: 68 }}>الكمية</th>
                <th style={{ width: 92 }}>السعر</th>
                <th style={{ width: 38 }}></th>
              </tr>
            </thead>
            <tbody>
              {form.items.map((it) => (
                <tr key={it.id}>
                  <td>
                    <select className="select input-sm" value={it.productId} onChange={(e) => updateItem(it.id, 'productId', e.target.value)}>
                      <option value="">— مخصص —</option>
                      {data.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </td>
                  <td><input className="input input-sm" value={it.name} onChange={(e) => updateItem(it.id, 'name', e.target.value)} /></td>
                  <td>
                    <select className="select input-sm" value={it.woodType} onChange={(e) => updateItem(it.id, 'woodType', e.target.value)}>
                      {WOOD_TYPES.map((w) => <option key={w} value={w}>{w}</option>)}
                    </select>
                  </td>
                  <td><input className="input input-sm" value={it.dimensions || ''} placeholder="90×215" onChange={(e) => updateItem(it.id, 'dimensions', e.target.value)} /></td>
                  <td>
                    <select className="select input-sm" value={it.unit} onChange={(e) => updateItem(it.id, 'unit', e.target.value)}>
                      {MEASUREMENT_UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                    </select>
                  </td>
                  <td><input type="number" step="0.01" className="input input-sm" value={it.qty} onChange={(e) => updateItem(it.id, 'qty', e.target.value)} /></td>
                  <td><input type="number" className="input input-sm" value={it.price} onChange={(e) => updateItem(it.id, 'price', e.target.value)} /></td>
                  <td>
                    <button type="button" className="btn-icon danger" onClick={() => setForm({ ...form, items: form.items.length > 1 ? form.items.filter((x) => x.id !== it.id) : form.items })}><Trash2 size={14} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <button type="button" className="btn btn-secondary btn-sm" style={{ marginBottom: 14 }} onClick={() => setForm({ ...form, items: [...form.items, emptyItem()] })}>
          <Plus size={14} /> إضافة بند
        </button>

        <div className="form-group" style={{ marginBottom: 14 }}>
          <label className="form-label">إرفاق صور أو رسومات هندسية للطلب</label>
          <input type="file" accept="image/*,.pdf" multiple className="input" onChange={handleAttach} />
          {form.attachments.length > 0 && (
            <div className="attachments-grid">
              {form.attachments.map((att) => (
                <div className="attachment-thumb" key={att.id}>
                  <img src={att.dataUrl} alt={att.name} />
                  <button type="button" className="attachment-remove" onClick={() => setForm((p) => ({ ...p, attachments: p.attachments.filter((x) => x.id !== att.id) }))}>
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="grid-2">
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">العملة</label>
              <select className="select" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
                {data.currencies.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">الصندوق المستلم للدفعة</label>
              <select className="select" value={form.cashboxId} onChange={(e) => setForm({ ...form, cashboxId: e.target.value })}>
                {data.cashboxes.map((cb) => <option key={cb.id} value={cb.id}>{cb.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">الخصم</label>
              <input type="number" className="input" value={form.discount} onChange={(e) => setForm({ ...form, discount: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">الدفعة المستلمة الآن</label>
              <div className="input-with-btn">
                <input type="number" className="input" value={form.paidAmount} onChange={(e) => setForm({ ...form, paidAmount: e.target.value })} />
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setForm({ ...form, paidAmount: total })}>كامل</button>
              </div>
            </div>
          </div>

          <div className="summary-box">
            <div className="summary-row"><span>المجموع الفرعي</span><strong className="num">{formatMoney(subtotal, form.currency, data.currencies)}</strong></div>
            <div className="summary-row"><span>الخصم</span><strong className="num">{formatMoney(form.discount, form.currency, data.currencies)}</strong></div>
            <div className="summary-row total"><span>صافي الفاتورة</span><span className="num">{formatMoney(total, form.currency, data.currencies)}</span></div>
            <div className="summary-row"><span>المتبقي</span><strong className="num" style={{ color: total - form.paidAmount > 0 ? 'var(--danger)' : 'var(--cedar)' }}>{formatMoney(Math.max(0, total - form.paidAmount), form.currency, data.currencies)}</strong></div>
          </div>
        </div>
      </Modal>

      {/* Record Payment Modal */}
      <Modal
        open={Boolean(payModal)}
        onClose={() => setPayModal(null)}
        size="narrow"
        title="تسجيل دفعة وإصدار سند قبض"
        subtitle={payModal ? `فاتورة ${payModal.number}` : ''}
        footer={
          <>
            <button type="button" className="btn btn-cedar" onClick={confirmPayment}>تأكيد القبض</button>
            <button type="button" className="btn btn-ghost" onClick={() => setPayModal(null)} style={{ marginRight: 'auto' }}>إلغاء</button>
          </>
        }
      >
        <div className="form-group" style={{ marginBottom: 12 }}>
          <label className="form-label">المبلغ المقبوض</label>
          <input type="number" className="input" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">إيداع في صندوق / بنك</label>
          <select className="select" value={payCashbox} onChange={(e) => setPayCashbox(e.target.value)}>
            {data.cashboxes.map((cb) => <option key={cb.id} value={cb.id}>{cb.name}</option>)}
          </select>
        </div>
      </Modal>

      {/* Lightbox */}
      <Modal open={Boolean(lightboxImg)} onClose={() => setLightboxImg(null)} title="معاينة مرفق الطلب">
        {lightboxImg && <img src={lightboxImg} alt="مرفق الطلب" style={{ width: '100%', borderRadius: 'var(--radius-sm)' }} />}
      </Modal>
    </div>
  );
}
