import { useState } from 'react';
import { Plus, ContactRound, FileSpreadsheet, Printer, Edit2, Trash2 } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { Modal } from '../components/Modal';
import { genId, formatMoney, formatDate, pickPhoneFromContacts } from '../utils/format';
import { tafqeet } from '../utils/tafqeet';

export function SuppliersPage() {
  const { data, computed, mutate, notify, openDocument } = useApp();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [statementSup, setStatementSup] = useState(null);
  const [form, setForm] = useState({ name: '', phone: '', city: 'صنعاء', address: '', openingBalance: 0, notes: '' });

  if (!data || !computed) return null;
  const base = data.company.baseCurrency || 'YER';

  const handlePickContact = async () => {
    const res = await pickPhoneFromContacts();
    if (!res.supported) {
      notify('ميزة اختيار جهات الاتصال مدعومة على متصفحات الجوال الحديثة', 'warning');
      return;
    }
    if (!res.cancelled) setForm((p) => ({ ...p, name: p.name || res.name, phone: res.phone || p.phone }));
  };

  const saveSupplier = () => {
    if (!form.name.trim()) return;
    if (editing) {
      mutate((p) => ({ ...p, suppliers: p.suppliers.map((s) => (s.id === editing ? { ...s, ...form, openingBalance: Number(form.openingBalance) || 0 } : s)) }));
      notify('تم تحديث بيانات المورد');
    } else {
      mutate((p) => ({ ...p, suppliers: [{ id: genId('sup'), ...form, openingBalance: Number(form.openingBalance) || 0 }, ...p.suppliers] }));
      notify('تم إضافة المورد بنجاح');
    }
    setModalOpen(false);
  };

  const getLedger = (sup) => {
    const entries = [];
    if (Number(sup.openingBalance) > 0) entries.push({ date: '—', ref: 'افتتاحي', desc: 'رصيد افتتاحي', credit: Number(sup.openingBalance), debit: 0 });
    data.purchases.filter((p) => p.supplierId === sup.id).forEach((p) => {
      entries.push({ date: p.date, ref: p.number, desc: `فاتورة شراء خامات`, credit: computed.toBase(p.total, p.currency), debit: 0 });
    });
    data.vouchers.filter((v) => v.type === 'payment' && v.partyType === 'supplier' && v.partyId === sup.id).forEach((v) => {
      entries.push({ date: v.date, ref: v.number, desc: v.note || 'سند صرف', credit: 0, debit: computed.toBase(v.amount, v.currency) });
    });
    entries.sort((a, b) => (a.date === '—' ? -1 : b.date === '—' ? 1 : a.date.localeCompare(b.date)));
    let running = 0;
    return entries.map((e) => {
      running += e.credit - e.debit;
      return { ...e, balance: running };
    });
  };

  const filtered = data.suppliers.filter((s) => `${s.name} ${s.phone} ${s.city}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>الموردون وكشوف حساباتهم الرسمية</h1>
          <p className="page-subtitle">متابعة حسابات موردي الأخشاب والألواح والإكسسوارات مع الأرصدة والتفقيط</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-primary" onClick={() => { setEditing(null); setForm({ name: '', phone: '', city: 'صنعاء', address: '', openingBalance: 0, notes: '' }); setModalOpen(true); }}>
            <Plus size={16} /> إضافة مورد
          </button>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <input className="input input-sm" style={{ maxWidth: 280 }} placeholder="بحث عن مورد..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>المورد</th>
                <th>الهاتف</th>
                <th>المدينة والعنوان</th>
                <th>الرصيد الافتتاحي</th>
                <th>الرصيد المستحق له</th>
                <th>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((sup) => {
                const bal = computed.supplierBalances[sup.id] || 0;
                return (
                  <tr key={sup.id}>
                    <td><strong>{sup.name}</strong>{sup.notes && <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{sup.notes}</div>}</td>
                    <td className="num">{sup.phone}</td>
                    <td>{sup.city} — {sup.address}</td>
                    <td className="num">{formatMoney(sup.openingBalance, base, data.currencies)}</td>
                    <td className="num"><strong style={{ color: bal > 0 ? 'var(--warning)' : 'var(--cedar)' }}>{formatMoney(bal, base, data.currencies)}</strong></td>
                    <td>
                      <div className="actions-cell">
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setStatementSup(sup)}><FileSpreadsheet size={14} /> كشف حساب</button>
                        <button type="button" className="btn-icon" onClick={() => openDocument('supplier_statement', sup.id)}><Printer size={15} /></button>
                        <button type="button" className="btn-icon" onClick={() => { setEditing(sup.id); setForm({ ...sup }); setModalOpen(true); }}><Edit2 size={15} /></button>
                        <button type="button" className="btn-icon danger" onClick={() => mutate((p) => ({ ...p, suppliers: p.suppliers.filter((x) => x.id !== sup.id) }))}><Trash2 size={15} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'تعديل المورد' : 'إضافة مورد جديد'} footer={<><button type="button" className="btn btn-primary" onClick={saveSupplier}>حفظ</button><button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)} style={{ marginRight: 'auto' }}>إلغاء</button></>}>
        <div className="form-grid">
          <div className="form-group span-2"><label className="form-label">اسم المورد / الشركة</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="form-group">
            <label className="form-label">الهاتف</label>
            <div className="input-with-btn">
              <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              <button type="button" className="btn btn-secondary btn-sm" onClick={handlePickContact}><ContactRound size={15} /></button>
            </div>
          </div>
          <div className="form-group"><label className="form-label">المدينة</label><input className="input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
          <div className="form-group span-2"><label className="form-label">العنوان</label><input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">الرصيد الافتتاحي ({base})</label><input type="number" className="input" value={form.openingBalance} onChange={(e) => setForm({ ...form, openingBalance: e.target.value })} /></div>
          <div className="form-group span-2"><label className="form-label">ملاحظات</label><textarea className="textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
        </div>
      </Modal>

      <Modal
        open={Boolean(statementSup)}
        onClose={() => setStatementSup(null)}
        size="wide"
        title={statementSup ? `كشف حساب المورد: ${statementSup.name}` : ''}
        footer={statementSup && <><button type="button" className="btn btn-primary" onClick={() => { const id = statementSup.id; setStatementSup(null); openDocument('supplier_statement', id); }}><Printer size={15} /> طباعة الكشف الرسمي</button><button type="button" className="btn btn-ghost" onClick={() => setStatementSup(null)} style={{ marginRight: 'auto' }}>إغلاق</button></>}
      >
        {statementSup && (() => {
          const rows = getLedger(statementSup);
          const finalBal = rows.length ? rows[rows.length - 1].balance : 0;
          return (
            <div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr><th>التاريخ</th><th>المرجع</th><th>البيان</th><th>له (مشتريات)</th><th>مدفوع (صرف)</th><th>الرصيد التراكمي</th></tr></thead>
                  <tbody>
                    {rows.map((r, i) => (
                      <tr key={i}>
                        <td>{r.date === '—' ? '—' : formatDate(r.date)}</td>
                        <td><strong>{r.ref}</strong></td>
                        <td>{r.desc}</td>
                        <td className="num">{r.credit ? formatMoney(r.credit, base, data.currencies) : '—'}</td>
                        <td className="num" style={{ color: 'var(--cedar)' }}>{r.debit ? formatMoney(r.debit, base, data.currencies) : '—'}</td>
                        <td className="num"><strong>{formatMoney(r.balance, base, data.currencies)}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="summary-box" style={{ marginTop: 14 }}>
                <div className="summary-row total" style={{ borderTop: 'none', paddingTop: 0, marginTop: 0 }}>
                  <span>الرصيد النهائي المستحق للمورد</span>
                  <span className="num">{formatMoney(finalBal, base, data.currencies)}</span>
                </div>
                <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--primary)' }}>التفقيط: {tafqeet(finalBal, base)}</div>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
