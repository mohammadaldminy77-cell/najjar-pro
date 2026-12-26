import { useState, useRef } from 'react';
import { Save, Download, Upload, RefreshCw, RotateCcw, Smartphone, Cloud } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { fileToDataUrl } from '../utils/format';

export function SettingsPage() {
  const { data, mutate, notify, syncNow, isSyncing, resetDemoData, importBackupJSON, installPromptEvent, triggerInstallApp } = useApp();
  const [companyForm, setCompanyForm] = useState(data?.company || {});
  const backupInput = useRef(null);

  if (!data) return null;

  const saveCompany = () => {
    mutate((p) => ({ ...p, company: { ...p.company, ...companyForm } }));
    notify('تم حفظ إعدادات المنشأة والمزامنة بنجاح');
  };

  const handleLogo = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await fileToDataUrl(file);
    setCompanyForm((p) => ({ ...p, logo: url }));
  };

  const exportBackup = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `najjar-pro-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('تم تنزيل نسخة احتياطية كاملة بصيغة JSON');
  };

  const handleRestore = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      importBackupJSON(JSON.parse(text));
    } catch {
      notify('تعذر قراءة ملف النسخة الاحتياطية', 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>مركز التحكم والإعدادات والمزامنة</h1>
          <p className="page-subtitle">بيانات المنشأة والشعار، المزامنة السحابية بين الأجهزة، النسخ الاحتياطي، والتثبيت كتطبيق مستقل (PWA)</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-primary" onClick={saveCompany}><Save size={16} /> حفظ التغييرات</button>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: 16 }}>
        <div className="card card-padded">
          <h3 style={{ color: 'var(--primary)', marginBottom: 14 }}>بيانات المنجرة / المصنع</h3>
          <div className="form-grid">
            <div className="form-group span-2"><label className="form-label">اسم المنشأة</label><input className="input" value={companyForm.name || ''} onChange={(e) => setCompanyForm({ ...companyForm, name: e.target.value })} /></div>
            <div className="form-group span-2"><label className="form-label">الوصف / النشاط</label><input className="input" value={companyForm.tagline || ''} onChange={(e) => setCompanyForm({ ...companyForm, tagline: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">الهاتف الرئيسي</label><input className="input" value={companyForm.phone || ''} onChange={(e) => setCompanyForm({ ...companyForm, phone: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">هاتف إضافي</label><input className="input" value={companyForm.phone2 || ''} onChange={(e) => setCompanyForm({ ...companyForm, phone2: e.target.value })} /></div>
            <div className="form-group span-2"><label className="form-label">العنوان</label><input className="input" value={companyForm.address || ''} onChange={(e) => setCompanyForm({ ...companyForm, address: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">السجل التجاري / الضريبي</label><input className="input" value={companyForm.taxNumber || ''} onChange={(e) => setCompanyForm({ ...companyForm, taxNumber: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">البريد الإلكتروني</label><input className="input" value={companyForm.email || ''} onChange={(e) => setCompanyForm({ ...companyForm, email: e.target.value })} /></div>
            <div className="form-group span-2"><label className="form-label">الخدمات (تظهر في المستندات)</label><input className="input" value={companyForm.services || ''} onChange={(e) => setCompanyForm({ ...companyForm, services: e.target.value })} /></div>
            <div className="form-group span-2">
              <label className="form-label">الشعار الرسمي</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <img src={companyForm.logo || './assets/logo.jpg'} alt="الشعار" style={{ width: 58, height: 58, borderRadius: 10, border: '1px solid var(--border-color)', objectFit: 'contain', background: '#fff' }} />
                <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                  <Upload size={14} /> تغيير الشعار
                  <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleLogo} />
                </label>
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card card-padded">
            <h3 style={{ color: 'var(--primary)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 7 }}><Cloud size={18} /> المزامنة السحابية والعمل دون إنترنت</h3>
            <p style={{ margin: '0 0 12px', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              يتم حفظ جميع السجلات محلياً داخل المتصفح عبر قاعدة بيانات <strong>IndexedDB</strong> للعمل الفوري دون إنترنت. يمكنك ربط نقطة مزامنة سحابية (REST / Supabase Edge Function) لتبادل التغييرات بين الجوال والكمبيوتر.
            </p>
            <div className="form-group" style={{ marginBottom: 10 }}>
              <label className="form-label">رابط نقطة المزامنة السحابية (اختياري)</label>
              <input className="input" dir="ltr" placeholder="https://your-project.supabase.co/functions/v1/sync" value={companyForm.cloudSyncUrl || ''} onChange={(e) => setCompanyForm({ ...companyForm, cloudSyncUrl: e.target.value })} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--bg-canvas)', padding: '10px 12px', borderRadius: 'var(--radius-sm)', marginBottom: 12, fontSize: '0.84rem' }}>
              <span>آخر مزامنة: <strong>{data.syncMeta?.lastSyncedAt ? new Date(data.syncMeta.lastSyncedAt).toLocaleString('ar-YE') : '—'}</strong></span>
              <span className="badge badge-info">تغييرات معلّقة: {data.syncMeta?.pendingCount || 0}</span>
            </div>
            <button type="button" className="btn btn-cedar btn-sm" onClick={syncNow} disabled={isSyncing}>
              <RefreshCw size={14} /> {isSyncing ? 'جارٍ المزامنة...' : 'مزامنة سحابية الآن'}
            </button>
          </div>

          <div className="card card-padded">
            <h3 style={{ color: 'var(--primary)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 7 }}><Smartphone size={18} /> التثبيت والنسخ الاحتياطي</h3>
            <p style={{ margin: '0 0 12px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              التطبيق جاهز كـ <strong>PWA</strong> للتثبيت على أندرويد و iOS وويندوز وماك والعمل كبرنامج مستقل دون إنترنت.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {installPromptEvent && (
                <button type="button" className="btn btn-brass btn-sm" onClick={triggerInstallApp}>
                  <Smartphone size={14} /> تثبيت الآن على الجهاز
                </button>
              )}
              <button type="button" className="btn btn-secondary btn-sm" onClick={exportBackup}><Download size={14} /> تصدير نسخة احتياطية JSON</button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => backupInput.current?.click()}><Upload size={14} /> استعادة نسخة</button>
              <input ref={backupInput} type="file" accept=".json" style={{ display: 'none' }} onChange={handleRestore} />
              <button type="button" className="btn btn-danger btn-sm" onClick={resetDemoData}><RotateCcw size={14} /> إعادة البيانات التجريبية</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
