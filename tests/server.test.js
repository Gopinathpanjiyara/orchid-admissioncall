import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {
  buildUpstreamUrl,
  loadTrackerConfig,
  normalizeTrackerPayload,
} from '../server/trackerService.js';
import { createApp } from '../server/index.js';
import callsHandler from '../api/calls.js';

test('buildUpstreamUrl enforces HTTPS and appends optional API key', () => {
  const url = buildUpstreamUrl(
    'https://script.google.com/macros/s/demo/exec',
    'upstream-key-99',
    'apiKey',
  );
  assert.equal(
    url.toString(),
    'https://script.google.com/macros/s/demo/exec?apiKey=upstream-key-99',
  );

  assert.throws(
    () => buildUpstreamUrl('http://example.com/exec', 'key'),
    /HTTPS/,
  );
});

test('normalizeTrackerPayload handles timezones, currency strings, flexible headers, and summary row exclusion', () => {
  const sample = {
    sheet: 'Daily Tracker',
    exportedAt: '2026-12-16T12:08:33.498Z',
    columns: [
      'Date',
      'Counsellor  Name',
      'Total Dials',
      'Connected Calls',
      'Not Responded',
      'Interested Leads',
      'Follow-Ups Completed',
      'Column 8',
      'Callbacks',
      'Admissions Done',
      'Fee Received',
      'Revenue Generated',
      'Pending Admissions',
      'Remarks',
    ],
    rows: [
      [
        '2026-12-14T18:30:00.000Z', // 2026-12-15 00:00:00 IST
        'Aditi  Sharma',
        80,
        46,
        34,
        18,
        12,
        null,
        8,
        3,
        '₹ 45,000.50',
        '75,000',
        4,
        'Strong pipeline',
      ],
      [
        'Total',
        '',
        80,
        46,
        34,
        18,
        12,
        null,
        8,
        3,
        45000.5,
        75000,
        4,
        'Sheet footer total',
      ],
    ],
  };

  const normalized = normalizeTrackerPayload(sample, { sheetTimeZone: 'Asia/Kolkata' });
  assert.equal(normalized.columns.includes('Column 8'), false);
  assert.equal(normalized.records.length, 1);
  assert.equal(normalized.quality.skippedSummaryRows, 1);
  assert.equal(normalized.quality.rowsWithWarnings, 0);

  const row = normalized.records[0];
  assert.equal(row.dateKey, '2026-12-15');
  assert.equal(row.counsellorName, 'Aditi Sharma');
  assert.equal(row.followUpsCompleted, 12);
  assert.equal(row.feesReceived, 45000.5);
  assert.equal(row.revenueGenerated, 75000);
  assert.equal(row.connectRate, 57.5);
  assert.equal(row.pendingFees, 29999.5);
});

test('normalizeTrackerPayload flags inconsistent sheet entries without mutating raw counts', () => {
  const sample = {
    sheet: 'Daily Tracker',
    columns: [
      'Date',
      'Counsellor Name',
      'Total Dials',
      'Connected Calls',
      'Not Responded',
      'Interested Leads',
      'Fees Received',
      'Revenue Generated',
    ],
    rows: [
      ['2026-12-16', 'Rohan Verma', 50, 40, 20, 45, 80000, 60000],
    ],
  };

  const normalized = normalizeTrackerPayload(sample);
  assert.equal(normalized.quality.rowsWithWarnings, 1);
  const row = normalized.records[0];
  assert.equal(row.totalDials, 50);
  assert.equal(row.connectedCalls, 40);
  assert.equal(row.warnings.length, 3);
});

