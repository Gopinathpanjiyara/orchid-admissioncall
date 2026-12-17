import { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  MessageSquareText,
  AlertCircle,
} from 'lucide-react';
import { formatCurrency, formatDate, formatNumber } from '../lib/analytics.js';

const COLUMNS = [
  { key: 'dateKey', label: 'Date', align: 'left' },
  { key: 'counsellorName', label: 'Counsellor', align: 'left' },
  { key: 'totalDials', label: 'Dials', align: 'right' },
  { key: 'connectedCalls', label: 'Connected', align: 'right' },
  { key: 'notResponded', label: 'No Resp.', align: 'right' },
  { key: 'connectRate', label: 'Connect %', align: 'right' },
  { key: 'interestedLeads', label: 'Interested', align: 'right' },
  { key: 'followUpsCompleted', label: 'Follow-ups', align: 'right' },
  { key: 'callbacks', label: 'Callbacks', align: 'right' },
  { key: 'admissionsDone', label: 'Admissions', align: 'right' },
  { key: 'pendingAdmissions', label: 'Pending', align: 'right' },
  { key: 'feesReceived', label: 'Fees Recd.', align: 'right' },
  { key: 'revenueGenerated', label: 'Revenue', align: 'right' },
  { key: 'remarks', label: 'Remarks', align: 'left' },
];

