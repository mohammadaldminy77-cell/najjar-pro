import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { Modal } from '../components/Modal';
import { genId, todayISO, formatDate, formatMoney } from '../utils/format';

export function ExpensesAssetsPage() {
  const { data, mutate, notify } = useApp();
  const [tab, setTab] = useState('expenses');
  const [expModal, setExpModal] = useState(false);
  const [assetModal, setAssetModal] = useState(false);
  const [mntModal, setMntModal] = useState(false);

  const [expForm, setExpForm] = useState({ category: 'إيجار', description: '', amount: 0, currency: 'YER', cashboxId: 'cb_workshop', note: '' });
  const [astForm, setAstForm] = useState({ name: '', category: 'آلات تقطيع', purchaseDate: todayISO(), purchaseValue: 0, status: 'excellent', location: 'الورشة الرئيسية', nextMaintenance: todayISO() });
  const [mntForm, setMntForm] = useState({ assetId: '', title: '', cost: 0, technician: '', status: 'scheduled', note: '' });

  if (!data) return null;
  const base = data.company.baseCurrency || 'YER';

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>المصروفات والأصول والصيانة</h1>
          <p className="page-subtitle">تسجيل المصروفات التشغيلية ومتابعة الآلات والمعدات وجدولة أعمال الصيانة الدورية</p>
        </div>
        <div className="page-actions">
          {tab === 'expenses' && <button type="button" className="btn btn-primary" onClick={() => setExpModal(true)}><Plus size={16} /> تسجيل مصروف</button>}
          {tab === 'assets' && <button type="button" className="btn btn-primary" onClick={() => setAssetModal(true)}><Plus size={16} /> إضافة أصل / معدة</button>}
          {tab === 'maintenance' && <button type="button" className="btn btn-primary" onClick={() => { setMntForm({ assetId: data.assets[0]?.id || '', title: '', cost: 0, technician: '', status: 'scheduled', note: '' }); setMntModal(true); }}><Plus size={16} /> تسجيل صيانة</button>}
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="tabs-bar">
            <button type="button" className={`tab-btn ${tab === 'expenses' ? 'active' : ''}`} onClick={() => setTab('expenses')}>المصروفات التشغيلية</button>
            <button type="button" className={`tab-btn ${tab === 'assets' ? 'active' : ''}`} onClick={() => setTab('assets')}>الأصول والمعدات</button>
            <button type="button" className={`tab-btn ${tab === 'maintenance' ? 'active' : ''}`} onClick={() => setTab('maintenance')}>سجل الصيانة</button>
          </div>
        </div>

        {tab === 'expenses' && (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>التاريخ</th><th>البند</th><th>البيان</th><th>الصندوق</th><th>المبلغ</th><th>حذف</th></tr></thead>
              <tbody>
                {data.expenses.map((e) => (
                  <tr key={e.id}>
                    <td>{formatDate(e.date)}</td>
                    <td><span className="badge badge-brass">{e.category}</span></td>
                    <td><strong>{e.description}</strong></td>
                    <td>{data.cashboxes.find((c) => c.id === e.cashboxId)?.name || '—'}</td>
                    <td className="num"><strong>{formatMoney(e.amount, e.currency, data.currencies)}</strong></td>
                    <td><button type="button" className="btn-icon danger" onClick={() => mutate((p) => ({ ...p, expenses: p.expenses.filter((x) => x.id !== e.id) }))}><Trash2 size={14} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'assets' && (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>الأصل / الماكينة</th><th>الفئة</th><th>الموقع</th><th>تاريخ الشراء</th><th>القيمة</th><th>الحالة</th><th>الصيانة القادمة</th></tr></thead>
              <tbody>
                {data.assets.map((a) => (
                  <tr key={a.id}>
                    <td><strong>{a.name}</strong></td>
                    <td>{a.category}</td>
                    <td>{a.location}</td>
                    <td>{formatDate(a.purchaseDate)}</td>
                    <td className="num">{formatMoney(a.purchaseValue, base, data.currencies)}</td>
                    <td>
                      <span className={`badge ${a.status === 'excellent' ? 'badge-success' : a.status === 'good' ? 'badge-info' : 'badge-warning'}`}>
                        {a.status === 'excellent' ? 'ممتازة' : a.status === 'good' ? 'جيدة' : 'تحتاج صيانة'}
                      </span>
                    </td>
                    <td>{formatDate(a.nextMaintenance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'maintenance' && (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>التاريخ</th><th>الماكينة / الأصل</th><th>وصف العمل</th><th>الفني</th><th>التكلفة</th><th>الحالة</th></tr></thead>
              <tbody>
                {data.maintenanceLogs.map((m) => (
                  <tr key={m.id}>
                    <td>{formatDate(m.date)}</td>
                    <td><strong>{data.assets.find((a) => a.id === m.assetId)?.name || '—'}</strong></td>
                    <td>{m.title}</td>
                    <td>{m.technician}</td>
                    <td className="num">{formatMoney(m.cost, base, data.currencies)}</td>
                    <td><span className={`badge ${m.status === 'done' ? 'badge-success' : 'badge-warning'}`}>{m.status === 'done' ? 'منجزة' : 'مجدولة'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={expModal} onClose={() => setExpModal(false)} size="narrow" title="تسجيل مصروف تشغيلي" footer={<><button type="button" className="btn btn-primary" onClick={() => { if (!expForm.description.trim() || !expForm.amount) return; mutate((p) => ({ ...p, expenses: [{ id: genId('exp'), date: todayISO(), ...expForm, amount: Number(expForm.amount) }, ...p.expenses] })); notify('تم تسجيل المصروف وخصمه من الصندوق'); setExpModal(false); }}>حفظ</button><button type="button" className="btn btn-ghost" onClick={() => setExpModal(false)} style={{ marginRight: 'auto' }}>إلغاء</button></>}>
        <div className="form-group" style={{ marginBottom: 10 }}><label className="form-label">الفئة</label><select className="select" value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })}>{['إيجار', 'كهرباء وديزل', 'نقل ومشوارات', 'صيانة', 'ضيافة ونظافة', 'أخرى'].map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
        <div className="form-group" style={{ marginBottom: 10 }}><label className="form-label">البيان</label><input className="input" value={expForm.description} onChange={(e) => setExpForm({ ...expForm, description: e.target.value })} /></div>
        <div className="form-group" style={{ marginBottom: 10 }}><label className="form-label">المبلغ</label><input type="number" className="input" value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })} /></div>
        <div className="form-group"><label className="form-label">الصرف من</label><select className="select" value={expForm.cashboxId} onChange={(e) => setExpForm({ ...expForm, cashboxId: e.target.value })}>{data.cashboxes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
      </Modal>

      <Modal open={assetModal} onClose={() => setAssetModal(false)} title="إضافة أصل أو ماكينة جديدة" footer={<><button type="button" className="btn btn-primary" onClick={() => { if (!astForm.name.trim()) return; mutate((p) => ({ ...p, assets: [{ id: genId('ast'), ...astForm, purchaseValue: Number(astForm.purchaseValue) || 0 }, ...p.assets] })); notify('تم إضافة الأصل'); setAssetModal(false); }}>حفظ</button><button type="button" className="btn btn-ghost" onClick={() => setAssetModal(false)} style={{ marginRight: 'auto' }}>إلغاء</button></>}>
        <div className="form-grid">
          <div className="form-group span-2"><label className="form-label">اسم الأصل / الآلة</label><input className="input" value={astForm.name} onChange={(e) => setAstForm({ ...astForm, name: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">الفئة</label><input className="input" value={astForm.category} onChange={(e) => setAstForm({ ...astForm, category: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">الموقع</label><input className="input" value={astForm.location} onChange={(e) => setAstForm({ ...astForm, location: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">قيمة الشراء</label><input type="number" className="input" value={astForm.purchaseValue} onChange={(e) => setAstForm({ ...astForm, purchaseValue: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">موعد الصيانة القادمة</label><input type="date" className="input" value={astForm.nextMaintenance} onChange={(e) => setAstForm({ ...astForm, nextMaintenance: e.target.value })} /></div>
        </div>
      </Modal>

      <Modal open={mntModal} onClose={() => setMntModal(false)} size="narrow" title="تسجيل عملية صيانة" footer={<><button type="button" className="btn btn-primary" onClick={() => { if (!mntForm.title.trim()) return; mutate((p) => ({ ...p, maintenanceLogs: [{ id: genId('mnt'), date: todayISO(), ...mntForm, cost: Number(mntForm.cost) || 0 }, ...p.maintenanceLogs] })); notify('تم تسجيل الصيانة'); setMntModal(false); }}>حفظ</button><button type="button" className="btn btn-ghost" onClick={() => setMntModal(false)} style={{ marginRight: 'auto' }}>إلغاء</button></>}>
        <div className="form-group" style={{ marginBottom: 10 }}><label className="form-label">الماكينة / الأصل</label><select className="select" value={mntForm.assetId} onChange={(e) => setMntForm({ ...mntForm, assetId: e.target.value })}>{data.assets.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
        <div className="form-group" style={{ marginBottom: 10 }}><label className="form-label">وصف الصيانة</label><input className="input" value={mntForm.title} onChange={(e) => setMntForm({ ...mntForm, title: e.target.value })} /></div>
        <div className="form-group" style={{ marginBottom: 10 }}><label className="form-label">التكلفة</label><input type="number" className="input" value={mntForm.cost} onChange={(e) => setMntForm({ ...mntForm, cost: e.target.value })} /></div>
        <div className="form-group"><label className="form-label">الفني / الورشة</label><input className="input" value={mntForm.technician} onChange={(e) => setMntForm({ ...mntForm, technician: e.target.value })} /></div>
      </Modal>
    </div>
  );
}
