// تعريف أنواع المستندات الـ 11 وخيارات التخصيص لكل مستند

export const DOCUMENT_TYPES = [
  { id: 'sales_invoice', label: 'فاتورة مبيعات', short: 'فاتورة مبيعات' },
  { id: 'purchase_invoice', label: 'فاتورة شراء', short: 'فاتورة شراء' },
  { id: 'quotation', label: 'عرض سعر', short: 'عرض سعر' },
  { id: 'receipt_voucher', label: 'سند قبض', short: 'سند قبض' },
  { id: 'payment_voucher', label: 'سند صرف', short: 'سند صرف' },
  { id: 'customer_statement', label: 'كشف حساب عميل', short: 'كشف عميل' },
  { id: 'supplier_statement', label: 'كشف حساب مورد', short: 'كشف مورد' },
  { id: 'financial_report', label: 'التقرير المالي', short: 'التقرير المالي' },
  { id: 'inventory_report', label: 'تقرير المخزون', short: 'تقرير المخزون' },
  { id: 'project_report', label: 'تقرير مشروع / أمر عمل', short: 'تقرير مشروع' },
  { id: 'measurements_sheet', label: 'كشف مقاسات', short: 'كشف مقاسات' },
];

export const SECTION_LABELS = {
  header: 'ترويسة المنشأة والشعار',
  title: 'شريط عنوان المستند',
  party: 'بيانات العميل / المورد / المرجع',
  items: 'جدول البنود والتفاصيل',
  totals: 'ملخص الإجماليات والأرصدة',
  tafqeet: 'التفقيط (المبلغ كتابةً)',
  notes: 'الملاحظات والشروط والأحكام',
  signatures: 'التوقيعات والختم الرسمي',
};

export const COLUMN_LABELS = {
  index: 'م',
  description: 'الوصف / البند',
  woodType: 'نوع الخشب',
  dimensions: 'المقاسات',
  unit: 'الوحدة',
  qty: 'الكمية',
  price: 'سعر الوحدة',
  discount: 'الخصم',
  total: 'الإجمالي',
};

export const COLOR_PRESETS = [
  { name: 'جوزي ملكي', primary: '#3E2723', accent: '#B0732C' },
  { name: 'أخضر أرز', primary: '#1F513F', accent: '#B0732C' },
  { name: 'فحمي معماري', primary: '#222831', accent: '#9A6B32' },
  { name: 'كحلي رسمي', primary: '#1B365D', accent: '#B4823E' },
  { name: 'برونزي دافئ', primary: '#5C3A21', accent: '#2D6A4F' },
  { name: 'خمري فاخر', primary: '#5A1F2B', accent: '#B08946' },
];

export function createDefaultTemplate(docType, company = {}) {
  const meta = DOCUMENT_TYPES.find((d) => d.id === docType) || DOCUMENT_TYPES[0];
  const isStatement = docType === 'customer_statement' || docType === 'supplier_statement';
  const isVoucher = docType === 'receipt_voucher' || docType === 'payment_voucher';
  const isMeasurement = docType === 'measurements_sheet';

  return {
    docType,
    title: meta.label,
    paperSize: 'a4', // a4 | a5 | thermal
    orientation: 'portrait', // portrait | landscape
    headerStyle: 'classic', // classic | modern | bordered | minimal
    primaryColor: '#3E2723',
    accentColor: '#B0732C',
    fontFamily: 'Cairo',
    fontScale: 1,
    showLogo: true,
    logoPosition: 'right', // right | center | left
    logoSize: 72,
    showCompanyName: true,
    showTagline: true,
    showContact: true,
    showServices: true,
    showTaxNumber: true,
    showTafqeet: true,
    showStamp: true,
    showQR: !isStatement,
    showCurrencyBadge: true,
    terms:
      docType === 'quotation'
        ? 'هذا العرض سارٍ لمدة 14 يوماً من تاريخ إصداره. يتم توريد الأخشاب الطبيعية المعتمدة حسب العينة المتفق عليها. الدفعة الأولى 50% عند التعميد.'
        : isMeasurement
          ? 'تُعد هذه المقاسات نهائية ومعتمدة بعد توقيع العميل والمهندس المختص. أي تعديل بعد البدء في التقطيع يُحتسب بتكلفة إضافية.'
          : isVoucher
            ? 'يُعتبر هذا السند رسمياً وموثقاً برقم قيد آلي بعد التوقيع والختم.'
            : 'نشكركم لتعاملكم معنا. جميع أعمالنا مشمولة بضمان الجودة والتشطيب ضد عيوب التصنيع لمدة سنة كاملة.',
    footerText: `${company.name || 'منجرة الإتقان للديكور والأثاث'} — جودة خشبية تدوم لأجيال`,
    signatureLabels: isVoucher
      ? ['المستلم', 'أمين الصندوق', 'إدارة المنشأة']
      : isMeasurement
        ? ['توقيع العميل (اعتماد المقاسات)', 'فني الرفع والقياسات', 'مدير الورشة']
        : ['توقيع العميل', 'المحاسب', 'اعتماد الإدارة'],
    sectionOrder: ['header', 'title', 'party', 'items', 'totals', 'tafqeet', 'notes', 'signatures'],
    sectionVisibility: {
      header: true,
      title: true,
      party: true,
      items: !isVoucher,
      totals: true,
      tafqeet: true,
      notes: true,
      signatures: true,
    },
    columnsVisibility: {
      index: true,
      description: true,
      woodType: docType !== 'financial_report' && docType !== 'inventory_report',
      dimensions: docType === 'quotation' || docType === 'sales_invoice' || isMeasurement,
      unit: true,
      qty: true,
      price: !isMeasurement,
      discount: docType === 'sales_invoice' || docType === 'quotation' || docType === 'purchase_invoice',
      total: true,
    },
  };
}

export function buildAllDefaultTemplates(company) {
  const result = {};
  for (const dt of DOCUMENT_TYPES) {
    result[dt.id] = createDefaultTemplate(dt.id, company);
  }
  return result;
}
