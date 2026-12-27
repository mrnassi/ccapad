import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  CalendarHeart,
  CheckCircle2,
  Clock,
  Database,
  ExternalLink,
  Globe,
  GraduationCap,
  HandCoins,
  Lock,
  Megaphone,
  RefreshCw,
  Search,
  Users,
  X,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  HERO_IMAGE,
  OPPORTUNITY_CATEGORIES,
  PEACEBUILDING_IMAGE,
  SCHOLARSHIP_IMAGE,
  WORKSHOP_IMAGE,
  type AnnouncementItem,
  type GroundingSource,
  type OnlinePreviewOpportunity,
  type Opportunity,
  type OpportunityCategory,
  type ResourceItem,
} from '../types';
import { OpportunityCard } from './OpportunityCard';
import { MarkdownView } from './MarkdownView';
import { Reveal, useCountUp } from './Reveal';
import { subscribeNewsletter } from '../lib/firestoreService';
import { formatDeadlineDisplay, parseDeadlineMs } from '../lib/smartHelpers';
import {
  INTERNATIONAL_DAYS,
  getNextObservanceIso,
  getUpcomingInternationalDays,
} from '../lib/internationalDaysData';

const CATEGORY_ICONS: Record<OpportunityCategory, React.ComponentType<{ className?: string }>> = {
  Grants: HandCoins,
  Scholarships: GraduationCap,
  Jobs: Briefcase,
  Fellowships: Award,
  Training: BookOpen,
  Calls: Megaphone,
  Events: Calendar,
  'International Days': CalendarHeart,
};

function getSafeHostname(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, '');
  } catch {
    return rawUrl;
  }
}

interface HomePageProps {
  opportunities: Opportunity[];
  onlineHighlights: OnlinePreviewOpportunity[];
  groundingSources: GroundingSource[];
  onlineLoading: boolean;
  checkingOnline: boolean;
  onlineUpdatedAt: string | null;
  nextRefreshAt?: string | null;
  totalDbCount: number;
  resources: ResourceItem[];
  announcements: AnnouncementItem[];
  savedIds: Set<string>;
  loading: boolean;
  isAuthenticated: boolean;
  onCheckOnline: (params: {
    query?: string;
    category?: string;
    forceWeb?: boolean;
  }) => Promise<{
    found: number;
    saved: number;
    sourceMode?: 'cache' | 'live_feed' | 'database' | 'google_grounding';
    usedAI?: boolean;
    error?: string;
  }>;
  onToggleSave: (opp: Opportunity) => void;
  onOpenOpportunity: (opp: Opportunity) => void;
  onRequireRegister: (message?: string) => void;
  onNavigate: (path: string, initialSearch?: string) => void;
}

