import { useState } from 'react';
import { Plus, Edit2, Trash2, Tag } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { Modal } from '../components/Modal';
import { genId, formatMoney, WOOD_TYPES, MEASUREMENT_UNITS } from '../utils/format';

export function ProductsPage() {
  const { data, mutate, notify } = useApp();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ sku: '', name: '', categoryId: 'cat_wood', type: 'material', woodType: WOOD_TYPES[0], unit: 'لوح', stock: 0, minStock: 5, purchasePrice: 0, salePrice: 0 });

  if (!data) return null;
  const base = data.company.baseCurrency || 'YER';

  const saveProduct = () => {
    if (!form.name.trim()) return;
    const payload = {
      ...form,
      stock: Number(form.stock) || 0,
      minStock: Number(form.minStock) || 0,
      purchasePrice: Number(form.purchasePrice) || 0,
      salePrice: Number(form.salePrice) || 0,
    };
    if (editing) {
      mutate((p) => ({ ...p, products: p.products.map((x) => (x.id === editing ? { ...x, ...payload } : x)) }));
      notify('تم تحديث الصنف');
    } else {
      mutate((p) => ({ ...p, products: [{ id: genId('prd'), ...payload }, ...p.products] }));
      notify('تم إضافة الصنف بنجاح');
    }
    setModalOpen(false);
  };

  const addCategory = () => {
    if (!newCatName.trim()) return;
    mutate((p) => ({ ...p, categories: [...p.categories, { id: genId('cat'), name: newCatName.trim(), color: '#3E2723' }] }));
    setNewCatName('');
    notify('تم إضافة التصنيف الجديد');
  };

  const filtered = data.products.filter((p) => {
    if (catFilter !== 'all' && p.categoryId !== catFilter) return false;
    return `${p.name} ${p.sku} ${p.woodType}`.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>المنتجات والخدمات والتصنيفات</h1>
          <p className="page-subtitle">تنظيم الأخشاب والخامات والأبواب والمطابخ والخدمات مع وحدات القياس والتسعير</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-secondary" onClick={() => setCatModalOpen(true)}><Tag size={15} /> إدارة التصنيفات</button>
          <button type="button" className="btn btn-primary" onClick={() => { setEditing(null); setForm({ sku: `IT-${data.products.length + 101}`, name: '', categoryId: data.categories[0]?.id || '', type: 'material', woodType: WOOD_TYPES[0], unit: 'لوح', stock: 0, minStock: 5, purchasePrice: 0, salePrice: 0 }); setModalOpen(true); }}>
            <Plus size={16} /> إضافة صنف / خدمة
          </button>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <input className="input input-sm" style={{ maxWidth: 260 }} placeholder="بحث بالاسم أو الكود أو نوع الخشب..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <select className="select input-sm" style={{ width: 'auto' }} value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
            <option value="all">جميع التصنيفات</option>
            {data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>الكود</th><th>الاسم</th><th>التصنيف</th><th>النوع</th><th>نوع الخشب</th><th>الوحدة</th><th>سعر الشراء</th><th>سعر البيع</th><th>إجراءات</th></tr></thead>
            <tbody>
              {filtered.map((p) => {
                const cat = data.categories.find((c) => c.id === p.categoryId);
                return (
                  <tr key={p.id}>
                    <td><span className="badge badge-neutral">{p.sku}</span></td>
                    <td><strong>{p.name}</strong></td>
                    <td>{cat?.name || '—'}</td>
                    <td>
                      <span className={`badge ${p.type === 'service' ? 'badge-info' : p.type === 'product' ? 'badge-brass' : 'badge-primary'}`}>
                        {p.type === 'service' ? 'خدمة' : p.type === 'product' ? 'منتج جاهز' : 'خامة / مادة'}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.82rem' }}>{p.woodType}</td>
                    <td>{p.unit}</td>
                    <td className="num">{formatMoney(p.purchasePrice, base, data.currencies)}</td>
                    <td className="num"><strong>{formatMoney(p.salePrice, base, data.currencies)}</strong></td>
                    <td>
                      <div className="actions-cell">
                        <button type="button" className="btn-icon" onClick={() => { setEditing(p.id); setForm({ ...p }); setModalOpen(true); }}><Edit2 size={15} /></button>
                        <button type="button" className="btn-icon danger" onClick={() => mutate((prev) => ({ ...prev, products: prev.products.filter((x) => x.id !== p.id) }))}><Trash2 size={15} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'تعديل الصنف' : 'إضافة صنف أو خدمة جديدة'} footer={<><button type="button" className="btn btn-primary" onClick={saveProduct}>حفظ</button><button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)} style={{ marginRight: 'auto' }}>إلغاء</button></>}>
        <div className="form-grid">
          <div className="form-group"><label className="form-label">الكود (SKU)</label><input className="input" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} /></div>
          <div className="form-group">
            <label className="form-label">النوع</label>
            <select className="select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="material">خامة / مادة أولية</option>
              <option value="product">منتج مصنّع / جاهز</option>
              <option value="service">خدمة (تصميم، تركيب، نقل)</option>
            </select>
          </div>
          <div className="form-group span-2"><label className="form-label">اسم الصنف أو الخدمة</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">التصنيف</label><select className="select" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>{data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <div className="form-group"><label className="form-label">نوع الخشب</label><select className="select" value={form.woodType} onChange={(e) => setForm({ ...form, woodType: e.target.value })}>{WOOD_TYPES.map((w) => <option key={w} value={w}>{w}</option>)}</select></div>
          <div className="form-group"><label className="form-label">وحدة القياس</label><select className="select" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>{MEASUREMENT_UNITS.map((u) => <option key={u} value={u}>{u}</option>)}</select></div>
          <div className="form-group"><label className="form-label">حد الطلب الأدنى</label><input type="number" className="input" value={form.minStock} onChange={(e) => setForm({ ...form, minStock: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">سعر الشراء ({base})</label><input type="number" className="input" value={form.purchasePrice} onChange={(e) => setForm({ ...form, purchasePrice: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">سعر البيع ({base})</label><input type="number" className="input" value={form.salePrice} onChange={(e) => setForm({ ...form, salePrice: e.target.value })} /></div>
        </div>
      </Modal>

      <Modal open={catModalOpen} onClose={() => setCatModalOpen(false)} size="narrow" title="إدارة تصنيفات الأصناف">
        <div className="input-with-btn" style={{ marginBottom: 14 }}>
          <input className="input" placeholder="اسم التصنيف الجديد..." value={newCatName} onChange={(e) => setNewCatName(e.target.value)} />
          <button type="button" className="btn btn-primary btn-sm" onClick={addCategory}>إضافة</button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {data.categories.map((c) => (
            <div key={c.id} className="section-order-item">
              <strong>{c.name}</strong>
              <button type="button" className="btn-icon danger" onClick={() => mutate((p) => ({ ...p, categories: p.categories.filter((x) => x.id !== c.id) }))}><Trash2 size={14} /></button>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
