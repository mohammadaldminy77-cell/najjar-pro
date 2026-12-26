import { useState, useMemo } from 'react';
import {
  LayoutDashboard,
  FileText,
  Ruler,
  Receipt,
  Users,
  ShoppingCart,
  Truck,
  Package,
  Boxes,
  Hammer,
  CheckSquare,
  HardHat,
  Landmark,
  Wallet,
  Wrench,
  Coins,
  BarChart3,
  Palette,
  Settings,
  Menu,
  Search,
  RefreshCw,
  Wifi,
  WifiOff,
  Camera,
  PlusCircle,
  Download,
  X,
} from 'lucide-react';
import { useApp } from '../store/AppContext';

export const NAV_GROUPS = [
  {
    label: 'المبيعات والعملاء',
    items: [
      { id: 'dashboard', label: 'لوحة التحكم', icon: LayoutDashboard },
      { id: 'quotes', label: 'عروض الأسعار', icon: FileText },
      { id: 'measurements', label: 'كشف المقاسات والأمتار', icon: Ruler },
      { id: 'sales', label: 'المبيعات والفواتير', icon: Receipt },
      { id: 'customers', label: 'العملاء وكشوف الحساب', icon: Users },
    ],
  },
  {
    label: 'المشتريات والمخزون',
    items: [
      { id: 'purchases', label: 'المشتريات والمسح الضوئي', icon: ShoppingCart },
      { id: 'suppliers', label: 'الموردون', icon: Truck },
      { id: 'products', label: 'المنتجات والخدمات', icon: Package },
      { id: 'inventory', label: 'المخزون والجرد', icon: Boxes },
    ],
  },
  {
    label: 'الورشة والإنتاج والموظفون',
    items: [
      { id: 'projects', label: 'المشاريع وأوامر العمل', icon: Hammer },
      { id: 'tasks', label: 'التصنيع والمهام اليومية', icon: CheckSquare },
      { id: 'employees', label: 'الموظفون والحضور والأجور', icon: HardHat },
    ],
  },
  {
    label: 'الحسابات والمالية',
    items: [
      { id: 'accounts', label: 'الحسابات المالية', icon: Landmark },
      { id: 'cashboxes', label: 'الصناديق والسندات', icon: Wallet },
      { id: 'expenses', label: 'المصروفات والأصول والصيانة', icon: Wrench },
      { id: 'currencies', label: 'العملات وأسعار الصرف', icon: Coins },
    ],
  },
  {
    label: 'التقارير والتصميم',
    items: [
      { id: 'reports', label: 'التقارير والميزانية', icon: BarChart3 },
      { id: 'designer', label: 'مصمم الفواتير والمستندات', icon: Palette },
      { id: 'settings', label: 'الإعدادات والمزامنة', icon: Settings },
    ],
  },
];