export function HomePage({
  opportunities,
  onlineHighlights,
  groundingSources,
  onlineLoading,
  checkingOnline,
  onlineUpdatedAt,
  nextRefreshAt,
  totalDbCount,
  resources,
  announcements,
  savedIds,
  loading,
  isAuthenticated,
  onCheckOnline,
  onToggleSave,
  onOpenOpportunity,
  onRequireRegister,
  onNavigate,
}: HomePageProps) {
  const [heroQuery, setHeroQuery] = useState('');
  const [activeCategoryTab, setActiveCategoryTab] = useState<'All' | OpportunityCategory>('All');
  const [previewModal, setPreviewModal] = useState<OnlinePreviewOpportunity | null>(null);
  const [checkQuery, setCheckQuery] = useState('');
  const [checkCategory, setCheckCategory] = useState<'All' | OpportunityCategory>('All');
  const [checkMsg, setCheckMsg] = useState('');
  const [checkErr, setCheckErr] = useState('');
  const [nlName, setNlName] = useState('');
  const [nlEmail, setNlEmail] = useState('');
  const [nlAudience, setNlAudience] = useState<'individual' | 'ngo' | 'both'>('both');
  const [nlCategories, setNlCategories] = useState<string[]>(['Grants', 'Scholarships', 'Jobs']);
  const [nlConsent, setNlConsent] = useState(false);
  const [nlState, setNlState] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [nlError, setNlError] = useState('');
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [pathway, setPathway] = useState<'ngo' | 'individual'>('ngo');

  const animatedTotalCount = useCountUp(totalDbCount);
  const animatedResourceCount = useCountUp(resources.length);

  const closingSoon = useMemo(() => {
    const now = Date.now();
    const threeWeeksMs = 21 * 24 * 60 * 60 * 1000;
    return opportunities
      .map((o) => {
        const ms = parseDeadlineMs(o.deadline);
        const upcoming = ms !== null && ms >= now && ms - now <= threeWeeksMs;
        return { opp: o, ms, upcoming };
      })
      .filter(({ opp, upcoming }) => opp.status !== 'Expired' && (opp.status === 'Closing soon' || upcoming))
      .sort((a, b) => (a.ms ?? Number.MAX_SAFE_INTEGER) - (b.ms ?? Number.MAX_SAFE_INTEGER))
      .slice(0, 3)
      .map(({ opp }) => opp);
  }, [opportunities]);
  const featuredResources = resources.filter((r) => r.featured).slice(0, 3);
  const displayResources = featuredResources.length > 0 ? featuredResources : resources.slice(0, 3);
  const topBanners = announcements.filter((a) => a.kind === 'banner');
  const siteNotices = announcements.filter((a) => a.kind === 'notice');

  // Build preview items per category: guests see 2 previews per category, signed-in users see up to 4
  const perCategoryLimit = isAuthenticated ? 4 : 2;
  const previewsByCategory = useMemo(() => {
    const map: Record<OpportunityCategory, (OnlinePreviewOpportunity | Opportunity)[]> = {
      Grants: [],
      Scholarships: [],
      Jobs: [],
      Fellowships: [],
      Training: [],
      Calls: [],
      Events: [],
      'International Days': [],
    };
    for (const cat of OPPORTUNITY_CATEGORIES) {
      const liveForCat = onlineHighlights.filter((h) => h.category === cat).slice(0, perCategoryLimit);
      const dbForCat = opportunities.filter((o) => o.category === cat && o.status !== 'Expired');
      const combined: (OnlinePreviewOpportunity | Opportunity)[] = [...liveForCat];
      const seenTitles = new Set(combined.map((i) => i.title.trim().toLowerCase()));
      for (const dbItem of dbForCat) {
        if (combined.length >= perCategoryLimit) break;
        if (seenTitles.has(dbItem.title.trim().toLowerCase())) continue;
        seenTitles.add(dbItem.title.trim().toLowerCase());
        combined.push(dbItem);
      }
      map[cat] = combined;
    }
    return map;
  }, [onlineHighlights, opportunities, perCategoryLimit]);

  const visibleCategories: OpportunityCategory[] =
    activeCategoryTab === 'All' ? OPPORTUNITY_CATEGORIES : [activeCategoryTab];

  const uniqueSources = useMemo(() => {
    const seen = new Set<string>();
    const list: GroundingSource[] = [];
    for (const src of groundingSources) {
      if (!src?.url || !/^https?:\/\//i.test(src.url) || seen.has(src.url)) continue;
      seen.add(src.url);
      list.push(src);
      if (list.length >= 12) break;
    }
    return list;
  }, [groundingSources]);

  const isLiveItem = (
    item: OnlinePreviewOpportunity | Opportunity
  ): item is OnlinePreviewOpportunity => 'isOnlineLive' in item && item.isOnlineLive === true;

  const formattedUpdatedAt = onlineUpdatedAt
    ? new Date(onlineUpdatedAt).toLocaleString('en-NG', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  const formattedNextRefreshAt = nextRefreshAt
    ? new Date(nextRefreshAt).toLocaleString('en-NG', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  const runOnlineCheck = async (
    opts: { query?: string; category?: 'All' | OpportunityCategory; forceWeb?: boolean } = {}
  ) => {
    setCheckMsg('');
    setCheckErr('');
    const effectiveQuery = (opts.query !== undefined ? opts.query : checkQuery).trim();
    const effectiveCategory = opts.category ?? checkCategory;
    const res = await onCheckOnline({
      query: effectiveQuery || undefined,
      category: effectiveCategory === 'All' ? undefined : effectiveCategory,
      forceWeb: Boolean(opts.forceWeb),
    });
    if (res.error) {
      setCheckErr(res.error);
      return;
    }
    if (effectiveCategory !== 'All') {
      setActiveCategoryTab(effectiveCategory);
    }
    if (res.found === 0) {
      setCheckMsg(
        opts.forceWeb
          ? 'No new web opportunities were returned for that query. Try broadening your keyword.'
          : 'No matching listings found in live feeds or saved records. Try "Deep AI web search" below.'
      );
      return;
    }
    const unit = res.found === 1 ? 'opportunity' : 'opportunities';
    const sourceText =
      res.sourceMode === 'cache'
        ? 'from recent cache'
        : res.sourceMode === 'google_grounding'
          ? 'fresh via Google Search'
          : 'from live feeds & saved database';
    if (isAuthenticated) {
      setCheckMsg(
        res.saved > 0
          ? `Found ${res.found} matching ${unit} ${sourceText} — saved ${res.saved} new to the shared database.`
          : `Returned ${res.found} matching ${unit} ${sourceText}.`
      );
    } else {
      setCheckMsg(
        `Found ${res.found} matching ${unit} ${sourceText}. Register free to save new results and view full links.`
      );
    }
  };

  const handleRunOnlineCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    await runOnlineCheck();
  };

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onNavigate('/opportunities', heroQuery.trim());
  };

  const toggleNlCat = (cat: string) => {
    setNlCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    setNlError('');
    if (!nlConsent) {
      setNlError('Please confirm consent to receive weekly emails in line with NDPA 2023.');
      return;
    }
    setNlState('submitting');
    try {
      await subscribeNewsletter({
        name: nlName.trim(),
        email: nlEmail.trim(),
        audienceType: nlAudience,
        preferredCategories: nlCategories.length > 0 ? nlCategories : ['Grants'],
        consentGiven: true,
      });
      setNlState('success');
      setNlName('');
      setNlEmail('');
    } catch {
      setNlState('error');
      setNlError('Could not complete subscription. Please check your email and try again.');
    }
  };

  return (
    <div>
      {/* Optional admin-managed top site banner */}
      {topBanners.length > 0 && !bannerDismissed && (
        <div className="bg-[#134E2E] text-white text-xs py-2.5 px-5 flex items-center justify-center gap-3 relative">
          <div className="text-center pr-6">
            <strong className="font-semibold">{topBanners[0].title}:</strong>{' '}
            <span>{topBanners[0].body}</span>
          </div>
          <button
            type="button"
            aria-label="Dismiss announcement"
            onClick={() => setBannerDismissed(true)}
            className="absolute right-4 text-white/80 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 1. Institutional Hero Split */}
      <section className="hero-backdrop border-b border-[#E3E0D8]/60">
        <div className="max-w-7xl mx-auto px-5 md:px-8 pt-10 pb-14 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="hero-stagger hero-delay-1 text-xs font-medium tracking-wider uppercase text-[#134E2E]">
                Centre for Community Action for Peace and Development
              </p>
              <h1 className="hero-stagger hero-delay-2 font-display text-4xl sm:text-5xl lg:text-[52px] font-semibold text-[#171C19] leading-[1.08] tracking-tight headline-balance">
                Discover Opportunities. Unlock Your Potential.
              </h1>
              <p className="hero-stagger hero-delay-3 text-base md:text-lg text-[#525C55] leading-relaxed max-w-xl">
                Find grants, scholarships, jobs, fellowships, training programmes and practical NGO
                resources tailored for Nigerian organisations and individuals.
              </p>

              {/* AI / Keyword Search Bar */}
              <div className="hero-stagger hero-delay-3 pt-1 space-y-2.5">
                <form onSubmit={handleHeroSearch}>
                  <div className="flex flex-col sm:flex-row border border-[#C9C4B8] bg-white shadow-[0_6px_20px_-16px_rgba(17,42,28,0.28)] focus-within:border-[#134E2E] focus-within:shadow-[0_10px_28px_-16px_rgba(19,78,46,0.3)] transition-all">
                    <div className="flex items-center flex-1 px-4">
                      <Search className="w-4 h-4 text-[#758079] shrink-0 mr-2.5" />
                      <input
                        type="text"
                        value={heroQuery}
                        onChange={(e) => setHeroQuery(e.target.value)}
                        placeholder="What opportunity are you looking for?"
                        className="w-full py-3.5 text-sm text-[#171C19] placeholder:text-[#758079] focus:outline-none bg-transparent"
                      />
                    </div>
                    <button
                      type="submit"
                      className="btn-press px-6 py-3.5 text-sm font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Search Hub
                    </button>
                  </div>
                </form>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-[#525C55]">
                  <span className="font-medium text-[#171C19]">Trending:</span>
                  {[
                    { label: 'Grants for NGOs', query: 'grant' },
                    { label: 'MSc Scholarships', query: 'scholarship' },
                    { label: 'Abuja NGO Jobs', query: 'Abuja' },
                    { label: 'Peacebuilding Fellowships', query: 'peacebuilding' },
                  ].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => onNavigate('/opportunities', item.query)}
                      className="link-underline text-[#134E2E] hover:text-[#0E3B22] font-medium cursor-pointer"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Primary & Secondary CTAs */}
              <div className="hero-stagger hero-delay-4 flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('/opportunities')}
                  className="btn-press arrow-nudge inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#134E2E] hover:bg-[#0E3B22] transition-colors whitespace-nowrap cursor-pointer"
                >
                  Explore Opportunities <ArrowRight className="w-4 h-4 arrow-icon" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/ai-assistant')}
                  className="btn-press inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#134E2E] bg-white border border-[#134E2E] hover:bg-[#F2F5F2] transition-colors whitespace-nowrap cursor-pointer"
                >
                  Ask AI Assistant
                </button>
              </div>

              {/* Compact Real-Data Trust Strip */}
              <div className="hero-stagger hero-delay-5 grid grid-cols-3 gap-4 pt-4 border-t border-[#DEDAD0] max-w-lg">
                <div>
                  <div className="font-display text-2xl font-semibold text-[#134E2E] tabular-nums leading-none">
                    {animatedTotalCount}
                  </div>
                  <div className="text-[11px] text-[#525C55] mt-1">Listings in hub</div>
                </div>
                <div>
                  <div className="font-display text-2xl font-semibold text-[#134E2E] tabular-nums leading-none">
                    {OPPORTUNITY_CATEGORIES.length}
                  </div>
                  <div className="text-[11px] text-[#525C55] mt-1">Active categories</div>
                </div>
                <div>
                  <div className="font-display text-2xl font-semibold text-[#134E2E] tabular-nums leading-none">
                    {resources.length > 0 ? animatedResourceCount : 'Free'}
                  </div>
                  <div className="text-[11px] text-[#525C55] mt-1">
                    {resources.length > 0 ? 'NGO templates & guides' : 'AI & NGO tools'}
                  </div>
                </div>
              </div>
            </div>

            {/* Documentary Editorial Photograph */}
            <div className="hero-stagger hero-delay-3 media-zoom lg:col-span-6 relative min-h-[300px] lg:min-h-[430px] bg-[#E8EBE8] border border-[#D4CFC4] overflow-hidden shadow-[0_14px_38px_-24px_rgba(17,42,28,0.35)]">
              <img
                src={HERO_IMAGE}
                alt="Nigerian civil society leaders and young professionals collaborating inside a sunlit community centre"
                fetchPriority="high"
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-6 text-white">
                <p className="text-xs font-medium tracking-wide text-white/95">
                  Connecting grassroots NGOs, youth, women, and students across Nigeria since 2010.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Opportunity Category Shortcuts */}
      <section className="border-b border-[#E3E0D8] bg-white">
        <Reveal className="max-w-7xl mx-auto px-5 md:px-8 py-7">
          <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
            <h2 className="font-display text-lg font-semibold text-[#171C19]">Browse by Category</h2>
            <span className="text-xs text-[#525C55] tabular-nums">
              {totalDbCount} saved {totalDbCount === 1 ? 'opportunity' : 'opportunities'} in hub
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
            {OPPORTUNITY_CATEGORIES.map((cat: OpportunityCategory) => {
              const isIntlDays = cat === 'International Days';
              const count = isIntlDays
                ? INTERNATIONAL_DAYS.length
                : opportunities.filter((o) => o.category === cat).length;
              const CatIcon = CATEGORY_ICONS[cat];
              const slug = cat.toLowerCase().replace(/\s+/g, '-');
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onNavigate(`/opportunities/${slug}`)}
                  className="btn-press text-left p-3.5 bg-[#FAF9F6]/60 border border-[#E3E0D8] card-lift hover:border-[#134E2E] hover:bg-[#F2F5F2] cursor-pointer group"
                >
                  <CatIcon className="w-4 h-4 text-[#134E2E] mb-2 transition-transform duration-200 group-hover:scale-110 group-hover:-translate-y-0.5" />
                  <div className="text-sm font-semibold text-[#171C19] truncate">{cat}</div>
                  <div className="text-[11px] text-[#525C55] mt-0.5 tabular-nums">
                    {isIntlDays
                      ? `${count} days (Jan–Dec)`
                      : `${count} ${count === 1 ? 'listing' : 'listings'}`}
                  </div>
                </button>
              );
            })}
          </div>
        </Reveal>
      </section>

      {/* 2b. Interactive 3-Step Pathway Switcher */}
      <section className="border-b border-[#E3E0D8] bg-[#FAF9F6]">
        <Reveal className="max-w-7xl mx-auto px-5 md:px-8 py-14">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
            <div className="space-y-1.5 max-w-xl">
              <p className="text-xs font-medium uppercase tracking-wider text-[#134E2E]">
                How to Use the Hub
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#171C19]">
                Start in 3 simple steps
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="Choose your pathway"
              className="inline-flex border border-[#D4CFC4] bg-white p-1 self-start"
            >
              <button
                type="button"
                role="tab"
                aria-selected={pathway === 'ngo'}
                onClick={() => setPathway('ngo')}
                className={`btn-press inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  pathway === 'ngo'
                    ? 'bg-[#134E2E] text-white'
                    : 'text-[#525C55] hover:text-[#134E2E]'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                I am an NGO / CBO
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={pathway === 'individual'}
                onClick={() => setPathway('individual')}
                className={`btn-press inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  pathway === 'individual'
                    ? 'bg-[#134E2E] text-white'
                    : 'text-[#525C55] hover:text-[#134E2E]'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                I am a Student / Professional
              </button>
            </div>
          </div>

          <div
            key={pathway}
            className="page-enter grid grid-cols-1 md:grid-cols-3 gap-6"
          >
            {(pathway === 'ngo'
              ? [
                  {
                    step: '01',
                    title: 'Find Nigerian-eligible grants',
                    text: 'Filter donor calls by CAC status, state focus, and approaching deadlines — or run Check Online for fresh calls.',
                    cta: 'Browse Grants',
                    path: '/opportunities/grants',
                  },
                  {
                    step: '02',
                    title: 'Draft proposals & budgets',
                    text: 'Use the NGO AI Studio to prepare concept notes, logframes, safeguarding policies, and Naira/USD budgets.',
                    cta: 'Open NGO Studio',
                    path: '/ngo-studio',
                  },
                  {
                    step: '03',
                    title: 'Download ready templates',
                    text: 'Grab editable policies, financial checklists, and community engagement guides from the Resource Centre.',
                    cta: 'View Resources',
                    path: '/resources',
                  },
                ]
              : [
                  {
                    step: '01',
                    title: 'Discover scholarships & jobs',
                    text: 'Explore fully funded postgraduate awards, remote NGO careers, leadership fellowships, and free training.',
                    cta: 'Browse Scholarships',
                    path: '/opportunities/scholarships',
                  },
                  {
                    step: '02',
                    title: 'Match with AI guidance',
                    text: 'Tell the AI Opportunity Assistant your course, experience, or state to surface realistic matches fast.',
                    cta: 'Ask AI Assistant',
                    path: '/ai-assistant',
                  },
                  {
                    step: '03',
                    title: 'Save deadlines & stay ready',
                    text: 'Create a free account to bookmark opportunities, unlock full official links, and receive weekly alerts.',
                    cta: isAuthenticated ? 'Open Saved Items' : 'Create Free Account',
                    path: isAuthenticated ? '/opportunities' : '/register',
                  },
                ]
            ).map((card) => (
              <div
                key={card.step}
                className="bg-white border border-[#E3E0D8] p-6 flex flex-col justify-between gap-5 card-lift hover:border-[#134E2E]"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-[#134E2E]">
                      Step {card.step}
                    </span>
                    <CheckCircle2 className="w-4 h-4 text-[#9EB0A3]" />
                  </div>
                  <h3 className="font-display text-xl font-semibold text-[#171C19] leading-snug">
                    {card.title}
                  </h3>
                  <p className="text-sm text-[#525C55] leading-relaxed">{card.text}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(card.path)}
                  className="arrow-nudge self-start inline-flex items-center gap-1.5 text-xs font-semibold text-[#134E2E] hover:text-[#0E3B22] link-underline cursor-pointer"
                >
                  {card.cta} <ArrowRight className="w-3.5 h-3.5 arrow-icon" />
                </button>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {/* 3. Recent Online Opportunities by Category (Preview + Registration Gate) */}
      <section className="max-w-7xl mx-auto px-5 md:px-8 py-16">
        <Reveal>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#134E2E] mb-1">
              {formattedUpdatedAt
                ? `Auto-refreshes every 24h (adds to saved) · Last updated ${formattedUpdatedAt}${formattedNextRefreshAt ? ` · Next refresh ${formattedNextRefreshAt}` : ''} · ${totalDbCount} in database`
                : `Auto-refreshes every 24h (adds to saved) · ${totalDbCount} opportunities in database`}
            </p>
            <h2 className="font-display text-3xl font-semibold text-[#171C19]">
              Recent Opportunities by Category
            </h2>
            <p className="text-sm text-[#525C55] mt-1.5 max-w-2xl">
              {isAuthenticated
                ? 'Browse AI & Google Search-grounded listings refreshed every 24 hours. Click Check Online below to search for fresh opportunities and save them for everyone.'
                : 'Browse a quick preview of recent AI & Google Search-grounded opportunities in each category. Register free to see more listings, full details, and direct official links.'}
            </p>
          </div>
          {isAuthenticated ? (
            <button
              type="button"
              onClick={() => onNavigate('/opportunities')}
              className="link-underline text-sm font-semibold text-[#134E2E] whitespace-nowrap cursor-pointer"
            >
              Browse full catalogue
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('/register')}
              className="btn-press inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] whitespace-nowrap cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" /> Register to See More
            </button>
          )}
        </div>
        </Reveal>

        {/* Interactive Live Online Check Bar */}
        <form
          onSubmit={handleRunOnlineCheck}
          className="mb-6 bg-[#F5F2EB] border border-[#E3E0D8] p-4 sm:p-5 space-y-3"
        >
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#134E2E] shrink-0">
              <Globe className="w-4 h-4" />
              <span>Check Live Online</span>
            </div>
            <select
              aria-label="Category to check online"
              value={checkCategory}
              onChange={(e) => setCheckCategory(e.target.value as 'All' | OpportunityCategory)}
              className="border border-[#C9C4B8] bg-white px-3 py-2 text-xs text-[#171C19] focus:border-[#134E2E] focus:outline-none md:w-44"
            >
              <option value="All">All Categories</option>
              {OPPORTUNITY_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={checkQuery}
              onChange={(e) => setCheckQuery(e.target.value)}
              placeholder="Optional keyword (e.g. women peacebuilding, MSc scholarship, Abuja NGO job)"
              className="flex-1 border border-[#C9C4B8] bg-white px-3.5 py-2 text-xs text-[#171C19] placeholder:text-[#758079] focus:border-[#134E2E] focus:outline-none"
            />
            <button
              type="submit"
              disabled={checkingOnline}
              className="inline-flex items-center justify-center gap-2 px-5 py-2 text-xs font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingOnline ? 'animate-spin' : ''}`} />
              {checkingOnline ? 'Checking Online...' : 'Check Online'}
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-0.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#525C55]">
              <span className="font-medium text-[#171C19]">Quick checks:</span>
              {(
                [
                  { label: 'Grants for NGOs', query: 'grants NGO', category: 'Grants' },
                  { label: 'Postgraduate Scholarships', query: 'postgraduate scholarship', category: 'Scholarships' },
                  { label: 'Abuja NGO Jobs', query: 'Abuja NGO', category: 'Jobs' },
                  { label: 'Peacebuilding Fellowships', query: 'peacebuilding fellowship', category: 'Fellowships' },
                ] as { label: string; query: string; category: OpportunityCategory }[]
              ).map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  disabled={checkingOnline}
                  onClick={() => {
                    setCheckQuery(preset.query);
                    setCheckCategory(preset.category);
                    void runOnlineCheck({ query: preset.query, category: preset.category });
                  }}
                  className="text-[#134E2E] hover:underline underline-offset-2 disabled:opacity-50 cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={checkingOnline}
              onClick={() => void runOnlineCheck({ forceWeb: true })}
              className="text-[11px] font-semibold text-[#525C55] hover:text-[#134E2E] underline underline-offset-2 disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              Deep AI web search
            </button>
          </div>
          {checkMsg && <p className="text-xs text-[#134E2E] font-medium">{checkMsg}</p>}
          {checkErr && <p className="text-xs text-[#991B1B] font-medium">{checkErr}</p>}
          {!checkMsg && !checkErr && (
            <p className="text-[11px] text-[#525C55]">
              Checks live public feeds and the shared hub database first for instant results, saving any newly discovered listings for everyone. Use Deep AI web search for niche queries.
            </p>
          )}
        </form>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-8 border-b border-[#E3E0D8]">
          {(['All', ...OPPORTUNITY_CATEGORIES] as const).map((tab) => {
            const active = activeCategoryTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveCategoryTab(tab)}
                className={`btn-press px-3.5 py-2 text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#134E2E] text-white border-[#134E2E]'
                    : 'bg-white text-[#525C55] border-[#D4CFC4] hover:border-[#134E2E] hover:text-[#134E2E]'
                }`}
              >
                {tab === 'All' ? 'All Categories' : tab}
              </button>
            );
          })}
        </div>

        {loading && onlineLoading && onlineHighlights.length === 0 && opportunities.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="bg-white border border-[#E3E0D8] p-6 space-y-3">
                <div className="h-3 w-1/4 bg-[#E8E5DC] animate-pulse" />
                <div className="h-5 w-4/5 bg-[#E8E5DC] animate-pulse" />
                <div className="h-3 w-2/5 bg-[#EFECE5] animate-pulse" />
                <div className="h-4 w-full bg-[#EFECE5] animate-pulse" />
                <div className="h-4 w-3/4 bg-[#EFECE5] animate-pulse" />
                <div className="pt-4 border-t border-[#ECE9E1] flex justify-between">
                  <div className="h-3 w-28 bg-[#E8E5DC] animate-pulse" />
                  <div className="h-3 w-20 bg-[#EFECE5] animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div key={activeCategoryTab} className="page-enter space-y-12">
            {visibleCategories.map((cat) => {
              const items = previewsByCategory[cat];
              const CatIcon = CATEGORY_ICONS[cat];
              return (
                <div key={cat} className="space-y-4">
                  <div className="flex items-end justify-between gap-4 pb-2.5 border-b border-[#E3E0D8]">
                    <div className="flex items-center gap-2.5">
                      <CatIcon className="w-5 h-5 text-[#134E2E] shrink-0" />
                      <h3 className="font-display text-xl font-semibold text-[#171C19]">
                        {CATEGORY_LABELS[cat]}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const slug = cat.toLowerCase().replace(/\s+/g, '-');
                        if (cat === 'International Days' || isAuthenticated) {
                          onNavigate(`/opportunities/${slug}`);
                        } else {
                          onRequireRegister(
                            `Create a free account to explore more ${CATEGORY_LABELS[cat].toLowerCase()}.`
                          );
                        }
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#134E2E] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
                    >
                      {cat === 'International Days' ? (
                        <>
                          Full Jan–Dec calendar <ArrowRight className="w-3.5 h-3.5" />
                        </>
                      ) : isAuthenticated ? (
                        <>
                          View all {cat} <ArrowRight className="w-3.5 h-3.5" />
                        </>
                      ) : (
                        <>
                          <Lock className="w-3 h-3" /> Register to see more {cat}
                        </>
                      )}
                    </button>
                  </div>

                  {cat === 'International Days' ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {getUpcomingInternationalDays(isAuthenticated ? 4 : 2).map((day) => {
                        const nextIso = getNextObservanceIso(day);
                        const dl = formatDeadlineDisplay(nextIso);
                        return (
                          <article
                            key={day.id}
                            className="bg-white border border-[#E3E0D8] p-6 flex flex-col justify-between h-full card-lift hover:border-[#9EB0A3]"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2 text-xs mb-3">
                                <span className="font-mono font-semibold text-[#134E2E]">
                                  {day.dateLabel}
                                </span>
                                <span className="text-[#525C55] truncate">{day.theme}</span>
                              </div>
                              <h4 className="font-display text-lg font-semibold text-[#171C19] leading-snug mb-1.5">
                                {day.title}
                              </h4>
                              <p className="text-xs font-medium text-[#525C55] mb-3">{day.organiser}</p>
                              <p className="text-sm text-[#3F4842] leading-relaxed mb-4">{day.brief}</p>
                            </div>
                            <div className="pt-3 border-t border-[#ECE9E1] flex items-center justify-between gap-3 text-xs">
                              <span className="font-mono text-[11px] tabular-nums text-[#525C55]">
                                Next: {dl.text}
                              </span>
                              <button
                                type="button"
                                onClick={() => onNavigate('/opportunities/international-days')}
                                className="font-semibold text-[#134E2E] hover:underline underline-offset-4 cursor-pointer"
                              >
                                Full calendar
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  ) : items.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {items.map((item) => {
                        if (isLiveItem(item)) {
                          const handleOpenLive = () => {
                            if (!isAuthenticated) {
                              onRequireRegister(
                                'Create a free account to view full opportunity details and direct official application links.'
                              );
                            } else {
                              setPreviewModal(item);
                            }
                          };
                          return (
                            <article
                              key={item.id}
                              className="bg-white border border-[#E3E0D8] p-6 flex flex-col justify-between h-full card-lift hover:border-[#9EB0A3]"
                            >
                              <div>
                                <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs text-[#525C55] mb-3">
                                  <span className="font-semibold text-[#134E2E]">{item.category}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-medium text-[#134E2E]">Recent online</span>
                                </div>

                                <h4 className="font-display text-lg font-semibold text-[#171C19] leading-snug mb-1.5">
                                  <button
                                    type="button"
                                    onClick={handleOpenLive}
                                    className="text-left hover:text-[#134E2E] transition-colors cursor-pointer"
                                  >
                                    {item.title}
                                  </button>
                                </h4>

                                <p className="text-xs font-medium text-[#525C55] mb-3">
                                  {item.organisation}
                                </p>

                                <p className="text-sm text-[#3F4842] leading-relaxed line-clamp-3 mb-4">
                                  {item.shortDescription}
                                </p>
                              </div>

                              <div className="pt-4 border-t border-[#ECE9E1] space-y-2.5 text-xs text-[#525C55]">
                                <div className="flex items-center justify-between gap-2">
                                  <span>Nigeria</span>
                                  <span className="font-medium text-[#171C19] text-right">
                                    {item.nigeriaEligibility}
                                  </span>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                  <span className="inline-flex items-center gap-1">
                                    <Clock className="w-3.5 h-3.5" /> Deadline
                                  </span>
                                  {(() => {
                                    const dl = formatDeadlineDisplay(item.deadline);
                                    return (
                                      <span
                                        className={`font-mono text-[11px] tabular-nums text-right ${
                                          dl.isUrgent
                                            ? 'text-[#92400E] font-semibold'
                                            : dl.isExpired
                                              ? 'text-[#991B1B]'
                                              : 'text-[#171C19]'
                                        }`}
                                      >
                                        {dl.text}
                                      </span>
                                    );
                                  })()}
                                </div>
                                <div className="flex items-center justify-between gap-3 pt-2">
                                  <span className="inline-flex items-center gap-1 text-[11px] text-[#6A746D]">
                                    {item.isSavedInDb ? (
                                      <>
                                        <Database className="w-3 h-3 text-[#134E2E]" />
                                        <span className="text-[#134E2E] font-medium">Saved in database</span>
                                      </>
                                    ) : (
                                      'Official source cited'
                                    )}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={handleOpenLive}
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#134E2E] hover:text-[#0E3B22] underline underline-offset-4 whitespace-nowrap cursor-pointer"
                                  >
                                    {isAuthenticated ? (
                                      'View Details'
                                    ) : (
                                      <>
                                        <Lock className="w-3 h-3" /> Register to View
                                      </>
                                    )}
                                  </button>
                                </div>
                              </div>
                            </article>
                          );
                        }

                        return (
                          <OpportunityCard
                            key={item.id}
                            opportunity={item}
                            isSaved={savedIds.has(item.id)}
                            onToggleSave={onToggleSave}
                            onOpen={(opp) => {
                              if (!isAuthenticated) {
                                onRequireRegister(
                                  'Create a free account to open full opportunity details and browse all listings.'
                                );
                              } else {
                                onOpenOpportunity(opp);
                              }
                            }}
                          />
                        );
                      })}
                    </div>
                  ) : (
                    <div className="bg-white border border-[#E3E0D8] px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-[#525C55]">
                      <span>
                        {onlineLoading
                          ? `Checking recent online ${cat.toLowerCase()}...`
                          : `More ${cat.toLowerCase()} are available inside the platform after registration.`}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          isAuthenticated
                            ? onNavigate('/ai-assistant', `Find recent ${cat.toLowerCase()} open to Nigeria`)
                            : onRequireRegister(
                                `Register free to search and unlock live ${cat.toLowerCase()} listings.`
                              )
                        }
                        className="text-xs font-semibold text-[#134E2E] underline whitespace-nowrap self-start sm:self-auto cursor-pointer"
                      >
                        {isAuthenticated ? 'Search with AI Assistant' : 'Register to unlock'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Google Search Grounded Web Sources Strip */}
        {uniqueSources.length > 0 && (
          <div className="mt-10 bg-white border border-[#E3E0D8] p-5 md:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#134E2E]">
                <Globe className="w-3.5 h-3.5" />
                <span>Google Search Grounded Sources</span>
              </div>
              {!isAuthenticated && (
                <button
                  type="button"
                  onClick={() => onNavigate('/register')}
                  className="text-[11px] font-semibold text-[#134E2E] hover:underline self-start sm:self-auto cursor-pointer"
                >
                  Register free to open source links
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {uniqueSources.map((src) => {
                const label = src.title || getSafeHostname(src.url);
                if (isAuthenticated) {
                  return (
                    <a
                      key={src.url}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-2 px-3 py-2 border border-[#ECE9E1] hover:border-[#134E2E] text-xs text-[#171C19] transition-colors min-w-0"
                    >
                      <span className="truncate">{label}</span>
                      <ExternalLink className="w-3 h-3 text-[#134E2E] shrink-0" />
                    </a>
                  );
                }
                return (
                  <div
                    key={src.url}
                    className="flex items-center justify-between gap-2 px-3 py-2 border border-[#ECE9E1] text-xs text-[#525C55] min-w-0"
                  >
                    <span className="truncate">{getSafeHostname(src.url)}</span>
                    <Lock className="w-3 h-3 text-[#758079] shrink-0" />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Prominent Registration Gate Callout for Visitors */}
        {!isAuthenticated && (
          <div className="mt-12 bg-[#112A1C] text-white p-8 md:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-medium uppercase tracking-wider text-[#9EB0A3]">
                Unlock Full Access
              </p>
              <h3 className="font-display text-2xl md:text-3xl font-semibold">
                Want to see more opportunities across all 8 categories?
              </h3>
              <p className="text-sm text-[#C8D4CB] leading-relaxed">
                Register free with your Google account to unlock every grant, scholarship, job,
                fellowship, training, call, event, and International Day update — plus direct
                official application links, deadline reminders, and saved NGO Studio drafts.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('/register')}
                className="px-6 py-3 text-sm font-semibold bg-white text-[#134E2E] hover:bg-[#EDF2EE] transition-colors whitespace-nowrap cursor-pointer"
              >
                Create Free Account
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/login')}
                className="px-6 py-3 text-sm font-semibold border border-white/40 text-white hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
              >
                Sign In
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Live Online Opportunity Preview Modal (Authenticated Users) */}
      {previewModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="modal-enter bg-white border border-[#E3E0D8] max-w-xl w-full p-6 md:p-8 space-y-5 max-h-[90vh] overflow-y-auto shadow-[0_24px_64px_-24px_rgba(17,42,28,0.45)]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#134E2E] mb-1">
                  {previewModal.category} · Recent online highlight
                </p>
                <h3 className="font-display text-2xl font-semibold text-[#171C19] leading-snug">
                  {previewModal.title}
                </h3>
                <p className="text-xs font-medium text-[#525C55] mt-1">
                  {previewModal.organisation}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close preview"
                onClick={() => setPreviewModal(null)}
                className="p-1.5 text-[#525C55] hover:text-[#171C19] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-[#3F4842] leading-relaxed">
              {previewModal.shortDescription}
            </p>

            <div className="bg-[#FAF9F6] border border-[#E3E0D8] p-4 space-y-2 text-xs text-[#525C55]">
              <div className="flex items-center justify-between gap-2">
                <span>Nigeria Eligibility</span>
                <span className="font-semibold text-[#171C19]">
                  {previewModal.nigeriaEligibility}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span>Deadline</span>
                <span className="font-mono text-[#171C19]">
                  {formatDeadlineDisplay(previewModal.deadline).text}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span>Database Status</span>
                <span className="font-medium text-[#134E2E]">
                  {previewModal.isSavedInDb ? 'Saved in shared database' : 'Live search result'}
                </span>
              </div>
            </div>

            {previewModal.groundingSources && previewModal.groundingSources.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#525C55]">
                  Cited Web Sources
                </p>
                <div className="space-y-1">
                  {previewModal.groundingSources
                    .filter((s) => s.url && /^https?:\/\//i.test(s.url))
                    .slice(0, 4)
                    .map((s) => (
                      <a
                        key={s.url}
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 text-xs text-[#134E2E] hover:underline truncate"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0" />
                        <span className="truncate">{s.title || getSafeHostname(s.url)}</span>
                      </a>
                    ))}
                </div>
              </div>
            )}

            <p className="text-xs text-[#6A746D] leading-relaxed">
              This recent opportunity was retrieved from live online sources. Always verify final
              eligibility, deadlines, and instructions directly on the official website.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {previewModal.applicationUrl && (
                <a
                  href={previewModal.applicationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22]"
                >
                  Open Official Link <ExternalLink className="w-4 h-4" />
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  const cat = previewModal.category.toLowerCase();
                  setPreviewModal(null);
                  onNavigate(`/opportunities/${cat}`);
                }}
                className="px-4 py-2.5 text-sm font-semibold border border-[#D4CFC4] text-[#171C19] hover:bg-[#FAF9F6] cursor-pointer"
              >
                Explore All {previewModal.category}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Closing Soon (shown dynamically whenever real deadlines are within 14 days) */}
      {closingSoon.length > 0 && (
        <section className="bg-[#F5F2EB] border-y border-[#E3E0D8] py-14">
          <Reveal className="max-w-7xl mx-auto px-5 md:px-8">
            <div className="flex items-end justify-between flex-wrap gap-4 mb-8">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-[#A16207] mb-1">
                  Approaching Deadlines
                </p>
                <h2 className="font-display text-3xl font-semibold text-[#171C19]">Closing Soon</h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  isAuthenticated
                    ? onNavigate('/opportunities')
                    : onRequireRegister('Create a free account to see all closing-soon deadlines.')
                }
                className="text-sm font-semibold text-[#134E2E] hover:underline cursor-pointer"
              >
                {isAuthenticated ? 'See full calendar' : 'Register for full calendar'}
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {closingSoon.map((opp) => (
                <OpportunityCard
                  key={opp.id}
                  opportunity={opp}
                  isSaved={savedIds.has(opp.id)}
                  onToggleSave={onToggleSave}
                  onOpen={(item) => {
                    if (!isAuthenticated) {
                      onRequireRegister(
                        'Create a free account to view full opportunity details and deadlines.'
                      );
                    } else {
                      onOpenOpportunity(item);
                    }
                  }}
                />
              ))}
            </div>
          </Reveal>
        </section>
      )}

      {/* 6. CCAPAD AI Opportunity Assistant Spotlight */}
      <section className="bg-[#112A1C] text-white py-16">
        <Reveal className="max-w-7xl mx-auto px-5 md:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs font-medium uppercase tracking-wider text-[#9EB0A3]">
              Contextual Opportunity Guidance
            </p>
            <h2 className="font-display text-3xl md:text-4xl font-semibold leading-tight headline-balance">
              Ask the CCAPAD AI Opportunity Assistant
            </h2>
            <p className="text-sm md:text-base text-[#C8D4CB] leading-relaxed max-w-xl">
              Describe your organisation, state, CAC status, or study goals in plain English. Get
              structured recommendations grounded in CCAPAD’s published catalogue and live official
              sources — without guessing eligibility.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('/ai-assistant')}
                className="btn-press px-5 py-2.5 text-sm font-semibold bg-white text-[#134E2E] hover:bg-[#EDF2EE] transition-colors cursor-pointer"
              >
                Open AI Assistant
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/ngo-studio')}
                className="btn-press px-5 py-2.5 text-sm font-semibold border border-white/40 text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                Launch NGO AI Studio
              </button>
            </div>
          </div>
          <div className="lg:col-span-5 border border-white/15 bg-white/5 p-6 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#9EB0A3]">Example Queries</p>
            {[
              'I run a small CAC-registered NGO in Plateau State focused on youth peacebuilding. What grants apply?',
              'Find fully funded postgraduate scholarships open to Nigerian graduates.',
              'Help draft a safeguarding policy and preliminary budget for a community project.',
            ].map((q, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onNavigate('/ai-assistant', q)}
                className="block w-full text-left text-sm text-[#E6ECE7] py-2.5 border-b border-white/10 last:border-b-0 hover:text-white transition-colors cursor-pointer"
              >
                “{q}”
              </button>
            ))}
          </div>
        </Reveal>
      </section>

      {/* Optional CMS Latest Updates & Announcements */}
      {siteNotices.length > 0 && (
        <section className="max-w-7xl mx-auto px-5 md:px-8 pt-14">
          <Reveal>
          <div className="pb-5 border-b border-[#E3E0D8]">
            <p className="text-xs font-medium uppercase tracking-wider text-[#134E2E] mb-1">
              Announcements
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#171C19]">
              Latest Updates from CCAPAD
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-6">
            {siteNotices.slice(0, 6).map((notice) => (
              <article
                key={notice.id}
                className="bg-white border border-[#E3E0D8] p-5 flex flex-col justify-between card-lift hover:border-[#9EB0A3]"
              >
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#171C19] leading-snug mb-2">
                    {notice.title}
                  </h3>
                  <MarkdownView content={notice.body} className="text-sm text-[#3F4842]" />
                </div>
              </article>
            ))}
          </div>
          </Reveal>
        </section>
      )}

      {/* 7. NGO Resource Centre Preview */}
      <section className="max-w-7xl mx-auto px-5 md:px-8 py-16">
        <Reveal className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="media-zoom lg:col-span-5 overflow-hidden bg-[#E8EBE8] border border-[#D4CFC4] min-h-[280px]">
            <img
              src={WORKSHOP_IMAGE}
              alt="Nigerian NGO capacity-building workshop facilitators reviewing project planning documents"
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#134E2E] mb-1">
                NGO Resource Centre
              </p>
              <h2 className="font-display text-3xl font-semibold text-[#171C19]">
                Practical templates to strengthen your organisation
              </h2>
              <p className="text-sm text-[#525C55] leading-relaxed mt-2 max-w-xl">
                Download editable proposal templates, logical frameworks, safeguarding policies, and
                financial accountability checklists built for grassroots Nigerian civil society.
              </p>
            </div>
            <div className="divide-y divide-[#E3E0D8] border-y border-[#E3E0D8]">
              {displayResources.length > 0 ? (
                displayResources.map((r) => (
                  <div key={r.id} className="py-4 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#171C19] truncate">{r.title}</p>
                      <p className="text-xs text-[#525C55] mt-0.5">
                        {r.category} · {r.fileType}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('/resources')}
                      className="text-xs font-semibold text-[#134E2E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Open
                    </button>
                  </div>
                ))
              ) : (
                <p className="py-4 text-sm text-[#525C55]">
                  Templates appear here once published from the Administrator Portal.
                </p>
              )}
            </div>
            <div>
              <button
                type="button"
                onClick={() => onNavigate('/resources')}
                className="arrow-nudge link-underline inline-flex items-center gap-2 text-sm font-semibold text-[#134E2E] cursor-pointer"
              >
                Explore full Resource Centre <ArrowRight className="w-4 h-4 arrow-icon" />
              </button>
            </div>
          </div>
        </Reveal>
      </section>

      {/* 8. Two Audiences: Individuals & Organisations */}
      <section className="border-y border-[#E3E0D8] bg-white py-16">
        <Reveal className="max-w-7xl mx-auto px-5 md:px-8 grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
          <div className="border border-[#E3E0D8] overflow-hidden flex flex-col card-lift hover:border-[#9EB0A3]">
            <div className="media-zoom aspect-[4/3] bg-[#E8EBE8] overflow-hidden">
              <img
                src={SCHOLARSHIP_IMAGE}
                alt="Nigerian postgraduate students walking across a sunlit university campus"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-7 flex-1 flex flex-col justify-between space-y-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-[#134E2E] mb-1">
                  For Individuals
                </p>
                <h3 className="font-display text-2xl font-semibold text-[#171C19] mb-2">
                  Students, Graduates &amp; Practitioners
                </h3>
                <p className="text-sm text-[#525C55] leading-relaxed">
                  Discover international scholarships, NGO and UN careers, leadership fellowships,
                  remote roles, and free online professional training — with custom deadline alerts.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/opportunities/scholarships')}
                className="self-start text-sm font-semibold text-[#134E2E] hover:underline underline-offset-4 cursor-pointer"
              >
                Browse Scholarships &amp; Jobs
              </button>
            </div>
          </div>

          <div className="border border-[#E3E0D8] overflow-hidden flex flex-col card-lift hover:border-[#9EB0A3]">
            <div className="media-zoom aspect-[4/3] bg-[#E8EBE8] overflow-hidden">
              <img
                src={PEACEBUILDING_IMAGE}
                alt="Community elders, women leaders, and youth in a peacebuilding dialogue circle in Nigeria"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-7 flex-1 flex flex-col justify-between space-y-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-[#134E2E] mb-1">
                  For Organisations
                </p>
                <h3 className="font-display text-2xl font-semibold text-[#171C19] mb-2">
                  NGOs, CBOs &amp; Civil Society
                </h3>
                <p className="text-sm text-[#525C55] leading-relaxed">
                  Find donor grants accepting Nigerian organisations, prepare proposals, budgets,
                  logframes, and safeguarding policies with the AI NGO Studio, and never miss a call.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/ngo-studio')}
                className="self-start text-sm font-semibold text-[#134E2E] hover:underline underline-offset-4 cursor-pointer"
              >
                Open Grants &amp; NGO Studio
              </button>
            </div>
          </div>
        </Reveal>
      </section>

      {/* 9. Why Use CCAPAD Opportunity Hub */}
      <section className="max-w-7xl mx-auto px-5 md:px-8 py-16">
        <Reveal>
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-medium uppercase tracking-wider text-[#134E2E] mb-1">
            Built for Nigerian Reality
          </p>
          <h2 className="font-display text-3xl font-semibold text-[#171C19]">
            Why organisations and young people trust this hub
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 border-t border-[#E3E0D8] pt-8">
          {[
            {
              num: '01.',
              title: 'Human-Reviewed Verification',
              text: 'AI-discovered and externally submitted calls enter an admin review queue first so listings are verified before going live.',
            },
            {
              num: '02.',
              title: 'Clear Nigerian Eligibility',
              text: 'Every listing clearly notes whether Nigerian organisations or citizens are eligible — never guessing missing facts.',
            },
            {
              num: '03.',
              title: 'Low-Bandwidth Accessible',
              text: 'Fast, lightweight mobile-first design usable across Android devices outside major urban centres.',
            },
            {
              num: '04.',
              title: 'Practical NGO Capacity Tools',
              text: 'Paired with templates and an AI workspace for proposals, concept notes, budgets, logframes, and safeguarding policies.',
            },
          ].map((item) => (
            <div key={item.num} className="space-y-2">
              <span className="font-mono text-xs text-[#134E2E] font-medium">{item.num}</span>
              <h3 className="font-display text-lg font-semibold text-[#171C19]">{item.title}</h3>
              <p className="text-sm text-[#525C55] leading-relaxed">{item.text}</p>
            </div>
          ))}
        </div>
        </Reveal>
      </section>

      {/* 10. Newsletter Subscription */}
      <section className="bg-[#F2F5F2] border-y border-[#DCE3DD] py-16">
        <Reveal className="max-w-4xl mx-auto px-5 md:px-8">
          <div className="text-center mb-8 space-y-2">
            <p className="text-xs font-medium uppercase tracking-wider text-[#134E2E]">
              CCAPAD Weekly Opportunity Digest
            </p>
            <h2 className="font-display text-3xl font-semibold text-[#171C19]">
              Never miss an important funding call or scholarship
            </h2>
            <p className="text-sm text-[#525C55] max-w-xl mx-auto">
              Receive a weekly digest of curated grants, jobs, fellowships, upcoming deadlines, and
              featured NGO resources. Unsubscribe anytime.
            </p>
          </div>

          {nlState === 'success' ? (
            <div className="bg-white border border-[#134E2E] p-6 text-center space-y-2">
              <h3 className="font-display text-xl font-semibold text-[#134E2E]">
                You are subscribed to the Weekly Digest
              </h3>
              <p className="text-sm text-[#525C55]">
                Thank you for joining CCAPAD Opportunity Hub. You can request removal anytime via the
                Unsubscribe page.
              </p>
            </div>
          ) : (
            <form onSubmit={handleNewsletter} className="bg-white border border-[#E3E0D8] p-6 md:p-8 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#525C55] mb-1">Full Name</label>
                  <input
                    required
                    type="text"
                    value={nlName}
                    onChange={(e) => setNlName(e.target.value)}
                    placeholder="Your name"
                    className="w-full border border-[#D4CFC4] px-3 py-2.5 text-sm focus:border-[#134E2E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#525C55] mb-1">Email Address</label>
                  <input
                    required
                    type="email"
                    value={nlEmail}
                    onChange={(e) => setNlEmail(e.target.value)}
                    placeholder="you@example.org"
                    className="w-full border border-[#D4CFC4] px-3 py-2.5 text-sm focus:border-[#134E2E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#525C55] mb-1">I am subscribing as</label>
                  <select
                    value={nlAudience}
                    onChange={(e) => setNlAudience(e.target.value as 'individual' | 'ngo' | 'both')}
                    className="w-full border border-[#D4CFC4] px-3 py-2.5 text-sm bg-white focus:border-[#134E2E] focus:outline-none"
                  >
                    <option value="both">Both Individual &amp; NGO</option>
                    <option value="ngo">NGO / Organisation</option>
                    <option value="individual">Individual</option>
                  </select>
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-[#525C55] mb-2">Preferred Categories</span>
                <div className="flex flex-wrap gap-2">
                  {OPPORTUNITY_CATEGORIES.map((cat) => {
                    const active = nlCategories.includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => toggleNlCat(cat)}
                        className={`px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#134E2E] border-[#134E2E] text-white'
                            : 'bg-white border-[#D4CFC4] text-[#525C55] hover:border-[#134E2E]'
                        }`}
                      >
                        {CATEGORY_LABELS[cat].split('&')[0].trim()}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-[#525C55] cursor-pointer">
                <input
                  type="checkbox"
                  checked={nlConsent}
                  onChange={(e) => setNlConsent(e.target.checked)}
                  className="mt-0.5 accent-[#134E2E]"
                />
                <span>
                  I consent to CCAPAD Opportunity Hub storing my name, email, and preferences to send
                  the Weekly Opportunity Digest in accordance with the Nigeria Data Protection Act 2023.
                </span>
              </label>

              {nlError && <p className="text-xs text-[#991B1B]">{nlError}</p>}

              <button
                type="submit"
                disabled={nlState === 'submitting'}
                className="px-6 py-2.5 text-sm font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] disabled:opacity-60 cursor-pointer"
              >
                {nlState === 'submitting' ? 'Subscribing...' : 'Subscribe to Weekly Digest'}
              </button>
            </form>
          )}
        </Reveal>
      </section>

      {/* 11. About CCAPAD Summary */}
      <section className="max-w-7xl mx-auto px-5 md:px-8 pt-16">
        <Reveal className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-5">
            <p className="text-xs font-medium uppercase tracking-wider text-[#134E2E] mb-1">About CCAPAD</p>
            <h2 className="font-display text-3xl font-semibold text-[#171C19] leading-snug">
              Advancing peaceful, inclusive and resilient communities since 2010
            </h2>
          </div>
          <div className="md:col-span-7 space-y-4 text-sm md:text-[15px] text-[#3F4842] leading-relaxed">
            <p>
              The Centre for Community Action for Peace and Development (CCAPAD) is a registered
              Nigerian non-governmental organisation headquartered in Jos, Plateau State, with
              regional presence in Mubi, Adamawa State.
            </p>
            <p>
              Our work spans peacebuilding and conflict transformation, youth and women’s
              empowerment, good governance, human rights, education, economic resilience, and
              humanitarian response across Nigeria.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('/about')}
              className="arrow-nudge link-underline inline-flex items-center gap-1.5 text-sm font-semibold text-[#134E2E] cursor-pointer"
            >
              Read more about CCAPAD <ArrowRight className="w-4 h-4 arrow-icon" />
            </button>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
