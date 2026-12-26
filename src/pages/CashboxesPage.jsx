import { useState } from 'react';
import { Plus, ArrowLeftRight, Printer, Wallet, Building2 } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { Modal } from '../components/Modal';
import { genId, todayISO, formatDate, formatMoney, convertCurrency } from '../utils/format';

export function CashboxesPage() {
  const { data, computed, mutate, notify, openDocument } = useApp();
  const [voucherModal, setVoucherModal] = useState(null); // 'receipt' | 'payment'
  const [transferModal, setTransferModal] = useState(false);
  const [cbModal, setCbModal] = useState(false);
  const [vForm, setVForm] = useState({ cashboxId: '', partyType: 'customer', partyId: '', amount: 0, currency: 'YER', method: 'نقدي', note: '' });
  const [tForm, setTForm] = useState({ fromCashboxId: '', toCashboxId: '', amount: 0, note: '' });
  const [cbForm, setCbForm] = useState({ name: '', type: 'cash', accountNumber: '', currency: 'YER', openingBalance: 0 });

  if (!data || !computed) return null;

  const openVoucher = (type) => {
    setVForm({
      cashboxId: data.cashboxes[0]?.id || '',
      partyType: type === 'receipt' ? 'customer' : 'supplier',
      partyId: type === 'receipt' ? data.customers[0]?.id || '' : data.suppliers[0]?.id || '',
      amount: 0,
      currency: data.company.baseCurrency || 'YER',
      method: 'نقدي',
      note: '',
    });
    setVoucherModal(type);
  };

  const saveVoucher = () => {
    if (Number(vForm.amount) <= 0) return;
    const prefix = voucherModal === 'receipt' ? 'RCV' : 'PAY';
    const count = data.vouchers.filter((v) => v.type === voucherModal).length + 1;
    const number = `${prefix}-${new Date().getFullYear()}-${String(count).padStart(3, '0')}`;
    mutate((p) => ({
      ...p,
      vouchers: [{ id: genId('vch'), number, type: voucherModal, date: todayISO(), ...vForm, amount: Number(vForm.amount) }, ...p.vouchers],
    }));
    notify(`تم إصدار ${voucherModal === 'receipt' ? 'سند القبض' : 'سند الصرف'} رقم ${number}`);
    setVoucherModal(null);
  };

  const saveTransfer = () => {
    if (!tForm.fromCashboxId || !tForm.toCashboxId || tForm.fromCashboxId === tForm.toCashboxId || Number(tForm.amount) <= 0) {
      notify('تحقق من اختيار صندوقين مختلفين ومبلغ صحيح', 'warning');
      return;
    }
    const fromCb = data.cashboxes.find((c) => c.id === tForm.fromCashboxId);
    const toCb = data.cashboxes.find((c) => c.id === tForm.toCashboxId);
    const converted = convertCurrency(tForm.amount, fromCb.currency, toCb.currency, data.currencies);
    mutate((p) => ({
      ...p,
      transfers: [{
        id: genId('tr'),
        number: `TRF-${new Date().getFullYear()}-${String(p.transfers.length + 1).padStart(3, '0')}`,
        date: todayISO(),
        ...tForm,
        amount: Number(tForm.amount),
        fromCurrency: fromCb.currency,
        toCurrency: toCb.currency,
        convertedAmount: converted,
      }, ...p.transfers],
    }));
    notify('تم التحويل بين الصناديق بنجاح مع التحويل التلقائي للعملة');
    setTransferModal(false);
  };

  const saveCashbox = () => {
    if (!cbForm.name.trim()) return;
    mutate((p) => ({ ...p, cashboxes: [...p.cashboxes, { id: genId('cb'), ...cbForm, openingBalance: Number(cbForm.openingBalance) || 0 }] }));
    notify('تم إضافة الصندوق / الحساب البنكي');
    setCbModal(false);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>الصندوق والبنوك وسندات القبض والصرف</h1>
          <p className="page-subtitle">إدارة الصناديق النقدية والحسابات البنكية والسندات الرسمية والتحويلات متعددة العملات</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setCbModal(true)}><Plus size={14} /> صندوق / بنك</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setTForm({ fromCashboxId: data.cashboxes[0]?.id || '', toCashboxId: data.cashboxes[1]?.id || '', amount: 0, note: '' }); setTransferModal(true); }}>
            <ArrowLeftRight size={14} /> تحويل بين الصناديق
          </button>
          <button type="button" className="btn btn-cedar btn-sm" onClick={() => openVoucher('receipt')}>+ سند قبض</button>
          <button type="button" className="btn btn-brass btn-sm" onClick={() => openVoucher('payment')}>- سند صرف</button>
        </div>
      </div>

      <div className="kpi-grid">
        {data.cashboxes.map((cb) => {
          const bal = computed.cashboxBalances[cb.id] || 0;
          return (
            <div className="kpi-card" key={cb.id}>
              <div className="kpi-top">
                <span className="kpi-label">{cb.name}</span>
                <span className={`kpi-icon ${cb.type === 'bank' ? 'info' : 'cedar'}`}>
                  {cb.type === 'bank' ? <Building2 size={18} /> : <Wallet size={18} />}
                </span>
              </div>
              <div className="kpi-value num">{formatMoney(bal, cb.currency, data.currencies)}</div>
              <div className="kpi-meta">
                <span>{cb.type === 'bank' ? 'حساب بنكي' : 'صندوق نقدي'}</span>
                <span className="num">{cb.accountNumber}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="card">
        <div className="card-header"><h3>سندات القبض والصرف الرسمية</h3></div>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>الرقم</th><th>النوع</th><th>التاريخ</th><th>الطرف</th><th>الصندوق</th><th>طريقة الدفع</th><th>المبلغ</th><th>طباعة</th></tr></thead>
            <tbody>
              {data.vouchers.map((v) => {
                const party = v.partyType === 'customer'
                  ? data.customers.find((c) => c.id === v.partyId)?.name
                  : data.suppliers.find((s) => s.id === v.partyId)?.name;
                const cb = data.cashboxes.find((c) => c.id === v.cashboxId);
                return (
                  <tr key={v.id}>
                    <td><strong>{v.number}</strong></td>
                    <td>
                      <span className={`badge ${v.type === 'receipt' ? 'badge-success' : 'badge-warning'}`}>
                        {v.type === 'receipt' ? 'سند قبض' : 'سند صرف'}
                      </span>
                    </td>
                    <td>{formatDate(v.date)}</td>
                    <td>{party || '—'}</td>
                    <td>{cb?.name || '—'}</td>
                    <td>{v.method}</td>
                    <td className="num"><strong>{formatMoney(v.amount, v.currency, data.currencies)}</strong></td>
                    <td>
                      <button type="button" className="btn-icon" onClick={() => openDocument(v.type === 'receipt' ? 'receipt_voucher' : 'payment_voucher', v.id)}>
                        <Printer size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Voucher Modal */}
      <Modal
        open={Boolean(voucherModal)}
        onClose={() => setVoucherModal(null)}
        title={voucherModal === 'receipt' ? 'إصدار سند قبض جديد' : 'إصدار سند صرف جديد'}
        footer={<><button type="button" className="btn btn-primary" onClick={saveVoucher}>حفظ السند</button><button type="button" className="btn btn-ghost" onClick={() => setVoucherModal(null)} style={{ marginRight: 'auto' }}>إلغاء</button></>}
      >
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label">{voucherModal === 'receipt' ? 'استلام من (العميل)' : 'صرف إلى (المورد)'}</label>
            <select className="select" value={vForm.partyId} onChange={(e) => setVForm({ ...vForm, partyId: e.target.value })}>
              {(voucherModal === 'receipt' ? data.customers : data.suppliers).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">الصندوق / البنك</label>
            <select className="select" value={vForm.cashboxId} onChange={(e) => setVForm({ ...vForm, cashboxId: e.target.value })}>
              {data.cashboxes.map((cb) => <option key={cb.id} value={cb.id}>{cb.name}</option>)}
            </select>
          </div>
          <div className="form-group"><label className="form-label">المبلغ</label><input type="number" className="input" value={vForm.amount} onChange={(e) => setVForm({ ...vForm, amount: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">العملة</label><select className="select" value={vForm.currency} onChange={(e) => setVForm({ ...vForm, currency: e.target.value })}>{data.currencies.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</select></div>
          <div className="form-group"><label className="form-label">طريقة الدفع</label><select className="select" value={vForm.method} onChange={(e) => setVForm({ ...vForm, method: e.target.value })}><option value="نقدي">نقدي</option><option value="تحويل بنكي">تحويل بنكي</option><option value="حوالة مالية">حوالة مالية</option><option value="شيك">شيك</option></select></div>
          <div className="form-group span-2"><label className="form-label">البيان / مقابل</label><input className="input" value={vForm.note} onChange={(e) => setVForm({ ...vForm, note: e.target.value })} /></div>
        </div>
      </Modal>

      {/* Transfer Modal */}
      <Modal open={transferModal} onClose={() => setTransferModal(false)} size="narrow" title="تحويل بين الصناديق والبنوك" footer={<><button type="button" className="btn btn-primary" onClick={saveTransfer}>تنفيذ التحويل</button><button type="button" className="btn btn-ghost" onClick={() => setTransferModal(false)} style={{ marginRight: 'auto' }}>إلغاء</button></>}>
        <div className="form-group" style={{ marginBottom: 10 }}>
          <label className="form-label">من صندوق / بنك</label>
          <select className="select" value={tForm.fromCashboxId} onChange={(e) => setTForm({ ...tForm, fromCashboxId: e.target.value })}>{data.cashboxes.map((cb) => <option key={cb.id} value={cb.id}>{cb.name} ({cb.currency})</option>)}</select>
        </div>
        <div className="form-group" style={{ marginBottom: 10 }}>
          <label className="form-label">إلى صندوق / بنك</label>
          <select className="select" value={tForm.toCashboxId} onChange={(e) => setTForm({ ...tForm, toCashboxId: e.target.value })}>{data.cashboxes.map((cb) => <option key={cb.id} value={cb.id}>{cb.name} ({cb.currency})</option>)}</select>
        </div>
        <div className="form-group" style={{ marginBottom: 10 }}><label className="form-label">المبلغ المراد تحويله</label><input type="number" className="input" value={tForm.amount} onChange={(e) => setTForm({ ...tForm, amount: e.target.value })} /></div>
        <div className="form-group"><label className="form-label">ملاحظة</label><input className="input" value={tForm.note} onChange={(e) => setTForm({ ...tForm, note: e.target.value })} /></div>
      </Modal>

      {/* New Cashbox Modal */}
      <Modal open={cbModal} onClose={() => setCbModal(false)} size="narrow" title="إضافة صندوق أو حساب بنكي" footer={<><button type="button" className="btn btn-primary" onClick={saveCashbox}>حفظ</button><button type="button" className="btn btn-ghost" onClick={() => setCbModal(false)} style={{ marginRight: 'auto' }}>إلغاء</button></>}>
        <div className="form-group" style={{ marginBottom: 10 }}><label className="form-label">الاسم</label><input className="input" value={cbForm.name} onChange={(e) => setCbForm({ ...cbForm, name: e.target.value })} /></div>
        <div className="form-group" style={{ marginBottom: 10 }}><label className="form-label">النوع</label><select className="select" value={cbForm.type} onChange={(e) => setCbForm({ ...cbForm, type: e.target.value })}><option value="cash">صندوق نقدي</option><option value="bank">حساب بنكي / محفظة</option></select></div>
        <div className="form-group" style={{ marginBottom: 10 }}><label className="form-label">رقم الحساب</label><input className="input" value={cbForm.accountNumber} onChange={(e) => setCbForm({ ...cbForm, accountNumber: e.target.value })} /></div>
        <div className="form-group" style={{ marginBottom: 10 }}><label className="form-label">العملة</label><select className="select" value={cbForm.currency} onChange={(e) => setCbForm({ ...cbForm, currency: e.target.value })}>{data.currencies.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</select></div>
        <div className="form-group"><label className="form-label">الرصيد الافتتاحي</label><input type="number" className="input" value={cbForm.openingBalance} onChange={(e) => setCbForm({ ...cbForm, openingBalance: e.target.value })} /></div>
      </Modal>
    </div>
  );
}
