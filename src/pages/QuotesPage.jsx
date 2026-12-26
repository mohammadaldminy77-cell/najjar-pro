import { useState } from 'react';
import { Plus, Trash2, Printer, ArrowRightLeft, Edit2 } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { Modal } from '../components/Modal';
import { genId, todayISO, formatDate, formatMoney, WOOD_TYPES, MEASUREMENT_UNITS } from '../utils/format';

const STATUS_MAP = {
  draft: { label: 'مسودة', cls: 'badge-neutral' },
  sent: { label: 'مُرسل', cls: 'badge-info' },
  approved: { label: 'مقبول', cls: 'badge-success' },
  rejected: { label: 'مرفوض', cls: 'badge-danger' },
  converted: { label: 'محوّل لفاتورة', cls: 'badge-brass' },
};

export function QuotesPage() {
  const { data, mutate, notify, openDocument, addInvoiceWithLinks } = useApp();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const emptyItem = () => ({
    id: genId('qi'),
    productId: '',
    name: '',
    woodType: WOOD_TYPES[0],
    color: 'جوزي طبيعي',
    dimensions: '',
    unit: 'م²',
    qty: 1,
    price: 0,
    discount: 0,
  });

  const [form, setForm] = useState({
    customerId: '',
    date: todayISO(),
    validUntil: todayISO(),
    currency: 'YER',
    status: 'draft',
    discount: 0,
    notes: '',
    items: [emptyItem()],
  });

  if (!data) return null;

  const openNew = () => {
    setEditing(null);
    setForm({
      customerId: data.customers[0]?.id || '',
      date: todayISO(),
      validUntil: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
      currency: data.company.baseCurrency || 'YER',
      status: 'sent',
      discount: 0,
      notes: 'يشمل التوريد والتركيب والدهان النهائي.',
      items: [emptyItem()],
    });
    setModalOpen(true);
  };

  const openEdit = (qt) => {
    setEditing(qt.id);
    setForm({ ...qt, items: qt.items.map((it) => ({ ...it })) });
    setModalOpen(true);
  };

  const subtotal = form.items.reduce((s, it) => s + (Number(it.qty) || 0) * (Number(it.price) || 0) - (Number(it.discount) || 0), 0);
  const total = Math.max(0, subtotal - (Number(form.discount) || 0));

  const saveQuote = () => {
    const validItems = form.items.filter((it) => it.name.trim());
    if (!validItems.length) {
      notify('أضف بنداً واحداً على الأقل في عرض السعر', 'warning');
      return;
    }
    if (editing) {
      mutate((prev) => ({
        ...prev,
        quotes: prev.quotes.map((q) => (q.id === editing ? { ...q, ...form, items: validItems, total } : q)),
      }));
      notify('تم تحديث عرض السعر بنجاح');
    } else {
      const number = `QT-${new Date().getFullYear()}-${String(data.quotes.length + 101).padStart(3, '0')}`;
      mutate((prev) => ({
        ...prev,
        quotes: [{ id: genId('qt'), number, ...form, items: validItems, total }, ...prev.quotes],
      }));
      notify(`تم إنشاء عرض السعر ${number}`);
    }
    setModalOpen(false);
  };

  const convertToInvoice = (qt) => {
    const number = `INV-${new Date().getFullYear()}-${String(data.invoices.length + 1).padStart(3, '0')}`;
    addInvoiceWithLinks(
      {
        number,
        date: todayISO(),
        dueDate: new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
        customerId: qt.customerId,
        currency: qt.currency,
        status: 'unpaid',
        discount: qt.discount || 0,
        taxRate: 0,
        notes: `محوّل من عرض السعر ${qt.number}. ${qt.notes || ''}`,
        items: qt.items.map((it) => ({ ...it, id: genId('it') })),
        paidAmount: 0,
        total: qt.total,
        attachments: [],
      },
      null
    );
    mutate((prev) => ({
      ...prev,
      quotes: prev.quotes.map((q) => (q.id === qt.id ? { ...q, status: 'converted' } : q)),
    }));
  };

  const deleteQuote = (id) => {
    mutate((prev) => ({ ...prev, quotes: prev.quotes.filter((q) => q.id !== id) }));
    notify('تم حذف عرض السعر', 'warning');
  };

  const filtered = data.quotes.filter((q) => {
    const cus = data.customers.find((c) => c.id === q.customerId);
    const str = `${q.number} ${cus?.name || ''}`.toLowerCase();
    return str.includes(search.toLowerCase());
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>عروض الأسعار</h1>
          <p className="page-subtitle">إعداد عروض أسعار احترافية بأنواع الأخشاب والمقاسات والألوان والخصومات مع التحويل المباشر لفاتورة</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-primary" onClick={openNew}>
            <Plus size={16} />
            إنشاء عرض سعر
          </button>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <input className="input input-sm" style={{ maxWidth: 280 }} placeholder="بحث برقم العرض أو العميل..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>الإجمالي: {filtered.length} عروض</span>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>رقم العرض</th>
                <th>العميل</th>
                <th>التاريخ</th>
                <th>صالح حتى</th>
                <th>عدد البنود</th>
                <th>الإجمالي</th>
                <th>الحالة</th>
                <th>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((q) => {
                const cus = data.customers.find((c) => c.id === q.customerId);
                const st = STATUS_MAP[q.status] || STATUS_MAP.draft;
                return (
                  <tr key={q.id}>
                    <td><strong>{q.number}</strong></td>
                    <td>{cus?.name || '—'}</td>
                    <td>{formatDate(q.date)}</td>
                    <td>{formatDate(q.validUntil)}</td>
                    <td>{q.items.length}</td>
                    <td className="num"><strong>{formatMoney(q.total, q.currency, data.currencies)}</strong></td>
                    <td><span className={`badge ${st.cls}`}>{st.label}</span></td>
                    <td>
                      <div className="actions-cell">
                        <button type="button" className="btn-icon" title="معاينة وطباعة" onClick={() => openDocument('quotation', q.id)}><Printer size={15} /></button>
                        {q.status !== 'converted' && (
                          <button type="button" className="btn-icon" title="تحويل إلى فاتورة مبيعات" onClick={() => convertToInvoice(q)}><ArrowRightLeft size={15} /></button>
                        )}
                        <button type="button" className="btn-icon" title="تعديل" onClick={() => openEdit(q)}><Edit2 size={15} /></button>
                        <button type="button" className="btn-icon danger" title="حذف" onClick={() => deleteQuote(q.id)}><Trash2 size={15} /></button>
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
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        size="wide"
        title={editing ? 'تعديل عرض السعر' : 'إنشاء عرض سعر جديد'}
        footer={
          <>
            <button type="button" className="btn btn-primary" onClick={saveQuote}>حفظ عرض السعر</button>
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
            <label className="form-label">التاريخ</label>
            <input type="date" className="input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">صالح حتى</label>
            <input type="date" className="input" value={form.validUntil} onChange={(e) => setForm({ ...form, validUntil: e.target.value })} />
          </div>
        </div>

        <div className="items-editor" style={{ marginBottom: 12 }}>
          <table>
            <thead>
              <tr>
                <th>الوصف / البند</th>
                <th>نوع الخشب</th>
                <th>اللون / التشطيب</th>
                <th>المقاس</th>
                <th style={{ width: 78 }}>الوحدة</th>
                <th style={{ width: 70 }}>الكمية</th>
                <th style={{ width: 95 }}>السعر</th>
                <th style={{ width: 42 }}></th>
              </tr>
            </thead>
            <tbody>
              {form.items.map((it) => (
                <tr key={it.id}>
                  <td><input className="input input-sm" value={it.name} placeholder="مثال: خزانة ملابس..." onChange={(e) => setForm({ ...form, items: form.items.map((x) => x.id === it.id ? { ...x, name: e.target.value } : x) })} /></td>
                  <td>
                    <select className="select input-sm" value={it.woodType} onChange={(e) => setForm({ ...form, items: form.items.map((x) => x.id === it.id ? { ...x, woodType: e.target.value } : x) })}>
                      {WOOD_TYPES.map((w) => <option key={w} value={w}>{w}</option>)}
                    </select>
                  </td>
                  <td><input className="input input-sm" value={it.color || ''} placeholder="لون..." onChange={(e) => setForm({ ...form, items: form.items.map((x) => x.id === it.id ? { ...x, color: e.target.value } : x) })} /></td>
                  <td><input className="input input-sm" value={it.dimensions || ''} placeholder="200×120" onChange={(e) => setForm({ ...form, items: form.items.map((x) => x.id === it.id ? { ...x, dimensions: e.target.value } : x) })} /></td>
                  <td>
                    <select className="select input-sm" value={it.unit} onChange={(e) => setForm({ ...form, items: form.items.map((x) => x.id === it.id ? { ...x, unit: e.target.value } : x) })}>
                      {MEASUREMENT_UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                    </select>
                  </td>
                  <td><input type="number" step="0.01" className="input input-sm" value={it.qty} onChange={(e) => setForm({ ...form, items: form.items.map((x) => x.id === it.id ? { ...x, qty: e.target.value } : x) })} /></td>
                  <td><input type="number" className="input input-sm" value={it.price} onChange={(e) => setForm({ ...form, items: form.items.map((x) => x.id === it.id ? { ...x, price: e.target.value } : x) })} /></td>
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

        <div className="grid-2">
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">العملة</label>
              <select className="select" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
                {data.currencies.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">الحالة</label>
              <select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                {Object.entries(STATUS_MAP).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">الخصم الإجمالي</label>
              <input type="number" className="input" value={form.discount} onChange={(e) => setForm({ ...form, discount: e.target.value })} />
            </div>
            <div className="form-group span-2">
              <label className="form-label">ملاحظات وشروط العرض</label>
              <textarea className="textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
          </div>

          <div className="summary-box">
            <div className="summary-row"><span>المجموع الفرعي</span><strong className="num">{formatMoney(subtotal, form.currency, data.currencies)}</strong></div>
            <div className="summary-row"><span>الخصم</span><strong className="num">{formatMoney(form.discount, form.currency, data.currencies)}</strong></div>
            <div className="summary-row total"><span>صافي عرض السعر</span><span className="num">{formatMoney(total, form.currency, data.currencies)}</span></div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