export default function CallLogTable({ records, summary }) {
  const [sortBy, setSortBy] = useState('dateKey');
  const [sortDir, setSortDir] = useState('desc');

  function toggleSort(key) {
    if (sortBy === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(key);
      setSortDir(key === 'counsellorName' || key === 'remarks' ? 'asc' : 'desc');
    }
  }

  const sortedRecords = useMemo(() => {
    const copy = [...records];
    copy.sort((a, b) => {
      const valA = a[sortBy];
      const valB = b[sortBy];
      let cmp = 0;
      if (typeof valA === 'number' && typeof valB === 'number') {
        cmp = valA - valB;
      } else {
        cmp = String(valA ?? '').localeCompare(String(valB ?? ''));
      }
      if (cmp !== 0) {
        return sortDir === 'asc' ? cmp : -cmp;
      }
      // Deterministic secondary tie-breaker
      const dateCmp = String(b.dateKey ?? '').localeCompare(String(a.dateKey ?? ''));
      if (dateCmp !== 0) return dateCmp;
      return String(a.counsellorName ?? '').localeCompare(String(b.counsellorName ?? ''));
    });
    return copy;
  }, [records, sortBy, sortDir]);

  return (
    <section className="bg-white border border-[#cfd1df]/80 rounded-2xl shadow-2xs overflow-hidden">
      <div className="px-5 py-4 border-b border-[#cfd1df]/60 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-[#273070]">Daily Call Log</h2>
          <p className="text-xs text-slate-500">
            Showing {formatNumber(records.length)}{' '}
            {records.length === 1 ? 'record' : 'records'} from sheet
          </p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-[#f4f6fb] border-b border-[#cfd1df]/80 text-[#273070]">
              {COLUMNS.map((col) => {
                const active = sortBy === col.key;
                return (
                  <th
                    key={col.key}
                    className={`py-2.5 px-3 font-medium whitespace-nowrap ${
                      col.align === 'right' ? 'text-right' : 'text-left'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key)}
                      className={`inline-flex items-center gap-1 hover:text-[#1d2458] cursor-pointer ${
                        col.align === 'right' ? 'flex-row-reverse' : ''
                      }`}
                    >
                      <span>{col.label}</span>
                      {active ? (
                        sortDir === 'asc' ? (
                          <ArrowUp className="w-3 h-3 text-[#273070]" />
                        ) : (
                          <ArrowDown className="w-3 h-3 text-[#273070]" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-[#273070]/40" />
                      )}
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {sortedRecords.length === 0 ? (
              <tr>
                <td colSpan={COLUMNS.length} className="py-10 text-center text-slate-400">
                  No matching records found.
                </td>
              </tr>
            ) : (
              sortedRecords.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-2.5 px-3 whitespace-nowrap font-medium text-slate-700 tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <span>{formatDate(row.dateKey || row.date)}</span>
                      {row.warnings?.length > 0 && (
                        <span
                          title={row.warnings.join(' · ')}
                          className="text-amber-500 cursor-help"
                          aria-label={`Data warning: ${row.warnings.join(', ')}`}
                        >
                          <AlertCircle className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap font-medium text-slate-900">
                    {row.counsellorName}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-slate-700">
                    {formatNumber(row.totalDials)}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-slate-700">
                    {formatNumber(row.connectedCalls)}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-slate-500">
                    {formatNumber(row.notResponded)}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums">
                    <span
                      className={`inline-flex px-1.5 py-0.5 rounded-md font-medium ${
                        row.connectRate >= 55
                          ? 'bg-[#eaf8ed] text-[#238636]'
                          : row.connectRate >= 40
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {row.connectRate}%
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums font-medium text-[#3c499c]">
                    {formatNumber(row.interestedLeads)}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-slate-700">
                    {formatNumber(row.followUpsCompleted)}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-slate-700">
                    {formatNumber(row.callbacks)}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums font-semibold text-[#238636]">
                    {formatNumber(row.admissionsDone)}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-amber-700">
                    {formatNumber(row.pendingAdmissions)}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums font-medium text-[#238636] whitespace-nowrap">
                    {formatCurrency(row.feesReceived)}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums font-semibold text-[#273070] whitespace-nowrap">
                    {formatCurrency(row.revenueGenerated)}
                  </td>
                  <td className="py-2.5 px-3 min-w-[180px] max-w-[280px]">
                    {row.remarks ? (
                      <span
                        className="inline-flex items-start gap-1.5 text-slate-600 leading-relaxed"
                        title={row.remarks}
                      >
                        <MessageSquareText className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span className="break-words">{row.remarks}</span>
                      </span>
                    ) : (
                      <span className="text-slate-300">—</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>

          {sortedRecords.length > 0 && (
            <tfoot>
              <tr className="bg-[#f4f6fb] border-t border-[#cfd1df]/80 font-semibold text-[#273070] tabular-nums">
                <td className="py-2.5 px-3">Total</td>
                <td className="py-2.5 px-3 text-slate-500 font-normal">
                  {sortedRecords.length} {sortedRecords.length === 1 ? 'row' : 'rows'}
                </td>
                <td className="py-2.5 px-3 text-right">{formatNumber(summary.totalDials)}</td>
                <td className="py-2.5 px-3 text-right">{formatNumber(summary.connectedCalls)}</td>
                <td className="py-2.5 px-3 text-right">{formatNumber(summary.notResponded)}</td>
                <td className="py-2.5 px-3 text-right">{summary.connectRate}%</td>
                <td className="py-2.5 px-3 text-right text-[#3c499c]">
                  {formatNumber(summary.interestedLeads)}
                </td>
                <td className="py-2.5 px-3 text-right">
                  {formatNumber(summary.followUpsCompleted)}
                </td>
                <td className="py-2.5 px-3 text-right">{formatNumber(summary.callbacks)}</td>
                <td className="py-2.5 px-3 text-right text-[#238636]">
                  {formatNumber(summary.admissionsDone)}
                </td>
                <td className="py-2.5 px-3 text-right text-amber-700">
                  {formatNumber(summary.pendingAdmissions)}
                </td>
                <td className="py-2.5 px-3 text-right text-[#238636] whitespace-nowrap">
                  {formatCurrency(summary.feesReceived)}
                </td>
                <td className="py-2.5 px-3 text-right whitespace-nowrap">
                  {formatCurrency(summary.revenueGenerated)}
                </td>
                <td className="py-2.5 px-3 text-slate-400 font-normal">—</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </section>
  );
}
