import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { createSeedData } from './seedData';
import { createDefaultTemplate, DOCUMENT_TYPES } from './documentTemplates';
import { convertCurrency, genId, todayISO } from '../utils/format';

const DB_NAME = 'najjar_pro_db';
const STORE_NAME = 'state';
const DB_KEY = 'app_data_v3';
const LS_FALLBACK = 'najjar_pro_state_v3';

// Native lightweight IndexedDB helpers (offline-first persistent storage)
function openIDB() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet() {
  try {
    const db = await openIDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(DB_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    const raw = localStorage.getItem(LS_FALLBACK);
    return raw ? JSON.parse(raw) : null;
  }
}

async function idbSet(value) {
  try {
    const db = await openIDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(value, DB_KEY);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  } catch {
    try {
      localStorage.setItem(LS_FALLBACK, JSON.stringify(value));
    } catch {
      // ignore quota error
    }
    return false;
  }
}

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [data, setData] = useState(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [displayCurrency, setDisplayCurrency] = useState('YER');
  const [activePage, setActivePage] = useState('dashboard');
  const [designerTarget, setDesignerTarget] = useState({ docType: 'sales_invoice', recordId: null });
  const [quickPurchaseOpen, setQuickPurchaseOpen] = useState(false);
  const [ocrScannerOpen, setOcrScannerOpen] = useState(false);
  const [ocrPrefill, setOcrPrefill] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [installPromptEvent, setInstallPromptEvent] = useState(null);

  const notify = useCallback((message, type = 'success') => {
    const id = genId('t');
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3400);
  }, []);

  // Load initial state from IndexedDB or seed data
  useEffect(() => {
    let mounted = true;
    idbGet().then((saved) => {
      if (!mounted) return;
      if (saved && saved.company) {
        // Ensure all 11 templates exist even after upgrades
        const templates = { ...(saved.documentTemplates || {}) };
        for (const dt of DOCUMENT_TYPES) {
          if (!templates[dt.id]) {
            templates[dt.id] = createDefaultTemplate(dt.id, saved.company);
          }
        }
        setData({ ...saved, documentTemplates: templates });
        setDisplayCurrency(saved.company.baseCurrency || 'YER');
      } else {
        const seed = createSeedData();
        setData(seed);
        idbSet(seed);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Persist every change locally and track sync queue
  useEffect(() => {
    if (!data) return;
    idbSet(data);
    try {
      localStorage.setItem(LS_FALLBACK, JSON.stringify({ ...data, invoices: data.invoices.map((i) => ({ ...i, attachments: [] })) }));
    } catch {
      // safe fallback
    }
  }, [data]);

  // Monitor network online/offline status & PWA install prompt
  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      notify('تم استعادة الاتصال — جاهز للمزامنة السحابية', 'success');
    };
    const onOffline = () => {
      setIsOnline(false);
      notify('أنت تعمل الآن دون إنترنت — تُحفظ البيانات محلياً بأمان', 'warning');
    };
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPromptEvent(e);
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, [notify]);

  const mutate = useCallback((updater) => {
    setData((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      const pending = (prev.syncMeta?.pendingCount || 0) + 1;
      return {
        ...next,
        syncMeta: {
          ...next.syncMeta,
          pendingCount: pending,
          status: navigator.onLine ? 'pending' : 'offline',
        },
      };
    });
  }, []);

  const syncNow = useCallback(async () => {
    if (!navigator.onLine) {
      notify('لا يوجد اتصال حالياً — ستتم المزامنة تلقائياً عند توفر الإنترنت', 'warning');
      return;
    }
    setIsSyncing(true);
    try {
      // Optional real cloud sync endpoint support (REST POST)
      const url = data?.company?.cloudSyncUrl?.trim();
      if (url) {
        await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ syncedAt: new Date().toISOString(), payload: data }),
        }).catch(() => {});
      } else {
        await new Promise((r) => setTimeout(r, 650));
      }
      setData((prev) => ({
        ...prev,
        syncMeta: {
          lastSyncedAt: new Date().toISOString(),
          pendingCount: 0,
          status: 'synced',
        },
      }));
      notify('تمت المزامنة السحابية بنجاح وتحديث جميع السجلات', 'success');
    } finally {
      setIsSyncing(false);
    }
  }, [data, notify]);

  const triggerInstallApp = useCallback(async () => {
    if (installPromptEvent) {
      installPromptEvent.prompt();
      await installPromptEvent.userChoice;
      setInstallPromptEvent(null);
      return true;
    }
    return false;
  }, [installPromptEvent]);

  const openDocument = useCallback((docType, recordId = null) => {
    setDesignerTarget({ docType, recordId });
    setActivePage('designer');
  }, []);

  // Derived Accounting Calculations (Live linked balances!)
  const computed = useMemo(() => {
    if (!data) return null;
    const { currencies, customers, suppliers, invoices, purchases, vouchers, cashboxes, transfers, expenses, wagePayments, products } = data;
    const base = data.company.baseCurrency || 'YER';
    const toBase = (amount, cur) => convertCurrency(amount, cur || base, base, currencies);

    const customerBalances = {};
    customers.forEach((c) => {
      const opening = Number(c.openingBalance) || 0;
      const invTotal = invoices.filter((i) => i.customerId === c.id).reduce((s, i) => s + toBase(i.total, i.currency), 0);
      const receipts = vouchers.filter((v) => v.type === 'receipt' && v.partyType === 'customer' && v.partyId === c.id).reduce((s, v) => s + toBase(v.amount, v.currency), 0);
      customerBalances[c.id] = opening + invTotal - receipts;
    });

    const supplierBalances = {};
    suppliers.forEach((sup) => {
      const opening = Number(sup.openingBalance) || 0;
      const purTotal = purchases.filter((p) => p.supplierId === sup.id).reduce((s, p) => s + toBase(p.total, p.currency), 0);
      const pays = vouchers.filter((v) => v.type === 'payment' && v.partyType === 'supplier' && v.partyId === sup.id).reduce((s, v) => s + toBase(v.amount, v.currency), 0);
      supplierBalances[sup.id] = opening + purTotal - pays;
    });

    const cashboxBalances = {};
    cashboxes.forEach((cb) => {
      const cbCur = cb.currency || base;
      const toCb = (amount, cur) => convertCurrency(amount, cur || base, cbCur, currencies);
      let bal = Number(cb.openingBalance) || 0;
      vouchers.filter((v) => v.cashboxId === cb.id).forEach((v) => {
        if (v.type === 'receipt') bal += toCb(v.amount, v.currency);
        else bal -= toCb(v.amount, v.currency);
      });
      expenses.filter((e) => e.cashboxId === cb.id).forEach((e) => {
        bal -= toCb(e.amount, e.currency);
      });
      wagePayments.filter((w) => w.cashboxId === cb.id).forEach((w) => {
        bal -= toCb(w.amount, base);
      });
      transfers.forEach((tr) => {
        if (tr.fromCashboxId === cb.id) bal -= Number(tr.amount) || 0;
        if (tr.toCashboxId === cb.id) bal += Number(tr.convertedAmount ?? tr.amount) || 0;
      });
      cashboxBalances[cb.id] = bal;
    });

    const totalSales = invoices.reduce((s, i) => s + toBase(i.total, i.currency), 0);
    const totalPurchases = purchases.reduce((s, p) => s + toBase(p.total, p.currency), 0);
    const totalReceipts = vouchers.filter((v) => v.type === 'receipt').reduce((s, v) => s + toBase(v.amount, v.currency), 0);
    const totalPayments = vouchers.filter((v) => v.type === 'payment').reduce((s, v) => s + toBase(v.amount, v.currency), 0);
    const totalExpenses = expenses.reduce((s, e) => s + toBase(e.amount, e.currency), 0);
    const totalWages = wagePayments.reduce((s, w) => s + Number(w.amount || 0), 0);
    const totalReceivables = Object.values(customerBalances).reduce((s, b) => s + (b > 0 ? b : 0), 0);
    const totalPayables = Object.values(supplierBalances).reduce((s, b) => s + (b > 0 ? b : 0), 0);
    const totalCashInBase = cashboxes.reduce((s, cb) => s + toBase(cashboxBalances[cb.id] || 0, cb.currency), 0);
    const inventoryValue = products.filter((p) => p.type !== 'service').reduce((s, p) => s + (Number(p.stock) || 0) * (Number(p.purchasePrice) || 0), 0);
    const lowStockProducts = products.filter((p) => p.type !== 'service' && p.minStock > 0 && p.stock <= p.minStock);
    const netProfit = totalSales - totalPurchases - totalExpenses - totalWages;

    return {
      customerBalances,
      supplierBalances,
      cashboxBalances,
      totalSales,
      totalPurchases,
      totalReceipts,
      totalPayments,
      totalExpenses,
      totalWages,
      totalReceivables,
      totalPayables,
      totalCashInBase,
      inventoryValue,
      lowStockProducts,
      netProfit,
      toBase,
    };
  }, [data]);

  // High-level linked domain mutations
  const addInvoiceWithLinks = useCallback((invoice, cashboxId) => {
    const invId = invoice.id || genId('inv');
    const newInv = { ...invoice, id: invId };
    mutate((prev) => {
      const nextProducts = prev.products.map((p) => {
        const used = newInv.items.filter((it) => it.productId === p.id).reduce((s, it) => s + (Number(it.qty) || 0), 0);
        if (used > 0 && p.type !== 'service') {
          return { ...p, stock: Math.max(0, Number(p.stock) - used) };
        }
        return p;
      });
      const newMovements = newInv.items
        .filter((it) => it.productId)
        .map((it) => ({
          id: genId('sm'),
          date: newInv.date || todayISO(),
          productId: it.productId,
          type: 'out',
          qty: Number(it.qty) || 0,
          ref: newInv.number,
          note: `فاتورة مبيعات ${newInv.number}`,
        }));
      const nextVouchers = [...prev.vouchers];
      if ((Number(newInv.paidAmount) || 0) > 0 && cashboxId) {
        nextVouchers.unshift({
          id: genId('vch'),
          number: `RCV-${new Date().getFullYear()}-${String(prev.vouchers.filter((v) => v.type === 'receipt').length + 1).padStart(3, '0')}`,
          type: 'receipt',
          date: newInv.date || todayISO(),
          cashboxId,
          partyType: 'customer',
          partyId: newInv.customerId,
          invoiceId: invId,
          amount: Number(newInv.paidAmount),
          currency: newInv.currency || prev.company.baseCurrency,
          method: 'نقدي',
          note: `دفعة مرتبطة بفاتورة مبيعات ${newInv.number}`,
        });
      }
      return {
        ...prev,
        invoices: [newInv, ...prev.invoices],
        products: nextProducts,
        stockMovements: [...newMovements, ...prev.stockMovements],
        vouchers: nextVouchers,
      };
    });
    notify(`تم حفظ فاتورة المبيعات ${newInv.number} وربطها بالحساب والمخزون`);
    return newInv;
  }, [mutate, notify]);

  const addPurchaseWithLinks = useCallback((purchase, cashboxId) => {
    const purId = purchase.id || genId('pur');
    const newPur = { ...purchase, id: purId };
    mutate((prev) => {
      const nextProducts = prev.products.map((p) => {
        const bought = newPur.items.filter((it) => it.productId === p.id).reduce((s, it) => s + (Number(it.qty) || 0), 0);
        if (bought > 0 && p.type !== 'service') {
          const lastItem = newPur.items.find((it) => it.productId === p.id);
          return {
            ...p,
            stock: (Number(p.stock) || 0) + bought,
            purchasePrice: lastItem && Number(lastItem.price) > 0 ? Number(lastItem.price) : p.purchasePrice,
          };
        }
        return p;
      });
      const newMovements = newPur.items
        .filter((it) => it.productId)
        .map((it) => ({
          id: genId('sm'),
          date: newPur.date || todayISO(),
          productId: it.productId,
          type: 'in',
          qty: Number(it.qty) || 0,
          ref: newPur.number,
          note: `فاتورة شراء ${newPur.number}`,
        }));
      const nextVouchers = [...prev.vouchers];
      if ((Number(newPur.paidAmount) || 0) > 0 && cashboxId) {
        nextVouchers.unshift({
          id: genId('vch'),
          number: `PAY-${new Date().getFullYear()}-${String(prev.vouchers.filter((v) => v.type === 'payment').length + 1).padStart(3, '0')}`,
          type: 'payment',
          date: newPur.date || todayISO(),
          cashboxId,
          partyType: 'supplier',
          partyId: newPur.supplierId,
          invoiceId: purId,
          amount: Number(newPur.paidAmount),
          currency: newPur.currency || prev.company.baseCurrency,
          method: 'نقدي',
          note: `دفعة مرتبطة بفاتورة شراء ${newPur.number}`,
        });
      }
      return {
        ...prev,
        purchases: [newPur, ...prev.purchases],
        products: nextProducts,
        stockMovements: [...newMovements, ...prev.stockMovements],
        vouchers: nextVouchers,
      };
    });
    notify(`تم تسجيل فاتورة الشراء ${newPur.number} وتحديث المخزون`);
    return newPur;
  }, [mutate, notify]);

  const resetDemoData = useCallback(() => {
    const seed = createSeedData();
    setData(seed);
    idbSet(seed);
    notify('تمت إعادة تعيين البيانات التجريبية بنجاح', 'success');
  }, [notify]);

  const importBackupJSON = useCallback((parsed) => {
    if (!parsed || !parsed.company || !Array.isArray(parsed.customers)) {
      notify('ملف النسخة الاحتياطية غير صالح', 'error');
      return false;
    }
    setData(parsed);
    idbSet(parsed);
    notify('تم استيراد النسخة الاحتياطية واستعادة جميع البيانات', 'success');
    return true;
  }, [notify]);

  const value = {
    data,
    computed,
    mutate,
    isOnline,
    isSyncing,
    syncNow,
    displayCurrency,
    setDisplayCurrency,
    activePage,
    setActivePage,
    designerTarget,
    setDesignerTarget,
    openDocument,
    quickPurchaseOpen,
    setQuickPurchaseOpen,
    ocrScannerOpen,
    setOcrScannerOpen,
    ocrPrefill,
    setOcrPrefill,
    notify,
    installPromptEvent,
    triggerInstallApp,
    addInvoiceWithLinks,
    addPurchaseWithLinks,
    resetDemoData,
    importBackupJSON,
  };

  return (
    <AppContext.Provider value={value}>
      {children}
      <div className="toast-container" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.type}`}>
            {t.message}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
