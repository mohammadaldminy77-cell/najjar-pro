import { useState } from 'react';
import { Plus, CheckCircle2, Clock, Circle, Trash2 } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { Modal } from '../components/Modal';
import { genId, todayISO, formatDate } from '../utils/format';

const PRIORITIES = {
  urgent: { label: 'عاجلة', cls: 'badge-danger' },
  high: { label: 'عالية', cls: 'badge-warning' },
  medium: { label: 'متوسطة', cls: 'badge-info' },
  normal: { label: 'عادية', cls: 'badge-neutral' },
};

export function TasksPage() {
  const { data, mutate, notify } = useApp();
  const [statusFilter, setStatusFilter] = useState('all');
  const [workerFilter, setWorkerFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ title: '', projectId: '', workerId: '', priority: 'high', status: 'todo', dueDate: todayISO(), notes: '' });

  if (!data) return null;

  const saveTask = () => {
    if (!form.title.trim()) return;
    mutate((p) => ({ ...p, tasks: [{ id: genId('tsk'), ...form }, ...p.tasks] }));
    notify('تم إضافة المهمة اليومية للورشة');
    setModalOpen(false);
  };

  const toggleStatus = (task) => {
    const next = task.status === 'todo' ? 'in_progress' : task.status === 'in_progress' ? 'done' : 'todo';
    mutate((p) => ({ ...p, tasks: p.tasks.map((t) => (t.id === task.id ? { ...t, status: next } : t)) }));
  };

  const filtered = data.tasks.filter((t) => {
    if (statusFilter !== 'all' && t.status !== statusFilter) return false;
    if (workerFilter !== 'all' && t.workerId !== workerFilter) return false;
    return true;
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>التصنيع والإنتاج والمهام اليومية</h1>
          <p className="page-subtitle">توزيع وتنظيم الأعمال اليومية داخل الورشة ومتابعة تنفيذ كل فني وعامل</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-primary" onClick={() => { setForm({ title: '', projectId: data.projects[0]?.id || '', workerId: data.employees[0]?.id || '', priority: 'high', status: 'todo', dueDate: todayISO(), notes: '' }); setModalOpen(true); }}>
            <Plus size={16} /> مهمة جديدة
          </button>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="tabs-bar">
            {[{ id: 'all', label: 'الكل' }, { id: 'todo', label: 'قيد الانتظار' }, { id: 'in_progress', label: 'جاري التنفيذ' }, { id: 'done', label: 'مكتملة' }].map((tab) => (
              <button key={tab.id} type="button" className={`tab-btn ${statusFilter === tab.id ? 'active' : ''}`} onClick={() => setStatusFilter(tab.id)}>{tab.label}</button>
            ))}
          </div>
          <select className="select input-sm" style={{ width: 'auto' }} value={workerFilter} onChange={(e) => setWorkerFilter(e.target.value)}>
            <option value="all">جميع العمال</option>
            {data.employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>الحالة</th><th>المهمة</th><th>المشروع المرتبط</th><th>الفني المكلّف</th><th>الأولوية</th><th>الموعد</th><th>حذف</th></tr></thead>
            <tbody>
              {filtered.map((t) => {
                const emp = data.employees.find((e) => e.id === t.workerId);
                const prj = data.projects.find((p) => p.id === t.projectId);
                const pr = PRIORITIES[t.priority] || PRIORITIES.normal;
                return (
                  <tr key={t.id}>
                    <td>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => toggleStatus(t)}>
                        {t.status === 'done' ? <CheckCircle2 size={14} style={{ color: 'var(--cedar)' }} /> : t.status === 'in_progress' ? <Clock size={14} style={{ color: 'var(--brass)' }} /> : <Circle size={14} />}
                        {t.status === 'done' ? 'مكتملة' : t.status === 'in_progress' ? 'جارية' : 'مجدولة'}
                      </button>
                    </td>
                    <td>
                      <strong style={{ textDecoration: t.status === 'done' ? 'line-through' : 'none', opacity: t.status === 'done' ? 0.65 : 1 }}>{t.title}</strong>
                      {t.notes && <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{t.notes}</div>}
                    </td>
                    <td>{prj ? prj.title : 'عمل عام بالورشة'}</td>
                    <td>{emp?.name || '—'}</td>
                    <td><span className={`badge ${pr.cls}`}>{pr.label}</span></td>
                    <td>{formatDate(t.dueDate)}</td>
                    <td><button type="button" className="btn-icon danger" onClick={() => mutate((p) => ({ ...p, tasks: p.tasks.filter((x) => x.id !== t.id) }))}><Trash2 size={15} /></button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="إضافة مهمة إنتاج يومية" footer={<><button type="button" className="btn btn-primary" onClick={saveTask}>حفظ المهمة</button><button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)} style={{ marginRight: 'auto' }}>إلغاء</button></>}>
        <div className="form-grid">
          <div className="form-group span-2"><label className="form-label">وصف المهمة</label><input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">المشروع</label><select className="select" value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })}><option value="">عام</option>{data.projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></div>
          <div className="form-group"><label className="form-label">الفني المكلّف</label><select className="select" value={form.workerId} onChange={(e) => setForm({ ...form, workerId: e.target.value })}>{data.employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></div>
          <div className="form-group"><label className="form-label">الأولوية</label><select className="select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>{Object.entries(PRIORITIES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></div>
          <div className="form-group"><label className="form-label">تاريخ الإنجاز</label><input type="date" className="input" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></div>
          <div className="form-group span-2"><label className="form-label">ملاحظات الخامات / المقاسات</label><textarea className="textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
        </div>
      </Modal>
    </div>
  );
}
