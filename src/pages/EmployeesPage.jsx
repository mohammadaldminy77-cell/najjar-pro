import { useState } from 'react';
import { Plus, Banknote, CalendarCheck, Trash2 } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { Modal } from '../components/Modal';
import { genId, todayISO, formatDate, formatMoney } from '../utils/format';

export function EmployeesPage() {
  const { data, mutate, notify } = useApp();
  const [tab, setTab] = useState('employees');
  const [empModal, setEmpModal] = useState(false);
  const [payModal, setPayModal] = useState(null);
  const [attDate, setAttDate] = useState(todayISO());
  const [form, setForm] = useState({ name: '', role: 'نجار أول', phone: '', wageType: 'daily', wageRate: 12000, monthlyBase: 300000 });
  const [payForm, setPayForm] = useState({ amount: 0, type: 'advance', cashboxId: 'cb_workshop', note: '' });

  if (!data) return null;
  const base = data.company.baseCurrency || 'YER';

  const saveEmployee = () => {
    if (!form.name.trim()) return;
    mutate((p) => ({
      ...p,
      employees: [{ id: genId('emp'), ...form, wageRate: Number(form.wageRate) || 0, monthlyBase: Number(form.monthlyBase) || 0, joinDate: todayISO(), active: true }, ...p.employees],
    }));
    notify('تم إضافة الموظف / الفني بنجاح');
    setEmpModal(false);
  };

  const setAttendanceStatus = (employeeId, status) => {
    mutate((p) => {
      const existing = p.attendance.find((a) => a.date === attDate && a.employeeId === employeeId);
      if (existing) {
        return { ...p, attendance: p.attendance.map((a) => (a.id === existing.id ? { ...a, status } : a)) };
      }
      return {
        ...p,
        attendance: [{ id: genId('attd'), date: attDate, employeeId, status, checkIn: status === 'present' ? '08:00' : '09:00', checkOut: '17:00', note: '' }, ...p.attendance],
      };
    });
    notify('تم تحديث سجل الحضور');
  };

  const confirmWagePayment = () => {
    if (!payModal || Number(payForm.amount) <= 0) return;
    mutate((p) => ({
      ...p,
      wagePayments: [{ id: genId('wp'), date: todayISO(), employeeId: payModal.id, amount: Number(payForm.amount), type: payForm.type, cashboxId: payForm.cashboxId, note: payForm.note || `${payForm.type === 'advance' ? 'سلفة' : 'راتب'} — ${payModal.name}` }, ...p.wagePayments],
    }));
    notify(`تم صرف الدفعة للموظف ${payModal.name} وخصمها من الصندوق`);
    setPayModal(null);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>الموظفون والحضور والأجور</h1>
          <p className="page-subtitle">إدارة طاقم الورشة، تسجيل الحضور والانصراف اليومي، وصرف السُلف والأجور المرتبطة بالصندوق</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-primary" onClick={() => { setForm({ name: '', role: 'نجار', phone: '', wageType: 'daily', wageRate: 12000, monthlyBase: 300000 }); setEmpModal(true); }}>
            <Plus size={16} /> إضافة موظف / عامل
          </button>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="tabs-bar">
            <button type="button" className={`tab-btn ${tab === 'employees' ? 'active' : ''}`} onClick={() => setTab('employees')}>الموظفون والمستحقات</button>
            <button type="button" className={`tab-btn ${tab === 'attendance' ? 'active' : ''}`} onClick={() => setTab('attendance')}><CalendarCheck size={14} style={{ marginLeft: 4 }} />الحضور والانصراف</button>
            <button type="button" className={`tab-btn ${tab === 'payments' ? 'active' : ''}`} onClick={() => setTab('payments')}>سجل السُلف والأجور</button>
          </div>
          {tab === 'attendance' && <input type="date" className="input input-sm" style={{ width: 'auto' }} value={attDate} onChange={(e) => setAttDate(e.target.value)} />}
        </div>

        {tab === 'employees' && (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>الاسم</th><th>الوظيفة</th><th>الهاتف</th><th>نظام الأجر</th><th>الراتب / الأساسي</th><th>المدفوع/سلف</th><th>المستحق المتبقي</th><th>إجراءات</th></tr></thead>
              <tbody>
                {data.employees.map((emp) => {
                  const paid = data.wagePayments.filter((w) => w.employeeId === emp.id).reduce((s, w) => s + Number(w.amount || 0), 0);
                  const due = Math.max(0, Number(emp.monthlyBase || 0) - paid);
                  return (
                    <tr key={emp.id}>
                      <td><strong>{emp.name}</strong></td>
                      <td>{emp.role}</td>
                      <td className="num">{emp.phone}</td>
                      <td><span className="badge badge-neutral">{emp.wageType === 'daily' ? 'يومي' : 'شهري'}</span></td>
                      <td className="num">{formatMoney(emp.monthlyBase, base, data.currencies)}</td>
                      <td className="num" style={{ color: 'var(--warning)' }}>{formatMoney(paid, base, data.currencies)}</td>
                      <td className="num"><strong style={{ color: 'var(--cedar)' }}>{formatMoney(due, base, data.currencies)}</strong></td>
                      <td>
                        <div className="actions-cell">
                          <button type="button" className="btn btn-cedar btn-sm" onClick={() => { setPayModal(emp); setPayForm({ amount: due || emp.wageRate, type: 'salary', cashboxId: data.cashboxes[1]?.id || data.cashboxes[0]?.id, note: '' }); }}>
                            <Banknote size={14} /> صرف
                          </button>
                          <button type="button" className="btn-icon danger" onClick={() => mutate((p) => ({ ...p, employees: p.employees.filter((x) => x.id !== emp.id) }))}><Trash2 size={14} /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'attendance' && (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>الموظف</th><th>التخصص</th><th>حالة اليوم ({formatDate(attDate)})</th><th>تسجيل سريع</th></tr></thead>
              <tbody>
                {data.employees.map((emp) => {
                  const rec = data.attendance.find((a) => a.date === attDate && a.employeeId === emp.id);
                  const st = rec?.status || 'none';
                  return (
                    <tr key={emp.id}>
                      <td><strong>{emp.name}</strong></td>
                      <td>{emp.role}</td>
                      <td>
                        <span className={`badge ${st === 'present' ? 'badge-success' : st === 'late' ? 'badge-warning' : st === 'absent' ? 'badge-danger' : 'badge-neutral'}`}>
                          {st === 'present' ? 'حاضر' : st === 'late' ? 'متأخر' : st === 'absent' ? 'غائب' : st === 'leave' ? 'إجازة' : 'لم يُسجّل'}
                        </span>
                      </td>
                      <td>
                        <div className="actions-cell">
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAttendanceStatus(emp.id, 'present')}>حاضر</button>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAttendanceStatus(emp.id, 'late')}>متأخر</button>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAttendanceStatus(emp.id, 'absent')}>غائب</button>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAttendanceStatus(emp.id, 'leave')}>إجازة</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'payments' && (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>التاريخ</th><th>الموظف</th><th>النوع</th><th>الصندوق</th><th>المبلغ</th><th>ملاحظة</th></tr></thead>
              <tbody>
                {data.wagePayments.map((w) => {
                  const emp = data.employees.find((e) => e.id === w.employeeId);
                  const cb = data.cashboxes.find((c) => c.id === w.cashboxId);
                  return (
                    <tr key={w.id}>
                      <td>{formatDate(w.date)}</td>
                      <td><strong>{emp?.name || '—'}</strong></td>
                      <td><span className={`badge ${w.type === 'advance' ? 'badge-warning' : 'badge-success'}`}>{w.type === 'advance' ? 'سلفة' : 'راتب / أجر'}</span></td>
                      <td>{cb?.name || '—'}</td>
                      <td className="num"><strong>{formatMoney(w.amount, base, data.currencies)}</strong></td>
                      <td>{w.note}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={empModal} onClose={() => setEmpModal(false)} title="إضافة موظف / فني جديد" footer={<><button type="button" className="btn btn-primary" onClick={saveEmployee}>حفظ</button><button type="button" className="btn btn-ghost" onClick={() => setEmpModal(false)} style={{ marginRight: 'auto' }}>إلغاء</button></>}>
        <div className="form-grid">
          <div className="form-group span-2"><label className="form-label">الاسم الكامل</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">الوظيفة / التخصص</label><input className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">رقم الهاتف</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">نظام الأجر</label><select className="select" value={form.wageType} onChange={(e) => setForm({ ...form, wageType: e.target.value })}><option value="daily">أجر يومي</option><option value="monthly">راتب شهري</option></select></div>
          <div className="form-group"><label className="form-label">الأجر اليومي</label><input type="number" className="input" value={form.wageRate} onChange={(e) => setForm({ ...form, wageRate: e.target.value })} /></div>
          <div className="form-group span-2"><label className="form-label">الأساسي الشهري / سقف المستحق ({base})</label><input type="number" className="input" value={form.monthlyBase} onChange={(e) => setForm({ ...form, monthlyBase: e.target.value })} /></div>
        </div>
      </Modal>

      <Modal open={Boolean(payModal)} onClose={() => setPayModal(null)} size="narrow" title={`صرف أجر / سلفة — ${payModal?.name || ''}`} footer={<><button type="button" className="btn btn-cedar" onClick={confirmWagePayment}>تأكيد الصرف</button><button type="button" className="btn btn-ghost" onClick={() => setPayModal(null)} style={{ marginRight: 'auto' }}>إلغاء</button></>}>
        <div className="form-group" style={{ marginBottom: 10 }}>
          <label className="form-label">النوع</label>
          <select className="select" value={payForm.type} onChange={(e) => setPayForm({ ...payForm, type: e.target.value })}><option value="advance">سلفة</option><option value="salary">راتب / أجر</option></select>
        </div>
        <div className="form-group" style={{ marginBottom: 10 }}>
          <label className="form-label">المبلغ ({base})</label>
          <input type="number" className="input" value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} />
        </div>
        <div className="form-group" style={{ marginBottom: 10 }}>
          <label className="form-label">الصرف من</label>
          <select className="select" value={payForm.cashboxId} onChange={(e) => setPayForm({ ...payForm, cashboxId: e.target.value })}>{data.cashboxes.map((cb) => <option key={cb.id} value={cb.id}>{cb.name}</option>)}</select>
        </div>
        <div className="form-group">
          <label className="form-label">ملاحظة</label>
          <input className="input" value={payForm.note} onChange={(e) => setPayForm({ ...payForm, note: e.target.value })} />
        </div>
      </Modal>
    </div>
  );
}
