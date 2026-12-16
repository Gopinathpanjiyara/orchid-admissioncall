import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calcRate,
  computeSummary,
  filterRecords,
  formatCurrency,
  formatDate,
  groupByCounsellor,
  groupByDate,
} from '../src/lib/analytics.js';

test('formatDate formats pure YYYY-MM-DD calendar dates without timezone drift', () => {
  assert.equal(formatDate('2026-12-15'), '15 Dec 2026');
  assert.equal(formatDate('Unknown'), '—');
  assert.equal(formatDate(''), '—');
});

test('formatCurrency preserves decimals only when non-integer', () => {
  assert.equal(formatCurrency(45000), '₹45,000');
  assert.equal(formatCurrency(45000.5), '₹45,000.50');
});

test('filterRecords excludes missing dateKey rows when date filter is active', () => {
  const rows = [
    { id: '1', dateKey: '2026-12-15', counsellorName: 'Aditi Sharma', remarks: '' },
    { id: '2', dateKey: '', counsellorName: 'Rohan Verma', remarks: '' },
    { id: '3', dateKey: '2026-12-16', counsellorName: 'Rohan Verma', remarks: '' },
  ];

  const filtered = filterRecords(rows, {
    dateFrom: '2026-12-15',
    dateTo: '2026-12-16',
    counsellor: 'ALL',
    search: '',
  });
  assert.deepEqual(
    filtered.map((r) => r.id),
    ['1', '3'],
  );
});

test('computeSummary, groupByDate, and groupByCounsellor aggregate totals and rates accurately', () => {
  const rows = [
    {
      dateKey: '2026-12-15',
      counsellorName: 'Aditi Sharma',
      totalDials: 80,
      connectedCalls: 46,
      notResponded: 34,
      interestedLeads: 18,
      followUpsCompleted: 12,
      callbacks: 8,
      admissionsDone: 3,
      feesReceived: 45000,
      revenueGenerated: 75000,
      pendingAdmissions: 4,
    },
    {
      dateKey: '2026-12-16',
      counsellorName: 'Rohan Verma',
      totalDials: 65,
      connectedCalls: 38,
      notResponded: 27,
      interestedLeads: 14,
      followUpsCompleted: 10,
      callbacks: 6,
      admissionsDone: 2,
      feesReceived: 30000,
      revenueGenerated: 50000,
      pendingAdmissions: 3,
    },
  ];

  const summary = computeSummary(rows);
  assert.equal(summary.totalDials, 145);
  assert.equal(summary.connectedCalls, 84);
  assert.equal(summary.notResponded, 61);
  assert.equal(summary.interestedLeads, 32);
  assert.equal(summary.followUpsCompleted, 22);
  assert.equal(summary.callbacks, 14);
  assert.equal(summary.admissionsDone, 5);
  assert.equal(summary.pendingAdmissions, 7);
  assert.equal(summary.feesReceived, 75000);
  assert.equal(summary.revenueGenerated, 125000);
  assert.equal(summary.pendingFees, 50000);
  assert.equal(summary.connectRate, 57.9);
  assert.equal(summary.interestRate, 38.1);
  assert.equal(summary.conversionRate, 15.6);
  assert.equal(summary.overallDialToAdmissionRate, 3.4);
  assert.equal(summary.collectionRate, 60);

  assert.equal(calcRate(10, 0), 0);

  const byDate = groupByDate(rows);
  assert.equal(byDate.length, 2);
  assert.equal(byDate[0].dateKey, '2026-12-15');
  assert.equal(byDate[0].label, '15 Dec 2026');

  const byCounsellor = groupByCounsellor(rows);
  assert.equal(byCounsellor[0].counsellorName, 'Aditi Sharma');
  assert.equal(byCounsellor[0].collectionRate, 60);
});
