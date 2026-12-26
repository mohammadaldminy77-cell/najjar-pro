import { buildAllDefaultTemplates } from './documentTemplates';

export function createSeedData() {
  const company = {
    name: 'منجرة الإتقان للأثاث والديكور',
    tagline: 'تصنيع المطابخ، الأبواب، غرف النوم، والديكورات الخشبية الفاخرة',
    phone: '777452180',
    phone2: '01-442890',
    email: 'info@itqan-wood.ye',
    address: 'صنعاء — شارع الستين الجنوبي، جوار جسر السنينه',
    taxNumber: 'CR-YE-2026-4812',
    services: 'مطابخ حديثة • أبواب سنديان وزان • خزائن ملابس • ديكورات مجالس • تشطيب فيلات ومكاتب',
    logo: './assets/logo.jpg',
    baseCurrency: 'YER',
    cloudSyncUrl: '',
    cloudSyncEnabled: true,
    autoSync: true,
  };

  const currencies = [
    { id: 'cur_yer', code: 'YER', name: 'ريال يمني', symbol: 'ر.ي', rate: 1, isBase: true },
    { id: 'cur_sar', code: 'SAR', name: 'ريال سعودي', symbol: 'ر.س', rate: 140, isBase: false },
    { id: 'cur_usd', code: 'USD', name: 'دولار أمريكي', symbol: '$', rate: 530, isBase: false },
  ];

  const categories = [
    { id: 'cat_wood', name: 'أخشاب طبيعية وألواح', color: '#3E2723' },
    { id: 'cat_doors', name: 'أبواب وحلوق', color: '#7D4E24' },
    { id: 'cat_kitchen', name: 'مطابخ وخزائن', color: '#1F513F' },
    { id: 'cat_decor', name: 'ديكورات وتكسيات', color: '#B0732C' },
    { id: 'cat_hw', name: 'مفصلات وإكسسوارات', color: '#4A5568' },
    { id: 'cat_paint', name: 'دهانات وورنيش', color: '#8B4513' },
    { id: 'cat_svc', name: 'خدمات تركيب وتصنيع', color: '#1F5887' },
  ];

  const products = [
    { id: 'prd_1', sku: 'WD-101', name: 'لوح MDF تايلاندي 18ملم', categoryId: 'cat_wood', type: 'material', woodType: 'MDF تايلاندي 18ملم', unit: 'لوح', stock: 42, minStock: 15, purchasePrice: 19500, salePrice: 24500 },
    { id: 'prd_2', sku: 'WD-102', name: 'خشب زان أوروبي مبخر', categoryId: 'cat_wood', type: 'material', woodType: 'زان أوروبي طبيعي', unit: 'م³', stock: 4.5, minStock: 2, purchasePrice: 520000, salePrice: 640000 },
    { id: 'prd_3', sku: 'WD-103', name: 'خشب سنديان أمريكي (أرو)', categoryId: 'cat_wood', type: 'material', woodType: 'سنديان أمريكي (أرو)', unit: 'م³', stock: 1.8, minStock: 2.5, purchasePrice: 680000, salePrice: 820000 },
    { id: 'prd_4', sku: 'WD-104', name: 'أبلاكاش بحري مقاوم 18ملم', categoryId: 'cat_wood', type: 'material', woodType: 'أبلاكاش بحري 18ملم', unit: 'لوح', stock: 26, minStock: 10, purchasePrice: 28000, salePrice: 34000 },
    { id: 'prd_5', sku: 'HW-201', name: 'مفصلات هيدروليك ألماني (Soft Close)', categoryId: 'cat_hw', type: 'material', woodType: 'إكسسوارات ومفصلات', unit: 'طقم', stock: 68, minStock: 25, purchasePrice: 3200, salePrice: 4800 },
    { id: 'prd_6', sku: 'PN-301', name: 'ورنيش بولي يوريثان مطفي (جالون)', categoryId: 'cat_paint', type: 'material', woodType: 'دهان وتشطيب', unit: 'علبة', stock: 6, minStock: 10, purchasePrice: 14500, salePrice: 18500 },
    { id: 'prd_7', sku: 'KT-401', name: 'مطبخ مودرن خشب جوز مع مفصلات سوفت', categoryId: 'cat_kitchen', type: 'product', woodType: 'جوز طبيعي (Walnut)', unit: 'م.ط', stock: 0, minStock: 0, purchasePrice: 165000, salePrice: 245000 },
    { id: 'prd_8', sku: 'DR-402', name: 'باب غرفة سنديان كامل مع الحلق والكالون', categoryId: 'cat_doors', type: 'product', woodType: 'سنديان أمريكي (أرو)', unit: 'باب', stock: 5, minStock: 2, purchasePrice: 115000, salePrice: 165000 },
    { id: 'prd_9', sku: 'DC-403', name: 'خزانة ملابس جدارية مع إضاءة مخفية', categoryId: 'cat_kitchen', type: 'product', woodType: 'MDF تايلاندي 18ملم', unit: 'م²', stock: 0, minStock: 0, purchasePrice: 62000, salePrice: 95000 },
    { id: 'prd_10', sku: 'SV-501', name: 'خدمة رفع مقاسات وتصميم 3D', categoryId: 'cat_svc', type: 'service', woodType: 'خدمة', unit: 'خدمة', stock: 999, minStock: 0, purchasePrice: 0, salePrice: 35000 },
    { id: 'prd_11', sku: 'SV-502', name: 'أجور فك وتركيب ونقل داخل المدينة', categoryId: 'cat_svc', type: 'service', woodType: 'خدمة', unit: 'خدمة', stock: 999, minStock: 0, purchasePrice: 0, salePrice: 45000 },
  ];

  const customers = [
    { id: 'cus_1', name: 'م. طارق الأغبري', phone: '777123456', city: 'صنعاء', address: 'حدة — جوار جولة المصباحي', openingBalance: 150000, creditLimit: 2500000, notes: 'مشروع فيلا حدة (مطبخ + 8 أبواب)' },
    { id: 'cus_2', name: 'شركة البنيان للاستثمار العقاري', phone: '771889900', city: 'صنعاء', address: 'شارع الخمسين — برج البنيان', openingBalance: 0, creditLimit: 10000000, notes: 'عميل مؤسسي — شقق سكنية' },
    { id: 'cus_3', name: 'د. سليم المقطري', phone: '733456789', city: 'صنعاء', address: 'الأصبحي — حي المقالح', openingBalance: 85000, creditLimit: 1500000, notes: 'ديكور مكتبة وغرفة نوم رئيسية' },
    { id: 'cus_4', name: 'مطعم ومقهى شرفة صنعاء', phone: '770224466', city: 'صنعاء', address: 'حي الصافية', openingBalance: 0, creditLimit: 3000000, notes: 'تكسيات جدارية وطاولات زان' },
  ];

  const suppliers = [
    { id: 'sup_1', name: 'مؤسسة الشرفي للأخشاب المستوردة', phone: '777998811', city: 'صنعاء', address: 'شارع المطار — منطقة المخازن', openingBalance: 320000, notes: 'مورد رئيسي للزان والسنديان' },
    { id: 'sup_2', name: 'شركة الأمل لألواح الـ MDF والميلامين', phone: '734112233', city: 'الحديدة', address: 'المنطقة الصناعية', openingBalance: 0, notes: 'توريد أسبوعي للألواح التايلاندية' },
    { id: 'sup_3', name: 'مركز النخبة للإكسسوارات والدهانات', phone: '775667788', city: 'صنعاء', address: 'جولة عصر', openingBalance: 45000, notes: 'مفصلات ألمانية وورنيش إيطالي' },
  ];

  const cashboxes = [
    { id: 'cb_main', name: 'الصندوق الرئيسي (المعرض)', type: 'cash', accountNumber: 'CASH-01', currency: 'YER', openingBalance: 650000 },
    { id: 'cb_workshop', name: 'خزنة الورشة (مصروفات يومية)', type: 'cash', accountNumber: 'CASH-02', currency: 'YER', openingBalance: 450000 },
    { id: 'cb_kuraimi', name: 'بنك الكريمي الإسلامي', type: 'bank', accountNumber: '104-882910', currency: 'SAR', openingBalance: 12500 },
    { id: 'cb_tadhamon', name: 'بنك التضامن الإسلامي', type: 'bank', accountNumber: '220-554120', currency: 'USD', openingBalance: 3400 },
  ];

  const invoices = [
    {
      id: 'inv_1',
      number: 'INV-2026-001',
      date: '2026-12-08',
      dueDate: '2026-12-28',
      customerId: 'cus_1',
      currency: 'YER',
      status: 'partial',
      discount: 50000,
      taxRate: 0,
      notes: 'توريد وتركيب مطبخ جوز طبيعي كامل مع الإكسسوارات الهيدروليك.',
      items: [
        { id: 'it1', productId: 'prd_7', name: 'مطبخ مودرن خشب جوز مع مفصلات سوفت', woodType: 'جوز طبيعي (Walnut)', dimensions: '6.5 م طول × 2.4 ارتفاع', unit: 'م.ط', qty: 6.5, price: 245000, discount: 0 },
        { id: 'it2', productId: 'prd_11', name: 'أجور فك وتركيب ونقل داخل المدينة', woodType: 'خدمة', dimensions: '—', unit: 'خدمة', qty: 1, price: 45000, discount: 0 },
      ],
      paidAmount: 950000,
      total: 1587500,
      attachments: [
        { id: 'att_1', name: 'تصميم_المطبخ_النهائي.jpg', dataUrl: './assets/kitchen.jpg', type: 'image/jpeg' },
      ],
    },
    {
      id: 'inv_2',
      number: 'INV-2026-002',
      date: '2026-12-16',
      dueDate: '2026-12-30',
      customerId: 'cus_2',
      currency: 'YER',
      status: 'paid',
      discount: 0,
      taxRate: 0,
      notes: 'دفعة 8 أبواب سنديان مع الحلق والكالون الإيطالي لشقق الدور الثالث.',
      items: [
        { id: 'it3', productId: 'prd_8', name: 'باب غرفة سنديان كامل مع الحلق والكالون', woodType: 'سنديان أمريكي (أرو)', dimensions: '90 × 215 سم', unit: 'باب', qty: 8, price: 165000, discount: 0 },
      ],
      paidAmount: 1320000,
      total: 1320000,
      attachments: [
        { id: 'att_2', name: 'نموذج_الأبواب.jpg', dataUrl: './assets/door.jpg', type: 'image/jpeg' },
      ],
    },
    {
      id: 'inv_3',
      number: 'INV-2026-003',
      date: '2026-12-21',
      dueDate: '2027-01-05',
      customerId: 'cus_3',
      currency: 'YER',
      status: 'unpaid',
      discount: 15000,
      taxRate: 0,
      notes: 'خزانة ملابس جدارية 4.2م × 2.8م مع إضاءة LED مخفية.',
      items: [
        { id: 'it4', productId: 'prd_9', name: 'خزانة ملابس جدارية مع إضاءة مخفية', woodType: 'MDF تايلاندي 18ملم', dimensions: '4.2 × 2.8 م', unit: 'م²', qty: 11.76, price: 95000, discount: 0 },
      ],
      paidAmount: 0,
      total: 1102200,
      attachments: [],
    },
  ];

  const quotes = [
    {
      id: 'qt_1',
      number: 'QT-2026-101',
      date: '2026-12-22',
      validUntil: '2027-01-05',
      customerId: 'cus_4',
      currency: 'YER',
      status: 'sent',
      discount: 25000,
      notes: 'يشمل التصميم الثلاثي الأبعاد والدهان المقاوم للخدش.',
      items: [
        { id: 'qi1', productId: '', name: 'طاولات ضيافة خشب زان 120×70', woodType: 'زان أوروبي طبيعي', color: 'بني جوزي مطفي', dimensions: '120×70×75 سم', unit: 'قطعة', qty: 10, price: 82000, discount: 0 },
        { id: 'qi2', productId: '', name: 'تكسيات جدارية شرائح خشبية', woodType: 'سنديان أمريكي (أرو)', color: 'بلوط دافئ', dimensions: '18 م²', unit: 'م²', qty: 18, price: 48000, discount: 0 },
      ],
      total: 1659000,
    },
    {
      id: 'qt_2',
      number: 'QT-2026-102',
      date: '2026-12-24',
      validUntil: '2027-01-07',
      customerId: 'cus_1',
      currency: 'YER',
      status: 'approved',
      discount: 0,
      notes: 'أبواب المدخل الرئيسي للمجلس مع نقش هندسي.',
      items: [
        { id: 'qi3', productId: 'prd_8', name: 'باب دبل فاخر للمجلس', woodType: 'جوز طبيعي (Walnut)', color: 'جوز غامق ورنيش حريري', dimensions: '160×240 سم', unit: 'باب', qty: 1, price: 480000, discount: 0 },
      ],
      total: 480000,
    },
  ];

  const measurements = [
    {
      id: 'ms_1',
      number: 'MS-2026-014',
      date: '2026-12-20',
      customerId: 'cus_1',
      siteName: 'فيلا م. طارق — حدة',
      status: 'approved',
      notes: 'تم اعتماد القياسات النهائية مع مهندس الموقع، يُراعى ترك 1.5سم خلوص أسفل الأبواب.',
      rows: [
        { id: 'mr1', location: 'المطبخ الرئيسي', item: 'خزائن سفلية وعلوية', woodType: 'جوز طبيعي (Walnut)', length: 6.5, width: 0.6, height: 2.4, count: 1, unit: 'م.ط', area: 6.5, unitPrice: 245000 },
        { id: 'mr2', location: 'غرفة النوم الرئيسية', item: 'خزانة ملابس جدارية', woodType: 'MDF تايلاندي 18ملم', length: 3.8, width: 0.6, height: 2.7, count: 1, unit: 'م²', area: 10.26, unitPrice: 95000 },
        { id: 'mr3', location: 'غرف الأطفال (1 و2)', item: 'أبواب سنديان كاملة', woodType: 'سنديان أمريكي (أرو)', length: 0.9, width: 0.2, height: 2.15, count: 4, unit: 'م²', area: 7.74, unitPrice: 82000 },
      ],
    },
    {
      id: 'ms_2',
      number: 'MS-2026-015',
      date: '2026-12-24',
      customerId: 'cus_4',
      siteName: 'مطعم شرفة صنعاء — الصافية',
      status: 'pending',
      notes: 'بانتظار مراجعة العميل واعتماد نوع التشطيب.',
      rows: [
        { id: 'mr4', location: 'صالة الاستقبال', item: 'تكسيات جدارية شرائح', woodType: 'سنديان أمريكي (أرو)', length: 6.0, width: 0.05, height: 3.0, count: 1, unit: 'م²', area: 18.0, unitPrice: 48000 },
      ],
    },
  ];

  const purchases = [
    {
      id: 'pur_1',
      number: 'PUR-2026-041',
      supplierInvoiceNo: 'SH-9841',
      date: '2026-12-05',
      supplierId: 'sup_1',
      currency: 'YER',
      status: 'partial',
      discount: 0,
      notes: 'دفعة أخشاب زان وسنديان للمشاريع الجديدة.',
      items: [
        { id: 'pi1', productId: 'prd_2', name: 'خشب زان أوروبي مبخر', woodType: 'زان أوروبي طبيعي', unit: 'م³', qty: 2, price: 520000, discount: 0 },
        { id: 'pi2', productId: 'prd_3', name: 'خشب سنديان أمريكي (أرو)', woodType: 'سنديان أمريكي (أرو)', unit: 'م³', qty: 1, price: 680000, discount: 0 },
      ],
      paidAmount: 1000000,
      total: 1720000,
      scannedImage: null,
    },
    {
      id: 'pur_2',
      number: 'PUR-2026-042',
      supplierInvoiceNo: 'AM-2204',
      date: '2026-12-18',
      supplierId: 'sup_2',
      currency: 'YER',
      status: 'paid',
      discount: 10000,
      notes: 'ألواح MDF وأبلاكاش بحري.',
      items: [
        { id: 'pi3', productId: 'prd_1', name: 'لوح MDF تايلاندي 18ملم', woodType: 'MDF تايلاندي 18ملم', unit: 'لوح', qty: 20, price: 19500, discount: 0 },
        { id: 'pi4', productId: 'prd_4', name: 'أبلاكاش بحري مقاوم 18ملم', woodType: 'أبلاكاش بحري 18ملم', unit: 'لوح', qty: 10, price: 28000, discount: 0 },
      ],
      paidAmount: 660000,
      total: 660000,
      scannedImage: null,
    },
  ];

  const vouchers = [
    { id: 'vch_1', number: 'RCV-2026-001', type: 'receipt', date: '2026-12-09', cashboxId: 'cb_main', partyType: 'customer', partyId: 'cus_1', invoiceId: 'inv_1', amount: 950000, currency: 'YER', method: 'نقدي', note: 'دفعة أولى من عقد المطبخ — م. طارق الأغبري' },
    { id: 'vch_2', number: 'RCV-2026-002', type: 'receipt', date: '2026-12-16', cashboxId: 'cb_main', partyType: 'customer', partyId: 'cus_2', invoiceId: 'inv_2', amount: 1320000, currency: 'YER', method: 'تحويل بنكي', note: 'سداد كامل فاتورة أبواب البنيان' },
    { id: 'vch_3', number: 'PAY-2026-001', type: 'payment', date: '2026-12-06', cashboxId: 'cb_main', partyType: 'supplier', partyId: 'sup_1', invoiceId: 'pur_1', amount: 1000000, currency: 'YER', method: 'نقدي', note: 'دفعة من حساب مؤسسة الشرفي للأخشاب' },
    { id: 'vch_4', number: 'PAY-2026-002', type: 'payment', date: '2026-12-18', cashboxId: 'cb_main', partyType: 'supplier', partyId: 'sup_2', invoiceId: 'pur_2', amount: 660000, currency: 'YER', method: 'نقدي', note: 'سداد فاتورة ألواح MDF كاملة' },
  ];

  const transfers = [
    { id: 'tr_1', number: 'TRF-2026-001', date: '2026-12-12', fromCashboxId: 'cb_main', toCashboxId: 'cb_workshop', amount: 120000, fromCurrency: 'YER', toCurrency: 'YER', convertedAmount: 120000, note: 'تغذية عهدة الورشة للمصروفات اليومية' },
  ];

  const projects = [
    {
      id: 'prj_1',
      code: 'PRJ-2026-01',
      title: 'مطبخ مودرن فاخر — فيلا م. طارق',
      customerId: 'cus_1',
      invoiceId: 'inv_1',
      stage: 'painting', // new | measuring | cutting | assembly | painting | ready | delivered
      progress: 75,
      startDate: '2026-12-08',
      dueDate: '2026-12-30',
      budget: 1587500,
      estimatedCost: 980000,
      leadWorkerId: 'emp_1',
      notes: 'تم الانتهاء من التجميع، حالياً في كابينة الدهان والتشطيب النهائي.',
      image: './assets/kitchen.jpg',
    },
    {
      id: 'prj_2',
      code: 'PRJ-2026-02',
      title: 'تجهيز 8 أبواب سنديان — برج البنيان',
      customerId: 'cus_2',
      invoiceId: 'inv_2',
      stage: 'delivered',
      progress: 100,
      startDate: '2026-12-01',
      dueDate: '2026-12-18',
      budget: 1320000,
      estimatedCost: 860000,
      leadWorkerId: 'emp_2',
      notes: 'تم التركيب والتسليم النهائي بتوقيع المهندس المشرف.',
      image: './assets/door.jpg',
    },
    {
      id: 'prj_3',
      code: 'PRJ-2026-03',
      title: 'خزانة ملابس جدارية — د. سليم المقطري',
      customerId: 'cus_3',
      invoiceId: 'inv_3',
      stage: 'cutting',
      progress: 35,
      startDate: '2026-12-22',
      dueDate: '2027-01-08',
      budget: 1102200,
      estimatedCost: 685000,
      leadWorkerId: 'emp_3',
      notes: 'جارٍ تقطيع ألواح MDF وتجهيز شرائط الـ PVC.',
      image: null,
    },
  ];

  const tasks = [
    { id: 'tsk_1', title: 'دهان الوجه النهائي لدرج المطبخ الجوز', projectId: 'prj_1', workerId: 'emp_4', priority: 'urgent', status: 'in_progress', dueDate: '2026-12-27', notes: 'استخدام ورنيش مطفي ألماني' },
    { id: 'tsk_2', title: 'تقطيع ألواح MDF للخزانة الجدارية', projectId: 'prj_3', workerId: 'emp_3', priority: 'high', status: 'in_progress', dueDate: '2026-12-28', notes: 'مراجعة كشف المقاسات MS-2026-014' },
    { id: 'tsk_3', title: 'تركيب مفصلات السوفت كلوز ومقابض النحاس', projectId: 'prj_1', workerId: 'emp_1', priority: 'medium', status: 'todo', dueDate: '2026-12-29', notes: 'بعد جفاف الدهان بـ 24 ساعة' },
    { id: 'tsk_4', title: 'فحص ومعاينة شحنة ألواح الأبلاكاش', projectId: '', workerId: 'emp_2', priority: 'normal', status: 'done', dueDate: '2026-12-20', notes: 'تم الجرد والتسليم للمستودع' },
  ];

  const employees = [
    { id: 'emp_1', name: 'عبده قائد الذبحاني', role: 'نجار أول (فني مطابخ)', phone: '771230011', wageType: 'daily', wageRate: 14000, monthlyBase: 360000, joinDate: '2024-03-10', active: true },
    { id: 'emp_2', name: 'أحمد صالح الريمي', role: 'نجار أبواب وتجميع', phone: '773450022', wageType: 'daily', wageRate: 12000, monthlyBase: 310000, joinDate: '2024-09-01', active: true },
    { id: 'emp_3', name: 'محمد علي الحميري', role: 'مشغل منشار طاولة و CNC', phone: '735660033', wageType: 'monthly', wageRate: 10000, monthlyBase: 260000, joinDate: '2025-01-15', active: true },
    { id: 'emp_4', name: 'خالد يحيى الصبري', role: 'فني دهان وتشطيب', phone: '778990044', wageType: 'daily', wageRate: 13000, monthlyBase: 330000, joinDate: '2025-04-20', active: true },
  ];

  const attendance = [
    { id: 'attd_1', date: '2026-12-26', employeeId: 'emp_1', status: 'present', checkIn: '08:00', checkOut: '17:00', note: '' },
    { id: 'attd_2', date: '2026-12-26', employeeId: 'emp_2', status: 'present', checkIn: '08:10', checkOut: '17:00', note: '' },
    { id: 'attd_3', date: '2026-12-26', employeeId: 'emp_3', status: 'late', checkIn: '09:05', checkOut: '17:30', note: 'تأخر ساعة بسبب المواصلات' },
    { id: 'attd_4', date: '2026-12-26', employeeId: 'emp_4', status: 'present', checkIn: '08:00', checkOut: '17:00', note: '' },
  ];

  const wagePayments = [
    { id: 'wp_1', date: '2026-12-15', employeeId: 'emp_1', amount: 150000, type: 'advance', cashboxId: 'cb_workshop', note: 'سلفة منتصف الشهر' },
    { id: 'wp_2', date: '2026-12-20', employeeId: 'emp_2', amount: 120000, type: 'advance', cashboxId: 'cb_workshop', note: 'دفعة من مستحقات ديسمبر' },
  ];

  const expenses = [
    { id: 'exp_1', date: '2026-12-03', category: 'إيجار', description: 'إيجار الورشة والمعرض — شهر ديسمبر', amount: 280000, currency: 'YER', cashboxId: 'cb_main', note: 'مدفوع لمالك العقار' },
    { id: 'exp_2', date: '2026-12-14', category: 'كهرباء وديزل', description: 'وقود مولد الورشة + كهرباء تجارية', amount: 95000, currency: 'YER', cashboxId: 'cb_workshop', note: '' },
    { id: 'exp_3', date: '2026-12-19', category: 'نقل ومشوارات', description: 'أجور دينا لنقل أبواب برج البنيان', amount: 35000, currency: 'YER', cashboxId: 'cb_workshop', note: '' },
  ];

  const assets = [
    { id: 'ast_1', name: 'منشار صينية إيطالي مع مسطرة 3.2م', category: 'آلات تقطيع', purchaseDate: '2023-06-15', purchaseValue: 2650000, status: 'excellent', location: 'صالة التقطيع', nextMaintenance: '2027-01-20' },
    { id: 'ast_2', name: 'ماكينة لصق حواف أوتوماتيك (Edge Bander)', category: 'آلات تشطيب', purchaseDate: '2024-02-10', purchaseValue: 1950000, status: 'good', location: 'قسم الألواح', nextMaintenance: '2027-01-05' },
    { id: 'ast_3', name: 'كمبروسور هواء 300 لتر مع مسدسات رش', category: 'معدات دهان', purchaseDate: '2024-08-22', purchaseValue: 480000, status: 'needs_service', location: 'كابينة الدهان', nextMaintenance: '2026-12-28' },
    { id: 'ast_4', name: 'شاحنة نقل خفيف (دينا)', category: 'مركبات', purchaseDate: '2022-11-01', purchaseValue: 5400000, status: 'good', location: 'ساحة الورشة', nextMaintenance: '2027-02-15' },
  ];

  const maintenanceLogs = [
    { id: 'mnt_1', date: '2026-12-10', assetId: 'ast_1', title: 'سن شفرة المنشار ومعايرة الزاوية 45', cost: 28000, technician: 'م. عبده الصياد', status: 'done', note: 'تعمل بدقة ممتازة' },
    { id: 'mnt_2', date: '2026-12-25', assetId: 'ast_3', title: 'تغيير فلتر الهواء وزيت الضغط', cost: 18500, technician: 'ورشة النصر', status: 'scheduled', note: 'مجدولة خلال 3 أيام' },
  ];

  const stockMovements = [
    { id: 'sm_1', date: '2026-12-05', productId: 'prd_2', type: 'in', qty: 2, ref: 'PUR-2026-041', note: 'شراء من مؤسسة الشرفي' },
    { id: 'sm_2', date: '2026-12-16', productId: 'prd_8', type: 'out', qty: 8, ref: 'INV-2026-002', note: 'صرف لفاتورة برج البنيان' },
    { id: 'sm_3', date: '2026-12-18', productId: 'prd_1', type: 'in', qty: 20, ref: 'PUR-2026-042', note: 'شراء من شركة الأمل' },
  ];

  return {
    version: 1,
    company,
    currencies,
    categories,
    products,
    customers,
    suppliers,
    cashboxes,
    invoices,
    quotes,
    measurements,
    purchases,
    vouchers,
    transfers,
    projects,
    tasks,
    employees,
    attendance,
    wagePayments,
    expenses,
    assets,
    maintenanceLogs,
    stockMovements,
    documentTemplates: buildAllDefaultTemplates(company),
    syncMeta: {
      lastSyncedAt: new Date().toISOString(),
      pendingCount: 0,
      status: 'synced',
    },
  };
}
