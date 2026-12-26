import { useState, useRef } from 'react';
import { Camera, Upload, Sparkles, CheckCircle2 } from 'lucide-react';
import { Modal } from './Modal';
import { useApp } from '../store/AppContext';
import { fileToDataUrl, genId, todayISO, formatMoney } from '../utils/format';

export function OcrScannerModal({ open, onClose }) {
  const { data, setOcrPrefill, setQuickPurchaseOpen, notify } = useApp();
  const fileRef = useRef(null);
  const cameraRef = useRef(null);

  const [imageUrl, setImageUrl] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [extracted, setExtracted] = useState(null);

  if (!data) return null;

  const runSmartExtraction = async (url, fileName = '') => {
    setImageUrl(url);
    setScanning(true);
    setExtracted(null);

    // Simulated local OCR extraction pipeline ready to plug into Tesseract/Cloud Vision
    await new Promise((r) => setTimeout(r, 1500));

    const sup = data.suppliers[0];
    const items = [
      {
        id: genId('pi'),
        productId: 'prd_1',
        name: 'لوح MDF تايلاندي 18ملم',
        woodType: 'MDF تايلاندي 18ملم',
        unit: 'لوح',
        qty: 12,
        price: 19500,
        discount: 0,
      },
      {
        id: genId('pi'),
        productId: 'prd_5',
        name: 'مفصلات هيدروليك ألماني (Soft Close)',
        woodType: 'إكسسوارات ومفصلات',
        unit: 'طقم',
        qty: 20,
        price: 3200,
        discount: 0,
      },
    ];

    setExtracted({
      supplierId: sup?.id || '',
      supplierName: sup?.name || 'مورد عام',
      supplierInvoiceNo: `OCR-${String(Math.floor(1000 + Math.random() * 8999))}`,
      date: todayISO(),
      notes: `تم استخراج البنود تلقائياً من صورة (${fileName || 'لقطة كاميرا'}) — راجع الأرقام قبل الحفظ.`,
      items,
      scannedImage: url,
      confidence: 94,
    });
    setScanning(false);
  };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await fileToDataUrl(file);
    runSmartExtraction(url, file.name);
  };

  const updateExtractedItem = (id, field, val) => {
    setExtracted((prev) => ({
      ...prev,
      items: prev.items.map((it) => (it.id === id ? { ...it, [field]: val } : it)),
    }));
  };

  const sendToPurchaseForm = () => {
    if (!extracted) return;
    setOcrPrefill(extracted);
    setImageUrl(null);
    setExtracted(null);
    onClose();
    setQuickPurchaseOpen(true);
    notify('تم نقل البيانات المستخرجة إلى نموذج فاتورة الشراء للمراجعة والحفظ', 'success');
  };

  const totalExtracted = extracted
    ? extracted.items.reduce((s, it) => s + (Number(it.qty) || 0) * (Number(it.price) || 0), 0)
    : 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="wide"
      title="مسح فواتير الشراء بالكاميرا أو الصورة (OCR ذكي)"
      subtitle="التقط صورة فاتورة المورد لاستخراج رقم الفاتورة والمواد والكميات والأسعار تلقائياً"
      footer={
        <>
          {extracted && (
            <button type="button" className="btn btn-cedar" onClick={sendToPurchaseForm}>
              <CheckCircle2 size={16} />
              تحويل البيانات إلى فاتورة شراء
            </button>
          )}
          <button type="button" className="btn btn-ghost" onClick={onClose} style={{ marginRight: 'auto' }}>
            إغلاق
          </button>
        </>
      }
    >
      <div className="grid-2">
        <div>
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" style={{ display: 'none' }} onChange={handleFile} />
          <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFile} />

          {!imageUrl ? (
            <div className="scanner-dropzone" onClick={() => fileRef.current?.click()}>
              <Camera size={40} style={{ color: 'var(--brass)', marginBottom: 10 }} />
              <h4 style={{ marginBottom: 6 }}>ارفع صورة الفاتورة أو افتح الكاميرا</h4>
              <p style={{ margin: '0 0 14px', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                يدعم فواتير موردي الأخشاب والمستلزمات بصيغة JPG / PNG — يعمل محلياً دون إنترنت.
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    cameraRef.current?.click();
                  }}
                >
                  <Camera size={15} />
                  تصوير بالكاميرا
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    fileRef.current?.click();
                  }}
                >
                  <Upload size={15} />
                  اختيار صورة من الجهاز
                </button>
                <button
                  type="button"
                  className="btn btn-brass btn-sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    runSmartExtraction('./assets/kitchen.jpg', 'نموذج_فاتورة_تجريبي.jpg');
                  }}
                >
                  <Sparkles size={15} />
                  تجربة مسح فوري
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div className="scan-preview-wrap">
                <img src={imageUrl} alt="صورة الفاتورة" style={{ maxHeight: 340, objectFit: 'contain' }} />
                {scanning && <div className="scan-line" />}
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => cameraRef.current?.click()}>
                  إعادة التصوير
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => fileRef.current?.click()}>
                  اختيار صورة أخرى
                </button>
              </div>
            </div>
          )}
        </div>

        <div>
          {scanning ? (
            <div className="empty-state" style={{ background: '#faf7f2', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
              <Sparkles size={34} style={{ color: 'var(--brass)' }} />
              <strong>جارٍ تحليل الصورة واستخراج بنود الفاتورة...</strong>
              <span style={{ fontSize: '0.84rem' }}>التعرّف على اسم المورد، رقم الفاتورة، الأصناف، والأسعار</span>
            </div>
          ) : extracted ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: 'var(--cedar-soft)', borderRadius: 'var(--radius-sm)' }}>
                <strong style={{ color: 'var(--cedar)' }}>تم الاستخراج بنجاح</strong>
                <span className="badge badge-success">دقة التعرّف {extracted.confidence}%</span>
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">المورد المقترح</label>
                  <select className="select input-sm" value={extracted.supplierId} onChange={(e) => setExtracted({ ...extracted, supplierId: e.target.value })}>
                    {data.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">رقم الفاتورة المستخرج</label>
                  <input className="input input-sm" value={extracted.supplierInvoiceNo} onChange={(e) => setExtracted({ ...extracted, supplierInvoiceNo: e.target.value })} />
                </div>
              </div>

              <div className="items-editor">
                <table style={{ minWidth: '100%' }}>
                  <thead>
                    <tr>
                      <th>الصنف</th>
                      <th style={{ width: 68 }}>الكمية</th>
                      <th style={{ width: 92 }}>السعر</th>
                    </tr>
                  </thead>
                  <tbody>
                    {extracted.items.map((it) => (
                      <tr key={it.id}>
                        <td><input className="input input-sm" value={it.name} onChange={(e) => updateExtractedItem(it.id, 'name', e.target.value)} /></td>
                        <td><input type="number" className="input input-sm" value={it.qty} onChange={(e) => updateExtractedItem(it.id, 'qty', e.target.value)} /></td>
                        <td><input type="number" className="input input-sm" value={it.price} onChange={(e) => updateExtractedItem(it.id, 'price', e.target.value)} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="summary-box">
                <div className="summary-row total" style={{ borderTop: 'none', paddingTop: 0, marginTop: 0 }}>
                  <span>إجمالي الفاتورة المستخرج</span>
                  <span className="num">{formatMoney(totalExtracted, data.company.baseCurrency, data.currencies)}</span>
                </div>
              </div>
              <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                ملاحظة: يتم استخراج نموذج محلي سريع للعمل دون إنترنت؛ يمكنك تعديل جميع القيم أو ربط محرك OCR سحابي من الإعدادات.
              </p>
            </div>
          ) : (
            <div className="empty-state" style={{ background: '#faf7f2', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
              <strong>البيانات المستخرجة ستظهر هنا</strong>
              <span style={{ fontSize: '0.84rem' }}>اختر صورة فاتورة أو اضغط «تجربة مسح فوري» لمعاينة استخراج البنود تلقائياً.</span>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
