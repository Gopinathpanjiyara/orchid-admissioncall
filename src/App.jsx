import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  RefreshCw,
  Download,
  Search,
  Calendar,
  Users,
  RotateCcw,
  AlertTriangle,
} from 'lucide-react';
import KpiStrip from './components/KpiStrip.jsx';
import AnalyticsCharts from './components/AnalyticsCharts.jsx';
import CounsellorLeaderboard from './components/CounsellorLeaderboard.jsx';
import CallLogTable from './components/CallLogTable.jsx';
import {
  computeSummary,
  exportRecordsToCsv,
  filterRecords,
  formatTimestamp,
  groupByCounsellor,
  groupByDate,
} from './lib/analytics.js';

export default function App() {
  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [counsellor, setCounsellor] = useState('ALL');
  const [search, setSearch] = useState('');
  const [autoRefreshSec, setAutoRefreshSec] = useState(0);

  const loadCalls = useCallback(async ({ forceRefresh = false } = {}) => {
    setLoading(true);
    setError('');
    try {
      const url = forceRefresh ? '/api/calls?refresh=1' : '/api/calls';
      const res = await fetch(url);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || `Failed to load admission call data (HTTP ${res.status}).`);
        return;
      }
      setPayload(data);
    } catch {
      setError('Network error while contacting dashboard API.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCalls();
  }, [loadCalls]);

  useEffect(() => {
    if (!autoRefreshSec) return undefined;
    const timer = setInterval(() => {
      loadCalls({ forceRefresh: true });
    }, autoRefreshSec * 1000);
    return () => clearInterval(timer);
  }, [autoRefreshSec, loadCalls]);

  const allRecords = payload?.records || [];

  const counsellorOptions = useMemo(() => {
    const names = new Set(allRecords.map((r) => r.counsellorName).filter(Boolean));
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [allRecords]);

  const filteredRecords = useMemo(
    () => filterRecords(allRecords, { dateFrom, dateTo, counsellor, search }),
    [allRecords, dateFrom, dateTo, counsellor, search],
  );

  const summary = useMemo(() => computeSummary(filteredRecords), [filteredRecords]);
  const dailySeries = useMemo(() => groupByDate(filteredRecords), [filteredRecords]);
  const counsellorStats = useMemo(
    () => groupByCounsellor(filteredRecords),
    [filteredRecords],
  );

  const hasActiveFilters = Boolean(dateFrom || dateTo || counsellor !== 'ALL' || search.trim());

  function resetFilters() {
    setDateFrom('');
    setDateTo('');
    setCounsellor('ALL');
    setSearch('');
  }

  return (
    <div className="min-h-screen bg-[#eef0f8] text-[#1b2254]">
      {/* Unified Brand Header */}
      <header className="sticky top-0 z-20 bg-white border-t-4 border-t-[#273070] border-b-[3px] border-b-[#32b34a] shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <img
              src="/orchid-logo.png"
              alt="Orchid University"
              className="h-11 sm:h-12 w-auto object-contain shrink-0"
            />
            <div className="hidden sm:block h-8 w-px bg-[#cfd1df]" aria-hidden="true" />
            <div>
              <h1 className="text-base sm:text-lg font-bold text-[#273070] tracking-tight">
                Admission Call Tracker
              </h1>
              <p className="text-[11px] text-[#4a5494] font-medium">
                Admissions Calling &amp; Conversion Analytics
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#4a5494] bg-[#eef0f8]/80 border border-[#cfd1df] rounded-xl px-3 py-1.5">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#32b34a]" />
                <span>Sheet:</span>
                <strong className="font-semibold text-[#273070]">
                  {payload?.sheet || 'Daily Tracker'}
                </strong>
              </span>
              {payload?.meta?.fetchedAt && (
                <span className="tabular-nums">
                  Last synced:{' '}
                  <strong className="font-semibold text-[#273070]">
                    {formatTimestamp(payload.meta.fetchedAt)}
                  </strong>
                </span>
              )}
            </div>

            <label className="inline-flex items-center gap-1.5 text-xs text-[#4a5494] bg-[#eef0f8]/80 border border-[#cfd1df] rounded-xl px-2.5 py-1.5">
              <span>Auto:</span>
              <select
                value={autoRefreshSec}
                onChange={(e) => setAutoRefreshSec(Number(e.target.value))}
                aria-label="Auto refresh interval"
                className="bg-transparent font-semibold text-[#273070] focus:outline-none cursor-pointer"
              >
                <option value={0}>Off</option>
                <option value={30}>30s</option>
                <option value={60}>1m</option>
                <option value={300}>5m</option>
              </select>
            </label>

            <button
              type="button"
              onClick={() => loadCalls({ forceRefresh: true })}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#32b34a] hover:bg-[#228736] disabled:opacity-60 text-white text-xs font-semibold shadow-xs transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? 'Syncing...' : 'Refresh'}</span>
            </button>

            <button
              type="button"
              onClick={() => exportRecordsToCsv(filteredRecords)}
              disabled={filteredRecords.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#273070] hover:bg-[#1b2254] disabled:opacity-40 text-white text-xs font-semibold shadow-xs transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Export CSV</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        {error && (
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#273070] text-white border-l-4 border-l-[#32b34a] px-4 py-3 text-xs shadow-xs">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-[#32b34a]" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => loadCalls({ forceRefresh: true })}
              className="px-2.5 py-1 rounded-lg bg-[#32b34a] text-white font-semibold hover:bg-[#228736] cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {(payload?.meta?.dataQualityWarnings > 0 || payload?.meta?.skippedSummaryRows > 0) && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl bg-white border border-[#273070]/30 border-l-4 border-l-[#273070] px-4 py-2.5 text-xs text-[#273070]">
            <div className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="w-4 h-4 shrink-0 text-[#32b34a]" />
              <span>Sheet Data Quality Notice:</span>
            </div>
            {payload.meta.dataQualityWarnings > 0 && (
              <span>
                {payload.meta.dataQualityWarnings}{' '}
                {payload.meta.dataQualityWarnings === 1 ? 'row has' : 'rows have'} value
                discrepancies (hover the indicator in the Date column for details).
              </span>
            )}
            {payload.meta.skippedSummaryRows > 0 && (
              <span>
                Excluded {payload.meta.skippedSummaryRows} sheet Total/Summary{' '}
                {payload.meta.skippedSummaryRows === 1 ? 'row' : 'rows'} to prevent double-counting.
              </span>
            )}
          </div>
        )}

        {/* Filter Bar */}
        <section
          aria-label="Filters"
          className="bg-white border border-[#cfd1df] rounded-2xl p-3.5 shadow-2xs flex flex-wrap items-center gap-3"
        >
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-[#4a5494] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search counsellor or remarks..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#eef0f8]/60 border border-[#cfd1df] rounded-xl text-[#1b2254] placeholder:text-[#8f93b4] focus:outline-none focus:ring-2 focus:ring-[#273070]/25 focus:border-[#273070]"
            />
          </div>

          <div className="flex items-center gap-2 text-xs">
            <Users className="w-3.5 h-3.5 text-[#273070] shrink-0" />
            <select
              value={counsellor}
              onChange={(e) => setCounsellor(e.target.value)}
              aria-label="Filter by counsellor"
              className="bg-[#eef0f8]/60 border border-[#cfd1df] rounded-xl px-2.5 py-1.5 text-xs font-medium text-[#273070] focus:outline-none focus:ring-2 focus:ring-[#273070]/25 focus:border-[#273070] cursor-pointer"
            >
              <option value="ALL">All Counsellors ({counsellorOptions.length})</option>
              {counsellorOptions.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Calendar className="w-3.5 h-3.5 text-[#273070] shrink-0" />
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="From date"
              className="bg-[#eef0f8]/60 border border-[#cfd1df] rounded-xl px-2.5 py-1.5 text-xs text-[#273070] focus:outline-none focus:ring-2 focus:ring-[#273070]/25 focus:border-[#273070]"
            />
            <span className="text-[#8f93b4] font-medium">to</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="To date"
              className="bg-[#eef0f8]/60 border border-[#cfd1df] rounded-xl px-2.5 py-1.5 text-xs text-[#273070] focus:outline-none focus:ring-2 focus:ring-[#273070]/25 focus:border-[#273070]"
            />
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold text-white bg-[#273070] hover:bg-[#1b2254] transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          )}
        </section>

        {/* KPI Cards */}
        <KpiStrip summary={summary} />

        {/* Trend & Funnel Charts */}
        <AnalyticsCharts dailySeries={dailySeries} summary={summary} />

        {/* Counsellor Leaderboard */}
        <CounsellorLeaderboard
          counsellors={counsellorStats}
          selectedCounsellor={counsellor}
          onSelectCounsellor={setCounsellor}
        />

        {/* Detailed Call Log Table */}
        <CallLogTable records={filteredRecords} summary={summary} />
      </main>
    </div>
  );
}
