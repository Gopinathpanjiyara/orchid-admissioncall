const NUMERIC_KEYS = new Set([
  'totalDials',
  'connectedCalls',
  'notResponded',
  'interestedLeads',
  'followUpsCompleted',
  'callbacks',
  'admissionsDone',
  'feesReceived',
  'revenueGenerated',
  'pendingAdmissions',
]);

const HEADER_ALIASES = new Map([
  ['date', 'date'],
  ['counsellor name', 'counsellorName'],
  ['counselor name', 'counsellorName'],
  ['total dials', 'totalDials'],
  ['connected calls', 'connectedCalls'],
  ['not responded', 'notResponded'],
  ['interested leads', 'interestedLeads'],
  ['follow ups completed', 'followUpsCompleted'],
  ['followups completed', 'followUpsCompleted'],
  ['callbacks', 'callbacks'],
  ['admissions done', 'admissionsDone'],
  ['fees received', 'feesReceived'],
  ['fee received', 'feesReceived'],
  ['revenue generated', 'revenueGenerated'],
  ['pending admissions', 'pendingAdmissions'],
  ['remarks', 'remarks'],
]);

const SUMMARY_ROW_PATTERN = /^(grand\s*)?(total|totals|summary)$/i;

function normalizeHeaderName(name) {
  return String(name ?? '')
    .toLowerCase()
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeWhitespace(value) {
  return String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim();
}

function toFiniteNumber(value) {
  if (value === null || value === undefined || value === '') {
    return { num: 0, invalid: false };
  }
  if (typeof value === 'number') {
    return Number.isFinite(value)
      ? { num: value, invalid: false }
      : { num: 0, invalid: true };
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return { num: 0, invalid: false };
    const cleaned = trimmed.replace(/[₹$,\s]/g, '');
    const parsed = Number(cleaned);
    return Number.isFinite(parsed)
      ? { num: parsed, invalid: false }
      : { num: 0, invalid: true };
  }
  return { num: 0, invalid: true };
}

function toDateKey(rawDate, timeZone = 'Asia/Kolkata') {
  if (rawDate === null || rawDate === undefined) return '';
  const text = String(rawDate).trim();
  if (!text) return '';

  // Pure calendar date string (YYYY-MM-DD) should not undergo timezone shifting
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return text;
  }

  const parsed = new Date(text);
  if (Number.isNaN(parsed.getTime())) {
    return '';
  }

  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(parsed);
  } catch {
    return parsed.toISOString().slice(0, 10);
  }
}

function safeRate(numerator, denominator) {
  if (!denominator || denominator <= 0) return 0;
  return Number(((numerator / denominator) * 100).toFixed(1));
}

function validateRecordConsistency(record, hasInvalidDate, invalidNumericFields) {
  const warnings = [];

  if (hasInvalidDate) {
    warnings.push('Invalid or missing Date');
  }
  for (const field of invalidNumericFields) {
    warnings.push(`Non-numeric value in ${field}`);
  }
  if (record.connectedCalls > record.totalDials) {
    warnings.push(
      `Connected Calls (${record.connectedCalls}) exceeds Total Dials (${record.totalDials})`,
    );
  } else if (
    record.totalDials > 0 &&
    record.connectedCalls + record.notResponded !== record.totalDials
  ) {
    warnings.push(
      `Connected (${record.connectedCalls}) + Not Responded (${record.notResponded}) ≠ Total Dials (${record.totalDials})`,
    );
  }
  if (record.interestedLeads > record.connectedCalls) {
    warnings.push(
      `Interested Leads (${record.interestedLeads}) exceeds Connected Calls (${record.connectedCalls})`,
    );
  }
  if (record.feesReceived > record.revenueGenerated && record.revenueGenerated > 0) {
    warnings.push(
      `Fees Received (${record.feesReceived}) exceeds Revenue Generated (${record.revenueGenerated})`,
    );
  }

  return warnings;
}

