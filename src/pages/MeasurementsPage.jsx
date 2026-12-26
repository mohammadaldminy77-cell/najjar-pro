import { useState } from 'react';
import { Plus, Trash2, Printer, CheckCircle2, Edit2 } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { Modal } from '../components/Modal';
import { genId, todayISO, formatDate, WOOD_TYPES, MEASUREMENT_UNITS } from '../utils/format';

export function MeasurementsPage() {
  const { data, mutate, notify, openDocument } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const emptyRow = () => ({
    id: genId('mr'),
    location: 'المطبخ الرئيسي',
    item: '',
    woodType: WOOD_TYPES[0],
    length: 1,
    width: 0.6,
    height: 1,
    count: 1,
    unit: 'م²',
    area: 1,
    unitPrice: 0,
  });

  const [form, setForm] = useState({
    customerId: '',
    siteName: '',
    date: todayISO(),
    status: 'pending',
    notes: '',
    rows: [emptyRow()],
  });

  if (!data) return null;

  const calcArea = (r) => {
    const l = Number(r.length) || 0;
    const w = Number(r.width) || 0;
    const h = Number(r.height) || 0;
    const c = Number(r.count) || 1;
    if (r.unit === 'م³') return Number((l * w * h * c).toFixed(2));
    if (r.unit === 'م.ط' || r.unit === 'متر') return Number((l * c).toFixed(2));
    return Number((l * (h > 0 ? h : w || 1) * c).toFixed(2));
  };

  const openNew = () => {
    setEditing(null);
    setForm({
      customerId: data.customers[0]?.id || '',
      siteName: '',
      date: todayISO(),
      status: 'pending',
      notes: '',
      rows: [emptyRow()],
    });
    setModalOpen(true);
  };

  const openEdit = (ms) => {
    setEditing(ms.id);
    setForm({ ...ms, rows: ms.rows.map((r) => ({ ...r })) });
    setModalOpen(true);
  };

  const updateRow = (id, field, val) => {
    setForm((prev) => ({
      ...prev,
      rows: prev.rows.map((r) => {
        if (r.id !== id) return r;
        const next = { ...r, [field]: val };
        next.area = calcArea(next);
        return next;
      }),
    }));
  };

  const saveMeasurement = () => {
    const validRows = form.rows.filter((r) => r.item.trim() || r.location.trim());
    if (!validRows.length) {
      notify('أضف قياساً واحداً على الأقل', 'warning');
      return;
    }
    if (editing) {
      mutate((prev) => ({
        ...prev,
        measurements: prev.measurements.map((m) => (m.id === editing ? { ...m, ...form, rows: validRows } : m)),
      }));
      notify('تم تحديث كشف المقاسات');
    } else {
      const number = `MS-${new Date().getFullYear()}-${String(data.measurements.length + 16).padStart(3, '0')}`;
      mutate((prev) => ({
        ...prev,
        measurements: [{ id: genId('ms'), number, ...form, rows: validRows }, ...prev.measurements],
      }));
      notify(`تم حفظ كشف المقاسات ${number}`);
    }
    setModalOpen(false);
  };

  const approveSheet = (id) => {
    mutate((prev) => ({
      ...prev,
      measurements: prev.measurements.map((m) => (m.id === id ? { ...m, status: 'approved' } : m)),
    }));
    notify('تم اعتماد كشف المقاسات وإرساله للتصنيع');
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>كشف المقاسات والأمتار</h1>
          <p className="page-subtitle">تسجيل قياسات الموقع (الطول × العرض × الارتفاع / العدد / الناتج) حسب المكان ونوع الخشب واعتمادها رسمياً</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-primary" onClick={openNew}>
            <Plus size={16} />
            كشف مقاسات جديد
          </button>
        </div>
      </div>

      <div className="grid-2">
        {data.measurements.map((ms) => {
          const cus = data.customers.find((c) => c.id === ms.customerId);
          const totalArea = ms.rows.reduce((s, r) => s + (Number(r.area) || 0), 0);
          return (
            <div className="card" key={ms.id}>
              <div className="card-header">
                <div>
                  <h3>{ms.number} — {ms.siteName || 'موقع بدون اسم'}</h3>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                    {cus?.name || '—'} • {formatDate(ms.date)}
                  </div>
                </div>
                <span className={`badge ${ms.status === 'approved' ? 'badge-success' : 'badge-warning'}`}>
                  {ms.status === 'approved' ? 'معتمد' : 'بانتظار الاعتماد'}
                </span>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>المكان</th>
                      <th>البند</th>
                      <th>نوع الخشب</th>
                      <th>ط × ع × ارت × عدد</th>
                      <th>الناتج</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ms.rows.map((r) => (
                      <tr key={r.id}>
                        <td>{r.location}</td>
                        <td><strong>{r.item}</strong></td>
                        <td style={{ fontSize: '0.8rem' }}>{r.woodType}</td>
                        <td className="num" style={{ fontSize: '0.8rem' }}>{r.length}×{r.width}×{r.height} (×{r.count})</td>
                        <td className="num"><strong>{r.area} {r.unit}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="toolbar" style={{ borderTop: '1px solid var(--border-color)', borderBottom: 'none' }}>
                <strong style={{ fontSize: '0.88rem', color: 'var(--primary)' }}>إجمالي الأمتار: <span className="num">{totalArea.toFixed(2)}</span></strong>
                <div className="actions-cell">
                  {ms.status !== 'approved' && (
                    <button type="button" className="btn btn-cedar btn-sm" onClick={() => approveSheet(ms.id)}>
                      <CheckCircle2 size={14} /> اعتماد
                    </button>
                  )}
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => openDocument('measurements_sheet', ms.id)}>
                    <Printer size={14} /> طباعة
                  </button>
                  <button type="button" className="btn-icon" onClick={() => openEdit(ms)}><Edit2 size={15} /></button>
                  <button type="button" className="btn-icon danger" onClick={() => mutate((p) => ({ ...p, measurements: p.measurements.filter((x) => x.id !== ms.id) }))}><Trash2 size={15} /></button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        size="wide"
        title={editing ? 'تعديل كشف المقاسات' : 'تسجيل كشف مقاسات موقع جديد'}
        footer={
          <>
            <button type="button" className="btn btn-primary" onClick={saveMeasurement}>حفظ الكشف</button>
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
            <label className="form-label">اسم الموقع / الفيلا / المشروع</label>
            <input className="input" placeholder="مثال: فيلا حدة - الدور الأول" value={form.siteName} onChange={(e) => setForm({ ...form, siteName: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">التاريخ</label>
            <input type="date" className="input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </div>
        </div>

        <div className="items-editor" style={{ marginBottom: 12 }}>
          <table>
            <thead>
              <tr>
                <th>المكان</th>
                <th>البند</th>
                <th>نوع الخشب</th>
                <th style={{ width: 65 }}>طول</th>
                <th style={{ width: 65 }}>عرض</th>
                <th style={{ width: 65 }}>ارتفاع</th>
                <th style={{ width: 58 }}>العدد</th>
                <th style={{ width: 72 }}>الوحدة</th>
                <th style={{ width: 74 }}>الناتج</th>
                <th style={{ width: 38 }}></th>
              </tr>
            </thead>
            <tbody>
              {form.rows.map((r) => (
                <tr key={r.id}>
                  <td><input className="input input-sm" value={r.location} onChange={(e) => updateRow(r.id, 'location', e.target.value)} /></td>
                  <td><input className="input input-sm" value={r.item} placeholder="خزانة/باب..." onChange={(e) => updateRow(r.id, 'item', e.target.value)} /></td>
                  <td>
                    <select className="select input-sm" value={r.woodType} onChange={(e) => updateRow(r.id, 'woodType', e.target.value)}>
                      {WOOD_TYPES.map((w) => <option key={w} value={w}>{w}</option>)}
                    </select>
                  </td>
                  <td><input type="number" step="0.01" className="input input-sm" value={r.length} onChange={(e) => updateRow(r.id, 'length', e.target.value)} /></td>
                  <td><input type="number" step="0.01" className="input input-sm" value={r.width} onChange={(e) => updateRow(r.id, 'width', e.target.value)} /></td>
                  <td><input type="number" step="0.01" className="input input-sm" value={r.height} onChange={(e) => updateRow(r.id, 'height', e.target.value)} /></td>
                  <td><input type="number" min="1" className="input input-sm" value={r.count} onChange={(e) => updateRow(r.id, 'count', e.target.value)} /></td>
                  <td>
                    <select className="select input-sm" value={r.unit} onChange={(e) => updateRow(r.id, 'unit', e.target.value)}>
                      {MEASUREMENT_UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                    </select>
                  </td>
                  <td><strong className="num" style={{ display: 'block', paddingTop: 6 }}>{r.area}</strong></td>
                  <td>
                    <button type="button" className="btn-icon danger" onClick={() => setForm({ ...form, rows: form.rows.length > 1 ? form.rows.filter((x) => x.id !== r.id) : form.rows })}><Trash2 size={14} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <button type="button" className="btn btn-secondary btn-sm" style={{ marginBottom: 12 }} onClick={() => setForm({ ...form, rows: [...form.rows, emptyRow()] })}>
          <Plus size={14} /> إضافة صف قياس
        </button>

        <div className="form-group">
          <label className="form-label">ملاحظات الموقع والاعتماد</label>
          <textarea className="textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
        </div>
      </Modal>
    </div>
  );
}
