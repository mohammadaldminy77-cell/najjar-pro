import {
  Receipt,
  Wallet,
  Users,
  Hammer,
  AlertTriangle,
  FileText,
  Ruler,
  ShoppingCart,
  Camera,
  Palette,
  ArrowUpLeft,
  Boxes,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { convertCurrency, formatMoney, formatDate } from '../utils/format';

const STAGE_LABELS = {
  new: { label: 'جديد', cls: 'badge-neutral' },
  measuring: { label: 'رفع مقاسات', cls: 'badge-info' },
  cutting: { label: 'تقطيع', cls: 'badge-brass' },
  assembly: { label: 'تجميع', cls: 'badge-primary' },
  painting: { label: 'دهان وتشطيب', cls: 'badge-warning' },
  ready: { label: 'جاهز للتسليم', cls: 'badge-success' },
  delivered: { label: 'تم التسليم', cls: 'badge-success' },
};

export function DashboardPage() {
  const {
    data,
    computed,
    displayCurrency,
    setActivePage,
    setQuickPurchaseOpen,
    setOcrScannerOpen,
    openDocument,
  } = useApp();

  if (!data || !computed) return null;
  const base = data.company.baseCurrency || 'YER';
  const fmt = (val) => formatMoney(convertCurrency(val, base, displayCurrency, data.currencies), displayCurrency, data.currencies);

  const activeProjects = data.projects.filter((p) => p.stage !== 'delivered');
  const maxBar = Math.max(computed.totalSales, computed.totalPurchases, computed.totalExpenses, computed.totalWages, 1);

  const chartBars = [
    { label: 'المبيعات', value: computed.totalSales, color: '#1F513F' },
    { label: 'المقبوضات', value: computed.totalReceipts, color: '#2F7A5D' },
    { label: 'المشتريات', value: computed.totalPurchases, color: '#B0732C' },
    { label: 'المصروفات', value: computed.totalExpenses, color: '#8A4F2B' },
    { label: 'الأجور', value: computed.totalWages, color: '#4E342E' },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>لوحة التحكم الرئيسية</h1>
          <p className="page-subtitle">ملخص حي للمبيعات، الصناديق، المخزون، وسير العمل داخل {data.company.name}</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => openDocument('financial_report')}>
            <Palette size={15} />
            طباعة التقرير المالي
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setActivePage('sales')}>
            <Receipt size={15} />
            فاتورة مبيعات جديدة
          </button>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="quick-strip">
        <button type="button" className="quick-tile" onClick={() => setActivePage('sales')}>
          <span className="quick-tile-icon" style={{ background: 'var(--cedar-soft)', color: 'var(--cedar)' }}><Receipt size={17} /></span>
          <span>فاتورة مبيعات</span>
        </button>
        <button type="button" className="quick-tile" onClick={() => setActivePage('quotes')}>
          <span className="quick-tile-icon" style={{ background: 'var(--brass-soft)', color: 'var(--brass)' }}><FileText size={17} /></span>
          <span>عرض سعر جديد</span>
        </button>
        <button type="button" className="quick-tile" onClick={() => setActivePage('measurements')}>
          <span className="quick-tile-icon" style={{ background: 'var(--info-bg)', color: 'var(--info)' }}><Ruler size={17} /></span>
          <span>كشف مقاسات</span>
        </button>
        <button type="button" className="quick-tile" onClick={() => setQuickPurchaseOpen(true)}>
          <span className="quick-tile-icon"><ShoppingCart size={17} /></span>
          <span>شراء خامات</span>
        </button>
        <button type="button" className="quick-tile" onClick={() => setOcrScannerOpen(true)}>
          <span className="quick-tile-icon" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}><Camera size={17} /></span>
          <span>مسح فاتورة</span>
        </button>
        <button type="button" className="quick-tile" onClick={() => setActivePage('designer')}>
          <span className="quick-tile-icon" style={{ background: 'var(--brass-soft)', color: 'var(--brass-hover)' }}><Palette size={17} /></span>
          <span>مصمم المستندات</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">إجمالي المبيعات</span>
            <span className="kpi-icon cedar"><TrendingUp size={18} /></span>
          </div>
          <div className="kpi-value num">{fmt(computed.totalSales)}</div>
          <div className="kpi-meta">
            <span>{data.invoices.length} فواتير مصدرة</span>
            <span style={{ color: 'var(--cedar)', fontWeight: 700 }}>صافي {fmt(computed.netProfit)}</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">رصيد الصناديق والبنوك</span>
            <span className="kpi-icon brass"><Wallet size={18} /></span>
          </div>
          <div className="kpi-value num">{fmt(computed.totalCashInBase)}</div>
          <div className="kpi-meta">
            <span>{data.cashboxes.length} حسابات نشطة</span>
            <span>متعدد العملات</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">ذمم العملاء (المدينون)</span>
            <span className="kpi-icon info"><Users size={18} /></span>
          </div>
          <div className="kpi-value num">{fmt(computed.totalReceivables)}</div>
          <div className="kpi-meta">
            <span>على الموردين: <strong className="num">{fmt(computed.totalPayables)}</strong></span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">قيمة المخزون الحالية</span>
            <span className="kpi-icon"><Boxes size={18} /></span>
          </div>
          <div className="kpi-value num">{fmt(computed.inventoryValue)}</div>
          <div className="kpi-meta">
            <span>{activeProjects.length} مشاريع نشطة بالورشة</span>
            {computed.lowStockProducts.length > 0 && (
              <span className="badge badge-warning">{computed.lowStockProducts.length} نواقص</span>
            )}
          </div>
        </div>
      </div>

      {/* Main Dashboard Grid */}
      <div className="grid-dashboard" style={{ marginBottom: 16 }}>
        {/* SVG Financial Bar Chart */}
        <div className="card">
          <div className="card-header">
            <h3>ملخص الحركة المالية (بالعملة المختارة)</h3>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setActivePage('reports')}>
              التقارير التفصيلية
              <ArrowUpLeft size={14} />
            </button>
          </div>
          <div className="card-padded">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {chartBars.map((bar) => {
                const pct = Math.max(4, Math.round((bar.value / maxBar) * 100));
                return (
                  <div key={bar.label}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, fontSize: '0.88rem' }}>
                      <span style={{ fontWeight: 600 }}>{bar.label}</span>
                      <span className="num" style={{ fontWeight: 700, color: bar.color }}>{fmt(bar.value)}</span>
                    </div>
                    <div style={{ height: 14, background: 'var(--bg-subtle)', borderRadius: 99, overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${pct}%`,
                          height: '100%',
                          background: bar.color,
                          borderRadius: 99,
                          transition: 'width 400ms ease',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Active Projects & Low Stock Alerts */}
        <div className="card">
          <div className="card-header">
            <h3>حالة المشاريع الجارية في الورشة</h3>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setActivePage('projects')}>
              عرض الكل
              <ArrowUpLeft size={14} />
            </button>
          </div>
          <div className="card-padded" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {data.projects.slice(0, 3).map((prj) => {
              const st = STAGE_LABELS[prj.stage] || STAGE_LABELS.new;
              const cus = data.customers.find((c) => c.id === prj.customerId);
              return (
                <div
                  key={prj.id}
                  style={{
                    padding: 12,
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-sm)',
                    background: '#fcfaf7',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <strong style={{ fontSize: '0.9rem' }}>{prj.title}</strong>
                    <span className={`badge ${st.cls}`}>{st.label}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    <span>{cus?.name || '—'}</span>
                    <span>التسليم: {formatDate(prj.dueDate)}</span>
                  </div>
                  <div className="progress-track">
                    <div className={`progress-fill ${prj.progress >= 100 ? '' : 'brass'}`} style={{ width: `${prj.progress}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3>أحدث فواتير المبيعات</h3>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setActivePage('sales')}>
              المبيعات
              <ArrowUpLeft size={14} />
            </button>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>رقم الفاتورة</th>
                  <th>العميل</th>
                  <th>الإجمالي</th>
                  <th>الحالة</th>
                </tr>
              </thead>
              <tbody>
                {data.invoices.slice(0, 5).map((inv) => {
                  const cus = data.customers.find((c) => c.id === inv.customerId);
                  return (
                    <tr key={inv.id}>
                      <td><strong>{inv.number}</strong></td>
                      <td>{cus?.name || '—'}</td>
                      <td className="num">{formatMoney(inv.total, inv.currency, data.currencies)}</td>
                      <td>
                        <span className={`badge ${inv.status === 'paid' ? 'badge-success' : inv.status === 'partial' ? 'badge-warning' : 'badge-danger'}`}>
                          {inv.status === 'paid' ? 'مدفوعة' : inv.status === 'partial' ? 'جزئية' : 'آجلة'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <AlertTriangle size={16} style={{ color: 'var(--warning)' }} />
              تنبيهات نواقص المخزون والأخشاب
            </h3>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setActivePage('inventory')}>
              المخزون
              <ArrowUpLeft size={14} />
            </button>
          </div>
          <div className="card-padded">
            {computed.lowStockProducts.length === 0 ? (
              <div className="empty-state" style={{ padding: 20 }}>
                <span style={{ color: 'var(--cedar)', fontWeight: 600 }}>جميع المواد والأخشاب فوق حد الطلب الأدنى</span>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {computed.lowStockProducts.map((p) => (
                  <div
                    key={p.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--warning-bg)',
                      border: '1px solid rgba(168,100,16,0.2)',
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: '0.88rem' }}>{p.name}</strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{p.woodType} • الحد الأدنى: {p.minStock} {p.unit}</div>
                    </div>
                    <span className="badge badge-danger num">{p.stock} {p.unit}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
