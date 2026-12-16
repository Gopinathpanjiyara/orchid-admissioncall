import {
  PhoneCall,
  UserCheck,
  CalendarClock,
  GraduationCap,
  IndianRupee,
  TrendingUp,
} from 'lucide-react';
import { formatCurrency, formatNumber } from '../lib/analytics.js';

export default function KpiStrip({ summary }) {
  const cards = [
    {
      label: 'Total Dials',
      value: formatNumber(summary.totalDials),
      badge: `${summary.connectRate}% connected`,
      badgeTone: 'indigo',
      subtext: `${formatNumber(summary.connectedCalls)} connected · ${formatNumber(summary.notResponded)} unanswered`,
      icon: PhoneCall,
      iconBg: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Interested Leads',
      value: formatNumber(summary.interestedLeads),
      badge: `${summary.interestRate}% of connected`,
      badgeTone: 'sky',
      subtext: `From ${formatNumber(summary.connectedCalls)} connected calls`,
      icon: UserCheck,
      iconBg: 'bg-sky-50 text-sky-600',
    },
    {
      label: 'Follow-ups & Callbacks',
      value: formatNumber(summary.followUpsCompleted + summary.callbacks),
      badge: `${formatNumber(summary.callbacks)} callbacks`,
      badgeTone: 'amber',
      subtext: `${formatNumber(summary.followUpsCompleted)} follow-ups completed`,
      icon: CalendarClock,
      iconBg: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Admissions Done',
      value: formatNumber(summary.admissionsDone),
      badge: `${summary.conversionRate}% lead conv.`,
      badgeTone: 'emerald',
      subtext: `${formatNumber(summary.pendingAdmissions)} pending admissions`,
      icon: GraduationCap,
      iconBg: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Fees Received',
      value: formatCurrency(summary.feesReceived),
      badge: `${summary.collectionRate}% collected`,
      badgeTone: 'emerald',
      subtext: `${formatCurrency(summary.pendingFees)} pending collection`,
      icon: IndianRupee,
      iconBg: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Revenue Generated',
      value: formatCurrency(summary.revenueGenerated),
      badge: `${summary.overallDialToAdmissionRate}% dial→enroll`,
      badgeTone: 'violet',
      subtext: `Across ${formatNumber(summary.admissionsDone)} confirmed admissions`,
      icon: TrendingUp,
      iconBg: 'bg-violet-50 text-violet-600',
    },
  ];

  const badgeStyles = {
    indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200/70',
    sky: 'bg-sky-50 text-sky-700 border-sky-200/70',
    amber: 'bg-amber-50 text-amber-700 border-amber-200/70',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
    violet: 'bg-violet-50 text-violet-700 border-violet-200/70',
  };

  return (
    <section aria-label="Key performance indicators" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs hover:border-slate-300 transition"
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-medium text-slate-500">{card.label}</span>
              <span className={`w-8 h-8 rounded-lg flex items-center justify-center ${card.iconBg}`}>
                <Icon className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl font-semibold text-slate-900 tabular-nums tracking-tight mb-2">
              {card.value}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border tabular-nums ${badgeStyles[card.badgeTone]}`}
              >
                {card.badge}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-2 truncate" title={card.subtext}>
              {card.subtext}
            </p>
          </div>
        );
      })}
    </section>
  );
}
