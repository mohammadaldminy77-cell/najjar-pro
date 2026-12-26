import { AppProvider, useApp } from './store/AppContext';
import { Layout } from './components/Layout';
import { QuickPurchaseModal } from './components/QuickPurchaseModal';
import { OcrScannerModal } from './components/OcrScannerModal';

import { DashboardPage } from './pages/DashboardPage';
import { QuotesPage } from './pages/QuotesPage';
import { MeasurementsPage } from './pages/MeasurementsPage';
import { SalesPage } from './pages/SalesPage';
import { CustomersPage } from './pages/CustomersPage';
import { PurchasesPage } from './pages/PurchasesPage';
import { SuppliersPage } from './pages/SuppliersPage';
import { ProductsPage } from './pages/ProductsPage';
import { InventoryPage } from './pages/InventoryPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { TasksPage } from './pages/TasksPage';
import { EmployeesPage } from './pages/EmployeesPage';
import { AccountsPage } from './pages/AccountsPage';
import { CashboxesPage } from './pages/CashboxesPage';
import { ExpensesAssetsPage } from './pages/ExpensesAssetsPage';
import { CurrenciesPage } from './pages/CurrenciesPage';
import { ReportsPage } from './pages/ReportsPage';
import { DocumentDesignerPage } from './pages/DocumentDesignerPage';
import { SettingsPage } from './pages/SettingsPage';

function AppRoutes() {
  const { data, activePage, quickPurchaseOpen, setQuickPurchaseOpen, ocrScannerOpen, setOcrScannerOpen } = useApp();

  if (!data) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12, background: 'var(--bg-canvas)' }}>
        <img src="./assets/logo.jpg" alt="نجّار برو" style={{ width: 64, height: 64, borderRadius: 14 }} />
        <strong style={{ color: 'var(--primary)', fontSize: '1.1rem' }}>جارٍ تحميل نجّار برو...</strong>
      </div>
    );
  }

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard': return <DashboardPage />;
      case 'quotes': return <QuotesPage />;
      case 'measurements': return <MeasurementsPage />;
      case 'sales': return <SalesPage />;
      case 'customers': return <CustomersPage />;
      case 'purchases': return <PurchasesPage />;
      case 'suppliers': return <SuppliersPage />;
      case 'products': return <ProductsPage />;
      case 'inventory': return <InventoryPage />;
      case 'projects': return <ProjectsPage />;
      case 'tasks': return <TasksPage />;
      case 'employees': return <EmployeesPage />;
      case 'accounts': return <AccountsPage />;
      case 'cashboxes': return <CashboxesPage />;
      case 'expenses': return <ExpensesAssetsPage />;
      case 'currencies': return <CurrenciesPage />;
      case 'reports': return <ReportsPage />;
      case 'designer': return <DocumentDesignerPage />;
      case 'settings': return <SettingsPage />;
      default: return <DashboardPage />;
    }
  };

  return (
    <Layout>
      {renderPage()}
      <QuickPurchaseModal open={quickPurchaseOpen} onClose={() => setQuickPurchaseOpen(false)} />
      <OcrScannerModal open={ocrScannerOpen} onClose={() => setOcrScannerOpen(false)} />
    </Layout>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppRoutes />
    </AppProvider>
  );
}
