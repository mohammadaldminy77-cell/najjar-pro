import { useState } from 'react';
import { Plus, ArrowLeftRight } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { convertCurrency, formatMoney, genId } from '../utils/format';

export function CurrenciesPage() {
  const { data, mutate, notify } = useApp();
  const [calcAmt, setCalcAmt] = useState(100);
  const [fromCur, setFromCur] = useState('USD');
  const [toCur, setToCur] = useState('YER');
  const [newCur, setNewCur] = useState({ code: '', name: '', symbol: '', rate: 1 });

  if (!data) return null;
  const converted = convertCurrency(calcAmt, fromCur, toCur, data.currencies);

  const updateRate = (id, rate) => {
    mutate((p) => ({
      ...p,
      currencies: p.currencies.map((c) => (c.id === id ? { ...c, rate: Math.max(0.0001, Number(rate) || 1) } : c)),
    }));
  };

  const addCurrency = () => {
    if (!newCur.code.trim() || !newCur.name.trim()) return;
    mutate((p) => ({
      ...p,
      currencies: [...p.currencies, { id: genId('cur'), code: newCur.code.toUpperCase(), name: newCur.name, symbol: newCur.symbol || newCur.code, rate: Number(newCur.rate) || 1, isBase: false }],
    }));
    setNewCur({ code: '', name: '', symbol: '', rate: 1 });
    notify('تم إضافة العملة الجديدة');
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>العملات وأسعار الصرف</h1>
          <p className="page-subtitle">دعم تعدد العملات مع العملة الأساسية (الريال اليمني YER) وتحديث أسعار الصرف والتحويل التلقائي</p>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: 16 }}>
        <div className="card card-padded">
          <h3 style={{ marginBottom: 14, color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: 7 }}>
            <ArrowLeftRight size={18} /> حاسبة التحويل الفوري بين العملات
          </h3>
          <div className="form-grid">
            <div className="form-group span-2">
              <label className="form-label">المبلغ</label>
              <input type="number" className="input" value={calcAmt} onChange={(e) => setCalcAmt(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">من عملة</label>
              <select className="select" value={fromCur} onChange={(e) => setFromCur(e.target.value)}>
                {data.currencies.map((c) => <option key={c.code} value={c.code}>{c.name} ({c.code})</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">إلى عملة</label>
              <select className="select" value={toCur} onChange={(e) => setToCur(e.target.value)}>
                {data.currencies.map((c) => <option key={c.code} value={c.code}>{c.name} ({c.code})</option>)}
              </select>
            </div>
          </div>
          <div className="summary-box" style={{ marginTop: 14 }}>
            <div className="summary-row total" style={{ borderTop: 'none', paddingTop: 0, marginTop: 0 }}>
              <span>الناتج المحوّل</span>
              <span className="num" style={{ color: 'var(--cedar)' }}>{formatMoney(converted, toCur, data.currencies)}</span>
            </div>
          </div>
        </div>

        <div className="card card-padded">
          <h3 style={{ marginBottom: 14, color: 'var(--primary)' }}>إضافة عملة جديدة</h3>
          <div className="form-grid">
            <div className="form-group"><label className="form-label">رمز ISO</label><input className="input" placeholder="EUR" value={newCur.code} onChange={(e) => setNewCur({ ...newCur, code: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">الرمز المختصر</label><input className="input" placeholder="€" value={newCur.symbol} onChange={(e) => setNewCur({ ...newCur, symbol: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">اسم العملة</label><input className="input" placeholder="يورو أوروبي" value={newCur.name} onChange={(e) => setNewCur({ ...newCur, name: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">سعر الصرف مقابل {data.company.baseCurrency}</label><input type="number" className="input" value={newCur.rate} onChange={(e) => setNewCur({ ...newCur, rate: e.target.value })} /></div>
          </div>
          <button type="button" className="btn btn-primary btn-sm" style={{ marginTop: 12 }} onClick={addCurrency}>
            <Plus size={14} /> إضافة العملة
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header"><h3>جدول العملات وأسعار الصرف الحالية</h3></div>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>الرمز</th><th>العملة</th><th>الرمز المختصر</th><th>النوع</th><th>سعر الصرف مقابل {data.company.baseCurrency}</th></tr></thead>
            <tbody>
              {data.currencies.map((c) => (
                <tr key={c.id}>
                  <td><strong>{c.code}</strong></td>
                  <td>{c.name}</td>
                  <td>{c.symbol}</td>
                  <td><span className={`badge ${c.isBase ? 'badge-success' : 'badge-neutral'}`}>{c.isBase ? 'العملة الأساسية' : 'عملة ثانوية'}</span></td>
                  <td style={{ width: 220 }}>
                    {c.isBase ? (
                      <strong className="num">1.00</strong>
                    ) : (
                      <input type="number" step="0.01" className="input input-sm num" value={c.rate} onChange={(e) => updateRate(c.id, e.target.value)} />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
