import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  RefreshCw,
  Download,
  ShieldCheck,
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

  // Load tracker data immediately on mount (direct entry)
  useEffect(() => {
    loadCalls();
  }, [loadCalls]);

  // Optional auto-refresh timer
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
    <div className="min-h-screen bg-[#f5f7fb] text-slate-900">
      {/* Top Navigation Header */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-t-4 border-t-[#273070] border-b border-[#cfd1df]/70 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <img
              src="/orchid-logo.png"
              alt="Orchid University"
              className="h-11 sm:h-12 w-auto object-contain shrink-0"
            />
            <div className="hidden sm:block h-8 w-px bg-[#cfd1df]" aria-hidden="true" />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-semibold text-[#273070] tracking-tight">
                  Admission Call Tracker
                </h1>
                <span
                  title="Source URI is secured server-side and never exposed to the browser"
                  className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#eaf8ed] text-[#238636] border border-[#32b34a]/30"
                >
                  <ShieldCheck className="w-3 h-3 text-[#32b34a]" />
                  Secured Proxy
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500">
                <span>
                  Sheet:{' '}
                  <strong className="font-medium text-[#273070]">
                    {payload?.sheet || 'Daily Tracker'}
                  </strong>
                </span>
                {payload?.meta?.fetchedAt && (
                  <span>Last synced: {formatTimestamp(payload.meta.fetchedAt)}</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 bg-[#eef0f8]/70 border border-[#cfd1df] rounded-xl px-2.5 py-1.5">
              <span>Auto:</span>
              <select
                value={autoRefreshSec}
                onChange={(e) => setAutoRefreshSec(Number(e.target.value))}
                aria-label="Auto refresh interval"
                className="bg-transparent font-medium text-[#273070] focus:outline-none cursor-pointer"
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
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#273070] hover:bg-[#1d2458] disabled:opacity-60 text-white text-xs font-medium shadow-2xs transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? 'Syncing...' : 'Refresh'}</span>
            </button>

            <button
              type="button"
              onClick={() => exportRecordsToCsv(filteredRecords)}
              disabled={filteredRecords.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-[#eaf8ed] disabled:opacity-50 border border-[#cfd1df] hover:border-[#32b34a]/50 text-[#273070] hover:text-[#238636] text-xs font-medium transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Export CSV</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        {error && (
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-700">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => loadCalls({ forceRefresh: true })}
              className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-medium hover:bg-rose-700 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {(payload?.meta?.dataQualityWarnings > 0 || payload?.meta?.skippedSummaryRows > 0) && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl bg-amber-50 border border-amber-200/80 px-4 py-2.5 text-xs text-amber-800">
            <div className="flex items-center gap-2 font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
              <span>Sheet Data Quality Notice:</span>
            </div>
            {payload.meta.dataQualityWarnings > 0 && (
              <span>
                {payload.meta.dataQualityWarnings}{' '}
                {payload.meta.dataQualityWarnings === 1 ? 'row has' : 'rows have'} value
                discrepancies (hover the amber icon in the Date column for details).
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
          className="bg-white border border-[#cfd1df]/80 rounded-2xl p-3.5 shadow-2xs flex flex-wrap items-center gap-3"
        >
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-[#273070]/50 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search counsellor or remarks..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#f5f7fb] border border-[#cfd1df] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#273070]/20 focus:border-[#273070]"
            />
          </div>

          <div className="flex items-center gap-2 text-xs">
            <Users className="w-3.5 h-3.5 text-[#273070]/60 shrink-0" />
            <select
              value={counsellor}
              onChange={(e) => setCounsellor(e.target.value)}
              aria-label="Filter by counsellor"
              className="bg-[#f5f7fb] border border-[#cfd1df] rounded-xl px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#273070]/20 focus:border-[#273070] cursor-pointer"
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
            <Calendar className="w-3.5 h-3.5 text-[#273070]/60 shrink-0" />
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="From date"
              className="bg-[#f5f7fb] border border-[#cfd1df] rounded-xl px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#273070]/20 focus:border-[#273070]"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="To date"
              className="bg-[#f5f7fb] border border-[#cfd1df] rounded-xl px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#273070]/20 focus:border-[#273070]"
            />
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium text-[#273070] hover:bg-[#eef0f8] bg-[#eef0f8]/60 transition cursor-pointer"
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
