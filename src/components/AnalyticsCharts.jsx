import { useState } from 'react';
import { formatCurrency, formatNumber, calcRate } from '../lib/analytics.js';

export default function AnalyticsCharts({ dailySeries, summary }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const maxMetric = Math.max(
    10,
    ...dailySeries.map((d) =>
      Math.max(d.totalDials, d.connectedCalls, d.interestedLeads),
    ),
  );
  const chartHeight = 220;
  const chartWidth = Math.max(460, dailySeries.length * 105);
  const padLeft = 44;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 38;
  const plotHeight = chartHeight - padTop - padBottom;
  const plotWidth = chartWidth - padLeft - padRight;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
    ratio,
    value: Math.round(maxMetric * ratio),
    y: padTop + plotHeight - plotHeight * ratio,
  }));

  const funnelStages = [
    {
      label: 'Total Dials',
      value: summary.totalDials,
      rateLabel: summary.totalDials > 0 ? '100% baseline' : '0% baseline',
      barColor: 'bg-[#273070]',
      pct: summary.totalDials > 0 ? 100 : 0,
    },
    {
      label: 'Connected Calls',
      value: summary.connectedCalls,
      rateLabel: `${calcRate(summary.connectedCalls, summary.totalDials)}% connect`,
      barColor: 'bg-[#4a5494]',
      pct: calcRate(summary.connectedCalls, summary.totalDials),
    },
    {
      label: 'Interested Leads',
      value: summary.interestedLeads,
      rateLabel: `${calcRate(summary.interestedLeads, summary.connectedCalls)}% of connected`,
      barColor: 'bg-[#7f84aa]',
      pct: calcRate(summary.interestedLeads, summary.totalDials),
    },
    {
      label: 'Admissions Done',
      value: summary.admissionsDone,
      rateLabel: `${calcRate(summary.admissionsDone, summary.interestedLeads)}% of interested`,
      barColor: 'bg-[#32b34a]',
      pct: calcRate(summary.admissionsDone, summary.totalDials),
    },
  ];

  const hoveredDay = hoveredIdx !== null ? dailySeries[hoveredIdx] : null;

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Daily Performance Chart */}
      <div className="lg:col-span-7 bg-white border border-[#cfd1df] rounded-2xl p-5 shadow-2xs flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-bold text-[#273070]">Daily Call &amp; Conversion Trend</h2>
            <p className="text-xs text-[#4a5494]">
              Dials, connected calls, and interested leads per day
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-medium text-[#273070]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#273070]" />
              Total Dials
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#7f84aa]" />
              Connected
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#32b34a]" />
              Interested
            </span>
          </div>
        </div>

        {dailySeries.length === 0 ? (
          <div className="flex-1 min-h-[220px] flex items-center justify-center text-sm text-[#8f93b4]">
            No call data matches the active filters.
          </div>
        ) : (
          <div className="relative flex-1 overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="w-full h-[230px] min-w-[420px]"
              role="img"
              aria-label="Daily call metrics bar chart"
            >
              {/* Horizontal gridlines */}
              {yTicks.map((tick) => (
                <g key={tick.ratio}>
                  <line
                    x1={padLeft}
                    y1={tick.y}
                    x2={chartWidth - padRight}
                    y2={tick.y}
                    stroke="#cfd1df"
                    strokeDasharray={tick.ratio === 0 ? undefined : '3 3'}
                  />
                  <text
                    x={padLeft - 8}
                    y={tick.y + 4}
                    textAnchor="end"
                    className="fill-[#4a5494] text-[10px] tabular-nums"
                  >
                    {tick.value}
                  </text>
                </g>
              ))}

              {/* Grouped bars per date */}
              {dailySeries.map((day, idx) => {
                const slotWidth = plotWidth / dailySeries.length;
                const centerX = padLeft + slotWidth * idx + slotWidth / 2;
                const barWidth = Math.min(22, Math.max(10, slotWidth * 0.2));
                const gap = 4;

                const bars = [
                  { val: day.totalDials, color: '#273070' },
                  { val: day.connectedCalls, color: '#7f84aa' },
                  { val: day.interestedLeads, color: '#32b34a' },
                ];
                const groupWidth = bars.length * barWidth + (bars.length - 1) * gap;
                const startX = centerX - groupWidth / 2;
                const isHovered = hoveredIdx === idx;

                return (
                  <g
                    key={day.dateKey}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={padLeft + slotWidth * idx + 4}
                      y={padTop}
                      width={Math.max(0, slotWidth - 8)}
                      height={plotHeight}
                      rx={8}
                      fill={isHovered ? '#eef0f8' : 'transparent'}
                    />

                    {bars.map((b, bIdx) => {
                      const h = b.val > 0 ? Math.max(3, (b.val / maxMetric) * plotHeight) : 0;
                      const x = startX + bIdx * (barWidth + gap);
                      const y = padTop + plotHeight - h;
                      return (
                        <g key={bIdx}>
                          {h > 0 && (
                            <rect
                              x={x}
                              y={y}
                              width={barWidth}
                              height={h}
                              rx={4}
                              fill={b.color}
                              opacity={hoveredIdx === null || isHovered ? 1 : 0.6}
                            />
                          )}
                          <text
                            x={x + barWidth / 2}
                            y={y - 5}
                            textAnchor="middle"
                            className="fill-[#273070] text-[9px] font-semibold tabular-nums"
                          >
                            {b.val}
                          </text>
                        </g>
                      );
                    })}

                    <text
                      x={centerX}
                      y={chartHeight - 14}
                      textAnchor="middle"
                      className="fill-[#273070] text-[10px] font-semibold"
                    >
                      {day.label}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Hover summary strip */}
            <div className="mt-2 min-h-[34px] rounded-xl bg-[#eef0f8]/70 border border-[#cfd1df] px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#273070]">
              {hoveredDay ? (
                <>
                  <span className="font-semibold">
                    {hoveredDay.label} ({hoveredDay.counsellorCount}{' '}
                    {hoveredDay.counsellorCount === 1 ? 'counsellor' : 'counsellors'})
                  </span>
                  <div className="flex flex-wrap items-center gap-3 tabular-nums">
                    <span>Connect: {hoveredDay.connectRate}%</span>
                    <span>Admissions: {hoveredDay.admissionsDone}</span>
                    <span>Pending: {hoveredDay.pendingAdmissions}</span>
                    <span className="font-semibold text-[#228736]">
                      Rev: {formatCurrency(hoveredDay.revenueGenerated)}
                    </span>
                  </div>
                </>
              ) : (
                <span className="text-[#4a5494]">
                  Hover a day column to inspect admissions and revenue breakdown.
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Conversion Funnel */}
      <div className="lg:col-span-5 bg-white border border-[#cfd1df] rounded-2xl p-5 shadow-2xs flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-bold text-[#273070]">Admission Call Funnel</h2>
              <p className="text-xs text-[#4a5494]">Stage progression &amp; yield from dials</p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[#eaf8ed] text-[#228736] border border-[#32b34a]/35 text-[11px] font-semibold tabular-nums">
              {summary.overallDialToAdmissionRate}% net yield
            </span>
          </div>

          <div className="space-y-3.5">
            {funnelStages.map((stage) => (
              <div key={stage.label}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-semibold text-[#273070]">{stage.label}</span>
                  <div className="flex items-center gap-2 tabular-nums">
                    <span className="text-[#4a5494] text-[11px]">{stage.rateLabel}</span>
                    <span className="font-bold text-[#273070]">
                      {formatNumber(stage.value)}
                    </span>
                  </div>
                </div>
                <div className="h-2.5 w-full bg-[#eef0f8] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${stage.barColor} transition-all duration-300`}
                    style={{
                      width: `${stage.value > 0 ? Math.min(100, Math.max(4, stage.pct)) : 0}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-[#cfd1df]/70 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-[#eef0f8]/80 p-2.5 border border-[#cfd1df]/50">
            <div className="text-[11px] text-[#4a5494]">Not Responded</div>
            <div className="text-sm font-bold text-[#273070] tabular-nums mt-0.5">
              {formatNumber(summary.notResponded)}
            </div>
          </div>
          <div className="rounded-xl bg-[#eef0f8]/80 p-2.5 border border-[#cfd1df]/50">
            <div className="text-[11px] text-[#4a5494]">Pending Adm.</div>
            <div className="text-sm font-bold text-[#273070] tabular-nums mt-0.5">
              {formatNumber(summary.pendingAdmissions)}
            </div>
          </div>
          <div className="rounded-xl bg-[#eaf8ed] p-2.5 border border-[#32b34a]/30">
            <div className="text-[11px] text-[#228736]">Fee Collection</div>
            <div className="text-sm font-bold text-[#228736] tabular-nums mt-0.5">
              {summary.collectionRate}%
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
