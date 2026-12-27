import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  CalendarPlus,
  CheckCircle2,
  ExternalLink,
  FileText,
  Flag,
  MessageCircle,
  Share2,
} from 'lucide-react';
import type { Opportunity, StudioPrefill } from '../types';
import {
  recordAnalyticsEvent,
  recordRecentlyViewed,
  submitOpportunityReport,
} from '../lib/firestoreService';
import {
  buildWhatsAppShareUrl,
  canExportDeadline,
  checkSafetyWarnings,
  computeFitSnapshot,
  downloadDeadlineICS,
  formatDeadlineDisplay,
} from '../lib/smartHelpers';
import { useAuth } from '../context/AuthContext';
import { OpportunityCard } from './OpportunityCard';

interface OpportunityDetailProps {
  opportunity: Opportunity;
  allOpportunities: Opportunity[];
  isSaved: boolean;
  onToggleSave: (opp: Opportunity) => void;
  onOpen: (opp: Opportunity) => void;
  onOpenInStudio: (prefill: StudioPrefill) => void;
  onBack: () => void;
}

export function OpportunityDetail({
  opportunity,
  allOpportunities,
  isSaved,
  onToggleSave,
  onOpen,
  onOpenInStudio,
  onBack,
}: OpportunityDetailProps) {
  const { user, profile } = useAuth();
  const [copied, setCopied] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('Deadline expired');
  const [reportDetails, setReportDetails] = useState('');
  const [reportEmail, setReportEmail] = useState('');
  const [reportStatus, setReportStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');

  useEffect(() => {
    recordAnalyticsEvent('view', opportunity.category, opportunity.id, opportunity.title);
    if (user?.uid) {
      recordRecentlyViewed(user.uid, opportunity);
    }
  }, [opportunity.id, opportunity.category, opportunity.title, user?.uid]);

  const related = allOpportunities
    .filter((o) => o.id !== opportunity.id && o.category === opportunity.category)
    .slice(0, 3);

  const deadlineDisplay = formatDeadlineDisplay(opportunity.deadline, opportunity.status);
  const safetyWarnings = checkSafetyWarnings(opportunity);
  const fitSnapshot = computeFitSnapshot(opportunity, profile);
  const exportableDeadline = canExportDeadline(opportunity.deadline);
  const whatsAppUrl = buildWhatsAppShareUrl({
    title: opportunity.title,
    organisation: opportunity.organisation,
    category: opportunity.category,
    deadline: opportunity.deadline,
    eligibility: opportunity.nigeriaEligibility,
    url: typeof window !== 'undefined' ? window.location.href : '',
  });
  const canDraftInStudio =
    opportunity.category === 'Grants' ||
    opportunity.category === 'Calls' ||
    opportunity.category === 'Fellowships' ||
    opportunity.category === 'Training';

  const handleOpenInStudio = () => {
    const reqDocs = opportunity.requiredDocuments?.length
      ? `Required documents: ${opportunity.requiredDocuments.join(', ')}.`
      : '';
    const eligText = opportunity.orgEligibility
      ? `Eligibility note: ${opportunity.orgEligibility.slice(0, 260)}`
      : '';
    onOpenInStudio({
      toolType: opportunity.category === 'Grants' || opportunity.category === 'Calls' ? 'concept_note' : 'proposal',
      title: `${opportunity.title.slice(0, 120)} — Draft`,
      focusArea: opportunity.subcategory || opportunity.category,
      location: profile?.state ? `${profile.state}, Nigeria` : 'Nigeria',
      currency:
        opportunity.currency === 'USD' || opportunity.currency === 'GBP' || opportunity.currency === 'EUR'
          ? opportunity.currency
          : 'NGN',
      details: [
        `Target Opportunity: ${opportunity.title} by ${opportunity.organisation}.`,
        opportunity.deadline ? `Deadline: ${opportunity.deadline}.` : '',
        opportunity.shortDescription,
        eligText,
        reqDocs,
        'Adapt this draft to highlight our organisation’s track record, target beneficiaries, and measurable outcomes.',
      ]
        .filter(Boolean)
        .join('\n'),
      sourceLabel: opportunity.title,
    });
  };

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: opportunity.title, url });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // User dismissed share sheet
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReportStatus('sending');
    try {
      await submitOpportunityReport({
        opportunityId: opportunity.id,
        opportunityTitle: opportunity.title,
        reason: reportReason,
        details: reportDetails,
        reporterEmail: reportEmail || user?.email || '',
      });
      setReportStatus('done');
    } catch {
      setReportStatus('error');
    }
  };

  const safeApplyUrl =
    opportunity.applicationUrl && /^https?:\/\//i.test(opportunity.applicationUrl)
      ? opportunity.applicationUrl
      : '';
  const safeSourceUrl =
    opportunity.sourceUrl && /^https?:\/\//i.test(opportunity.sourceUrl)
      ? opportunity.sourceUrl
      : '';

  return (
    <div className="max-w-6xl mx-auto px-5 md:px-8 py-10">
      {/* Breadcrumb */}
      <div className="flex items-center flex-wrap gap-2 text-xs text-[#525C55] mb-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 font-medium text-[#134E2E] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Opportunities
        </button>
        <span aria-hidden="true">/</span>
        <span>{opportunity.category}</span>
        {opportunity.subcategory && (
          <>
            <span aria-hidden="true">/</span>
            <span>{opportunity.subcategory}</span>
          </>
        )}
      </div>

      {opportunity.isDemo && (
        <div className="bg-[#FDF8EC] border border-[#E6D4A7] px-5 py-3.5 mb-8 text-sm text-[#6B4E10]">
          <strong>Demonstration Record:</strong> This entry is a clearly labelled sample template included
          for platform preview and testing. Do not submit an application to sample records; check official
          donor links or CCAPAD-verified announcements.
        </div>
      )}

      {safetyWarnings.length > 0 && (
        <div className="bg-[#FEF2F2] border border-[#FECACA] px-5 py-4 mb-8 text-xs text-[#991B1B] space-y-1.5">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Safety Caution</span>
          </div>
          {safetyWarnings.map((w, i) => (
            <p key={i} className="leading-relaxed">
              {w}
            </p>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Main Editorial Column */}
        <div className="lg:col-span-8 space-y-8">
          <div className="space-y-3 border-b border-[#E3E0D8] pb-7">
            <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-xs text-[#525C55]">
              <span className="font-semibold text-[#134E2E]">{opportunity.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#171C19]">{opportunity.status}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#134E2E]" />
                {opportunity.verificationStatus}
              </span>
            </div>

            <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#171C19] leading-tight headline-balance">
              {opportunity.title}
            </h1>

            <p className="text-base text-[#525C55]">
              Offered by <span className="font-semibold text-[#171C19]">{opportunity.organisation}</span>
              {opportunity.countryOfOrigin ? ` · ${opportunity.countryOfOrigin}` : ''}
            </p>
          </div>

          {/* 0-Token Fit Snapshot */}
          <section
            className={`border p-5 space-y-3 ${
              fitSnapshot.level === 'strong'
                ? 'bg-[#F2F5F2] border-[#C9D8CC]'
                : fitSnapshot.level === 'review'
                  ? 'bg-[#FEF2F2] border-[#FECACA]'
                  : 'bg-[#FAF9F6] border-[#E3E0D8]'
            }`}
          >
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#134E2E]">
                  Quick Fit Check
                </p>
                <h2 className="font-display text-lg font-semibold text-[#171C19]">
                  {fitSnapshot.headline}
                </h2>
              </div>
              {!profile && (
                <span className="text-[11px] text-[#525C55]">
                  Sign in &amp; complete your profile for personalised matching
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              {fitSnapshot.checks.map((chk) => (
                <div key={chk.label} className="bg-white border border-[#E3E0D8] px-3 py-2">
                  <div
                    className={`font-semibold mb-0.5 ${
                      chk.ok === true
                        ? 'text-[#134E2E]'
                        : chk.ok === false
                          ? 'text-[#991B1B]'
                          : 'text-[#854D0E]'
                    }`}
                  >
                    {chk.ok === true ? '✓ ' : chk.ok === false ? '✕ ' : '• '}
                    {chk.label}
                  </div>
                  <p className="text-[#525C55] leading-snug">{chk.detail}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-xl font-semibold text-[#171C19]">Overview</h2>
            <div className="text-[15px] text-[#2B332E] leading-relaxed whitespace-pre-line">
              {opportunity.fullDescription}
            </div>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-[#E3E0D8]">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#171C19] mb-2">
                Organisation Eligibility
              </h3>
              <p className="text-sm text-[#3F4842] leading-relaxed">
                {opportunity.orgEligibility || 'Not specified by the source'}
              </p>
            </div>
            <div>
              <h3 className="font-display text-lg font-semibold text-[#171C19] mb-2">
                Individual Eligibility
              </h3>
              <p className="text-sm text-[#3F4842] leading-relaxed">
                {opportunity.individualEligibility || 'Not specified by the source'}
              </p>
            </div>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-[#E3E0D8]">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#171C19] mb-3">Benefits</h3>
              {opportunity.benefits && opportunity.benefits.length > 0 ? (
                <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#3F4842]">
                  {opportunity.benefits.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[#525C55]">Not specified by the source</p>
              )}
            </div>

            <div>
              <h3 className="font-display text-lg font-semibold text-[#171C19] mb-3">
                Required Documents
              </h3>
              {opportunity.requiredDocuments && opportunity.requiredDocuments.length > 0 ? (
                <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#3F4842]">
                  {opportunity.requiredDocuments.map((docItem, i) => (
                    <li key={i}>{docItem}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[#525C55]">Not specified by the source</p>
              )}
            </div>
          </section>

          <section className="pt-6 border-t border-[#E3E0D8] space-y-3">
            <h2 className="font-display text-xl font-semibold text-[#171C19]">Application Instructions</h2>
            <p className="text-[15px] text-[#2B332E] leading-relaxed whitespace-pre-line">
              {opportunity.applicationInstructions ||
                'Review full official guidelines through the source website before submitting your application.'}
            </p>
          </section>

          <div className="pt-6 border-t border-[#E3E0D8] flex items-center justify-between flex-wrap gap-4">
            <span className="text-xs text-[#525C55]">
              Last checked: {opportunity.lastCheckedDate || 'Not specified by the source'} · Discovered:{' '}
              {opportunity.dateDiscovered || 'Not specified by the source'}
            </span>
            <button
              type="button"
              onClick={() => setShowReport((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#525C55] hover:text-[#991B1B] cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" /> Report expired or misleading info
            </button>
          </div>

          {showReport && (
            <form onSubmit={handleReportSubmit} className="bg-white border border-[#E3E0D8] p-5 space-y-4">
              <h3 className="font-display text-base font-semibold text-[#171C19]">Report this listing</h3>
              {reportStatus === 'done' ? (
                <p className="text-sm text-[#134E2E]">
                  Thank you. Our review team has received your report and will inspect the source.
                </p>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#525C55] mb-1">Reason</label>
                      <select
                        value={reportReason}
                        onChange={(e) => setReportReason(e.target.value)}
                        className="w-full border border-[#D4CFC4] px-3 py-2 text-sm bg-white"
                      >
                        <option>Deadline expired</option>
                        <option>Broken application link</option>
                        <option>Incorrect eligibility details</option>
                        <option>Suspicious or misleading opportunity</option>
                        <option>Duplicate listing</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#525C55] mb-1">
                        Your Email (optional)
                      </label>
                      <input
                        type="email"
                        value={reportEmail}
                        onChange={(e) => setReportEmail(e.target.value)}
                        placeholder="you@example.org"
                        className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#525C55] mb-1">Details</label>
                    <textarea
                      value={reportDetails}
                      onChange={(e) => setReportDetails(e.target.value)}
                      rows={3}
                      maxLength={900}
                      placeholder="Share what looks inaccurate or expired..."
                      className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
                    />
                  </div>
                  {reportStatus === 'error' && (
                    <p className="text-xs text-[#991B1B]">Could not send report. Please try again.</p>
                  )}
                  <button
                    type="submit"
                    disabled={reportStatus === 'sending'}
                    className="px-4 py-2 text-xs font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] disabled:opacity-60 cursor-pointer"
                  >
                    {reportStatus === 'sending' ? 'Sending...' : 'Submit Report'}
                  </button>
                </>
              )}
            </form>
          )}
        </div>

        {/* Right Sticky Summary Rail */}
        <aside className="lg:col-span-4">
          <div className="bg-white border border-[#E3E0D8] p-6 space-y-6 lg:sticky lg:top-24">
            <div className="space-y-3">
              {safeApplyUrl ? (
                <a
                  href={safeApplyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    recordAnalyticsEvent('click', opportunity.category, opportunity.id, opportunity.title)
                  }
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] transition-colors"
                >
                  Apply on Official Website <ExternalLink className="w-4 h-4" />
                </a>
              ) : (
                <p className="text-xs text-[#525C55] bg-[#F2F5F2] p-3">
                  Official application URL not specified by the source.
                </p>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onToggleSave(opportunity)}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold border transition-colors cursor-pointer ${
                    isSaved
                      ? 'border-[#134E2E] bg-[#F2F5F2] text-[#134E2E]'
                      : 'border-[#D4CFC4] text-[#171C19] hover:border-[#134E2E]'
                  }`}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
                  {isSaved ? 'Saved' : 'Save'}
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold border border-[#D4CFC4] text-[#171C19] hover:border-[#134E2E] transition-colors cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  {copied ? 'Link Copied' : 'Share'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href={whatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold border border-[#D4CFC4] text-[#134E2E] hover:bg-[#F2F5F2] transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WhatsApp
                </a>
                {exportableDeadline ? (
                  <button
                    type="button"
                    onClick={() =>
                      downloadDeadlineICS({
                        title: opportunity.title,
                        organisation: opportunity.organisation,
                        deadline: opportunity.deadline!,
                        url: safeApplyUrl || safeSourceUrl || window.location.href,
                        description: opportunity.shortDescription,
                      })
                    }
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold border border-[#D4CFC4] text-[#171C19] hover:border-[#134E2E] transition-colors cursor-pointer"
                  >
                    <CalendarPlus className="w-3.5 h-3.5" />
                    Add Deadline
                  </button>
                ) : (
                  <span className="inline-flex items-center justify-center px-3 py-2 text-[11px] border border-[#ECE9E1] text-[#758079]">
                    No fixed date
                  </span>
                )}
              </div>

              {canDraftInStudio && (
                <button
                  type="button"
                  onClick={handleOpenInStudio}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold border border-[#134E2E] text-[#134E2E] bg-[#F2F5F2] hover:bg-[#E5ECE6] transition-colors cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Draft Concept Note in NGO Studio
                </button>
              )}
            </div>

            <dl className="divide-y divide-[#ECE9E1] text-sm">
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#525C55]">Deadline</dt>
                <dd
                  className={`font-mono text-xs tabular-nums text-right ${
                    deadlineDisplay.isExpired
                      ? 'text-[#991B1B] font-medium'
                      : deadlineDisplay.isUrgent
                        ? 'text-[#92400E] font-semibold'
                        : 'text-[#171C19]'
                  }`}
                >
                  {deadlineDisplay.text}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#525C55]">Nigeria Eligibility</dt>
                <dd className="font-medium text-[#171C19] text-right">{opportunity.nigeriaEligibility}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#525C55]">Funding / Value</dt>
                <dd className="text-[#171C19] text-right font-mono text-xs tabular-nums">
                  {opportunity.fundingAmount || 'Not specified by the source'}
                  {opportunity.fundingAmount && opportunity.fundingAmount !== 'Not specified by the source' && opportunity.currency
                    ? ` ${opportunity.currency}`
                    : ''}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#525C55]">Funding Type</dt>
                <dd className="text-[#171C19] text-right">{opportunity.fundingType || 'Not specified'}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#525C55]">Work / Mode</dt>
                <dd className="text-[#171C19] text-right">{opportunity.workMode || 'Not specified'}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#525C55]">Min. Qualification</dt>
                <dd className="text-[#171C19] text-right">{opportunity.minQualification || 'Not specified'}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#525C55]">Age Requirement</dt>
                <dd className="text-[#171C19] text-right">{opportunity.ageRequirement || 'Not specified'}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#525C55]">Application Type</dt>
                <dd className="text-[#171C19] text-right">{opportunity.applicationType || 'Not specified'}</dd>
              </div>
              {safeSourceUrl && (
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#525C55]">Official Source</dt>
                  <dd className="text-right">
                    <a
                      href={safeSourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium text-[#134E2E] underline underline-offset-2"
                    >
                      View source page
                    </a>
                  </dd>
                </div>
              )}
            </dl>

            <p className="text-[11px] text-[#6A736D] leading-relaxed">
              CCAPAD connects applicants directly to original announcements. Always review official
              donor or employer terms before submitting documents.
            </p>
          </div>
        </aside>
      </div>

      {/* Related Opportunities */}
      {related.length > 0 && (
        <section className="mt-16 pt-10 border-t border-[#E3E0D8]">
          <h2 className="font-display text-2xl font-semibold text-[#171C19] mb-6">
            Related {opportunity.category}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {related.map((item) => (
              <OpportunityCard
                key={item.id}
                opportunity={item}
                isSaved={false}
                onToggleSave={onToggleSave}
                onOpen={onOpen}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
