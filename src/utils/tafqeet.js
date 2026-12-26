// تحويل الأرقام إلى كلمات عربية (التفقيط) مع دعم العملات المتعددة

const ONES = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة'];
const TENS = ['', 'عشرة', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
const TEENS = [
  'عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر',
  'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'
];
const HUNDREDS = [
  '', 'مائة', 'مائتان', 'ثلاثمائة', 'أربعمائة',
  'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة'
];

function convertThreeDigits(num) {
  let n = Math.floor(num);
  if (n === 0) return '';
  const parts = [];
  const h = Math.floor(n / 100);
  n %= 100;
  if (h > 0) parts.push(HUNDREDS[h]);

  if (n >= 10 && n <= 19) {
    parts.push(TEENS[n - 10]);
  } else {
    const o = n % 10;
    const t = Math.floor(n / 10);
    if (o > 0 && t > 0) {
      parts.push(`${ONES[o]} و${TENS[t]}`);
    } else if (o > 0) {
      parts.push(ONES[o]);
    } else if (t > 0) {
      parts.push(TENS[t]);
    }
  }
  return parts.join(' و');
}

function groupLabel(val, singular, dual, plural, accusative) {
  if (val === 1) return singular;
  if (val === 2) return dual;
  if (val >= 3 && val <= 10) return `${convertThreeDigits(val)} ${plural}`;
  return `${convertThreeDigits(val)} ${accusative}`;
}

export function numberToArabicWords(value) {
  const num = Math.abs(Math.floor(Number(value) || 0));
  if (num === 0) return 'صفر';

  const billions = Math.floor(num / 1_000_000_000);
  const millions = Math.floor((num % 1_000_000_000) / 1_000_000);
  const thousands = Math.floor((num % 1_000_000) / 1_000);
  const rest = num % 1_000;

  const parts = [];
  if (billions > 0) {
    parts.push(groupLabel(billions, 'مليار', 'ملياران', 'مليارات', 'ملياراً'));
  }
  if (millions > 0) {
    parts.push(groupLabel(millions, 'مليون', 'مليونان', 'ملايين', 'مليوناً'));
  }
  if (thousands > 0) {
    parts.push(groupLabel(thousands, 'ألف', 'ألفان', 'آلاف', 'ألفاً'));
  }
  if (rest > 0) {
    parts.push(convertThreeDigits(rest));
  }
  return parts.join(' و');
}

const CURRENCY_NAMES = {
  YER: { main: 'ريال يمني', sub: 'فلس' },
  SAR: { main: 'ريال سعودي', sub: 'هللة' },
  USD: { main: 'دولار أمريكي', sub: 'سنت' },
  EUR: { main: 'يورو', sub: 'سنت' },
};

export function tafqeet(amount, currencyCode = 'YER') {
  const num = Number(amount) || 0;
  const isNeg = num < 0;
  const abs = Math.abs(num);
  const intPart = Math.floor(abs);
  const fracPart = Math.round((abs - intPart) * 100);
  const names = CURRENCY_NAMES[currencyCode] || { main: currencyCode, sub: 'جزء' };

  let text = `${numberToArabicWords(intPart)} ${names.main}`;
  if (fracPart > 0) {
    text += ` و${numberToArabicWords(fracPart)} ${names.sub}`;
  }
  return `${isNeg ? 'سالب ' : ''}فقط ${text} لا غير.`;
}