export function buildUpstreamUrl(uri, apiKey, keyParam = 'apiKey') {
  const url = new URL(uri);
  const isLocal = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
  if (url.protocol !== 'https:' && !isLocal) {
    throw new Error('Upstream URI must use HTTPS.');
  }
  if (apiKey && String(apiKey).trim()) {
    url.searchParams.set(keyParam || 'apiKey', String(apiKey).trim());
  }
  return url;
}

export function normalizeTrackerPayload(raw, { sheetTimeZone = 'Asia/Kolkata' } = {}) {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Unexpected payload structure from upstream source.');
  }
  if (raw.error) {
    throw new Error(`Upstream source error: ${String(raw.error).slice(0, 140)}`);
  }
  if (!Array.isArray(raw.columns) || !Array.isArray(raw.rows)) {
    throw new Error('Unexpected payload structure from upstream source.');
  }

  const columns = raw.columns.map((col, idx) =>
    col ? normalizeWhitespace(col) : `Column ${idx + 1}`,
  );

  // Exclude empty placeholder columns (e.g., "Column 8") with no values across rows
  const activeColumnIndices = columns
    .map((name, idx) => ({ name, idx }))
    .filter(({ name, idx }) => {
      if (!/^Column\s+\d+$/i.test(name)) return true;
      return raw.rows.some((row) => {
        const val = Array.isArray(row) ? row[idx] : undefined;
        return val !== null && val !== undefined && String(val).trim() !== '';
      });
    });

  const visibleColumns = activeColumnIndices.map((item) => item.name);

  let skippedSummaryRows = 0;
  let dataQualityWarnings = 0;

  const nonEmptyRows = raw.rows.filter(
    (row) =>
      Array.isArray(row) &&
      row.some((cell) => cell !== null && cell !== undefined && String(cell).trim() !== ''),
  );

  const records = [];

  for (let rowIndex = 0; rowIndex < nonEmptyRows.length; rowIndex++) {
    const row = nonEmptyRows[rowIndex];
    const record = {
      id: `row-${rowIndex + 1}`,
      date: '',
      dateKey: '',
      counsellorName: 'Unassigned',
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
      remarks: '',
      extra: {},
      warnings: [],
    };

    let rawDateText = '';
    const invalidNumericFields = [];

    for (const { name, idx } of activeColumnIndices) {
      const cell = row[idx];
      const mappedKey = HEADER_ALIASES.get(normalizeHeaderName(name));

      if (!mappedKey) {
        if (cell !== null && cell !== undefined && String(cell).trim() !== '') {
          record.extra[name] = cell;
        }
        continue;
      }

      if (mappedKey === 'date') {
        rawDateText = cell ? String(cell).trim() : '';
        record.date = rawDateText;
        record.dateKey = toDateKey(cell, sheetTimeZone);
      } else if (mappedKey === 'counsellorName') {
        const cleaned = normalizeWhitespace(cell);
        record.counsellorName = cleaned || 'Unassigned';
      } else if (mappedKey === 'remarks') {
        record.remarks = cell ? String(cell).trim() : '';
      } else if (NUMERIC_KEYS.has(mappedKey)) {
        const { num, invalid } = toFiniteNumber(cell);
        record[mappedKey] = num;
        if (invalid) invalidNumericFields.push(name);
      }
    }

    // Skip embedded summary/total rows in the sheet so KPIs are never double-counted
    if (
      SUMMARY_ROW_PATTERN.test(rawDateText) ||
      SUMMARY_ROW_PATTERN.test(record.counsellorName)
    ) {
      skippedSummaryRows += 1;
      continue;
    }

    const hasInvalidDate = Boolean(rawDateText) && !record.dateKey;
    record.warnings = validateRecordConsistency(
      record,
      hasInvalidDate || !record.dateKey,
      invalidNumericFields,
    );
    if (record.warnings.length > 0) {
      dataQualityWarnings += 1;
    }

    // Derived per-record rates
    record.connectRate = safeRate(record.connectedCalls, record.totalDials);
    record.interestRate = safeRate(record.interestedLeads, record.connectedCalls);
    record.conversionRate = safeRate(record.admissionsDone, record.interestedLeads);
    record.collectionRate = safeRate(record.feesReceived, record.revenueGenerated);
    record.pendingFees = Math.max(0, record.revenueGenerated - record.feesReceived);

    records.push(record);
  }

  return {
    sheet: raw.sheet ? String(raw.sheet) : 'Daily Tracker',
    exportedAt: raw.exportedAt ? String(raw.exportedAt) : new Date().toISOString(),
    columns: visibleColumns,
    records,
    quality: {
      skippedSummaryRows,
      rowsWithWarnings: dataQualityWarnings,
    },
  };
}

