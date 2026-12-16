export function formatCurrency(amount) {
  const num = Number(amount) || 0;
  const hasDecimals = !Number.isInteger(num);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  }).format(num);
}

export function formatNumber(value) {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('en-IN').format(num);
}

export function formatDate(dateStr) {
  if (!dateStr || dateStr === 'Unknown') return '—';
  const text = String(dateStr).trim();

  // Format pure YYYY-MM-DD calendar dates in UTC so browser timezone never shifts the day
  const ymdMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (ymdMatch) {
    const utcDate = new Date(
      Date.UTC(Number(ymdMatch[1]), Number(ymdMatch[2]) - 1, Number(ymdMatch[3])),
    );
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(utcDate);
  }

  const parsed = new Date(text);
  if (Number.isNaN(parsed.getTime())) return text;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

export function formatTimestamp(isoStr) {
  if (!isoStr) return '—';
  const parsed = new Date(isoStr);
  if (Number.isNaN(parsed.getTime())) return String(isoStr);
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(parsed);
}

export function calcRate(numerator, denominator) {
  if (!denominator || denominator <= 0) return 0;
  return Number(((numerator / denominator) * 100).toFixed(1));
}

export function filterRecords(records, { dateFrom, dateTo, counsellor, search }) {
  const query = (search || '').trim().toLowerCase();

  return records.filter((rec) => {
    if (dateFrom && (!rec.dateKey || rec.dateKey < dateFrom)) return false;
    if (dateTo && (!rec.dateKey || rec.dateKey > dateTo)) return false;
    if (counsellor && counsellor !== 'ALL' && rec.counsellorName !== counsellor) return false;

    if (query) {
      const hay = `${rec.counsellorName} ${rec.remarks} ${rec.dateKey}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });
}

export function computeSummary(records) {
  const totals = records.reduce(
    (acc, r) => {
      acc.totalDials += r.totalDials || 0;
      acc.connectedCalls += r.connectedCalls || 0;
      acc.notResponded += r.notResponded || 0;
      acc.interestedLeads += r.interestedLeads || 0;
      acc.followUpsCompleted += r.followUpsCompleted || 0;
      acc.callbacks += r.callbacks || 0;
      acc.admissionsDone += r.admissionsDone || 0;
      acc.feesReceived += r.feesReceived || 0;
      acc.revenueGenerated += r.revenueGenerated || 0;
      acc.pendingAdmissions += r.pendingAdmissions || 0;
      return acc;
    },
    {
      totalDials: 0,
      connectedCalls: 0,
      notResponded: 0,
      interestedLeads: 0,
      followUpsCompleted: 0,
      callbacks: 0,
      admissionsDone: 0,
      feesReceived: 0,
      revenueGenerated: 0,
      pendingAdmissions: 0,
    },
  );

  return {
    ...totals,
    rowCount: records.length,
    connectRate: calcRate(totals.connectedCalls, totals.totalDials),
    interestRate: calcRate(totals.interestedLeads, totals.connectedCalls),
    conversionRate: calcRate(totals.admissionsDone, totals.interestedLeads),
    overallDialToAdmissionRate: calcRate(totals.admissionsDone, totals.totalDials),
    collectionRate: calcRate(totals.feesReceived, totals.revenueGenerated),
    pendingFees: Math.max(0, totals.revenueGenerated - totals.feesReceived),
  };
}

export function groupByDate(records) {
  const map = new Map();
  for (const r of records) {
    const key = r.dateKey || 'Unknown';
    if (!map.has(key)) {
      map.set(key, {
        dateKey: key,
        label: key === 'Unknown' ? 'Unknown' : formatDate(key),
        totalDials: 0,
        connectedCalls: 0,
        notResponded: 0,
        interestedLeads: 0,
        followUpsCompleted: 0,
        callbacks: 0,
        admissionsDone: 0,
        pendingAdmissions: 0,
        feesReceived: 0,
        revenueGenerated: 0,
        counsellors: new Set(),
      });
    }
    const bucket = map.get(key);
    bucket.totalDials += r.totalDials || 0;
    bucket.connectedCalls += r.connectedCalls || 0;
    bucket.notResponded += r.notResponded || 0;
    bucket.interestedLeads += r.interestedLeads || 0;
    bucket.followUpsCompleted += r.followUpsCompleted || 0;
    bucket.callbacks += r.callbacks || 0;
    bucket.admissionsDone += r.admissionsDone || 0;
    bucket.pendingAdmissions += r.pendingAdmissions || 0;
    bucket.feesReceived += r.feesReceived || 0;
    bucket.revenueGenerated += r.revenueGenerated || 0;
    if (r.counsellorName) bucket.counsellors.add(r.counsellorName);
  }

  return Array.from(map.values())
    .sort((a, b) => {
      if (a.dateKey === 'Unknown') return 1;
      if (b.dateKey === 'Unknown') return -1;
      return a.dateKey.localeCompare(b.dateKey);
    })
    .map((d) => ({
      ...d,
      counsellorCount: d.counsellors.size,
      counsellors: Array.from(d.counsellors),
      connectRate: calcRate(d.connectedCalls, d.totalDials),
    }));
}

export function groupByCounsellor(records) {
  const map = new Map();
  for (const r of records) {
    const name = r.counsellorName || 'Unassigned';
    if (!map.has(name)) {
      map.set(name, {
        counsellorName: name,
        entries: 0,
        totalDials: 0,
        connectedCalls: 0,
        notResponded: 0,
        interestedLeads: 0,
        followUpsCompleted: 0,
        callbacks: 0,
        admissionsDone: 0,
        pendingAdmissions: 0,
        feesReceived: 0,
        revenueGenerated: 0,
      });
    }
    const c = map.get(name);
    c.entries += 1;
    c.totalDials += r.totalDials || 0;
    c.connectedCalls += r.connectedCalls || 0;
    c.notResponded += r.notResponded || 0;
    c.interestedLeads += r.interestedLeads || 0;
    c.followUpsCompleted += r.followUpsCompleted || 0;
    c.callbacks += r.callbacks || 0;
    c.admissionsDone += r.admissionsDone || 0;
    c.pendingAdmissions += r.pendingAdmissions || 0;
    c.feesReceived += r.feesReceived || 0;
    c.revenueGenerated += r.revenueGenerated || 0;
  }

  return Array.from(map.values())
    .map((c) => ({
      ...c,
      connectRate: calcRate(c.connectedCalls, c.totalDials),
      interestRate: calcRate(c.interestedLeads, c.connectedCalls),
      conversionRate: calcRate(c.admissionsDone, c.interestedLeads),
      collectionRate: calcRate(c.feesReceived, c.revenueGenerated),
    }))
    .sort(
      (a, b) =>
        b.admissionsDone - a.admissionsDone ||
        b.revenueGenerated - a.revenueGenerated ||
        b.totalDials - a.totalDials,
    );
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  // Neutralize spreadsheet formula injection (=, +, -, @, tab, CR)
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export function exportRecordsToCsv(records, filename = 'admission-call-tracker.csv') {
  const headers = [
    'Date',
    'Counsellor Name',
    'Total Dials',
    'Connected Calls',
    'Not Responded',
    'Connect Rate (%)',
    'Interested Leads',
    'Follow-ups Completed',
    'Callbacks',
    'Admissions Done',
    'Pending Admissions',
    'Fees Received',
    'Revenue Generated',
    'Collection Rate (%)',
    'Remarks',
  ];

  const lines = [headers.map(escapeCsvCell).join(',')];

  for (const r of records) {
    lines.push(
      [
        r.dateKey || r.date,
        r.counsellorName,
        r.totalDials,
        r.connectedCalls,
        r.notResponded,
        r.connectRate,
        r.interestedLeads,
        r.followUpsCompleted,
        r.callbacks,
        r.admissionsDone,
        r.pendingAdmissions,
        r.feesReceived,
        r.revenueGenerated,
        r.collectionRate,
        r.remarks,
      ]
        .map(escapeCsvCell)
        .join(','),
    );
  }

  const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
