import { useState, useEffect } from 'react';
import { Plus, Trash2, Camera } from 'lucide-react';
import { Modal } from './Modal';
import { useApp } from '../store/AppContext';
import { genId, todayISO, formatMoney, WOOD_TYPES, MEASUREMENT_UNITS } from '../utils/format';

export function QuickPurchaseModal({ open, onClose }) {
  const { data, addPurchaseWithLinks, ocrPrefill, setOcrPrefill, setOcrScannerOpen } = useApp();

  const makeEmptyItem = () => ({
    id: genId('pi'),
    productId: '',
    name: '',
    woodType: WOOD_TYPES[0],
    unit: 'لوح',
    qty: 1,
    price: 0,
    discount: 0,
  });

  const [supplierId, setSupplierId] = useState('');
  const [supplierInvoiceNo, setSupplierInvoiceNo] = useState('');
  const [date, setDate] = useState(todayISO());
  const [currency, setCurrency] = useState('YER');
  const [cashboxId, setCashboxId] = useState('cb_main');
  const [paidAmount, setPaidAmount] = useState(0);
  const [discount, setDiscount] = useState(0);
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState([makeEmptyItem()]);
  const [scannedImage, setScannedImage] = useState(null);

  useEffect(() => {
    if (open && data) {
      if (ocrPrefill) {
        setSupplierId(ocrPrefill.supplierId || data.suppliers[0]?.id || '');
        setSupplierInvoiceNo(ocrPrefill.supplierInvoiceNo || '');
        setDate(ocrPrefill.date || todayISO());
        setItems(ocrPrefill.items?.length ? ocrPrefill.items : [makeEmptyItem()]);
        setNotes(ocrPrefill.notes || 'مستخرجة عبر ماسح الفواتير الضوئي');
        setScannedImage(ocrPrefill.scannedImage || null);
        setPaidAmount(ocrPrefill.paidAmount || 0);
        setOcrPrefill(null);
      } else {
        setSupplierId(data.suppliers[0]?.id || '');
        setSupplierInvoiceNo('');
        setDate(todayISO());
        setCurrency(data.company.baseCurrency || 'YER');
        setCashboxId(data.cashboxes[0]?.id || '');
        setPaidAmount(0);
        setDiscount(0);
        setNotes('');
        setItems([makeEmptyItem()]);
        setScannedImage(null);
      }
    }
  }, [open, ocrPrefill, data, setOcrPrefill]);

  if (!data) return null;

  const subtotal = items.reduce((s, it) => s + (Number(it.qty) || 0) * (Number(it.price) || 0) - (Number(it.discount) || 0), 0);
  const total = Math.max(0, subtotal - (Number(discount) || 0));

  const updateItem = (id, field, value) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== id) return it;
        if (field === 'productId') {
          const prod = data.products.find((p) => p.id === value);
          if (prod) {
            return {
              ...it,
              productId: prod.id,
              name: prod.name,
              woodType: prod.woodType || it.woodType,
              unit: prod.unit || it.unit,
              price: Number(prod.purchasePrice) || 0,
            };
          }
        }
        return { ...it, [field]: value };
      })
    );
  };

  const handleSubmit = () => {
    const validItems = items.filter((it) => it.name.trim());
    if (!validItems.length) return;
    const paid = Number(paidAmount) || 0;
    const status = paid >= total && total > 0 ? 'paid' : paid > 0 ? 'partial' : 'unpaid';
    const number = `PUR-${new Date().getFullYear()}-${String(data.purchases.length + 43).padStart(3, '0')}`;
    addPurchaseWithLinks(
      {
        number,
        supplierInvoiceNo,
        date,
        supplierId,
        currency,
        status,
        discount: Number(discount) || 0,
        notes,
        items: validItems,
        paidAmount: paid,
        total,
        scannedImage,
      },
      cashboxId
    );
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="wide"
      title="فاتورة شراء خامات سريعة"
      subtitle="يتم تحديث رصيد المورد والمخزون والصندوق تلقائياً"
      footer={
        <>
          <button type="button" className="btn btn-cedar" onClick={handleSubmit}>
            حفظ واعتماد فاتورة الشراء
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              onClose();
              setOcrScannerOpen(true);
            }}
          >
            <Camera size={15} />
            مسح فاتورة بالكاميرا
          </button>
          <button type="button" className="btn btn-ghost" onClick={onClose} style={{ marginRight: 'auto' }}>
            إلغاء
          </button>
        </>
      }
    >
      <div className="form-grid-3" style={{ marginBottom: 14 }}>
        <div className="form-group">
          <label className="form-label">المورد</label>
          <select className="select" value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
            {data.suppliers.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">رقم فاتورة المورد</label>
          <input className="input" placeholder="مثال: INV-994" value={supplierInvoiceNo} onChange={(e) => setSupplierInvoiceNo(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">التاريخ</label>
          <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
      </div>

      {scannedImage && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 10, background: 'var(--brass-soft)', borderRadius: 'var(--radius-sm)', marginBottom: 14 }}>
          <img src={scannedImage} alt="الفاتورة الممسوحة" style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 6 }} />
          <div style={{ fontSize: '0.84rem' }}>
            <strong>تم إرفاق صورة الفاتورة الممسوحة ضوئياً</strong>
            <div style={{ color: 'var(--text-secondary)' }}>يُرجى مراجعة الأسعار والكميات قبل الاعتماد النهائي.</div>
          </div>
        </div>
      )}

      <div className="items-editor" style={{ marginBottom: 14 }}>
        <table>
          <thead>
            <tr>
              <th style={{ width: '23%' }}>اختيار من الأصناف</th>
              <th style={{ width: '23%' }}>اسم المادة / الخامة</th>
              <th style={{ width: '16%' }}>نوع الخشب</th>
              <th style={{ width: '10%' }}>الوحدة</th>
              <th style={{ width: '9%' }}>الكمية</th>
              <th style={{ width: '12%' }}>سعر الشراء</th>
              <th style={{ width: '7%' }}>حذف</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => (
              <tr key={it.id}>
                <td>
                  <select className="select input-sm" value={it.productId} onChange={(e) => updateItem(it.id, 'productId', e.target.value)}>
                    <option value="">— صنف مخصص —</option>
                    {data.products.filter((p) => p.type !== 'service').map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </td>
                <td>
                  <input className="input input-sm" placeholder="اسم المادة" value={it.name} onChange={(e) => updateItem(it.id, 'name', e.target.value)} />
                </td>
                <td>
                  <select className="select input-sm" value={it.woodType} onChange={(e) => updateItem(it.id, 'woodType', e.target.value)}>
                    {WOOD_TYPES.map((w) => <option key={w} value={w}>{w}</option>)}
                  </select>
                </td>
                <td>
                  <select className="select input-sm" value={it.unit} onChange={(e) => updateItem(it.id, 'unit', e.target.value)}>
                    {MEASUREMENT_UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                  </select>
                </td>
                <td>
                  <input type="number" min="0" step="0.01" className="input input-sm" value={it.qty} onChange={(e) => updateItem(it.id, 'qty', e.target.value)} />
                </td>
                <td>
                  <input type="number" min="0" className="input input-sm" value={it.price} onChange={(e) => updateItem(it.id, 'price', e.target.value)} />
                </td>
                <td style={{ textAlign: 'center' }}>
                  <button
                    type="button"
                    className="btn-icon danger"
                    onClick={() => setItems((prev) => (prev.length > 1 ? prev.filter((x) => x.id !== it.id) : prev))}
                  >
                    <Trash2 size={15} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <button type="button" className="btn btn-secondary btn-sm" style={{ marginBottom: 14 }} onClick={() => setItems((prev) => [...prev, makeEmptyItem()])}>
        <Plus size={15} />
        إضافة بند شراء آخر
      </button>

      <div className="grid-2">
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label">العملة</label>
            <select className="select" value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {data.currencies.map((c) => <option key={c.code} value={c.code}>{c.name} ({c.symbol})</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">الدفع من صندوق / بنك</label>
            <select className="select" value={cashboxId} onChange={(e) => setCashboxId(e.target.value)}>
              {data.cashboxes.map((cb) => <option key={cb.id} value={cb.id}>{cb.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">الخصم</label>
            <input type="number" min="0" className="input" value={discount} onChange={(e) => setDiscount(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">المدفوع الآن</label>
            <div className="input-with-btn">
              <input type="number" min="0" className="input" value={paidAmount} onChange={(e) => setPaidAmount(e.target.value)} />
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPaidAmount(total)}>كامل</button>
            </div>
          </div>
          <div className="form-group span-2">
            <label className="form-label">ملاحظات</label>
            <input className="input" placeholder="ملاحظات التوريد أو رقم الشاحنة..." value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>

        <div className="summary-box">
          <div className="summary-row">
            <span>المجموع الفرعي</span>
            <strong className="num">{formatMoney(subtotal, currency, data.currencies)}</strong>
          </div>
          <div className="summary-row">
            <span>الخصم</span>
            <strong className="num">{formatMoney(discount, currency, data.currencies)}</strong>
          </div>
          <div className="summary-row total">
            <span>صافي فاتورة الشراء</span>
            <span className="num">{formatMoney(total, currency, data.currencies)}</span>
          </div>
          <div className="summary-row">
            <span>المدفوع</span>
            <strong className="num" style={{ color: 'var(--cedar)' }}>{formatMoney(paidAmount, currency, data.currencies)}</strong>
          </div>
          <div className="summary-row">
            <span>المتبقي على المورد</span>
            <strong className="num" style={{ color: total - paidAmount > 0 ? 'var(--danger)' : 'var(--cedar)' }}>
              {formatMoney(Math.max(0, total - paidAmount), currency, data.currencies)}
            </strong>
          </div>
        </div>
      </div>
    </Modal>
  );
}
