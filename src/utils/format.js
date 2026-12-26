// أدوات التنسيق، العملات، التصدير، واختيار جهات الاتصال

export function genId(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('ar-YE', { year: 'numeric', month: '2-digit', day: '2-digit' });
}

export function formatNumber(value, decimals = 0) {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(num);
}

export function convertCurrency(amount, fromCode, toCode, currencies) {
  const val = Number(amount) || 0;
  if (!fromCode || !toCode || fromCode === toCode) return val;
  const from = currencies.find((c) => c.code === fromCode);
  const to = currencies.find((c) => c.code === toCode);
  if (!from || !to) return val;
  // rates are defined as: 1 unit of currency = rate units of base currency (YER)
  const inBase = val * (Number(from.rate) || 1);
  return inBase / (Number(to.rate) || 1);
}

export function formatMoney(amount, currencyCode = 'YER', currencies = []) {
  const c = currencies.find((item) => item.code === currencyCode);
  const symbol = c?.symbol || currencyCode;
  const decimals = currencyCode === 'YER' ? 0 : 2;
  const num = Number(amount) || 0;
  const formatted = formatNumber(Math.abs(num), decimals);
  return `${num < 0 ? '\u200E-' : ''}${formatted} ${symbol}`;
}

export function exportToCSV(filename, headers, rows) {
  const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = '\uFEFF' + [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function pickPhoneFromContacts() {
  if ('contacts' in navigator && 'ContactsManager' in window) {
    try {
      const contacts = await navigator.contacts.select(['name', 'tel'], { multiple: false });
      if (contacts && contacts.length > 0) {
        const contact = contacts[0];
        return {
          supported: true,
          name: contact.name?.[0] || '',
          phone: contact.tel?.[0] || '',
        };
      }
      return { supported: true, cancelled: true };
    } catch {
      return { supported: true, cancelled: true };
    }
  }
  return { supported: false };
}

export const WOOD_TYPES = [
  'زان أوروبي طبيعي',
  'سنديان أمريكي (أرو)',
  'جوز طبيعي (Walnut)',
  'موسكى سويدي',
  'تيك بورمي',
  'MDF تايلاندي 18ملم',
  'MDF مقاوم للرطوبة أخضر',
  'أبلاكاش بحري 18ملم',
  'ميلامين أبيض / خشبي',
  'خشب بلوط طبيعي',
  'شرائح HDF ديكور',
  'إكسسوارات ومفصلات',
];

export const MEASUREMENT_UNITS = [
  'م²',
  'م³',
  'م.ط',
  'لوح',
  'قطعة',
  'طقم',
  'باب',
  'متر',
  'علبة',
  'كجم',
  'خدمة',
];
