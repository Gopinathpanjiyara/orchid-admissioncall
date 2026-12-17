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
      accent: 'navy',
      subtext: `${formatNumber(summary.connectedCalls)} connected · ${formatNumber(summary.notResponded)} unanswered`,
      icon: PhoneCall,
    },
    {
      label: 'Interested Leads',
      value: formatNumber(summary.interestedLeads),
      badge: `${summary.interestRate}% of connected`,
      accent: 'green',
      subtext: `From ${formatNumber(summary.connectedCalls)} connected calls`,
      icon: UserCheck,
    },
    {
      label: 'Follow-ups & Callbacks',
      value: formatNumber(summary.followUpsCompleted + summary.callbacks),
      badge: `${formatNumber(summary.callbacks)} callbacks`,
      accent: 'navy',
      subtext: `${formatNumber(summary.followUpsCompleted)} follow-ups completed`,
      icon: CalendarClock,
    },
    {
      label: 'Admissions Done',
      value: formatNumber(summary.admissionsDone),
      badge: `${summary.conversionRate}% lead conv.`,
      accent: 'green',
      subtext: `${formatNumber(summary.pendingAdmissions)} pending admissions`,
      icon: GraduationCap,
    },
    {
      label: 'Fees Received',
      value: formatCurrency(summary.feesReceived),
      badge: `${summary.collectionRate}% collected`,
      accent: 'green',
      subtext: `${formatCurrency(summary.pendingFees)} pending collection`,
      icon: IndianRupee,
    },
    {
      label: 'Revenue Generated',
      value: formatCurrency(summary.revenueGenerated),
      badge: `${summary.overallDialToAdmissionRate}% dial→enroll`,
      accent: 'navy',
      subtext: `Across ${formatNumber(summary.admissionsDone)} confirmed admissions`,
      icon: TrendingUp,
    },
  ];

  return (
    <section
      aria-label="Key performance indicators"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        const isGreen = card.accent === 'green';
        return (
          <div
            key={card.label}
            className={`bg-white border border-[#cfd1df] border-t-[3px] ${
              isGreen ? 'border-t-[#32b34a]' : 'border-t-[#273070]'
            } rounded-2xl p-4 shadow-2xs hover:shadow-sm transition`}
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-semibold text-[#4a5494]">{card.label}</span>
              <span
                className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                  isGreen
                    ? 'bg-[#eaf8ed] text-[#32b34a]'
                    : 'bg-[#eef0f8] text-[#273070]'
                }`}
              >
                <Icon className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl font-bold text-[#273070] tabular-nums tracking-tight mb-2">
              {card.value}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border tabular-nums ${
                  isGreen
                    ? 'bg-[#eaf8ed] text-[#228736] border-[#32b34a]/35'
                    : 'bg-[#eef0f8] text-[#273070] border-[#cfd1df]'
                }`}
              >
                {card.badge}
              </span>
            </div>
            <p className="text-[11px] text-[#4a5494] mt-2 truncate" title={card.subtext}>
              {card.subtext}
            </p>
          </div>
        );
      })}
    </section>
  );
}