export function Layout({ children }) {
  const {
    data,
    computed,
    activePage,
    setActivePage,
    isOnline,
    isSyncing,
    syncNow,
    displayCurrency,
    setDisplayCurrency,
    setQuickPurchaseOpen,
    setOcrScannerOpen,
    installPromptEvent,
    triggerInstallApp,
  } = useApp();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || !data) return [];
    const results = [];
    data.customers.forEach((c) => {
      if (c.name.toLowerCase().includes(q) || (c.phone || '').includes(q)) {
        results.push({ type: 'عميل', label: c.name, sub: c.phone, page: 'customers' });
      }
    });
    data.suppliers.forEach((s) => {
      if (s.name.toLowerCase().includes(q) || (s.phone || '').includes(q)) {
        results.push({ type: 'مورد', label: s.name, sub: s.phone, page: 'suppliers' });
      }
    });
    data.invoices.forEach((i) => {
      if (i.number.toLowerCase().includes(q)) {
        results.push({ type: 'فاتورة', label: i.number, sub: i.date, page: 'sales' });
      }
    });
    data.quotes.forEach((qt) => {
      if (qt.number.toLowerCase().includes(q)) {
        results.push({ type: 'عرض سعر', label: qt.number, sub: qt.date, page: 'quotes' });
      }
    });
    data.products.forEach((p) => {
      if (p.name.toLowerCase().includes(q) || (p.sku || '').toLowerCase().includes(q)) {
        results.push({ type: 'صنف', label: p.name, sub: p.woodType, page: 'products' });
      }
    });
    data.projects.forEach((pr) => {
      if (pr.title.toLowerCase().includes(q) || pr.code.toLowerCase().includes(q)) {
        results.push({ type: 'مشروع', label: pr.title, sub: pr.code, page: 'projects' });
      }
    });
    return results.slice(0, 8);
  }, [searchQuery, data]);

  const navigate = (pageId) => {
    setActivePage(pageId);
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const pendingCount = data?.syncMeta?.pendingCount || 0;
  const lowStockCount = computed?.lowStockProducts?.length || 0;

  return (
    <div className="app-shell">
      <div className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`} onClick={() => setSidebarOpen(false)} />

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <img src={data.company.logo || './assets/logo.jpg'} alt="شعار المنشأة" className="sidebar-logo" />
          <div className="sidebar-brand-text">
            <h2>نجّار برو</h2>
            <span>إدارة النجارة والأثاث</span>
          </div>
          <button
            type="button"
            className="btn-icon mobile-menu-btn"
            style={{ marginRight: 'auto', background: 'rgba(255,255,255,0.1)', color: '#fff', border: 'none' }}
            onClick={() => setSidebarOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="القائمة الرئيسية">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <div className="nav-group-label">{group.label}</div>
              <div className="nav-items">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activePage === item.id;
                  const badge = item.id === 'inventory' && lowStockCount > 0 ? lowStockCount : null;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      id={`nav-${item.id}`}
                      className={`nav-item ${isActive ? 'active' : ''}`}
                      onClick={() => navigate(item.id)}
                    >
                      <Icon />
                      <span>{item.label}</span>
                      {badge !== null && <span className="nav-badge">{badge}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          {installPromptEvent && (
            <button type="button" className="btn btn-brass btn-sm" style={{ width: '100%' }} onClick={triggerInstallApp}>
              <Download size={15} />
              تثبيت التطبيق على الجهاز
            </button>
          )}
          <div className="sidebar-company-card">
            <strong>{data.company.name}</strong>
            <span>{data.company.phone}</span>
          </div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar no-print">
          <div className="topbar-right">
            <button type="button" className="mobile-menu-btn" onClick={() => setSidebarOpen(true)} aria-label="فتح القائمة">
              <Menu size={20} />
            </button>

            <div className="global-search">
              <Search />
              <input
                type="text"
                placeholder="بحث ذكي: عميل، فاتورة، صنف، مشروع..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              />
              {searchFocused && searchQuery.trim() && (
                <div className="search-dropdown">
                  {searchResults.length === 0 ? (
                    <div style={{ padding: '12px', fontSize: '0.84rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                      لا توجد نتائج مطابقة
                    </div>
                  ) : (
                    searchResults.map((res, idx) => (
                      <button
                        key={idx}
                        type="button"
                        className="search-result-item"
                        onClick={() => {
                          navigate(res.page);
                          setSearchQuery('');
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 600 }}>{res.label}</div>
                          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{res.sub}</div>
                        </div>
                        <span className="badge badge-neutral">{res.type}</span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="topbar-left">
            <button
              type="button"
              id="btn-quick-ocr"
              className="btn btn-secondary btn-sm hide-mobile"
              onClick={() => setOcrScannerOpen(true)}
              title="مسح فاتورة شراء بالكاميرا أو الصورة"
            >
              <Camera size={15} />
              <span>مسح فاتورة</span>
            </button>

            <button
              type="button"
              id="btn-quick-purchase"
              className="btn btn-brass btn-sm"
              onClick={() => setQuickPurchaseOpen(true)}
            >
              <PlusCircle size={15} />
              <span className="hide-mobile">فاتورة شراء سريعة</span>
              <span className="show-mobile" style={{ display: 'none' }}>شراء</span>
            </button>

            <select
              className="currency-select hide-mobile"
              value={displayCurrency}
              onChange={(e) => setDisplayCurrency(e.target.value)}
              title="عملة العرض"
            >
              {data.currencies.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} ({c.symbol})
                </option>
              ))}
            </select>

            <button
              type="button"
              className={`sync-pill ${!isOnline ? 'offline' : pendingCount > 0 ? 'pending' : 'online'}`}
              onClick={syncNow}
              title="اضغط للمزامنة السحابية الآن"
            >
              {isSyncing ? (
                <RefreshCw size={14} className="spin" />
              ) : isOnline ? (
                <Wifi size={14} />
              ) : (
                <WifiOff size={14} />
              )}
              <span className="hide-mobile">
                {isSyncing
                  ? 'جارٍ المزامنة...'
                  : !isOnline
                    ? 'دون إنترنت'
                    : pendingCount > 0
                      ? `معلّق (${pendingCount})`
                      : 'متزامن'}
              </span>
            </button>
          </div>
        </header>

        <main className="page-container">{children}</main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-bottom-nav no-print" aria-label="تنقل سريع">
        {[
          { id: 'dashboard', label: 'الرئيسية', icon: LayoutDashboard },
          { id: 'sales', label: 'المبيعات', icon: Receipt },
          { id: 'purchases', label: 'المشتريات', icon: ShoppingCart },
          { id: 'projects', label: 'المشاريع', icon: Hammer },
          { id: 'designer', label: 'المصمم', icon: Palette },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={`mobile-bottom-btn ${activePage === item.id ? 'active' : ''}`}
              onClick={() => navigate(item.id)}
            >
              <Icon />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
