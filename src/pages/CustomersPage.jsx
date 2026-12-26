import { useState } from 'react';
import { Plus, ContactRound, FileSpreadsheet, Printer, Edit2, Trash2 } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { Modal } from '../components/Modal';
import { genId, formatMoney, formatDate, pickPhoneFromContacts } from '../utils/format';
import { tafqeet } from '../utils/tafqeet';

export function CustomersPage() {
  const { data, computed, mutate, notify, openDocument } = useApp();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [statementCustomer, setStatementCustomer] = useState(null);
  const [form, setForm] = useState({ name: '', phone: '', city: 'صنعاء', address: '', openingBalance: 0, creditLimit: 2000000, notes: '' });

  if (!data || !computed) return null;
  const base = data.company.baseCurrency || 'YER';

  const openNew = () => {
    setEditing(null);
    setForm({ name: '', phone: '', city: 'صنعاء', address: '', openingBalance: 0, creditLimit: 2000000, notes: '' });
    setModalOpen(true);
  };

  const handlePickContact = async () => {
    const res = await pickPhoneFromContacts();
    if (!res.supported) {
      notify('ميزة اختيار جهات الاتصال مدعومة على متصفحات الجوال (Chrome/Android)', 'warning');
      return;
    }
    if (!res.cancelled) {
      setForm((prev) => ({
        ...prev,
        name: prev.name || res.name,
        phone: res.phone || prev.phone,
      }));
      notify('تم استيراد الرقم من جهات الاتصال');
    }
  };

  const saveCustomer = () => {
    if (!form.name.trim()) {
      notify('أدخل اسم العميل', 'warning');
      return;
    }
    if (editing) {
      mutate((p) => ({ ...p, customers: p.customers.map((c) => (c.id === editing ? { ...c, ...form, openingBalance: Number(form.openingBalance) || 0 } : c)) }));
      notify('تم تحديث بيانات العميل');
    } else {
      mutate((p) => ({ ...p, customers: [{ id: genId('cus'), ...form, openingBalance: Number(form.openingBalance) || 0 }, ...p.customers] }));
      notify('تم إضافة العميل بنجاح');
    }
    setModalOpen(false);
  };

  const getLedger = (cus) => {
    const entries = [];
    if (Number(cus.openingBalance) > 0) {
      entries.push({ date: '—', ref: 'افتتاحي', desc: 'رصيد افتتاحي', debit: Number(cus.openingBalance), credit: 0 });
    }
    data.invoices.filter((i) => i.customerId === cus.id).forEach((i) => {
      entries.push({ date: i.date, ref: i.number, desc: `فاتورة مبيعات (${i.items.length} بند)`, debit: computed.toBase(i.total, i.currency), credit: 0 });
    });
    data.vouchers.filter((v) => v.type === 'receipt' && v.partyType === 'customer' && v.partyId === cus.id).forEach((v) => {
      entries.push({ date: v.date, ref: v.number, desc: v.note || 'سند قبض', debit: 0, credit: computed.toBase(v.amount, v.currency) });
    });
    entries.sort((a, b) => (a.date === '—' ? -1 : b.date === '—' ? 1 : a.date.localeCompare(b.date)));
    let running = 0;
    return entries.map((e) => {
      running += e.debit - e.credit;
      return { ...e, balance: running };
    });
  };

  const filtered = data.customers.filter((c) => `${c.name} ${c.phone} ${c.city}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>العملاء وكشوف الحسابات</h1>
          <p className="page-subtitle">إدارة بيانات العملاء والأرصدة الافتتاحية والحالية مع البحث الذكي واستيراد الرقم من جهات الاتصال</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-primary" onClick={openNew}>
            <Plus size={16} /> إضافة عميل
          </button>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <input className="input input-sm" style={{ maxWidth: 280 }} placeholder="بحث بالاسم، الهاتف، أو المدينة..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>العميل</th>
                <th>رقم الهاتف</th>
                <th>العنوان</th>
                <th>الرصيد الافتتاحي</th>
                <th>الرصيد الحالي</th>
                <th>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((cus) => {
                const bal = computed.customerBalances[cus.id] || 0;
                return (
                  <tr key={cus.id}>
                    <td>
                      <strong>{cus.name}</strong>
                      {cus.notes && <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{cus.notes}</div>}
                    </td>
                    <td className="num">{cus.phone}</td>
                    <td>{cus.city} — {cus.address}</td>
                    <td className="num">{formatMoney(cus.openingBalance, base, data.currencies)}</td>
                    <td className="num">
                      <strong style={{ color: bal > 0 ? 'var(--danger)' : 'var(--cedar)' }}>
                        {formatMoney(bal, base, data.currencies)}
                      </strong>
                    </td>
                    <td>
                      <div className="actions-cell">
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setStatementCustomer(cus)}>
                          <FileSpreadsheet size={14} /> كشف حساب
                        </button>
                        <button type="button" className="btn-icon" title="طباعة الكشف" onClick={() => openDocument('customer_statement', cus.id)}><Printer size={15} /></button>
                        <button type="button" className="btn-icon" onClick={() => { setEditing(cus.id); setForm({ ...cus }); setModalOpen(true); }}><Edit2 size={15} /></button>
                        <button type="button" className="btn-icon danger" onClick={() => mutate((p) => ({ ...p, customers: p.customers.filter((x) => x.id !== cus.id) }))}><Trash2 size={15} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'تعديل بيانات العميل' : 'إضافة عميل جديد'}
        footer={
          <>
            <button type="button" className="btn btn-primary" onClick={saveCustomer}>حفظ</button>
            <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)} style={{ marginRight: 'auto' }}>إلغاء</button>
          </>
        }
      >
        <div className="form-grid">
          <div className="form-group span-2">
            <label className="form-label">اسم العميل أو الشركة</label>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">رقم الهاتف</label>
            <div className="input-with-btn">
              <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              <button type="button" className="btn btn-secondary btn-sm" title="اختيار من جهات الاتصال" onClick={handlePickContact}>
                <ContactRound size={15} />
              </button>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">المدينة</label>
            <input className="input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          </div>
          <div className="form-group span-2">
            <label className="form-label">العنوان التفصيلي</label>
            <input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">الرصيد الافتتاحي ({base})</label>
            <input type="number" className="input" value={form.openingBalance} onChange={(e) => setForm({ ...form, openingBalance: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">سقف الائتمان</label>
            <input type="number" className="input" value={form.creditLimit} onChange={(e) => setForm({ ...form, creditLimit: e.target.value })} />
          </div>
          <div className="form-group span-2">
            <label className="form-label">ملاحظات</label>
            <textarea className="textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
        </div>
      </Modal>

      {/* Statement Modal */}
      <Modal
        open={Boolean(statementCustomer)}
        onClose={() => setStatementCustomer(null)}
        size="wide"
        title={statementCustomer ? `كشف حساب العميل: ${statementCustomer.name}` : ''}
        subtitle="الرصيد التراكمي والتفقيط التلقائي"
        footer={
          statementCustomer && (
            <>
              <button type="button" className="btn btn-primary" onClick={() => { const id = statementCustomer.id; setStatementCustomer(null); openDocument('customer_statement', id); }}>
                <Printer size={15} /> فتح في مصمم المستندات للطباعة
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setStatementCustomer(null)} style={{ marginRight: 'auto' }}>إغلاق</button>
            </>
          )
        }
      >
        {statementCustomer && (() => {
          const rows = getLedger(statementCustomer);
          const finalBal = rows.length ? rows[rows.length - 1].balance : 0;
          return (
            <div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>التاريخ</th>
                      <th>المرجع</th>
                      <th>البيان</th>
                      <th>مدين (عليه)</th>
                      <th>دائن (له)</th>
                      <th>الرصيد التراكمي</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, idx) => (
                      <tr key={idx}>
                        <td>{r.date === '—' ? '—' : formatDate(r.date)}</td>
                        <td><strong>{r.ref}</strong></td>
                        <td>{r.desc}</td>
                        <td className="num">{r.debit ? formatMoney(r.debit, base, data.currencies) : '—'}</td>
                        <td className="num" style={{ color: 'var(--cedar)' }}>{r.credit ? formatMoney(r.credit, base, data.currencies) : '—'}</td>
                        <td className="num"><strong>{formatMoney(r.balance, base, data.currencies)}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="summary-box" style={{ marginTop: 14 }}>
                <div className="summary-row total" style={{ borderTop: 'none', paddingTop: 0, marginTop: 0 }}>
                  <span>الرصيد النهائي المستحق على العميل</span>
                  <span className="num">{formatMoney(finalBal, base, data.currencies)}</span>
                </div>
                <div style={{ fontSize: '0.88rem', color: 'var(--primary)', fontWeight: 600 }}>
                  التفقيط: {tafqeet(finalBal, base)}
                </div>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
