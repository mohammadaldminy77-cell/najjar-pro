import { useState } from 'react';
import { Plus, Printer, LayoutGrid, List, Trash2 } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { Modal } from '../components/Modal';
import { genId, todayISO, formatDate, formatMoney } from '../utils/format';

const STAGES = [
  { id: 'new', label: 'جديد', progress: 10 },
  { id: 'measuring', label: 'رفع مقاسات', progress: 20 },
  { id: 'cutting', label: 'تقطيع', progress: 40 },
  { id: 'assembly', label: 'تجميع', progress: 60 },
  { id: 'painting', label: 'دهان وتشطيب', progress: 80 },
  { id: 'ready', label: 'جاهز للتسليم', progress: 95 },
  { id: 'delivered', label: 'تم التسليم', progress: 100 },
];

export function ProjectsPage() {
  const { data, mutate, notify, openDocument } = useApp();
  const [view, setView] = useState('kanban');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ title: '', customerId: '', stage: 'new', dueDate: todayISO(), budget: 0, estimatedCost: 0, leadWorkerId: '', notes: '' });

  if (!data) return null;
  const base = data.company.baseCurrency || 'YER';

  const changeStage = (id, stageId) => {
    const st = STAGES.find((s) => s.id === stageId);
    mutate((p) => ({
      ...p,
      projects: p.projects.map((pr) => (pr.id === id ? { ...pr, stage: stageId, progress: st?.progress ?? pr.progress } : pr)),
    }));
    notify(`تم نقل المشروع إلى مرحلة: ${st?.label || stageId}`);
  };

  const saveProject = () => {
    if (!form.title.trim()) return;
    const code = `PRJ-${new Date().getFullYear()}-${String(data.projects.length + 1).padStart(2, '0')}`;
    const st = STAGES.find((s) => s.id === form.stage);
    mutate((p) => ({
      ...p,
      projects: [{
        id: genId('prj'),
        code,
        ...form,
        startDate: todayISO(),
        progress: st?.progress || 10,
        budget: Number(form.budget) || 0,
        estimatedCost: Number(form.estimatedCost) || 0,
      }, ...p.projects],
    }));
    notify(`تم إنشاء أمر العمل ${code}`);
    setModalOpen(false);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>المشاريع والطلبات وأوامر التصنيع</h1>
          <p className="page-subtitle">متابعة مراحل تنفيذ المشاريع من رفع المقاسات وحتى التقطيع والتجميع والدهان والتسليم</p>
        </div>
        <div className="page-actions">
          <div className="tabs-bar">
            <button type="button" className={`tab-btn ${view === 'kanban' ? 'active' : ''}`} onClick={() => setView('kanban')}><LayoutGrid size={14} /></button>
            <button type="button" className={`tab-btn ${view === 'list' ? 'active' : ''}`} onClick={() => setView('list')}><List size={14} /></button>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => { setForm({ title: '', customerId: data.customers[0]?.id || '', stage: 'new', dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10), budget: 0, estimatedCost: 0, leadWorkerId: data.employees[0]?.id || '', notes: '' }); setModalOpen(true); }}>
            <Plus size={16} /> مشروع / أمر عمل جديد
          </button>
        </div>
      </div>

      {view === 'kanban' ? (
        <div className="kanban-board">
          {STAGES.filter((s) => s.id !== 'measuring' || data.projects.some((p) => p.stage === 'measuring')).map((stage) => {
            const list = data.projects.filter((p) => p.stage === stage.id);
            return (
              <div className="kanban-col" key={stage.id}>
                <div className="kanban-col-header">
                  <span>{stage.label}</span>
                  <span className="badge badge-neutral">{list.length}</span>
                </div>
                {list.map((prj) => {
                  const cus = data.customers.find((c) => c.id === prj.customerId);
                  return (
                    <div className="kanban-card" key={prj.id}>
                      {prj.image && <img src={prj.image} alt={prj.title} style={{ width: '100%', height: 105, objectFit: 'cover', borderRadius: 6 }} />}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="badge badge-primary">{prj.code}</span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{formatDate(prj.dueDate)}</span>
                      </div>
                      <strong style={{ fontSize: '0.9rem' }}>{prj.title}</strong>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{cus?.name || '—'}</div>
                      <div className="progress-track">
                        <div className={`progress-fill ${prj.progress >= 100 ? '' : 'brass'}`} style={{ width: `${prj.progress}%` }} />
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                        <select className="select input-sm" style={{ flex: 1 }} value={prj.stage} onChange={(e) => changeStage(prj.id, e.target.value)}>
                          {STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                        </select>
                        <button type="button" className="btn-icon" title="طباعة أمر العمل" onClick={() => openDocument('project_report', prj.id)}><Printer size={14} /></button>
                      </div>
                    </div>
                  );
                })}
                {list.length === 0 && <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center', padding: 14 }}>لا توجد مشاريع</div>}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>الكود</th><th>المشروع</th><th>العميل</th><th>المشرف</th><th>التسليم</th><th>قيمة العقد</th><th>التكلفة المقدرة</th><th>المرحلة</th><th>إجراءات</th></tr></thead>
              <tbody>
                {data.projects.map((prj) => {
                  const cus = data.customers.find((c) => c.id === prj.customerId);
                  const emp = data.employees.find((e) => e.id === prj.leadWorkerId);
                  return (
                    <tr key={prj.id}>
                      <td><strong>{prj.code}</strong></td>
                      <td>{prj.title}</td>
                      <td>{cus?.name || '—'}</td>
                      <td>{emp?.name || '—'}</td>
                      <td>{formatDate(prj.dueDate)}</td>
                      <td className="num">{formatMoney(prj.budget, base, data.currencies)}</td>
                      <td className="num">{formatMoney(prj.estimatedCost, base, data.currencies)}</td>
                      <td>
                        <select className="select input-sm" value={prj.stage} onChange={(e) => changeStage(prj.id, e.target.value)}>
                          {STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                        </select>
                      </td>
                      <td>
                        <div className="actions-cell">
                          <button type="button" className="btn-icon" onClick={() => openDocument('project_report', prj.id)}><Printer size={15} /></button>
                          <button type="button" className="btn-icon danger" onClick={() => mutate((p) => ({ ...p, projects: p.projects.filter((x) => x.id !== prj.id) }))}><Trash2 size={15} /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="إنشاء مشروع / أمر تصنيع جديد" footer={<><button type="button" className="btn btn-primary" onClick={saveProject}>حفظ المشروع</button><button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)} style={{ marginRight: 'auto' }}>إلغاء</button></>}>
        <div className="form-grid">
          <div className="form-group span-2"><label className="form-label">عنوان المشروع / الطلب</label><input className="input" placeholder="مثال: غرفة نوم رئيسية خشب زان..." value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">العميل</label><select className="select" value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })}>{data.customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <div className="form-group"><label className="form-label">الفني المشرف</label><select className="select" value={form.leadWorkerId} onChange={(e) => setForm({ ...form, leadWorkerId: e.target.value })}>{data.employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></div>
          <div className="form-group"><label className="form-label">المرحلة</label><select className="select" value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value })}>{STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></div>
          <div className="form-group"><label className="form-label">موعد التسليم</label><input type="date" className="input" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">قيمة العقد ({base})</label><input type="number" className="input" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">التكلفة التقديرية</label><input type="number" className="input" value={form.estimatedCost} onChange={(e) => setForm({ ...form, estimatedCost: e.target.value })} /></div>
          <div className="form-group span-2"><label className="form-label">تفاصيل وملاحظات التنفيذ</label><textarea className="textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
        </div>
      </Modal>
    </div>
  );
}
