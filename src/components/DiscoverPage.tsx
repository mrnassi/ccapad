import { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Briefcase,
  Calendar,
  CalendarHeart,
  ExternalLink,
  Globe,
  GraduationCap,
  HandCoins,
  Lock,
  Megaphone,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  OPPORTUNITY_CATEGORIES,
  type GroundingSource,
  type Opportunity,
  type OpportunityCategory,
} from '../types';
import { OpportunityCard } from './OpportunityCard';
import { InternationalDaysView } from './InternationalDaysView';
import { INTERNATIONAL_DAYS } from '../lib/internationalDaysData';
import { recordAnalyticsEvent } from '../lib/firestoreService';
import { parseDeadlineMs } from '../lib/smartHelpers';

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

interface DiscoverPageProps {
  opportunities: Opportunity[];
  groundingSources: GroundingSource[];
  initialCategory?: string;
  initialSearch?: string;
  savedIds: Set<string>;
  loading: boolean;
  checkingOnline: boolean;
  onlineUpdatedAt: string | null;
  nextRefreshAt?: string | null;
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
  onNavigate: (path: string) => void;
}

const PAGE_SIZE = 9;

export function DiscoverPage({
  opportunities,
  groundingSources,
  initialCategory = 'All',
  initialSearch = '',
  savedIds,
  loading,
  checkingOnline,
  onlineUpdatedAt,
  nextRefreshAt,
  isAuthenticated,
  onCheckOnline,
  onToggleSave,
  onOpenOpportunity,
  onRequireRegister,
  onNavigate,
}: DiscoverPageProps) {
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState<string>(initialCategory);
  const [nigeriaElig, setNigeriaElig] = useState('All');
  const [audience, setAudience] = useState('All');
  const [status, setStatus] = useState('All');
  const [workMode, setWorkMode] = useState('All');
  const [sortBy, setSortBy] = useState<'latest' | 'deadline' | 'title'>('latest');
  const [hideExpired, setHideExpired] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);
  const [checkMsg, setCheckMsg] = useState('');
  const [checkErr, setCheckErr] = useState('');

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

  const handleCheckOnlineClick = async (forceWeb = false) => {
    setCheckMsg('');
    setCheckErr('');
    const res = await onCheckOnline({
      query: search.trim() || undefined,
      category: category === 'All' ? undefined : category,
      forceWeb,
    });
    if (res.error) {
      setCheckErr(res.error);
      return;
    }
    if (res.found === 0) {
      setCheckMsg(
        forceWeb
          ? 'No new web opportunities were returned. Try broadening your search keyword.'
          : 'No matching listings found in live feeds or saved records. Try Deep AI web search.'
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
        `Found ${res.found} matching ${unit} ${sourceText}. Register free to save results and view all details.`
      );
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const nowMs = Date.now();
    const isExpiredCheck = (o: Opportunity) => {
      if (o.status === 'Expired') return true;
      const ms = parseDeadlineMs(o.deadline);
      return ms !== null && ms < nowMs;
    };

    const list = opportunities.filter((o) => {
      if (hideExpired && status !== 'Expired' && isExpiredCheck(o)) return false;
      if (category !== 'All' && o.category.toLowerCase() !== category.toLowerCase()) return false;
      if (nigeriaElig !== 'All' && o.nigeriaEligibility !== nigeriaElig) return false;
      if (status !== 'All' && o.status !== status) return false;
      if (workMode !== 'All' && (o.workMode || 'Not specified by the source') !== workMode) return false;
      if (audience !== 'All') {
        const audText = `${(o.targetAudience || []).join(' ')} ${o.orgEligibility || ''} ${o.individualEligibility || ''}`.toLowerCase();
        if (!audText.includes(audience.toLowerCase())) return false;
      }
      if (q) {
        const hay = `${o.title} ${o.organisation} ${o.shortDescription} ${o.category} ${o.subcategory || ''} ${(o.tags || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const deadlineRank = (o: Opportunity): number => {
      const ms = parseDeadlineMs(o.deadline);
      if (ms !== null) {
        return ms >= nowMs ? ms : Number.MAX_SAFE_INTEGER - 1;
      }
      if (/rolling|ongoing|varies|varying|until filled/i.test(o.deadline || '')) {
        return Number.MAX_SAFE_INTEGER - 3;
      }
      return Number.MAX_SAFE_INTEGER - 2;
    };

    return list.sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'deadline') {
        return deadlineRank(a) - deadlineRank(b);
      }
      const expDiff = (isExpiredCheck(a) ? 1 : 0) - (isExpiredCheck(b) ? 1 : 0);
      if (expDiff !== 0) return expDiff;
      return (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
    });
  }, [opportunities, search, category, nigeriaElig, audience, status, workMode, sortBy, hideExpired]);

  // For guests, show at most 2 preview opportunities per category
  const displayList = useMemo(() => {
    if (isAuthenticated) return filtered;
    const perCat: Record<string, number> = {};
    const capped: Opportunity[] = [];
    for (const opp of filtered) {
      const count = perCat[opp.category] || 0;
      if (count >= 2) continue;
      perCat[opp.category] = count + 1;
      capped.push(opp);
    }
    return capped;
  }, [filtered, isAuthenticated]);

  const hiddenCount = Math.max(0, filtered.length - displayList.length);
  const totalPages = Math.max(1, Math.ceil(displayList.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = isAuthenticated
    ? displayList.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
    : displayList;

  const resetFilters = () => {
    setSearch('');
    setCategory('All');
    setNigeriaElig('All');
    setAudience('All');
    setStatus('All');
    setWorkMode('All');
    setPage(1);
    onNavigate('/opportunities');
  };

  const handleCategoryTab = (cat: string) => {
    setCategory(cat);
    setPage(1);
    const slug = cat.toLowerCase().replace(/\s+/g, '-');
    onNavigate(cat === 'All' ? '/opportunities' : `/opportunities/${slug}`);
    if (cat !== 'All') {
      recordAnalyticsEvent('search', cat, '', cat);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-5 md:px-8 py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#E3E0D8]">
        <div>
          <p className="hero-stagger hero-delay-1 text-xs font-medium uppercase tracking-wider text-[#134E2E] mb-1">
            {formattedUpdatedAt
              ? `Auto-refreshes every 24h (adds to saved) · Last updated ${formattedUpdatedAt}${formattedNextRefreshAt ? ` · Next refresh ${formattedNextRefreshAt}` : ''} · ${opportunities.length} available`
              : `Auto-refreshes every 24h (adds to saved) · ${opportunities.length} opportunities available`}
          </p>
          <h1 className="hero-stagger hero-delay-2 font-display text-3xl md:text-4xl font-semibold text-[#171C19]">
            {category !== 'All' && CATEGORY_LABELS[category as OpportunityCategory]
              ? CATEGORY_LABELS[category as OpportunityCategory]
              : 'All Opportunities'}
          </h1>
          <p className="hero-stagger hero-delay-3 text-sm text-[#525C55] mt-2">
            Search verified listings and live AI &amp; Google-grounded opportunities relevant to
            Nigeria. Click Check Online to discover and save fresh opportunities for all users.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('/submit')}
          className="btn-press hero-stagger hero-delay-3 self-start md:self-auto px-4 py-2 text-xs font-semibold border border-[#134E2E] text-[#134E2E] hover:bg-[#F2F5F2] whitespace-nowrap cursor-pointer"
        >
          Submit an Opportunity
        </button>
      </div>

      {/* Category Segmented Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto py-5 border-b border-[#E3E0D8]">
        {['All', ...OPPORTUNITY_CATEGORIES].map((cat) => {
          const active = category.toLowerCase() === cat.toLowerCase();
          const CatIcon = cat === 'All' ? Globe : CATEGORY_ICONS[cat as OpportunityCategory];
          const count =
            cat === 'All'
              ? opportunities.length
              : cat === 'International Days'
                ? INTERNATIONAL_DAYS.length
                : opportunities.filter((o) => o.category === cat).length;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => handleCategoryTab(cat)}
              className={`btn-press inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#134E2E] text-white border-[#134E2E]'
                  : 'bg-white border-[#E3E0D8] text-[#525C55] hover:border-[#134E2E] hover:text-[#134E2E]'
              }`}
            >
              <CatIcon className="w-3.5 h-3.5 shrink-0" />
              <span>{cat}</span>
              <span
                className={`font-mono text-[10px] tabular-nums ml-0.5 ${
                  active ? 'text-white/80' : 'text-[#758079]'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* International Days full calendar (1 Jan – 31 Dec) */}
      {category === 'International Days' ? (
        <div className="pt-6 space-y-10">
          <InternationalDaysView />
          {!loading && pageItems.length > 0 && (
            <div className="space-y-4 pt-6 border-t border-[#E3E0D8]">
              <h3 className="font-display text-xl font-semibold text-[#171C19]">
                Additional International Day Listings &amp; Calls
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {pageItems.map((opp) => (
                  <OpportunityCard
                    key={opp.id}
                    opportunity={opp}
                    isSaved={savedIds.has(opp.id)}
                    onToggleSave={onToggleSave}
                    onOpen={(item) => {
                      if (!isAuthenticated) {
                        onRequireRegister(
                          'Create a free account to open full opportunity details and browse all listings.'
                        );
                      } else {
                        onOpenOpportunity(item);
                      }
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
      <>
      {/* Search & Controls */}
      <div className="py-6 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="flex items-center flex-1 bg-white border border-[#D4CFC4] px-3.5 focus-within:border-[#134E2E]">
            <Search className="w-4 h-4 text-[#758079] mr-2 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              onBlur={() => {
                if (search.trim().length > 2) {
                  recordAnalyticsEvent('search', category, '', search.trim());
                }
              }}
              placeholder="Search by keyword, donor, organisation, or topic..."
              className="w-full py-2.5 text-sm focus:outline-none bg-transparent"
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearch('')}
                className="text-[#758079] hover:text-[#171C19] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={checkingOnline}
              onClick={() => void handleCheckOnlineClick(false)}
              className="btn-press inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] disabled:opacity-60 whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingOnline ? 'animate-spin' : ''}`} />
              {checkingOnline ? 'Checking Online...' : 'Check Online'}
            </button>
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className={`btn-press inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border transition-colors cursor-pointer ${
                showFilters
                  ? 'bg-[#F2F5F2] border-[#134E2E] text-[#134E2E]'
                  : 'bg-white border-[#D4CFC4] text-[#171C19] hover:border-[#134E2E]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" /> Filters
            </button>
            <select
              aria-label="Sort opportunities"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'latest' | 'deadline' | 'title')}
              className="px-3 py-2.5 text-xs font-semibold bg-white border border-[#D4CFC4] text-[#171C19]"
            >
              <option value="latest">Sort: Featured / Latest</option>
              <option value="deadline">Sort: Soonest Deadline</option>
              <option value="title">Sort: Alphabetical</option>
            </select>
          </div>
        </div>

        {(checkMsg || checkErr) && (
          <div
            className={`px-4 py-3 border text-xs font-medium flex flex-wrap items-center justify-between gap-2 ${
              checkErr
                ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                : 'bg-[#F2F5F2] border-[#C9D8CC] text-[#134E2E]'
            }`}
          >
            <span>{checkErr || checkMsg}</span>
            {!checkErr && (
              <button
                type="button"
                disabled={checkingOnline}
                onClick={() => void handleCheckOnlineClick(true)}
                className="text-[11px] font-semibold text-[#134E2E] underline underline-offset-2 disabled:opacity-50 whitespace-nowrap cursor-pointer"
              >
                Deep AI web search
              </button>
            )}
          </div>
        )}

        {showFilters && (
          <div className="page-enter bg-white border border-[#E3E0D8] p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 shadow-[0_8px_24px_-18px_rgba(17,42,28,0.18)]">
            <div>
              <label className="block text-xs font-medium text-[#525C55] mb-1">Nigeria Eligibility</label>
              <select
                value={nigeriaElig}
                onChange={(e) => {
                  setNigeriaElig(e.target.value);
                  setPage(1);
                }}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-xs bg-white"
              >
                <option value="All">All eligibility statuses</option>
                <option value="Eligible">Eligible</option>
                <option value="Potentially eligible">Potentially eligible</option>
                <option value="Not specified by the source">Not specified by the source</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525C55] mb-1">Applicant Type</label>
              <select
                value={audience}
                onChange={(e) => {
                  setAudience(e.target.value);
                  setPage(1);
                }}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-xs bg-white"
              >
                <option value="All">NGOs &amp; Individuals</option>
                <option value="NGO">NGOs / CBOs</option>
                <option value="Women">Women-led / Women</option>
                <option value="Youth">Youth / Young Professionals</option>
                <option value="Graduate">Graduates / Students</option>
                <option value="Research">Researchers</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525C55] mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-xs bg-white"
              >
                <option value="All">All statuses</option>
                <option value="Open">Open</option>
                <option value="Closing soon">Closing soon</option>
                <option value="Rolling application">Rolling application</option>
                <option value="Upcoming">Upcoming</option>
                <option value="Expired">Expired</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525C55] mb-1">Mode / Location</label>
              <select
                value={workMode}
                onChange={(e) => {
                  setWorkMode(e.target.value);
                  setPage(1);
                }}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-xs bg-white"
              >
                <option value="All">Any mode</option>
                <option value="Remote">Remote</option>
                <option value="Online">Online</option>
                <option value="Hybrid">Hybrid</option>
                <option value="On-site">On-site</option>
              </select>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#525C55]">
          <span className="tabular-nums">
            Showing {pageItems.length} of {filtered.length} matching opportunities
          </span>
          <div className="flex items-center gap-4">
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-[#171C19]">
              <input
                type="checkbox"
                checked={hideExpired}
                onChange={(e) => {
                  setHideExpired(e.target.checked);
                  setPage(1);
                }}
                className="accent-[#134E2E]"
              />
              <span>Hide expired</span>
            </label>
            {(search || category !== 'All' || nigeriaElig !== 'All' || audience !== 'All' || status !== 'All' || workMode !== 'All') && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-[#134E2E] font-medium hover:underline cursor-pointer"
              >
                Reset all filters
              </button>
            )}
          </div>
        </div>
        {/* Removable Active Filter Chips */}
        {(search.trim() || nigeriaElig !== 'All' || audience !== 'All' || status !== 'All' || workMode !== 'All') && (
          <div className="flex flex-wrap items-center gap-2">
            {search.trim() && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setPage(1);
                }}
                className="btn-press inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium bg-[#F2F5F2] border border-[#C9D8CC] text-[#134E2E] hover:border-[#134E2E] cursor-pointer"
              >
                <span>Search: “{search.trim()}”</span>
                <X className="w-3 h-3" />
              </button>
            )}
            {nigeriaElig !== 'All' && (
              <button
                type="button"
                onClick={() => {
                  setNigeriaElig('All');
                  setPage(1);
                }}
                className="btn-press inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium bg-[#F2F5F2] border border-[#C9D8CC] text-[#134E2E] hover:border-[#134E2E] cursor-pointer"
              >
                <span>Nigeria: {nigeriaElig}</span>
                <X className="w-3 h-3" />
              </button>
            )}
            {audience !== 'All' && (
              <button
                type="button"
                onClick={() => {
                  setAudience('All');
                  setPage(1);
                }}
                className="btn-press inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium bg-[#F2F5F2] border border-[#C9D8CC] text-[#134E2E] hover:border-[#134E2E] cursor-pointer"
              >
                <span>Audience: {audience}</span>
                <X className="w-3 h-3" />
              </button>
            )}
            {status !== 'All' && (
              <button
                type="button"
                onClick={() => {
                  setStatus('All');
                  setPage(1);
                }}
                className="btn-press inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium bg-[#F2F5F2] border border-[#C9D8CC] text-[#134E2E] hover:border-[#134E2E] cursor-pointer"
              >
                <span>Status: {status}</span>
                <X className="w-3 h-3" />
              </button>
            )}
            {workMode !== 'All' && (
              <button
                type="button"
                onClick={() => {
                  setWorkMode('All');
                  setPage(1);
                }}
                className="btn-press inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium bg-[#F2F5F2] border border-[#C9D8CC] text-[#134E2E] hover:border-[#134E2E] cursor-pointer"
              >
                <span>Mode: {workMode}</span>
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="bg-white border border-[#E3E0D8] p-6 space-y-3">
              <div className="h-3 w-1/3 bg-[#E8E5DC] animate-pulse" />
              <div className="h-5 w-4/5 bg-[#E8E5DC] animate-pulse" />
              <div className="h-3 w-1/2 bg-[#EFECE5] animate-pulse" />
              <div className="h-3.5 w-full bg-[#EFECE5] animate-pulse" />
              <div className="h-3.5 w-11/12 bg-[#EFECE5] animate-pulse" />
              <div className="h-3.5 w-2/3 bg-[#EFECE5] animate-pulse" />
              <div className="pt-4 mt-4 border-t border-[#ECE9E1] flex justify-between">
                <div className="h-3 w-24 bg-[#E8E5DC] animate-pulse" />
                <div className="h-3 w-16 bg-[#EFECE5] animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      ) : pageItems.length > 0 ? (
        <>
          <div
            key={`${category}-${currentPage}-${sortBy}`}
            className="page-enter grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {pageItems.map((opp) => (
              <OpportunityCard
                key={opp.id}
                opportunity={opp}
                isSaved={savedIds.has(opp.id)}
                onToggleSave={onToggleSave}
                onOpen={(item) => {
                  if (!isAuthenticated) {
                    onRequireRegister(
                      'Create a free account to open full opportunity details and browse all listings.'
                    );
                  } else {
                    onOpenOpportunity(item);
                  }
                }}
              />
            ))}
          </div>
          {!isAuthenticated ? (
            <div className="mt-10 bg-[#112A1C] text-white p-7 md:p-9 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-1.5 max-w-xl">
                <p className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[#9EB0A3]">
                  <Lock className="w-3.5 h-3.5" /> Preview Mode
                </p>
                <h3 className="font-display text-2xl font-semibold">
                  {hiddenCount > 0
                    ? `Register free to view ${hiddenCount} more matching ${hiddenCount === 1 ? 'listing' : 'listings'}`
                    : 'Register free to unlock full opportunity access'}
                </h3>
                <p className="text-sm text-[#C8D4CB] leading-relaxed">
                  Create a free account with your email or Google to open full details, official
                  application links, saved bookmarks, deadline reminders, and the full catalogue.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => onNavigate('/register')}
                  className="px-6 py-3 text-sm font-semibold bg-white text-[#134E2E] hover:bg-[#EDF2EE] whitespace-nowrap cursor-pointer"
                >
                  Create Free Account
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/login')}
                  className="px-6 py-3 text-sm font-semibold border border-white/40 text-white hover:bg-white/10 whitespace-nowrap cursor-pointer"
                >
                  Sign In
                </button>
              </div>
            </div>
          ) : (
            totalPages > 1 && (
              <div className="flex items-center justify-center gap-3 mt-10">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => {
                    setPage((p) => p - 1);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="btn-press px-4 py-2 text-xs font-semibold border border-[#D4CFC4] bg-white hover:border-[#134E2E] disabled:opacity-40 cursor-pointer"
                >
                  Previous
                </button>
                <span className="text-xs font-mono tabular-nums text-[#525C55]">
                  Page {currentPage} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => {
                    setPage((p) => p + 1);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="btn-press px-4 py-2 text-xs font-semibold border border-[#D4CFC4] bg-white hover:border-[#134E2E] disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            )
          )}
        </>
      ) : (
        <div className="bg-white border border-[#E3E0D8] p-12 text-center space-y-4">
          <h3 className="font-display text-xl font-semibold text-[#171C19]">
            No opportunities matched those filters
          </h3>
          <p className="text-sm text-[#525C55] max-w-md mx-auto">
            Try clearing a filter or ask the CCAPAD AI Opportunity Assistant to search wider web
            sources for you.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              disabled={checkingOnline}
              onClick={() => void handleCheckOnlineClick(false)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#134E2E] text-white disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingOnline ? 'animate-spin' : ''}`} />
              {checkingOnline ? 'Checking Online...' : 'Check Online Now'}
            </button>
            <button
              type="button"
              disabled={checkingOnline}
              onClick={() => void handleCheckOnlineClick(true)}
              className="px-4 py-2 text-xs font-semibold border border-[#134E2E] text-[#134E2E] bg-white disabled:opacity-60 cursor-pointer"
            >
              Deep AI web search
            </button>
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 text-xs font-semibold border border-[#D4CFC4] bg-white cursor-pointer"
            >
              Reset Filters
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/ai-assistant')}
              className="px-4 py-2 text-xs font-semibold border border-[#134E2E] text-[#134E2E] bg-white cursor-pointer"
            >
              Ask AI Assistant
            </button>
          </div>
        </div>
      )}
      </>
      )}

      {/* Google Search Grounded Web Sources */}
      {uniqueSources.length > 0 && (
        <div className="mt-12 bg-white border border-[#E3E0D8] p-5 md:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#134E2E]">
              <Globe className="w-3.5 h-3.5" />
              <span>Google Search Grounded Web Sources</span>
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
    </div>
  );
}
