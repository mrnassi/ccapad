import { Bookmark, CheckCircle2, Clock } from 'lucide-react';
import type { Opportunity } from '../types';
import { formatDeadlineDisplay } from '../lib/smartHelpers';

interface OpportunityCardProps {
  opportunity: Opportunity;
  isSaved: boolean;
  onToggleSave: (opp: Opportunity) => void;
  onOpen: (opp: Opportunity) => void;
  reasons?: string[];
}

export function OpportunityCard({
  opportunity,
  isSaved,
  onToggleSave,
  onOpen,
  reasons,
}: OpportunityCardProps) {
  const dl = formatDeadlineDisplay(opportunity.deadline, opportunity.status);
  const audienceLabel = opportunity.targetAudience?.slice(0, 2).join(', ') || 'General applicants';
  const statusClass =
    opportunity.status === 'Expired' || opportunity.status === 'Suspended' || dl.isExpired
      ? 'text-[#991B1B]'
      : opportunity.status === 'Closing soon' || dl.isUrgent
        ? 'text-[#A16207]'
        : 'text-[#134E2E]';

  const deadlineText = dl.text;
  const isUrgent = dl.isUrgent;

  return (
    <article className="bg-white border border-[#E3E0D8] p-6 flex flex-col justify-between h-full card-lift hover:border-[#9EB0A3]">
      <div>
        {/* Clean zero-pill metadata line */}
        <div className="flex items-center justify-between gap-3 text-xs text-[#525C55] mb-3">
          <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 min-w-0">
            <span className="font-semibold text-[#134E2E]">{opportunity.category}</span>
            <span aria-hidden="true">·</span>
            <span className={`font-medium ${statusClass}`}>{opportunity.status}</span>
            {opportunity.isDemo && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#A16207]">Sample record</span>
              </>
            )}
          </div>
          <button
            type="button"
            aria-label={isSaved ? 'Remove bookmark' : 'Save opportunity'}
            onClick={() => onToggleSave(opportunity)}
            className={`p-1.5 transition-colors cursor-pointer shrink-0 ${
              isSaved ? 'text-[#134E2E]' : 'text-[#758079] hover:text-[#134E2E]'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        </div>

        <h3 className="font-display text-lg font-semibold text-[#171C19] leading-snug mb-1.5">
          <button
            type="button"
            onClick={() => onOpen(opportunity)}
            className="text-left hover:text-[#134E2E] transition-colors cursor-pointer"
          >
            {opportunity.title}
          </button>
        </h3>

        <p className="text-xs font-medium text-[#525C55] mb-3">{opportunity.organisation}</p>

        <p className="text-sm text-[#3F4842] leading-relaxed line-clamp-3 mb-4">
          {opportunity.shortDescription}
        </p>

        {reasons && reasons.length > 0 && (
          <p className="text-xs text-[#134E2E] bg-[#F2F5F2] px-3 py-2 mb-4">
            Suggested because: {reasons.join(' · ')}
          </p>
        )}
      </div>

      <div className="pt-4 border-t border-[#ECE9E1] space-y-3">
        <div className="grid grid-cols-1 gap-1.5 text-xs text-[#525C55]">
          <div className="flex items-center justify-between gap-2">
            <span>Nigeria</span>
            <span className="font-medium text-[#171C19] text-right">{opportunity.nigeriaEligibility}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span>Audience</span>
            <span className="text-[#171C19] text-right truncate max-w-[190px]">{audienceLabel}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> Deadline
            </span>
            <span
              className={`font-mono text-[11px] tabular-nums text-right ${
                dl.isExpired
                  ? 'text-[#991B1B] font-medium'
                  : isUrgent
                    ? 'text-[#92400E] font-semibold'
                    : 'text-[#171C19]'
              }`}
            >
              {deadlineText}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-2">
          <span className="inline-flex items-center gap-1.5 text-xs text-[#525C55] truncate">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#134E2E] shrink-0" />
            <span className="truncate">{opportunity.verificationStatus}</span>
          </span>
          <button
            type="button"
            onClick={() => onOpen(opportunity)}
            className="text-xs font-semibold text-[#134E2E] hover:text-[#0E3B22] underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            View Details
          </button>
        </div>
      </div>
    </article>
  );
}
