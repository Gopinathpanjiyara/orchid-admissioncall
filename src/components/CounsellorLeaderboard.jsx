import { Award, Filter } from 'lucide-react';
import { formatCurrency, formatNumber } from '../lib/analytics.js';

export default function CounsellorLeaderboard({
  counsellors,
  selectedCounsellor,
  onSelectCounsellor,
}) {
  return (
    <section className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
            <Award className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Counsellor Performance</h2>
            <p className="text-xs text-slate-500">
              Ranked by admissions & revenue · click a counsellor to filter
            </p>
          </div>
        </div>
        {selectedCounsellor !== 'ALL' && (
          <button
            type="button"
            onClick={() => onSelectCounsellor('ALL')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg cursor-pointer"
          >
            <Filter className="w-3.5 h-3.5" />
            Clear counsellor filter
          </button>
        )}
      </div>

      {counsellors.length === 0 ? (
        <div className="py-8 text-center text-sm text-slate-400">
          No counsellor activity for the current filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {counsellors.map((c, idx) => {
            const isActive = selectedCounsellor === c.counsellorName;
            return (
              <button
                key={c.counsellorName}
                type="button"
                onClick={() =>
                  onSelectCounsellor(isActive ? 'ALL' : c.counsellorName)
                }
                className={`text-left rounded-xl border p-4 transition cursor-pointer ${
                  isActive
                    ? 'border-indigo-500 bg-indigo-50/40 ring-2 ring-indigo-500/15'
                    : 'border-slate-200 hover:border-slate-300 bg-slate-50/40'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-slate-200/80 text-slate-700 text-[11px] font-semibold shrink-0">
                        {idx + 1}
                      </span>
                      <span className="font-semibold text-sm text-slate-900 truncate">
                        {c.counsellorName}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 ml-7">
                      {c.entries} {c.entries === 1 ? 'log entry' : 'log entries'} ·{' '}
                      {formatNumber(c.totalDials)} dials ({c.connectRate}% conn.)
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70 text-[11px] font-semibold tabular-nums shrink-0">
                    {c.admissionsDone} adm.
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs mb-3 tabular-nums">
                  <div className="bg-white rounded-lg border border-slate-200/70 px-2.5 py-1.5">
                    <div className="text-[10px] text-slate-400">Interested</div>
                    <div className="font-semibold text-slate-800">{formatNumber(c.interestedLeads)}</div>
                  </div>
                  <div className="bg-white rounded-lg border border-slate-200/70 px-2.5 py-1.5">
                    <div className="text-[10px] text-slate-400">Fees Recd.</div>
                    <div className="font-semibold text-emerald-700">{formatCurrency(c.feesReceived)}</div>
                  </div>
                  <div className="bg-white rounded-lg border border-slate-200/70 px-2.5 py-1.5">
                    <div className="text-[10px] text-slate-400">Revenue</div>
                    <div className="font-semibold text-slate-800">{formatCurrency(c.revenueGenerated)}</div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1 tabular-nums">
                    <span>Fee collection progress</span>
                    <span className="font-medium text-slate-700">{c.collectionRate}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-200/80 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full"
                      style={{ width: `${Math.min(100, c.collectionRate)}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