function cleanEnvValue(value) {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/^['"]|['"]$/g, '').trim();
}

export function loadTrackerConfig(env = process.env) {
  const appsScriptUri = cleanEnvValue(env.APPS_SCRIPT_URI);
  if (!appsScriptUri) {
    throw new Error('Missing APPS_SCRIPT_URI in environment.');
  }

  const rawCacheTtl = Number(cleanEnvValue(env.CACHE_TTL_MS));
  return {
    appsScriptUri,
    appsScriptApiKey: cleanEnvValue(env.APPS_SCRIPT_API_KEY),
    appsScriptApiKeyParam: cleanEnvValue(env.APPS_SCRIPT_API_KEY_PARAM) || 'apiKey',
    sheetTimeZone: cleanEnvValue(env.SHEET_TIMEZONE) || 'Asia/Kolkata',
    cacheTtlMs: Number.isFinite(rawCacheTtl) && rawCacheTtl >= 0 ? rawCacheTtl : 30000,
  };
}

export function createTrackerFetcher(config) {
  let cached = null;
  let inFlightPromise = null;

  async function fetchFromUpstream() {
    const url = buildUpstreamUrl(
      config.appsScriptUri,
      config.appsScriptApiKey,
      config.appsScriptApiKeyParam,
    );

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    try {
      const headers = { Accept: 'application/json' };
      if (config.appsScriptApiKey) {
        headers['x-api-key'] = config.appsScriptApiKey;
      }

      const response = await fetch(url.toString(), {
        method: 'GET',
        headers,
        redirect: 'follow',
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`Upstream source responded with HTTP ${response.status}`);
      }

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json') && !contentType.includes('text/plain')) {
        throw new Error('Upstream source did not return JSON data.');
      }

      const json = await response.json();
      const normalized = normalizeTrackerPayload(json, {
        sheetTimeZone: config.sheetTimeZone || 'Asia/Kolkata',
      });

      return {
        ...normalized,
        meta: {
          fetchedAt: new Date().toISOString(),
          cached: false,
          upstreamApiKeyPassed: Boolean(config.appsScriptApiKey),
          rowCount: normalized.records.length,
          skippedSummaryRows: normalized.quality.skippedSummaryRows,
          dataQualityWarnings: normalized.quality.rowsWithWarnings,
        },
      };
    } catch (err) {
      if (err.name === 'AbortError') {
        throw new Error('Upstream request timed out after 15 seconds.');
      }
      throw new Error(err.message || 'Failed to fetch upstream tracker data.');
    } finally {
      clearTimeout(timeout);
    }
  }

  return async function getTrackerData({ forceRefresh = false } = {}) {
    const now = Date.now();
    if (!forceRefresh && cached && now - cached.timestamp < config.cacheTtlMs) {
      return {
        ...cached.data,
        meta: {
          ...cached.data.meta,
          cached: true,
        },
      };
    }

    if (!inFlightPromise) {
      inFlightPromise = fetchFromUpstream()
        .then((data) => {
          cached = { timestamp: Date.now(), data };
          return data;
        })
        .finally(() => {
          inFlightPromise = null;
        });
    }

    return inFlightPromise;
  };
}