test('API proxy serves /api/calls directly while hiding upstream URI and passing upstream API key', async () => {
  const mockUpstreamPayload = {
    sheet: 'Daily Tracker',
    exportedAt: '2026-12-16T12:08:33.498Z',
    columns: ['Date', 'Counsellor Name', 'Total Dials', 'Connected Calls'],
    rows: [['2026-12-16T08:00:00.000Z', 'Rohan Verma', 50, 30]],
  };

  let receivedQueryKey = null;
  let receivedHeaderKey = null;
  const upstreamServer = http.createServer((req, res) => {
    const reqUrl = new URL(req.url, 'http://127.0.0.1');
    receivedQueryKey = reqUrl.searchParams.get('apiKey');
    receivedHeaderKey = req.headers['x-api-key'];
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(mockUpstreamPayload));
  });

  await new Promise((resolve) => upstreamServer.listen(0, '127.0.0.1', resolve));
  const upstreamPort = upstreamServer.address().port;

  const app = createApp({
    port: 0,
    nodeEnv: 'test',
    appsScriptUri: `http://127.0.0.1:${upstreamPort}/exec`,
    appsScriptApiKey: 'upstream-secret-token',
    appsScriptApiKeyParam: 'apiKey',
    sheetTimeZone: 'Asia/Kolkata',
    cacheTtlMs: 0,
  });

  const apiServer = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const apiPort = apiServer.address().port;
  const baseUrl = `http://127.0.0.1:${apiPort}`;

  try {
    const res = await fetch(`${baseUrl}/api/calls`);
    assert.equal(res.status, 200);
    const bodyText = await res.text();

    // Upstream URI and upstream API key must NEVER appear in client responses
    assert.equal(bodyText.includes(`127.0.0.1:${upstreamPort}`), false);
    assert.equal(bodyText.includes('upstream-secret-token'), false);

    const json = JSON.parse(bodyText);
    assert.equal(json.records[0].counsellorName, 'Rohan Verma');
    assert.equal(json.meta.upstreamApiKeyPassed, true);
    assert.equal(receivedQueryKey, 'upstream-secret-token');
    assert.equal(receivedHeaderKey, 'upstream-secret-token');
  } finally {
    await new Promise((resolve) => apiServer.close(resolve));
    await new Promise((resolve) => upstreamServer.close(resolve));
  }
});

test('loadTrackerConfig strips quotes and Vercel api/calls handler serves data cleanly', async () => {
  const cfg = loadTrackerConfig({
    APPS_SCRIPT_URI: ' "https://script.google.com/macros/s/demo/exec" ',
    APPS_SCRIPT_API_KEY: "'my-key'",
    CACHE_TTL_MS: '0',
  });
  assert.equal(cfg.appsScriptUri, 'https://script.google.com/macros/s/demo/exec');
  assert.equal(cfg.appsScriptApiKey, 'my-key');
  assert.equal(cfg.cacheTtlMs, 0);

  const mockUpstreamPayload = {
    sheet: 'Daily Tracker',
    columns: ['Date', 'Counsellor Name', 'Total Dials'],
    rows: [['2026-12-16', 'Aditi Sharma', 40]],
  };
  const upstreamServer = http.createServer((_req, res) => {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(mockUpstreamPayload));
  });
  await new Promise((resolve) => upstreamServer.listen(0, '127.0.0.1', resolve));
  const upstreamPort = upstreamServer.address().port;

  const prevUri = process.env.APPS_SCRIPT_URI;
  const prevTtl = process.env.CACHE_TTL_MS;
  process.env.APPS_SCRIPT_URI = `http://127.0.0.1:${upstreamPort}/exec`;
  process.env.CACHE_TTL_MS = '0';

  function createMockRes() {
    return {
      statusCode: 200,
      headers: {},
      body: null,
      setHeader(k, v) {
        this.headers[k] = v;
      },
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(data) {
        this.body = data;
        return this;
      },
    };
  }

  try {
    const postRes = createMockRes();
    await callsHandler({ method: 'POST', query: {} }, postRes);
    assert.equal(postRes.statusCode, 405);

    const getRes = createMockRes();
    await callsHandler({ method: 'GET', query: {} }, getRes);
    assert.equal(getRes.statusCode, 200);
    assert.equal(getRes.body.records[0].totalDials, 40);
    assert.equal(JSON.stringify(getRes.body).includes(`127.0.0.1:${upstreamPort}`), false);
  } finally {
    if (prevUri === undefined) delete process.env.APPS_SCRIPT_URI;
    else process.env.APPS_SCRIPT_URI = prevUri;
    if (prevTtl === undefined) delete process.env.CACHE_TTL_MS;
    else process.env.CACHE_TTL_MS = prevTtl;
    await new Promise((resolve) => upstreamServer.close(resolve));
  }
});
