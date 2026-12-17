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
      barColor: 'bg-indigo-600',
      pct: summary.totalDials > 0 ? 100 : 0,
    },
    {
      label: 'Connected Calls',
      value: summary.connectedCalls,
      rateLabel: `${calcRate(summary.connectedCalls, summary.totalDials)}% connect`,
      barColor: 'bg-sky-500',
      pct: calcRate(summary.connectedCalls, summary.totalDials),
    },
    {
      label: 'Interested Leads',
      value: summary.interestedLeads,
      rateLabel: `${calcRate(summary.interestedLeads, summary.connectedCalls)}% of connected`,
      barColor: 'bg-amber-500',
      pct: calcRate(summary.interestedLeads, summary.totalDials),
    },
    {
      label: 'Admissions Done',
      value: summary.admissionsDone,
      rateLabel: `${calcRate(summary.admissionsDone, summary.interestedLeads)}% of interested`,
      barColor: 'bg-emerald-500',
      pct: calcRate(summary.admissionsDone, summary.totalDials),
    },
  ];

  const hoveredDay = hoveredIdx !== null ? dailySeries[hoveredIdx] : null;

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Daily Performance Chart */}
      <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Daily Call & Conversion Trend</h2>
            <p className="text-xs text-slate-500">
              Dials, connected calls, and interested leads per day
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-indigo-500" />
              Total Dials
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-sky-400" />
              Connected
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" />
              Interested
            </span>
          </div>
        </div>

        {dailySeries.length === 0 ? (
          <div className="flex-1 min-h-[220px] flex items-center justify-center text-sm text-slate-400">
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
                    stroke="#e2e8f0"
                    strokeDasharray={tick.ratio === 0 ? undefined : '3 3'}
                  />
                  <text
                    x={padLeft - 8}
                    y={tick.y + 4}
                    textAnchor="end"
                    className="fill-slate-400 text-[10px] tabular-nums"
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
                  { val: day.totalDials, color: '#6366f1' },
                  { val: day.connectedCalls, color: '#38bdf8' },
                  { val: day.interestedLeads, color: '#10b981' },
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
                      fill={isHovered ? '#f1f5f9' : 'transparent'}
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
                            className="fill-slate-600 text-[9px] font-medium tabular-nums"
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
                      className="fill-slate-600 text-[10px] font-medium"
                    >
                      {day.label}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Hover summary strip */}
            <div className="mt-2 min-h-[34px] rounded-xl bg-slate-50 border border-slate-200/70 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              {hoveredDay ? (
                <>
                  <span className="font-medium text-slate-800">
                    {hoveredDay.label} ({hoveredDay.counsellorCount}{' '}
                    {hoveredDay.counsellorCount === 1 ? 'counsellor' : 'counsellors'})
                  </span>
                  <div className="flex flex-wrap items-center gap-3 tabular-nums">
                    <span>Connect: {hoveredDay.connectRate}%</span>
                    <span>Admissions: {hoveredDay.admissionsDone}</span>
                    <span>Pending: {hoveredDay.pendingAdmissions}</span>
                    <span className="font-medium text-emerald-700">
                      Rev: {formatCurrency(hoveredDay.revenueGenerated)}
                    </span>
                  </div>
                </>
              ) : (
                <span className="text-slate-400">
                  Hover a day column to inspect admissions and revenue breakdown.
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Conversion Funnel */}
      <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Admission Call Funnel</h2>
              <p className="text-xs text-slate-500">Stage progression & yield from dials</p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70 text-[11px] font-medium tabular-nums">
              {summary.overallDialToAdmissionRate}% net yield
            </span>
          </div>

          <div className="space-y-3.5">
            {funnelStages.map((stage) => (
              <div key={stage.label}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-slate-700">{stage.label}</span>
                  <div className="flex items-center gap-2 tabular-nums">
                    <span className="text-slate-400 text-[11px]">{stage.rateLabel}</span>
                    <span className="font-semibold text-slate-900">
                      {formatNumber(stage.value)}
                    </span>
                  </div>
                </div>
                <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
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

        <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-slate-50 p-2.5">
            <div className="text-[11px] text-slate-500">Not Responded</div>
            <div className="text-sm font-semibold text-slate-800 tabular-nums mt-0.5">
              {formatNumber(summary.notResponded)}
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-2.5">
            <div className="text-[11px] text-slate-500">Pending Adm.</div>
            <div className="text-sm font-semibold text-amber-700 tabular-nums mt-0.5">
              {formatNumber(summary.pendingAdmissions)}
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-2.5">
            <div className="text-[11px] text-slate-500">Fee Collection</div>
            <div className="text-sm font-semibold text-emerald-700 tabular-nums mt-0.5">
              {summary.collectionRate}%
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
