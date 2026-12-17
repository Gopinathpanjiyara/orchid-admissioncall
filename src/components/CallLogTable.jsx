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
      const dateCmp = String(b.dateKey ?? '').localeCompare(String(a.dateKey ?? ''));
      if (dateCmp !== 0) return dateCmp;
      return String(a.counsellorName ?? '').localeCompare(String(b.counsellorName ?? ''));
    });
    return copy;
  }, [records, sortBy, sortDir]);

  return (
    <section className="bg-white border border-[#cfd1df] rounded-2xl shadow-2xs overflow-hidden">
      <div className="px-5 py-4 border-b border-[#cfd1df] flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-[#273070]">Daily Call Log</h2>
          <p className="text-xs text-[#4a5494]">
            Showing {formatNumber(records.length)}{' '}
            {records.length === 1 ? 'record' : 'records'} from sheet
          </p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-[#273070] text-white border-b-2 border-[#32b34a]">
              {COLUMNS.map((col) => {
                const active = sortBy === col.key;
                return (
                  <th
                    key={col.key}
                    className={`py-3 px-3 font-semibold whitespace-nowrap ${
                      col.align === 'right' ? 'text-right' : 'text-left'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key)}
                      className={`inline-flex items-center gap-1 hover:text-[#eaf8ed] cursor-pointer ${
                        col.align === 'right' ? 'flex-row-reverse' : ''
                      }`}
                    >
                      <span>{col.label}</span>
                      {active ? (
                        sortDir === 'asc' ? (
                          <ArrowUp className="w-3 h-3 text-[#32b34a]" />
                        ) : (
                          <ArrowDown className="w-3 h-3 text-[#32b34a]" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-[#cfd1df]/70" />
                      )}
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-[#cfd1df]/50">
            {sortedRecords.length === 0 ? (
              <tr>
                <td colSpan={COLUMNS.length} className="py-10 text-center text-[#8f93b4]">
                  No matching records found.
                </td>
              </tr>
            ) : (
              sortedRecords.map((row) => (
                <tr key={row.id} className="hover:bg-[#eef0f8]/55 transition">
                  <td className="py-2.5 px-3 whitespace-nowrap font-semibold text-[#273070] tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <span>{formatDate(row.dateKey || row.date)}</span>
                      {row.warnings?.length > 0 && (
                        <span
                          title={row.warnings.join(' · ')}
                          className="text-[#32b34a] cursor-help"
                          aria-label={`Data warning: ${row.warnings.join(', ')}`}
                        >
                          <AlertCircle className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap font-semibold text-[#1b2254]">
                    {row.counsellorName}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-[#273070]">
                    {formatNumber(row.totalDials)}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-[#273070]">
                    {formatNumber(row.connectedCalls)}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-[#4a5494]">
                    {formatNumber(row.notResponded)}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-md font-semibold ${
                        row.connectRate >= 55
                          ? 'bg-[#eaf8ed] text-[#228736]'
                          : row.connectRate >= 40
                            ? 'bg-[#eef0f8] text-[#273070]'
                            : 'bg-[#eef0f8]/60 text-[#4a5494]'
                      }`}
                    >
                      {row.connectRate}%
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums font-semibold text-[#273070]">
                    {formatNumber(row.interestedLeads)}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-[#273070]">
                    {formatNumber(row.followUpsCompleted)}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-[#273070]">
                    {formatNumber(row.callbacks)}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums font-bold text-[#228736]">
                    {formatNumber(row.admissionsDone)}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-[#4a5494]">
                    {formatNumber(row.pendingAdmissions)}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums font-semibold text-[#228736] whitespace-nowrap">
                    {formatCurrency(row.feesReceived)}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums font-bold text-[#273070] whitespace-nowrap">
                    {formatCurrency(row.revenueGenerated)}
                  </td>
                  <td className="py-2.5 px-3 min-w-[180px] max-w-[280px]">
                    {row.remarks ? (
                      <span
                        className="inline-flex items-start gap-1.5 text-[#4a5494] leading-relaxed"
                        title={row.remarks}
                      >
                        <MessageSquareText className="w-3.5 h-3.5 text-[#32b34a] shrink-0 mt-0.5" />
                        <span className="break-words">{row.remarks}</span>
                      </span>
                    ) : (
                      <span className="text-[#8f93b4]">—</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>

          {sortedRecords.length > 0 && (
            <tfoot>
              <tr className="bg-[#eef0f8] border-t-2 border-[#273070]/30 font-bold text-[#273070] tabular-nums">
                <td className="py-2.5 px-3">Total</td>
                <td className="py-2.5 px-3 text-[#4a5494] font-medium">
                  {sortedRecords.length} {sortedRecords.length === 1 ? 'row' : 'rows'}
                </td>
                <td className="py-2.5 px-3 text-right">{formatNumber(summary.totalDials)}</td>
                <td className="py-2.5 px-3 text-right">{formatNumber(summary.connectedCalls)}</td>
                <td className="py-2.5 px-3 text-right">{formatNumber(summary.notResponded)}</td>
                <td className="py-2.5 px-3 text-right">{summary.connectRate}%</td>
                <td className="py-2.5 px-3 text-right">
                  {formatNumber(summary.interestedLeads)}
                </td>
                <td className="py-2.5 px-3 text-right">
                  {formatNumber(summary.followUpsCompleted)}
                </td>
                <td className="py-2.5 px-3 text-right">{formatNumber(summary.callbacks)}</td>
                <td className="py-2.5 px-3 text-right text-[#228736]">
                  {formatNumber(summary.admissionsDone)}
                </td>
                <td className="py-2.5 px-3 text-right text-[#4a5494]">
                  {formatNumber(summary.pendingAdmissions)}
                </td>
                <td className="py-2.5 px-3 text-right text-[#228736] whitespace-nowrap">
                  {formatCurrency(summary.feesReceived)}
                </td>
                <td className="py-2.5 px-3 text-right whitespace-nowrap">
                  {formatCurrency(summary.revenueGenerated)}
                </td>
                <td className="py-2.5 px-3 text-[#8f93b4] font-normal">—</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </section>
  );
}
