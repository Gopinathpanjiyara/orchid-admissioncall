import { Award, Filter } from 'lucide-react';
import { formatCurrency, formatNumber } from '../lib/analytics.js';

export default function CounsellorLeaderboard({
  counsellors,
  selectedCounsellor,
  onSelectCounsellor,
}) {
  return (
    <section className="bg-white border border-[#cfd1df] rounded-2xl p-5 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#273070] text-[#32b34a] flex items-center justify-center shadow-2xs">
            <Award className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#273070]">Counsellor Performance</h2>
            <p className="text-xs text-[#4a5494]">
              Ranked by admissions &amp; revenue · click a counsellor to filter
            </p>
          </div>
        </div>
        {selectedCounsellor !== 'ALL' && (
          <button
            type="button"
            onClick={() => onSelectCounsellor('ALL')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#273070] hover:bg-[#1b2254] px-3 py-1.5 rounded-xl cursor-pointer transition"
          >
            <Filter className="w-3.5 h-3.5" />
            Clear counsellor filter
          </button>
        )}
      </div>

      {counsellors.length === 0 ? (
        <div className="py-8 text-center text-sm text-[#8f93b4]">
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
                    ? 'border-[#273070] bg-[#eef0f8] ring-2 ring-[#273070]/20'
                    : 'border-[#cfd1df] hover:border-[#273070]/50 bg-[#eef0f8]/45'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#273070] text-white text-[11px] font-bold shrink-0">
                        {idx + 1}
                      </span>
                      <span className="font-bold text-sm text-[#273070] truncate">
                        {c.counsellorName}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#4a5494] mt-0.5 ml-7">
                      {c.entries} {c.entries === 1 ? 'log entry' : 'log entries'} ·{' '}
                      {formatNumber(c.totalDials)} dials ({c.connectRate}% conn.)
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[#eaf8ed] text-[#228736] border border-[#32b34a]/35 text-[11px] font-semibold tabular-nums shrink-0">
                    {c.admissionsDone} adm.
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs mb-3 tabular-nums">
                  <div className="bg-white rounded-lg border border-[#cfd1df]/70 px-2.5 py-1.5">
                    <div className="text-[10px] text-[#4a5494]">Interested</div>
                    <div className="font-bold text-[#273070]">{formatNumber(c.interestedLeads)}</div>
                  </div>
                  <div className="bg-white rounded-lg border border-[#cfd1df]/70 px-2.5 py-1.5">
                    <div className="text-[10px] text-[#4a5494]">Fees Recd.</div>
                    <div className="font-bold text-[#228736]">{formatCurrency(c.feesReceived)}</div>
                  </div>
                  <div className="bg-white rounded-lg border border-[#cfd1df]/70 px-2.5 py-1.5">
                    <div className="text-[10px] text-[#4a5494]">Revenue</div>
                    <div className="font-bold text-[#273070]">{formatCurrency(c.revenueGenerated)}</div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] text-[#4a5494] mb-1 tabular-nums">
                    <span>Fee collection progress</span>
                    <span className="font-semibold text-[#273070]">{c.collectionRate}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-[#cfd1df]/70 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#32b34a] rounded-full"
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
