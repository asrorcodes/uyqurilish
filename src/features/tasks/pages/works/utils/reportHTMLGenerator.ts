const formatCurrency = (amount: number, currency: string) =>
  `${(amount || 0).toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  })} ${currency || ''}`;

const formatDate = (dateString: string) => {
  if (!dateString) return '';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return dateString;
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}-${month} ${year}`;
};

const formatDateFull = (dateString: string) => {
  if (!dateString) return '';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return dateString;
  return d.toLocaleDateString('uz-UZ', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

const pickText = (...values: unknown[]): string => {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }
    if (value && typeof value === 'object') {
      const record = value as Record<string, unknown>;
      const nested = pickText(
        record.fullName,
        record.name,
        record.username,
        record.value,
      );
      if (nested) return nested;
    }
  }
  return '';
};

const displayPersonValue = (value: string) =>
  value || '__________________________';

const getWorksReportTitle = (data: any): string => {
  if (!Array.isArray(data?.works) || data.works.length === 0) {
    return 'Иш ҳисоботи';
  }

  const names = data.works
    .map((work: { name?: string }) => work?.name?.trim())
    .filter((name: string | undefined): name is string => Boolean(name));

  const uniqueNames = [...new Set(names)];
  return uniqueNames.join(', ') || 'Иш ҳисоботи';
};

const getReportPeople = (data: any, bossInfo: string) => {
  const brigadirName = pickText(
    bossInfo,
    data?.bossName,
    data?.chiefName,
    data?.birgadirName,
    data?.boss,
    data?.chief,
    data?.brigadir,
  );
  const brigadirJob = pickText(
    data?.bossJobTitle,
    data?.chiefJobTitle,
    data?.bossJob,
    data?.jobTitle,
    data?.chief?.jobTitle,
    data?.boss?.jobTitle,
  );
  const brigadirPhone = pickText(
    data?.bossPhoneNumber,
    data?.bossPhone,
    data?.chiefPhone,
    data?.phoneNumber,
    data?.chief?.phone,
    data?.boss?.phone,
  );

  return {
    prorab: pickText(
      data?.prorabName,
      data?.foremanName,
      data?.prorab,
      data?.foreman,
    ),
    omborchi: pickText(
      data?.omborchiName,
      data?.warehousemanName,
      data?.storekeeperName,
      data?.omborchi,
      data?.warehouseman,
      data?.storekeeper,
    ),
    brigadirName,
    brigadirJob,
    brigadirPhone,
  };
};

export const generateReportHTML = async (
  data: any,
  workOrderId: number,
  bossInfo: string | null
): Promise<string> => {
  const bossName = bossInfo || '';
  const currentDate = new Date();
  const dateStr = currentDate.toLocaleDateString('uz-UZ', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const timeStr = currentDate.toLocaleTimeString('uz-UZ', {
    hour: '2-digit',
    minute: '2-digit',
  });

  if (!data) {
    return `<!DOCTYPE html><html lang="uz"><head><meta charset="UTF-8"/></head><body><p>Hisobot ma'lumotlari topilmadi.</p></body></html>`;
  }

  const organizationName = data.organizationName ?? '';
  const reportTitle = getWorksReportTitle(data);
  const people = getReportPeople(data, bossName);

  return `<!DOCTYPE html><html lang="uz"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width, initial-scale=1.0"/>
    <title>${reportTitle}</title>
    <style>
      @page { size: A4; margin: 15mm; }
      body { font-family: 'Times New Roman', Times, serif; font-size: 11pt; line-height: 1.4; color: #000; background: #fff; }
      .page { width: 210mm; min-height: 297mm; padding: 5mm; margin: 0 auto; background: #fff; }
      .header-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; font-size: 9pt; }
      .header-title { text-align: center; margin-bottom: 15px; }
      .header-title h1 { font-size: 16pt; font-weight: bold; margin-bottom: 5px; }
      .header-title .subtitle { font-size: 12pt; font-weight: bold; }
      .company-name { font-size: 14pt; font-weight: bold; text-align: center; margin-bottom: 10px; }
      .person-info { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 15px; font-size: 10pt; }
      .person-info-item { display: flex; gap: 5px; }
      .person-info-label { font-weight: bold; min-width: 120px; }
      .naryad-header { font-size: 12pt; font-weight: bold; margin: 15px 0 10px 0; }
      .section { margin-bottom: 18px; page-break-inside: avoid; }
      .section-title { font-size: 12pt; font-weight: bold; margin-bottom: 8px; padding: 5px 0; border-bottom: 1px solid #333; }
      table { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 10pt; }
      table th, table td { border: 1px solid #000; padding: 5px 6px; text-align: left; vertical-align: top; }
      table th { background: #f0f0f0; text-align: center; font-weight: bold; }
      td.number { text-align: center; width: 30px; }
      td.amount, td.price, td.total { text-align: right; white-space: nowrap; }
      .total-row { background: #f5f5f5; font-weight: bold; }
      .total-summary { margin-top: 10px; font-size: 11pt; font-weight: bold; }
      .signatures { display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px; margin-top: 30px; page-break-inside: avoid; break-inside: avoid-page; }
      .signature-box { border: 1px solid #000; padding: 10px; min-height: 80px; text-align: center; page-break-inside: avoid; break-inside: avoid-page; }
      .signature-label { font-size: 9pt; margin-bottom: 5px; font-weight: bold; }
      .signature-line { border-top: 1px solid #000; margin-top: 40px; padding-top: 5px; font-size: 9pt; }
      .images-section { margin-top: 20px; }
      .images-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin: 10px 0; }
      .image-item { border: 1px solid #ccc; padding: 5px; text-align: center; }
      .image-item img { max-width: 100%; height: auto; max-height: 250px; object-fit: cover; }
      .footer { margin-top: 20px; padding-top: 10px; border-top: 1px solid #ccc; font-size: 9pt; text-align: right; }
      @media print { .no-print { display:none } }
    </style></head>
    <body><div class="page">
      <div class="header-top">
        <div>${dateStr}, ${timeStr}</div>
      </div>
      <div class="company-name">${organizationName}</div>
      <div class="header-title">
        <div class="subtitle">${reportTitle}</div>
      </div>
      <div class="person-info">
        <div class="person-info-item"><span class="person-info-label">Прораб:</span><span>${displayPersonValue(people.prorab)}</span></div>
        <div class="person-info-item"><span class="person-info-label">Омборчи:</span><span>${displayPersonValue(people.omborchi)}</span></div>
        <div class="person-info-item"><span class="person-info-label">Бригадир (Ф.И.Ш.):</span><span>${displayPersonValue(people.brigadirName)}</span></div>
        <div class="person-info-item"><span class="person-info-label">Бригадир касби:</span><span>${displayPersonValue(people.brigadirJob)}</span></div>
        <div class="person-info-item"><span class="person-info-label">Бригадир теле номери:</span><span>${displayPersonValue(people.brigadirPhone)}</span></div>
      </div>
      <div class="naryad-header">Наряд № ${String(workOrderId).padStart(
        3,
        '0'
      )}</div>
      ${
        data.works && data.works.length
          ? `
        <div class="section">
          <table><thead><tr><th style="width:30px;">№</th><th>Иш тури</th><th>Бирлиги</th><th>Хажми</th><th>Нархи</th><th>Суммаси</th></tr></thead><tbody>
            ${data.works
              .map(
                (w: any, i: number) => `
              <tr><td class="number">${i + 1}</td><td>${
                  w.name
                }</td><td style="text-align:center;">${
                  w.unit
                }</td><td class="amount">${
                  w.amount
                }</td><td class="price">${formatCurrency(
                  w.price,
                  w.moneyType
                )}</td><td class="total">${formatCurrency(
                  w.amount * w.price,
                  w.moneyType
                )}</td></tr>
            `
              )
              .join('')}
          </tbody></table>
          <div class="total-summary">ЖАМИ бажарган суммаси: ${formatCurrency(
            data.totalWorks,
            data.moneyType
          )}</div>
        </div>`
          : ''
      }
      ${
        data.prePayments && data.prePayments.length
          ? `
        <div class="section">
          <div class="section-title">Берилган аванслар</div>
          <table><thead><tr><th style="width:30px;">№</th><th style="width:100px;">Санаси</th><th>Миқдори</th><th>Изох</th></tr></thead><tbody>
            ${data.prePayments
              .map(
                (p: any, i: number) => `
              <tr><td class="number">${
                i + 1
              }</td><td style="text-align:center;">${formatDateFull(
                  p.date
                )}</td><td class="total">${formatCurrency(
                  p.amount,
                  p.moneyType
                )}</td><td>${p.comment || ''}</td></tr>
            `
              )
              .join('')}
          </tbody></table>
          <div class="total-summary">ЖАМИ бериладиган сумма: ${formatCurrency(
            data.totalMadeAmount,
            data.moneyType
          )}</div>
          <div class="total-summary">ЖАМИ берилган сумма: ${formatCurrency(
            data.totalPrePayment,
            data.moneyType
          )}</div>
        </div>`
          : ''
      }
      ${
        data.instruments && data.instruments.length
          ? `
        <div class="section">
          <div class="section-title">Берилган инструментлар</div>
          <table><thead><tr><th style="width:30px;">№</th><th>nomi</th><th>ресурс коди</th><th>миқдор</th><th>нархи</th><th>умумий</th><th>санаси</th></tr></thead><tbody>
            ${data.instruments
              .map(
                (it: any, i: number) => `
              <tr><td class="number">${i + 1}</td><td>${
                  it.resourceTypeName
                }</td><td style="text-align:center;">${
                  it.code
                }</td><td class="amount">${
                  it.amount
                }</td><td class="price">${formatCurrency(
                  it.price,
                  it.moneyTypeName
                )}</td><td class="total">${formatCurrency(
                  it.amount * it.price,
                  it.moneyTypeName
                )}</td><td style="text-align:center;">${formatDate(
                  it.date || new Date().toISOString()
                )}</td></tr>
            `
              )
              .join('')}
          </tbody></table>
          <div class="total-summary">Умумий: ${formatCurrency(
            data.totalInstrument,
            data.moneyType
          )}</div>
        </div>`
          : ''
      }
        <table><thead><tr><th>ЖАМИ бериладиган сумма:</th><th>${formatCurrency(
          data.totalWorks - data.totalPrePayment - data.totalInstrument,
          data.moneyType
        )}</th></table>
      <div class="signatures">
        <div class="signature-box">
          <div class="signature-label">Прораб:</div>
          <div class="signature-line">${displayPersonValue(people.prorab)}</div>
        </div>
        <div class="signature-box">
          <div class="signature-label">Омборчи:</div>
          <div class="signature-line">${displayPersonValue(people.omborchi)}</div>
        </div>
        <div class="signature-box">
          <div class="signature-label">Бригадир:</div>
          <div class="signature-line">${displayPersonValue(people.brigadirName)}</div>
        </div>
      </div>
      <div class="footer">${dateStr}, ${timeStr}</div>
      ${
        data.images && data.images.length
          ? `
        <div class="images-section">
          <div class="section-title">Ишдан расмлар</div>
          <div class="images-grid">
            ${data.images
              .map(
                (img: any) =>
                  `<div class="image-item"><img src="${img.url}" alt="${img.name}"/></div>`
              )
              .join('')}
          </div>
        </div>`
          : ''
      }
    </div></body></html>`;
};
