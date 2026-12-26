import { formatMoney, formatDate } from '../utils/format';
import { tafqeet } from '../utils/tafqeet';

// Pure crisp decorative QR vector representing document reference
function MiniQR({ value = 'NP-2026', color = '#1F1B18', size = 64 }) {
  const seed = String(value).split('').reduce((s, ch) => s + ch.charCodeAt(0), 0);
  const cells = [];
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 7; c++) {
      const isCorner = (r < 2 && c < 2) || (r < 2 && c > 4) || (r > 4 && c < 2);
      const fill = isCorner || ((seed + r * 13 + c * 7) % 3 === 0);
      if (fill) cells.push(<rect key={`${r}-${c}`} x={c * 8 + 4} y={r * 8 + 4} width="7" height="7" rx="1" fill={color} />);
    }
  }
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" style={{ border: `1px solid ${color}33`, borderRadius: 4, background: '#fff' }}>
      {cells}
    </svg>
  );
}

export function DocumentPaper({ template, company, docData, currencies = [], zoom = 1 }) {
  const {
    paperSize = 'a4',
    orientation = 'portrait',
    headerStyle = 'classic',
    primaryColor = '#3E2723',
    accentColor = '#B0732C',
    fontFamily = 'Cairo',
    fontScale = 1,
    showLogo = true,
    logoPosition = 'right',
    logoSize = 72,
    showCompanyName = true,
    showTagline = true,
    showContact = true,
    showServices = true,
    showTaxNumber = true,
    showTafqeet = true,
    showStamp = true,
    showQR = true,
    showCurrencyBadge = true,
    terms = '',
    footerText = '',
    signatureLabels = ['توقيع العميل', 'المحاسب', 'اعتماد الإدارة'],
    sectionOrder = ['header', 'title', 'party', 'items', 'totals', 'tafqeet', 'notes', 'signatures'],
    sectionVisibility = {},
    columnsVisibility = {},
    title = 'مستند',
  } = template;

  const isThermal = paperSize === 'thermal';
  const cur = docData.currency || company.baseCurrency || 'YER';
  const fmt = (n) => formatMoney(n, cur, currencies);

  const sizeClass = paperSize === 'a5' ? 'size-a5' : paperSize === 'thermal' ? 'size-thermal' : '';
  const orientClass = orientation === 'landscape' && !isThermal ? 'orient-landscape' : '';

  const renderHeader = () => {
    const logoEl = showLogo && company.logo ? (
      <img
        src={company.logo}
        alt="الشعار"
        style={{
          width: isThermal ? Math.min(logoSize, 52) : logoSize,
          height: isThermal ? Math.min(logoSize, 52) : logoSize,
          objectFit: 'contain',
          borderRadius: 8,
          background: '#fff',
          padding: 3,
          border: '1px solid #e7e0d6',
          flexShrink: 0,
        }}
      />
    ) : null;

    const infoEl = (
      <div style={{ flex: 1, textAlign: logoPosition === 'center' || isThermal ? 'center' : 'right' }}>
        {showCompanyName && (
          <div style={{ fontSize: isThermal ? '1.15em' : '1.48em', fontWeight: 800, color: headerStyle === 'modern' ? '#fff' : primaryColor, lineHeight: 1.25 }}>
            {company.name}
          </div>
        )}
        {showTagline && company.tagline && (
          <div style={{ fontSize: '0.84em', color: headerStyle === 'modern' ? 'rgba(255,255,255,0.85)' : '#5f564d', marginTop: 3 }}>
            {company.tagline}
          </div>
        )}
        {showContact && (
          <div style={{ fontSize: '0.78em', color: headerStyle === 'modern' ? 'rgba(255,255,255,0.8)' : '#6e655c', marginTop: 5 }}>
            {company.address} • هاتف: {company.phone}{company.phone2 ? ` / ${company.phone2}` : ''}
          </div>
        )}
        {showTaxNumber && company.taxNumber && (
          <div style={{ fontSize: '0.75em', color: headerStyle === 'modern' ? 'rgba(255,255,255,0.75)' : '#7f756b', marginTop: 2 }}>
            السجل التجاري / الرقم الضريبي: {company.taxNumber}
          </div>
        )}
        {showServices && company.services && !isThermal && (
          <div style={{ fontSize: '0.74em', color: headerStyle === 'modern' ? '#f5d8ad' : accentColor, fontWeight: 600, marginTop: 4 }}>
            {company.services}
          </div>
        )}
      </div>
    );

    const wrapStyle =
      headerStyle === 'modern'
        ? { background: primaryColor, color: '#fff', padding: '18px 22px', borderRadius: 10, marginBottom: 16 }
        : headerStyle === 'bordered'
          ? { border: `2px solid ${primaryColor}`, padding: '14px 18px', borderRadius: 8, marginBottom: 16 }
          : headerStyle === 'minimal'
            ? { paddingBottom: 12, borderBottom: `1px solid ${primaryColor}33`, marginBottom: 16 }
            : { paddingBottom: 14, borderBottom: `3px double ${primaryColor}`, marginBottom: 16 };

    const flexDir =
      logoPosition === 'center' || isThermal
        ? 'column'
        : logoPosition === 'left'
          ? 'row-reverse'
          : 'row';

    return (
      <div style={{ ...wrapStyle, display: 'flex', flexDirection: flexDir, alignItems: 'center', gap: 14 }}>
        {logoEl}
        {infoEl}
        {showQR && !isThermal && logoPosition !== 'center' && (
          <div style={{ textAlign: 'center', flexShrink: 0 }}>
            <MiniQR value={docData.number || title} color={headerStyle === 'modern' ? '#1F1B18' : primaryColor} size={58} />
          </div>
        )}
      </div>
    );
  };

  const renderTitle = () => (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 8,
        padding: '10px 16px',
        background: `${primaryColor}10`,
        borderRight: `4px solid ${accentColor}`,
        borderRadius: 6,
        marginBottom: 14,
      }}
    >
      <div>
        <div style={{ fontSize: isThermal ? '1.05em' : '1.22em', fontWeight: 800, color: primaryColor }}>{title}</div>
        {docData.subtitle && <div style={{ fontSize: '0.8em', color: '#5f564d' }}>{docData.subtitle}</div>}
      </div>
      <div style={{ textAlign: 'left', fontSize: '0.84em' }}>
        <div><strong>الرقم:</strong> <span className="num">{docData.number}</span></div>
        <div><strong>التاريخ:</strong> {formatDate(docData.date)}</div>
        {showCurrencyBadge && <div style={{ color: accentColor, fontWeight: 700 }}>العملة: {cur}</div>}
      </div>
    </div>
  );

  const renderParty = () => {
    if (!docData.partyName && (!docData.metaPairs || !docData.metaPairs.length)) return null;
    return (
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: isThermal ? '1fr' : 'repeat(2, 1fr)',
          gap: 10,
          padding: '11px 14px',
          border: '1px solid #e3dcd0',
          borderRadius: 8,
          marginBottom: 14,
          fontSize: '0.86em',
          background: '#fcfaf7',
        }}
      >
        {docData.partyName && (
          <div>
            <div style={{ color: '#7a7066', fontSize: '0.85em' }}>{docData.partyLabel || 'العميل / الطرف'}</div>
            <div style={{ fontWeight: 700, fontSize: '1.04em', color: primaryColor }}>{docData.partyName}</div>
            {docData.partySub && <div style={{ color: '#5f564d', fontSize: '0.9em' }}>{docData.partySub}</div>}
          </div>
        )}
        {docData.metaPairs?.map((m, idx) => (
          <div key={idx}>
            <span style={{ color: '#7a7066' }}>{m.label}: </span>
            <strong>{m.value}</strong>
          </div>
        ))}
      </div>
    );
  };

  const renderItems = () => {
    const rows = docData.rows || [];
    if (!rows.length) return null;

    // Statement / Report custom columns mode
    if (docData.customColumns) {
      return (
        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 14, fontSize: '0.84em' }}>
          <thead>
            <tr style={{ background: primaryColor, color: '#fff' }}>
              {docData.customColumns.map((col, idx) => (
                <th key={idx} style={{ padding: '8px 9px', textAlign: 'right', border: `1px solid ${primaryColor}` }}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, ri) => (
              <tr key={ri} style={{ background: ri % 2 === 1 ? '#faf7f2' : '#fff' }}>
                {docData.customColumns.map((col, ci) => (
                  <td key={ci} style={{ padding: '8px 9px', border: '1px solid #e3dcd0' }}>
                    {row[col.key] ?? '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      );
    }

    const cols = [];
    if (columnsVisibility.index !== false) cols.push({ key: 'index', label: 'م', width: 32 });
    if (columnsVisibility.description !== false) cols.push({ key: 'name', label: 'الوصف / البند' });
    if (columnsVisibility.woodType && !isThermal) cols.push({ key: 'woodType', label: 'نوع الخشب' });
    if (columnsVisibility.dimensions && !isThermal) cols.push({ key: 'dimensions', label: 'المقاسات' });
    if (columnsVisibility.unit && !isThermal) cols.push({ key: 'unit', label: 'الوحدة', width: 58 });
    if (columnsVisibility.qty !== false) cols.push({ key: 'qty', label: 'الكمية', width: 56 });
    if (columnsVisibility.price && !isThermal) cols.push({ key: 'price', label: 'السعر', width: 88 });
    if (columnsVisibility.discount && !isThermal) cols.push({ key: 'discount', label: 'الخصم', width: 72 });
    if (columnsVisibility.total !== false) cols.push({ key: 'total', label: 'الإجمالي', width: 96 });

    return (
      <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 14, fontSize: '0.83em' }}>
        <thead>
          <tr style={{ background: primaryColor, color: '#fff' }}>
            {cols.map((c) => (
              <th key={c.key} style={{ padding: '8px 7px', textAlign: 'right', width: c.width, border: `1px solid ${primaryColor}` }}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((it, idx) => {
            const lineTotal = it.lineTotal ?? Math.max(0, (Number(it.qty) || 0) * (Number(it.price) || 0) - (Number(it.discount) || 0));
            return (
              <tr key={idx} style={{ background: idx % 2 === 1 ? '#faf7f2' : '#fff' }}>
                {cols.map((c) => (
                  <td key={c.key} style={{ padding: '8px 7px', border: '1px solid #e3dcd0' }}>
                    {c.key === 'index' ? idx + 1 :
                     c.key === 'name' ? <strong>{it.name}</strong> :
                     c.key === 'woodType' ? (it.woodType || '—') :
                     c.key === 'dimensions' ? (it.dimensions || '—') :
                     c.key === 'unit' ? (it.unit || '—') :
                     c.key === 'qty' ? <span className="num">{it.qty}</span> :
                     c.key === 'price' ? <span className="num">{fmt(it.price || 0)}</span> :
                     c.key === 'discount' ? <span className="num">{it.discount ? fmt(it.discount) : '—'}</span> :
                     <strong className="num">{fmt(lineTotal)}</strong>}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  };

  const renderTotals = () => {
    const list = docData.totals || [];
    if (!list.length) return null;
    return (
      <div style={{ display: 'flex', justifyContent: isThermal ? 'stretch' : 'flex-end', marginBottom: 14 }}>
        <div style={{ width: isThermal ? '100%' : 300, border: '1px solid #e3dcd0', borderRadius: 8, overflow: 'hidden', fontSize: '0.88em' }}>
          {list.map((t, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '8px 13px',
                background: t.highlight ? primaryColor : idx % 2 === 0 ? '#fcfaf7' : '#fff',
                color: t.highlight ? '#fff' : '#1f1b18',
                fontWeight: t.highlight ? 800 : 600,
                borderTop: idx > 0 ? '1px solid #e3dcd0' : 'none',
              }}
            >
              <span>{t.label}</span>
              <span className="num">{t.formatted ?? fmt(t.value)}</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderTafqeet = () => {
    if (!showTafqeet || docData.tafqeetAmount == null) return null;
    return (
      <div
        style={{
          padding: '9px 14px',
          background: `${accentColor}14`,
          border: `1px solid ${accentColor}44`,
          borderRadius: 6,
          fontSize: '0.86em',
          fontWeight: 700,
          color: primaryColor,
          marginBottom: 14,
        }}
      >
        المبلغ كتابةً: {tafqeet(docData.tafqeetAmount, cur)}
      </div>
    );
  };

  const renderNotes = () => {
    const combined = [docData.notes, terms].filter(Boolean).join(' — ');
    if (!combined) return null;
    return (
      <div style={{ padding: '10px 14px', borderRight: `3px solid ${primaryColor}66`, background: '#faf7f2', fontSize: '0.8em', color: '#4d453e', borderRadius: 4, marginBottom: 16 }}>
        <strong style={{ color: primaryColor }}>الشروط والملاحظات: </strong>
        {combined}
      </div>
    );
  };

  const renderSignatures = () => (
    <div style={{ marginTop: 22, paddingTop: 14, borderTop: '1px dashed #cbc1b3', fontSize: '0.82em' }}>
      <div style={{ display: 'grid', gridTemplateColumns: isThermal ? '1fr' : `repeat(${signatureLabels.length}, 1fr)`, gap: 18, textAlign: 'center' }}>
        {signatureLabels.map((lbl, idx) => (
          <div key={idx}>
            <div style={{ fontWeight: 700, color: primaryColor, marginBottom: 34 }}>{lbl}</div>
            <div style={{ borderTop: '1px solid #9d9284', width: '75%', margin: '0 auto' }} />
          </div>
        ))}
      </div>
      {showStamp && !isThermal && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14, paddingLeft: 18 }}>
          <div
            style={{
              width: 78,
              height: 78,
              borderRadius: '50%',
              border: `2px solid ${accentColor}b5`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              color: accentColor,
              fontSize: '0.78em',
              fontWeight: 800,
              transform: 'rotate(-10deg)',
              opacity: 0.85,
              background: `${accentColor}0a`,
            }}
          >
            معتمد رسمياً<br />{company.name.split(' ').slice(0, 2).join(' ')}
          </div>
        </div>
      )}
    </div>
  );

  const renderMap = {
    header: renderHeader,
    title: renderTitle,
    party: renderParty,
    items: renderItems,
    totals: renderTotals,
    tafqeet: renderTafqeet,
    notes: renderNotes,
    signatures: renderSignatures,
  };

  return (
    <div
      id="printable-document"
      className={`paper-sheet ${sizeClass} ${orientClass}`}
      style={{
        fontFamily: `'${fontFamily}', 'Cairo', sans-serif`,
        fontSize: `${fontScale * (isThermal ? 12 : 13.5)}px`,
        transform: zoom !== 1 ? `scale(${zoom})` : undefined,
      }}
    >
      {sectionOrder.map((secKey) => {
        if (sectionVisibility[secKey] === false) return null;
        const fn = renderMap[secKey];
        return fn ? <div key={secKey}>{fn()}</div> : null;
      })}

      {footerText && (
        <div style={{ marginTop: 18, paddingTop: 10, borderTop: '1px solid #e5ded3', textAlign: 'center', fontSize: '0.76em', color: '#83786d' }}>
          {footerText}
        </div>
      )}
    </div>
  );
}
