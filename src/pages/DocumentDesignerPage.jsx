import { useState, useMemo, useEffect } from 'react';
import { Printer, ArrowUp, ArrowDown, RotateCcw, Copy, Upload, ZoomIn, ZoomOut } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { DocumentPaper } from '../components/DocumentPaper';
import {
  DOCUMENT_TYPES,
  SECTION_LABELS,
  COLUMN_LABELS,
  COLOR_PRESETS,
  createDefaultTemplate,
} from '../store/documentTemplates';
import { formatMoney, formatDate, fileToDataUrl, todayISO } from '../utils/format';

export function DocumentDesignerPage() {
  const { data, computed, mutate, designerTarget, setDesignerTarget, notify } = useApp();
  const [ctrlTab, setCtrlTab] = useState('brand');
  const [zoom, setZoom] = useState(() => (typeof window !== 'undefined' && window.innerWidth < 640 ? 0.42 : 0.9));

  const docType = designerTarget.docType || 'sales_invoice';
  const recordId = designerTarget.recordId;
  const template = data?.documentTemplates?.[docType] || createDefaultTemplate(docType, data?.company);

  const paperWidth =
    template.paperSize === 'thermal'
      ? 320
      : template.orientation === 'landscape'
        ? 1050
        : template.paperSize === 'a5'
          ? 560
          : 794;

  useEffect(() => {
    const computeFit = () => {
      if (window.innerWidth < 640) {
        const available = window.innerWidth - 48;
        const fit = Math.min(1, Math.max(0.32, available / paperWidth));
        setZoom(Number(fit.toFixed(2)));
      }
    };
    computeFit();
    window.addEventListener('resize', computeFit);
    return () => window.removeEventListener('resize', computeFit);
  }, [paperWidth]);

  const updateTemplate = (patch) => {
    mutate((prev) => ({
      ...prev,
      documentTemplates: {
        ...prev.documentTemplates,
        [docType]: { ...(prev.documentTemplates[docType] || createDefaultTemplate(docType, prev.company)), ...patch },
      },
    }));
  };

  const toggleSection = (key) => {
    updateTemplate({
      sectionVisibility: { ...template.sectionVisibility, [key]: !template.sectionVisibility[key] },
    });
  };

  const moveSection = (idx, dir) => {
    const next = [...template.sectionOrder];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    updateTemplate({ sectionOrder: next });
  };

  const toggleColumn = (key) => {
    updateTemplate({
      columnsVisibility: { ...template.columnsVisibility, [key]: !template.columnsVisibility[key] },
    });
  };

  const copyStyleToAll = () => {
    const shared = {
      primaryColor: template.primaryColor,
      accentColor: template.accentColor,
      headerStyle: template.headerStyle,
      fontFamily: template.fontFamily,
      showLogo: template.showLogo,
      logoPosition: template.logoPosition,
      logoSize: template.logoSize,
      showStamp: template.showStamp,
      showQR: template.showQR,
      footerText: template.footerText,
    };
    mutate((prev) => {
      const next = { ...prev.documentTemplates };
      DOCUMENT_TYPES.forEach((dt) => {
        next[dt.id] = { ...(next[dt.id] || createDefaultTemplate(dt.id, prev.company)), ...shared };
      });
      return { ...prev, documentTemplates: next };
    });
    notify('تم تعميم الهوية والتنسيق على جميع أنواع المستندات الـ 11');
  };

  const resetTemplate = () => {
    updateTemplate(createDefaultTemplate(docType, data.company));
    notify('تمت استعادة الإعدادات الافتراضية لهذا المستند', 'warning');
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await fileToDataUrl(file);
    mutate((prev) => ({ ...prev, company: { ...prev.company, logo: url } }));
    notify('تم تحديث شعار المنشأة لجميع المستندات');
  };

  // Available records for preview selector
  const recordOptions = useMemo(() => {
    if (!data) return [];
    if (docType === 'sales_invoice') return data.invoices.map((i) => ({ id: i.id, label: `${i.number} — ${data.customers.find((c) => c.id === i.customerId)?.name || ''}` }));
    if (docType === 'purchase_invoice') return data.purchases.map((p) => ({ id: p.id, label: `${p.number} — ${data.suppliers.find((s) => s.id === p.supplierId)?.name || ''}` }));
    if (docType === 'quotation') return data.quotes.map((q) => ({ id: q.id, label: `${q.number} — ${data.customers.find((c) => c.id === q.customerId)?.name || ''}` }));
    if (docType === 'receipt_voucher') return data.vouchers.filter((v) => v.type === 'receipt').map((v) => ({ id: v.id, label: `${v.number} — ${formatMoney(v.amount, v.currency, data.currencies)}` }));
    if (docType === 'payment_voucher') return data.vouchers.filter((v) => v.type === 'payment').map((v) => ({ id: v.id, label: `${v.number} — ${formatMoney(v.amount, v.currency, data.currencies)}` }));
    if (docType === 'customer_statement') return data.customers.map((c) => ({ id: c.id, label: c.name }));
    if (docType === 'supplier_statement') return data.suppliers.map((s) => ({ id: s.id, label: s.name }));
    if (docType === 'project_report') return data.projects.map((p) => ({ id: p.id, label: `${p.code} — ${p.title}` }));
    if (docType === 'measurements_sheet') return data.measurements.map((m) => ({ id: m.id, label: `${m.number} — ${m.siteName}` }));
    return [];
  }, [data, docType]);

  // Build real document payload for all 11 document types
  const docData = useMemo(() => {
    if (!data || !computed) return { number: 'DOC-001', date: todayISO(), rows: [] };
    const base = data.company.baseCurrency || 'YER';
    const pick = (arr) => arr.find((x) => x.id === recordId) || arr[0];

    if (docType === 'sales_invoice') {
      const inv = pick(data.invoices);
      if (!inv) return { number: 'INV-DEMO', date: todayISO(), rows: [] };
      const cus = data.customers.find((c) => c.id === inv.customerId);
      const sub = inv.items.reduce((s, it) => s + (Number(it.qty) || 0) * (Number(it.price) || 0) - (Number(it.discount) || 0), 0);
      return {
        number: inv.number,
        date: inv.date,
        currency: inv.currency,
        partyLabel: 'فاتورة إلى العميل',
        partyName: cus?.name || 'عميل نقدي',
        partySub: `${cus?.phone || ''} • ${cus?.address || ''}`,
        metaPairs: [
          { label: 'تاريخ الاستحقاق', value: formatDate(inv.dueDate) },
          { label: 'حالة السداد', value: inv.status === 'paid' ? 'مدفوعة بالكامل' : inv.status === 'partial' ? 'مدفوعة جزئياً' : 'آجلة' },
        ],
        rows: inv.items,
        totals: [
          { label: 'المجموع الفرعي', value: sub },
          { label: 'الخصم', value: inv.discount || 0 },
          { label: 'الإجمالي الصافي', value: inv.total, highlight: true },
          { label: 'المدفوع', value: inv.paidAmount || 0 },
          { label: 'المتبقي', value: Math.max(0, inv.total - (inv.paidAmount || 0)) },
        ],
        tafqeetAmount: inv.total,
        notes: inv.notes,
      };
    }

    if (docType === 'purchase_invoice') {
      const p = pick(data.purchases);
      if (!p) return { number: 'PUR-DEMO', date: todayISO(), rows: [] };
      const sup = data.suppliers.find((s) => s.id === p.supplierId);
      return {
        number: p.number,
        date: p.date,
        currency: p.currency,
        partyLabel: 'شراء من المورد',
        partyName: sup?.name || 'مورد',
        partySub: `${sup?.phone || ''} • فاتورة المورد: ${p.supplierInvoiceNo || '—'}`,
        rows: p.items,
        totals: [
          { label: 'الخصم', value: p.discount || 0 },
          { label: 'صافي فاتورة الشراء', value: p.total, highlight: true },
          { label: 'المدفوع', value: p.paidAmount || 0 },
          { label: 'المتبقي للمورد', value: Math.max(0, p.total - (p.paidAmount || 0)) },
        ],
        tafqeetAmount: p.total,
        notes: p.notes,
      };
    }

    if (docType === 'quotation') {
      const qt = pick(data.quotes);
      if (!qt) return { number: 'QT-DEMO', date: todayISO(), rows: [] };
      const cus = data.customers.find((c) => c.id === qt.customerId);
      return {
        number: qt.number,
        date: qt.date,
        currency: qt.currency,
        partyLabel: 'مُقدّم إلى العميل',
        partyName: cus?.name || 'عميل',
        partySub: `${cus?.phone || ''} • ${cus?.city || ''}`,
        metaPairs: [{ label: 'صالح حتى', value: formatDate(qt.validUntil) }],
        rows: qt.items,
        totals: [
          { label: 'الخصم', value: qt.discount || 0 },
          { label: 'إجمالي عرض السعر', value: qt.total, highlight: true },
        ],
        tafqeetAmount: qt.total,
        notes: qt.notes,
      };
    }

    if (docType === 'receipt_voucher' || docType === 'payment_voucher') {
      const list = data.vouchers.filter((v) => v.type === (docType === 'receipt_voucher' ? 'receipt' : 'payment'));
      const v = pick(list);
      if (!v) return { number: 'VCH-001', date: todayISO(), rows: [] };
      const party = v.partyType === 'customer' ? data.customers.find((c) => c.id === v.partyId)?.name : data.suppliers.find((s) => s.id === v.partyId)?.name;
      const cb = data.cashboxes.find((c) => c.id === v.cashboxId);
      return {
        number: v.number,
        date: v.date,
        currency: v.currency,
        partyLabel: docType === 'receipt_voucher' ? 'استلمنا من الأخ / السادة' : 'صرفنا إلى الأخ / السادة',
        partyName: party || '—',
        metaPairs: [
          { label: 'طريقة الدفع', value: v.method },
          { label: 'الصندوق / البنك', value: cb?.name || '—' },
          { label: 'وذلك مقابل', value: v.note || 'دفعة مالية' },
        ],
        rows: [],
        totals: [{ label: docType === 'receipt_voucher' ? 'المبلغ المقبوض' : 'المبلغ المصروف', value: v.amount, highlight: true }],
        tafqeetAmount: v.amount,
        notes: v.note,
      };
    }

    if (docType === 'customer_statement') {
      const cus = pick(data.customers);
      if (!cus) return { number: 'STM-C', date: todayISO(), rows: [] };
      const entries = [];
      if (Number(cus.openingBalance) > 0) entries.push({ date: '—', ref: 'افتتاحي', desc: 'رصيد افتتاحي', debit: formatMoney(cus.openingBalance, base, data.currencies), credit: '—', _d: Number(cus.openingBalance), _c: 0 });
      data.invoices.filter((i) => i.customerId === cus.id).forEach((i) => {
        const amt = computed.toBase(i.total, i.currency);
        entries.push({ date: formatDate(i.date), ref: i.number, desc: 'فاتورة مبيعات', debit: formatMoney(amt, base, data.currencies), credit: '—', _d: amt, _c: 0 });
      });
      data.vouchers.filter((v) => v.type === 'receipt' && v.partyId === cus.id).forEach((v) => {
        const amt = computed.toBase(v.amount, v.currency);
        entries.push({ date: formatDate(v.date), ref: v.number, desc: v.note || 'سند قبض', debit: '—', credit: formatMoney(amt, base, data.currencies), _d: 0, _c: amt });
      });
      let bal = 0;
      const rows = entries.map((e) => { bal += e._d - e._c; return { ...e, bal: formatMoney(bal, base, data.currencies) }; });
      return {
        number: `STM-C-${cus.id.slice(-3).toUpperCase()}`,
        date: todayISO(),
        currency: base,
        partyLabel: 'كشف حساب العميل',
        partyName: cus.name,
        partySub: `${cus.phone} • ${cus.address}`,
        customColumns: [
          { key: 'date', label: 'التاريخ' },
          { key: 'ref', label: 'المرجع' },
          { key: 'desc', label: 'البيان' },
          { key: 'debit', label: 'مدين (عليه)' },
          { key: 'credit', label: 'دائن (له)' },
          { key: 'bal', label: 'الرصيد التراكمي' },
        ],
        rows,
        totals: [{ label: 'الرصيد النهائي المستحق', value: bal, highlight: true }],
        tafqeetAmount: bal,
      };
    }

    if (docType === 'supplier_statement') {
      const sup = pick(data.suppliers);
      if (!sup) return { number: 'STM-S', date: todayISO(), rows: [] };
      const entries = [];
      if (Number(sup.openingBalance) > 0) entries.push({ date: '—', ref: 'افتتاحي', desc: 'رصيد افتتاحي', credit: formatMoney(sup.openingBalance, base, data.currencies), debit: '—', _c: Number(sup.openingBalance), _d: 0 });
      data.purchases.filter((p) => p.supplierId === sup.id).forEach((p) => {
        const amt = computed.toBase(p.total, p.currency);
        entries.push({ date: formatDate(p.date), ref: p.number, desc: 'فاتورة شراء', credit: formatMoney(amt, base, data.currencies), debit: '—', _c: amt, _d: 0 });
      });
      data.vouchers.filter((v) => v.type === 'payment' && v.partyId === sup.id).forEach((v) => {
        const amt = computed.toBase(v.amount, v.currency);
        entries.push({ date: formatDate(v.date), ref: v.number, desc: v.note || 'سند صرف', credit: '—', debit: formatMoney(amt, base, data.currencies), _c: 0, _d: amt });
      });
      let bal = 0;
      const rows = entries.map((e) => { bal += e._c - e._d; return { ...e, bal: formatMoney(bal, base, data.currencies) }; });
      return {
        number: `STM-S-${sup.id.slice(-3).toUpperCase()}`,
        date: todayISO(),
        currency: base,
        partyLabel: 'كشف حساب المورد الرسمي',
        partyName: sup.name,
        partySub: `${sup.phone} • ${sup.address}`,
        customColumns: [
          { key: 'date', label: 'التاريخ' },
          { key: 'ref', label: 'المرجع' },
          { key: 'desc', label: 'البيان' },
          { key: 'credit', label: 'له (مشتريات)' },
          { key: 'debit', label: 'مدفوع (صرف)' },
          { key: 'bal', label: 'الرصيد التراكمي' },
        ],
        rows,
        totals: [{ label: 'الرصيد المستحق للمورد', value: bal, highlight: true }],
        tafqeetAmount: bal,
      };
    }

    if (docType === 'financial_report') {
      return {
        number: `FIN-${new Date().getFullYear()}`,
        date: todayISO(),
        currency: base,
        subtitle: 'ملخص الأداء المالي والميزانية التشغيلية',
        customColumns: [{ key: 'item', label: 'البند المالي' }, { key: 'val', label: 'القيمة بالعملة الأساسية' }],
        rows: [
          { item: 'إجمالي المبيعات', val: formatMoney(computed.totalSales, base, data.currencies) },
          { item: 'إجمالي المقبوضات النقدية والبنكية', val: formatMoney(computed.totalReceipts, base, data.currencies) },
          { item: 'إجمالي المشتريات', val: formatMoney(computed.totalPurchases, base, data.currencies) },
          { item: 'المصروفات التشغيلية', val: formatMoney(computed.totalExpenses, base, data.currencies) },
          { item: 'الأجور والسُلف', val: formatMoney(computed.totalWages, base, data.currencies) },
          { item: 'ذمم العملاء (المدينون)', val: formatMoney(computed.totalReceivables, base, data.currencies) },
          { item: 'مستحقات الموردين (الدائنون)', val: formatMoney(computed.totalPayables, base, data.currencies) },
          { item: 'قيمة المخزون الحالية', val: formatMoney(computed.inventoryValue, base, data.currencies) },
        ],
        totals: [{ label: 'صافي الربح التقديري', value: computed.netProfit, highlight: true }],
        tafqeetAmount: computed.netProfit,
      };
    }

    if (docType === 'inventory_report') {
      const items = data.products.filter((p) => p.type !== 'service');
      return {
        number: `INV-RPT-${todayISO()}`,
        date: todayISO(),
        currency: base,
        subtitle: 'تقرير جرد وتقييم المخزون والأخشاب',
        customColumns: [
          { key: 'sku', label: 'الكود' },
          { key: 'name', label: 'المادة / المنتج' },
          { key: 'stock', label: 'الرصيد' },
          { key: 'cost', label: 'التكلفة' },
          { key: 'val', label: 'الإجمالي' },
        ],
        rows: items.map((p) => ({
          sku: p.sku,
          name: p.name,
          stock: `${p.stock} ${p.unit}`,
          cost: formatMoney(p.purchasePrice, base, data.currencies),
          val: formatMoney(p.stock * p.purchasePrice, base, data.currencies),
        })),
        totals: [{ label: 'إجمالي قيمة المخزون', value: computed.inventoryValue, highlight: true }],
        tafqeetAmount: computed.inventoryValue,
      };
    }

    if (docType === 'project_report') {
      const prj = pick(data.projects);
      if (!prj) return { number: 'PRJ-01', date: todayISO(), rows: [] };
      const cus = data.customers.find((c) => c.id === prj.customerId);
      const emp = data.employees.find((e) => e.id === prj.leadWorkerId);
      const prjTasks = data.tasks.filter((t) => t.projectId === prj.id);
      return {
        number: prj.code,
        date: prj.startDate,
        currency: base,
        partyLabel: 'تقرير مشروع / أمر عمل',
        partyName: prj.title,
        partySub: `العميل: ${cus?.name || '—'} • الفني المشرف: ${emp?.name || '—'}`,
        metaPairs: [
          { label: 'نسبة الإنجاز', value: `${prj.progress}%` },
          { label: 'موعد التسليم', value: formatDate(prj.dueDate) },
        ],
        customColumns: [{ key: 'task', label: 'المهمة / المرحلة' }, { key: 'status', label: 'الحالة' }, { key: 'notes', label: 'ملاحظات' }],
        rows: prjTasks.length ? prjTasks.map((t) => ({ task: t.title, status: t.status === 'done' ? 'مكتملة' : 'قيد التنفيذ', notes: t.notes || '—' })) : [{ task: 'تنفيذ أعمال المشروع حسب المواصفات', status: `${prj.progress}%`, notes: prj.notes || '—' }],
        totals: [
          { label: 'قيمة العقد', value: prj.budget, highlight: true },
          { label: 'التكلفة التقديرية', value: prj.estimatedCost },
          { label: 'الربح المتوقع', value: prj.budget - prj.estimatedCost },
        ],
        tafqeetAmount: prj.budget,
        notes: prj.notes,
      };
    }

    // measurements_sheet
    const ms = pick(data.measurements);
    if (!ms) return { number: 'MS-01', date: todayISO(), rows: [] };
    const cus = data.customers.find((c) => c.id === ms.customerId);
    const totalArea = ms.rows.reduce((s, r) => s + (Number(r.area) || 0), 0);
    return {
      number: ms.number,
      date: ms.date,
      currency: base,
      partyLabel: 'موقع العميل',
      partyName: `${cus?.name || '—'} — ${ms.siteName}`,
      metaPairs: [{ label: 'الحالة', value: ms.status === 'approved' ? 'معتمد نهائياً' : 'بانتظار الاعتماد' }],
      customColumns: [
        { key: 'location', label: 'المكان' },
        { key: 'item', label: 'البند' },
        { key: 'woodType', label: 'نوع الخشب' },
        { key: 'dims', label: 'طول × عرض × ارتفاع (عدد)' },
        { key: 'area', label: 'الناتج' },
      ],
      rows: ms.rows.map((r) => ({
        location: r.location,
        item: r.item,
        woodType: r.woodType,
        dims: `${r.length} × ${r.width} × ${r.height} (×${r.count})`,
        area: `${r.area} ${r.unit}`,
      })),
      totals: [{ label: 'إجمالي الأمتار / القياسات', value: totalArea, formatted: totalArea.toFixed(2), highlight: true }],
      notes: ms.notes,
    };
  }, [data, computed, docType, recordId]);

  if (!data) return null;

  return (
    <div>
      <div className="page-header no-print">
        <div>
          <h1>مصمم الفواتير والمستندات الموحّد</h1>
          <p className="page-subtitle">تحكم كامل ومعاينة حية لجميع أنواع المستندات الـ 11 (الشعار، الألوان، ترتيب الأقسام، الأعمدة، التفقيط، والطباعة A4/A5/حراري)</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-secondary btn-sm" onClick={copyStyleToAll}><Copy size={14} /> تعميم التنسيق للكل</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={resetTemplate}><RotateCcw size={14} /> استعادة الافتراضي</button>
          <button type="button" className="btn btn-primary" onClick={() => window.print()}><Printer size={16} /> طباعة / حفظ PDF</button>
        </div>
      </div>

      {/* 11 Document Types Selector */}
      <div className="doc-type-pills no-print">
        {DOCUMENT_TYPES.map((dt) => (
          <button
            key={dt.id}
            type="button"
            className={`doc-type-pill ${docType === dt.id ? 'active' : ''}`}
            onClick={() => setDesignerTarget({ docType: dt.id, recordId: null })}
          >
            {dt.label}
          </button>
        ))}
      </div>

      <div className="designer-layout">
        {/* Controls Panel */}
        <div className="designer-sidebar no-print">
          <div style={{ padding: '10px 12px', borderBottom: '1px solid var(--border-color)', background: '#faf7f2' }}>
            <div className="tabs-bar" style={{ width: '100%', justifyContent: 'space-between' }}>
              {[
                { id: 'brand', label: 'الشعار والبيانات' },
                { id: 'style', label: 'المظهر' },
                { id: 'order', label: 'ترتيب الأقسام' },
                { id: 'cols', label: 'الأعمدة والتذييل' },
              ].map((t) => (
                <button key={t.id} type="button" className={`tab-btn ${ctrlTab === t.id ? 'active' : ''}`} style={{ padding: '6px 8px', fontSize: '0.78rem' }} onClick={() => setCtrlTab(t.id)}>
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="designer-controls-body">
            {recordOptions.length > 0 && (
              <div className="form-group">
                <label className="form-label">السجل المعروض في المعاينة الحية</label>
                <select className="select input-sm" value={recordId || recordOptions[0]?.id || ''} onChange={(e) => setDesignerTarget({ docType, recordId: e.target.value })}>
                  {recordOptions.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                </select>
              </div>
            )}

            {ctrlTab === 'brand' && (
              <>
                <div className="form-group">
                  <label className="form-label">عنوان المستند</label>
                  <input className="input input-sm" value={template.title} onChange={(e) => updateTemplate({ title: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">شعار المنشأة</label>
                  <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                    <Upload size={14} /> رفع شعار جديد
                    <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleLogoUpload} />
                  </label>
                </div>
                <div className="toggle-row"><span>إظهار الشعار</span><label className="switch"><input type="checkbox" checked={template.showLogo} onChange={(e) => updateTemplate({ showLogo: e.target.checked })} /><span className="slider" /></label></div>
                <div className="form-group">
                  <label className="form-label">موقع الشعار</label>
                  <select className="select input-sm" value={template.logoPosition} onChange={(e) => updateTemplate({ logoPosition: e.target.value })}>
                    <option value="right">يمين الترويسة</option>
                    <option value="center">وسط الترويسة</option>
                    <option value="left">يسار الترويسة</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">حجم الشعار ({template.logoSize}px)</label>
                  <input type="range" min="40" max="120" value={template.logoSize} onChange={(e) => updateTemplate({ logoSize: Number(e.target.value) })} />
                </div>
                <div className="toggle-row"><span>إظهار اسم المنشأة</span><label className="switch"><input type="checkbox" checked={template.showCompanyName} onChange={(e) => updateTemplate({ showCompanyName: e.target.checked })} /><span className="slider" /></label></div>
                <div className="toggle-row"><span>إظهار الوصف والنشاط</span><label className="switch"><input type="checkbox" checked={template.showTagline} onChange={(e) => updateTemplate({ showTagline: e.target.checked })} /><span className="slider" /></label></div>
                <div className="toggle-row"><span>إظهار العنوان والتواصل</span><label className="switch"><input type="checkbox" checked={template.showContact} onChange={(e) => updateTemplate({ showContact: e.target.checked })} /><span className="slider" /></label></div>
                <div className="toggle-row"><span>إظهار الخدمات</span><label className="switch"><input type="checkbox" checked={template.showServices} onChange={(e) => updateTemplate({ showServices: e.target.checked })} /><span className="slider" /></label></div>
                <div className="toggle-row"><span>إظهار السجل التجاري / الضريبي</span><label className="switch"><input type="checkbox" checked={template.showTaxNumber} onChange={(e) => updateTemplate({ showTaxNumber: e.target.checked })} /><span className="slider" /></label></div>
              </>
            )}

            {ctrlTab === 'style' && (
              <>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">حجم الورق</label>
                    <select className="select input-sm" value={template.paperSize} onChange={(e) => updateTemplate({ paperSize: e.target.value })}>
                      <option value="a4">A4 رسمي</option>
                      <option value="a5">A5 نصفي</option>
                      <option value="thermal">إيصال حراري 80mm</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">الاتجاه</label>
                    <select className="select input-sm" value={template.orientation} onChange={(e) => updateTemplate({ orientation: e.target.value })}>
                      <option value="portrait">عمودي</option>
                      <option value="landscape">أفقي</option>
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">نمط الترويسة</label>
                  <select className="select input-sm" value={template.headerStyle} onChange={(e) => updateTemplate({ headerStyle: e.target.value })}>
                    <option value="classic">كلاسيكي رسمي (خط مزدوج)</option>
                    <option value="modern">عصري (شريط ملون)</option>
                    <option value="bordered">إطار معماري متكامل</option>
                    <option value="minimal">مبسّط وأنيق</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">باقات الألوان</label>
                  <div className="color-swatch-row">
                    {COLOR_PRESETS.map((cp) => (
                      <button
                        key={cp.name}
                        type="button"
                        title={cp.name}
                        className={`color-swatch ${template.primaryColor === cp.primary ? 'active' : ''}`}
                        style={{ background: `linear-gradient(135deg, ${cp.primary} 55%, ${cp.accent} 55%)` }}
                        onClick={() => updateTemplate({ primaryColor: cp.primary, accentColor: cp.accent })}
                      />
                    ))}
                  </div>
                </div>
                <div className="form-grid">
                  <div className="form-group"><label className="form-label">اللون الرئيسي</label><input type="color" className="input" style={{ padding: 2, height: 34 }} value={template.primaryColor} onChange={(e) => updateTemplate({ primaryColor: e.target.value })} /></div>
                  <div className="form-group"><label className="form-label">اللون المساند</label><input type="color" className="input" style={{ padding: 2, height: 34 }} value={template.accentColor} onChange={(e) => updateTemplate({ accentColor: e.target.value })} /></div>
                </div>
                <div className="form-group">
                  <label className="form-label">نوع الخط العربي</label>
                  <select className="select input-sm" value={template.fontFamily} onChange={(e) => updateTemplate({ fontFamily: e.target.value })}>
                    <option value="Cairo">Cairo (القاهرة)</option>
                    <option value="IBM Plex Sans Arabic">IBM Plex Sans Arabic</option>
                    <option value="Tajawal">Tajawal (تجوال)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">حجم الخط ({Math.round(template.fontScale * 100)}%)</label>
                  <input type="range" min="0.82" max="1.2" step="0.02" value={template.fontScale} onChange={(e) => updateTemplate({ fontScale: Number(e.target.value) })} />
                </div>
              </>
            )}

            {ctrlTab === 'order' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                <p style={{ margin: '0 0 6px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  رتّب أقسام المستند بالأعلى/الأسفل أو أظهرها وأخفها حسب حاجتك:
                </p>
                {template.sectionOrder.map((key, idx) => (
                  <div key={key} className="section-order-item">
                    <label style={{ display: 'flex', alignItems: 'center', gap: 7, cursor: 'pointer', flex: 1 }}>
                      <input type="checkbox" checked={template.sectionVisibility[key] !== false} onChange={() => toggleSection(key)} />
                      <span>{SECTION_LABELS[key] || key}</span>
                    </label>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button type="button" className="btn-icon" style={{ width: 34, height: 34, border: '1px solid var(--border-color)' }} onClick={() => moveSection(idx, -1)} disabled={idx === 0}><ArrowUp size={15} /></button>
                      <button type="button" className="btn-icon" style={{ width: 34, height: 34, border: '1px solid var(--border-color)' }} onClick={() => moveSection(idx, 1)} disabled={idx === template.sectionOrder.length - 1}><ArrowDown size={15} /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {ctrlTab === 'cols' && (
              <>
                <div style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--primary)' }}>أعمدة جدول البنود</div>
                {Object.entries(COLUMN_LABELS).map(([k, lbl]) => (
                  <div className="toggle-row" key={k}>
                    <span>{lbl}</span>
                    <label className="switch">
                      <input type="checkbox" checked={Boolean(template.columnsVisibility?.[k])} onChange={() => toggleColumn(k)} />
                      <span className="slider" />
                    </label>
                  </div>
                ))}
                <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '6px 0' }} />
                <div className="toggle-row"><span>إظهار التفقيط (المبلغ كتابةً)</span><label className="switch"><input type="checkbox" checked={template.showTafqeet} onChange={(e) => updateTemplate({ showTafqeet: e.target.checked })} /><span className="slider" /></label></div>
                <div className="toggle-row"><span>إظهار رمز QR</span><label className="switch"><input type="checkbox" checked={template.showQR} onChange={(e) => updateTemplate({ showQR: e.target.checked })} /><span className="slider" /></label></div>
                <div className="toggle-row"><span>إظهار الختم الرسمي</span><label className="switch"><input type="checkbox" checked={template.showStamp} onChange={(e) => updateTemplate({ showStamp: e.target.checked })} /><span className="slider" /></label></div>
                <div className="form-group">
                  <label className="form-label">الشروط والأحكام الثابتة</label>
                  <textarea className="textarea" value={template.terms} onChange={(e) => updateTemplate({ terms: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">نص التذييل</label>
                  <input className="input input-sm" value={template.footerText} onChange={(e) => updateTemplate({ footerText: e.target.value })} />
                </div>
              </>
            )}
          </div>
        </div>

        {/* Live Paper Preview Stage */}
        <div className="preview-stage">
          <div className="no-print" style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14, background: 'rgba(255,255,255,0.92)', padding: '5px 12px', borderRadius: 99, border: '1px solid var(--border-color)' }}>
            <button type="button" className="btn-icon" style={{ width: 34, height: 34 }} onClick={() => setZoom((z) => Math.max(0.32, Number((z - 0.08).toFixed(2))))}><ZoomOut size={16} /></button>
            <span className="num" style={{ fontWeight: 700, fontSize: '0.84rem', minWidth: 44, textAlign: 'center' }}>{Math.round(zoom * 100)}%</span>
            <button type="button" className="btn-icon" style={{ width: 34, height: 34 }} onClick={() => setZoom((z) => Math.min(1.2, Number((z + 0.08).toFixed(2))))}><ZoomIn size={16} /></button>
          </div>
          <div className="paper-scale-viewport">
            <div
              className="paper-scale-box"
              style={{
                width: `${paperWidth * zoom}px`,
                minHeight: `${(template.paperSize === 'thermal' ? 420 : template.orientation === 'landscape' ? 740 : template.paperSize === 'a5' ? 780 : 1040) * zoom}px`,
              }}
            >
              <DocumentPaper
                template={template}
                company={data.company}
                docData={docData}
                currencies={data.currencies}
                zoom={zoom}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
