import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { HomePage } from './components/HomePage';

const DiscoverPage = lazy(() =>
  import('./components/DiscoverPage').then((m) => ({ default: m.DiscoverPage }))
);
const OpportunityDetail = lazy(() =>
  import('./components/OpportunityDetail').then((m) => ({ default: m.OpportunityDetail }))
);
const AIAssistantPage = lazy(() =>
  import('./components/AIAssistantPage').then((m) => ({ default: m.AIAssistantPage }))
);
const ResourcesPage = lazy(() =>
  import('./components/ResourcesPage').then((m) => ({ default: m.ResourcesPage }))
);
const NGOStudioPage = lazy(() =>
  import('./components/NGOStudioPage').then((m) => ({ default: m.NGOStudioPage }))
);
const SubmitOpportunityPage = lazy(() =>
  import('./components/SubmitOpportunityPage').then((m) => ({ default: m.SubmitOpportunityPage }))
);
const UserDashboardPage = lazy(() =>
  import('./components/UserDashboardPage').then((m) => ({ default: m.UserDashboardPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./components/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AuthPage = lazy(() =>
  import('./components/AuthPage').then((m) => ({ default: m.AuthPage }))
);
const AboutPage = lazy(() =>
  import('./components/LegalAndAboutPages').then((m) => ({ default: m.AboutPage }))
);
const PrivacyPolicyPage = lazy(() =>
  import('./components/LegalAndAboutPages').then((m) => ({ default: m.PrivacyPolicyPage }))
);
const TermsPage = lazy(() =>
  import('./components/LegalAndAboutPages').then((m) => ({ default: m.TermsPage }))
);
const UnsubscribePage = lazy(() =>
  import('./components/LegalAndAboutPages').then((m) => ({ default: m.UnsubscribePage }))
);

function RouteFallback() {
  return (
    <div className="max-w-7xl mx-auto px-5 md:px-8 py-12 space-y-6" aria-busy="true">
      <div className="space-y-2.5 max-w-xl">
        <div className="h-3 w-28 bg-[#E8E5DC] animate-pulse" />
        <div className="h-9 w-3/4 bg-[#E8E5DC] animate-pulse" />
        <div className="h-4 w-full bg-[#EFECE5] animate-pulse" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
        {[1, 2, 3].map((n) => (
          <div key={n} className="bg-white border border-[#E3E0D8] p-6 space-y-3">
            <div className="h-3 w-1/3 bg-[#E8E5DC] animate-pulse" />
            <div className="h-5 w-4/5 bg-[#E8E5DC] animate-pulse" />
            <div className="h-4 w-full bg-[#EFECE5] animate-pulse" />
            <div className="h-4 w-2/3 bg-[#EFECE5] animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}
import {
  fetchActiveAnnouncements,
  fetchOnlineOpportunities,
  fetchPublishedOpportunities,
  fetchPublishedPlatforms,
  fetchPublishedResources,
  fetchSavedOpportunities,
  onlineToOpportunity,
  removeSavedOpportunity,
  saveOnlineOpportunitiesToDB,
  saveOpportunityBookmark,
  slugify,
} from './lib/firestoreService';
import type {
  AnnouncementItem,
  GroundingSource,
  OnlinePreviewOpportunity,
  Opportunity,
  PlatformItem,
  ResourceItem,
  SavedOpportunity,
  StudioPrefill,
} from './types';

import {
  INITIAL_GROUNDING_SOURCES,
  INITIAL_ONLINE_OPPORTUNITIES,
} from './lib/initialOnlineOpportunities';

export type CheckOnlineSourceMode = 'cache' | 'live_feed' | 'database' | 'google_grounding';

export interface CheckOnlineResult {
  found: number;
  saved: number;
  sourceMode?: CheckOnlineSourceMode;
  usedAI?: boolean;
  error?: string;
}

function AppInner() {
  const { user, isAdmin, signIn } = useAuth();
  const [path, setPath] = useState(() => window.location.pathname || '/');
  const [initialSearch, setInitialSearch] = useState('');
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [dbOnlineItems, setDbOnlineItems] = useState<OnlinePreviewOpportunity[]>([]);
  const [liveOnlineItems, setLiveOnlineItems] = useState<OnlinePreviewOpportunity[]>(
    INITIAL_ONLINE_OPPORTUNITIES
  );
  const [groundingSources, setGroundingSources] = useState<GroundingSource[]>(
    INITIAL_GROUNDING_SOURCES
  );
  const [onlineLoading, setOnlineLoading] = useState(true);
  const [checkingOnline, setCheckingOnline] = useState(false);
  const [onlineUpdatedAt, setOnlineUpdatedAt] = useState<string | null>(null);
  const [onlineNextRefreshAt, setOnlineNextRefreshAt] = useState<string | null>(null);
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [platforms, setPlatforms] = useState<PlatformItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [savedItems, setSavedItems] = useState<SavedOpportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [studioPrefill, setStudioPrefill] = useState<StudioPrefill | null>(null);
  const syncedSlugsRef = useRef<Set<string>>(new Set());
  const syncingRef = useRef(false);

  const loadPublicData = useCallback(async () => {
    setLoading(true);
    try {
      const [opps, dbOnline, res, plats, ann] = await Promise.all([
        fetchPublishedOpportunities(150),
        fetchOnlineOpportunities(1000).catch(() => [] as OnlinePreviewOpportunity[]),
        fetchPublishedResources(),
        fetchPublishedPlatforms().catch(() => [] as PlatformItem[]),
        fetchActiveAnnouncements(),
      ]);
      setOpportunities(opps);
      setDbOnlineItems(dbOnline);
      setResources(res);
      setPlatforms(plats);
      setAnnouncements(ann);

      // Aggregate any grounding citations already saved in DB
      const srcMap = new Map<string, GroundingSource>();
      for (const item of dbOnline) {
        for (const s of item.groundingSources || []) {
          if (s.url && !srcMap.has(s.url)) srcMap.set(s.url, s);
        }
      }
      if (srcMap.size > 0) {
        setGroundingSources((prev) => {
          const next = new Map(prev.map((s) => [s.url, s]));
          for (const [u, s] of srcMap) next.set(u, s);
          return Array.from(next.values()).slice(0, 24);
        });
      }
    } catch (err) {
      console.error('Error loading public data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadSaved = useCallback(async () => {
    if (!user?.uid) {
      setSavedItems([]);
      return;
    }
    try {
      const items = await fetchSavedOpportunities(user.uid);
      setSavedItems(items);
    } catch {
      // handled silently if unauthenticated
    }
  }, [user?.uid]);

  useEffect(() => {
    loadPublicData();
  }, [loadPublicData]);

  // Load & additively merge 24-hour server highlights; re-check automatically when 24h elapses
  const loadOnlineHighlights = useCallback(async (isPoll = false, replace = false) => {
    if (!isPoll) setOnlineLoading(true);
    try {
      const res = await fetch('/api/ai/category-highlights');
      if (!res.ok) return { refreshing: false };
      const data = (await res.json()) as {
        items?: OnlinePreviewOpportunity[];
        groundingSources?: GroundingSource[];
        updatedAt?: string | null;
        nextRefreshAt?: string | null;
        refreshing?: boolean;
      };
      if (Array.isArray(data.items) && (data.items.length > 0 || replace)) {
        if (replace) {
          setLiveOnlineItems(data.items);
        } else {
          // Always append/merge new items while keeping all previously loaded saved items
          setLiveOnlineItems((prev) => {
            const map = new Map<string, OnlinePreviewOpportunity>();
            for (const item of [...data.items!, ...prev]) {
              const key = item.slug || slugify(item.title);
              if (!map.has(key)) map.set(key, item);
            }
            return Array.from(map.values());
          });
        }
      }
      if (Array.isArray(data.groundingSources) && data.groundingSources.length > 0) {
        setGroundingSources((prev) => {
          const next = new Map(prev.map((s) => [s.url, s]));
          for (const s of data.groundingSources || []) {
            if (s.url && !next.has(s.url)) next.set(s.url, s);
          }
          return Array.from(next.values()).slice(0, 40);
        });
      }
      if (data.updatedAt) setOnlineUpdatedAt(data.updatedAt);
      if (data.nextRefreshAt) setOnlineNextRefreshAt(data.nextRefreshAt);
      return { refreshing: Boolean(data.refreshing) };
    } catch {
      // Non-fatal: DB records remain visible
      return { refreshing: false };
    } finally {
      if (!isPoll) setOnlineLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    let pollTimer: number | undefined;
    void loadOnlineHighlights(false).then((result) => {
      if (active && result?.refreshing) {
        // Background 24h refresh just started — poll once after 20s to pull & save newly added items
        pollTimer = window.setTimeout(() => {
          if (active) void loadOnlineHighlights(true);
        }, 20_000);
      }
    });

    const checkSchedule = () => {
      if (!onlineNextRefreshAt) return;
      const nextMs = Date.parse(onlineNextRefreshAt);
      if (!Number.isNaN(nextMs) && Date.now() >= nextMs) {
        void loadOnlineHighlights(true).then((result) => {
          if (active && result?.refreshing) {
            pollTimer = window.setTimeout(() => {
              if (active) void loadOnlineHighlights(true);
            }, 20_000);
          }
        });
      }
    };

    const intervalId = window.setInterval(checkSchedule, 30 * 60 * 1000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') checkSchedule();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      active = false;
      if (pollTimer) window.clearTimeout(pollTimer);
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [loadOnlineHighlights, onlineNextRefreshAt]);

  // Automatically sync any unsaved server/online opportunities into shared Firestore DB when signed in
  useEffect(() => {
    if (!user?.uid || liveOnlineItems.length === 0 || loading || syncingRef.current) return;

    const existingDbIds = new Set(dbOnlineItems.map((i) => i.slug || slugify(i.title)));
    const unsaved = liveOnlineItems.filter((item) => {
      const key = item.slug || slugify(item.title);
      return !existingDbIds.has(key) && !syncedSlugsRef.current.has(key);
    });
    if (unsaved.length === 0) return;

    syncingRef.current = true;
    for (const item of unsaved) {
      syncedSlugsRef.current.add(item.slug || slugify(item.title));
    }

    saveOnlineOpportunitiesToDB(unsaved, existingDbIds, '24-hour additive sync')
      .then(async (saved) => {
        if (saved > 0) {
          const refreshed = await fetchOnlineOpportunities(1000).catch(() => dbOnlineItems);
          setDbOnlineItems(refreshed);
          showToast(`Added ${saved} new ${saved === 1 ? 'opportunity' : 'opportunities'} to the shared database.`);
        }
      })
      .catch(() => {
        // Silent background sync
      })
      .finally(() => {
        syncingRef.current = false;
      });
  }, [user?.uid, liveOnlineItems, dbOnlineItems, loading]);

  useEffect(() => {
    loadSaved();
  }, [loadSaved]);

  // Combined deduplicated online opportunities (all saved DB records + latest live cache)
  const combinedOnlineItems = useMemo(() => {
    const dbSlugSet = new Set(dbOnlineItems.map((i) => i.slug || slugify(i.title)));
    const map = new Map<string, OnlinePreviewOpportunity>();
    // Latest live items first so newly refreshed/checked entries surface prominently
    for (const item of [...liveOnlineItems, ...dbOnlineItems]) {
      const key = item.slug || slugify(item.title);
      if (!map.has(key)) {
        map.set(key, {
          ...item,
          isSavedInDb: Boolean(item.isSavedInDb || dbSlugSet.has(key)),
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => {
      const ta = a.discoveredAt ? Date.parse(a.discoveredAt) : 0;
      const tb = b.discoveredAt ? Date.parse(b.discoveredAt) : 0;
      return (Number.isNaN(tb) ? 0 : tb) - (Number.isNaN(ta) ? 0 : ta);
    });
  }, [liveOnlineItems, dbOnlineItems]);

  // Combined catalogue for Discover page & Detail views
  const allOpportunities = useMemo(() => {
    const seen = new Set<string>();
    const merged: Opportunity[] = [];
    for (const opp of opportunities) {
      seen.add(opp.slug);
      merged.push(opp);
    }
    for (const online of combinedOnlineItems) {
      const converted = onlineToOpportunity(online);
      if (!seen.has(converted.slug)) {
        seen.add(converted.slug);
        merged.push(converted);
      }
    }
    return merged;
  }, [opportunities, combinedOnlineItems]);

  const effectiveUpdatedAt = useMemo(() => {
    if (onlineUpdatedAt) return onlineUpdatedAt;
    const latest = combinedOnlineItems.reduce((max, item) => {
      const ts = item.discoveredAt ? Date.parse(item.discoveredAt) : 0;
      return Number.isNaN(ts) ? max : Math.max(max, ts);
    }, 0);
    return latest > 0 ? new Date(latest).toISOString() : null;
  }, [onlineUpdatedAt, combinedOnlineItems]);

  useEffect(() => {
    const onPop = () => setPath(window.location.pathname || '/');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((nextPath: string, queryText = '') => {
    setInitialSearch(queryText);
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setPath(nextPath);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Update dynamic SEO title & meta per route
  useEffect(() => {
    let title = 'CCAPAD Opportunity Hub – Discover Opportunities in Nigeria';
    if (path.startsWith('/opportunities/')) {
      const parts = path.split('/').filter(Boolean);
      if (parts.length >= 3) {
        const match = allOpportunities.find((o) => o.slug === parts[2]);
        if (match) title = `${match.title} | CCAPAD Opportunity Hub`;
      } else if (parts[1]) {
        const decoded = decodeURIComponent(parts[1]).replace(/-/g, ' ');
        const catLabel = decoded.replace(/\b\w/g, (c) => c.toUpperCase());
        title = `${catLabel} | CCAPAD Opportunity Hub`;
      }
    } else if (path === '/opportunities') title = 'Discover Opportunities | CCAPAD Opportunity Hub';
    else if (path === '/resources') title = 'NGO Resource Centre | CCAPAD Opportunity Hub';
    else if (path === '/ai-assistant') title = 'AI Opportunity Assistant | CCAPAD Opportunity Hub';
    else if (path === '/ngo-studio') title = 'AI NGO Development Studio | CCAPAD Opportunity Hub';
    else if (path === '/submit') title = 'Submit an Opportunity | CCAPAD Opportunity Hub';
    else if (path === '/dashboard') title = 'My Dashboard | CCAPAD Opportunity Hub';
    else if (path === '/admin') title = 'Administrator Portal | CCAPAD Opportunity Hub';
    else if (path === '/register') title = 'Create Account | CCAPAD Opportunity Hub';
    else if (path === '/login' || path === '/signin') title = 'Sign In | CCAPAD Opportunity Hub';
    else if (path === '/about') title = 'About CCAPAD | CCAPAD Opportunity Hub';
    else if (path === '/privacy') title = 'Privacy Policy (NDPA 2023) | CCAPAD Opportunity Hub';
    else if (path === '/terms') title = 'Terms of Use | CCAPAD Opportunity Hub';
    document.title = title;
  }, [path, allOpportunities]);

  const savedIds = new Set(savedItems.map((s) => s.opportunityId));

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 4000);
  };

  const handleCheckOnline = useCallback(
    async ({
      query,
      category,
      forceWeb = false,
    }: {
      query?: string;
      category?: string;
      forceWeb?: boolean;
    }): Promise<CheckOnlineResult> => {
      setCheckingOnline(true);
      try {
        const res = await fetch('/api/ai/check-online', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: query || '',
            category: category || 'All',
            country: 'Nigeria',
            forceWeb: Boolean(forceWeb),
          }),
        });
        const data = (await res.json()) as {
          items?: OnlinePreviewOpportunity[];
          groundingSources?: GroundingSource[];
          checkedAt?: string;
          sourceMode?: CheckOnlineSourceMode;
          usedAI?: boolean;
          error?: string;
        };
        if (!res.ok) {
          return { found: 0, saved: 0, error: data.error || 'Could not search online right now.' };
        }
        const items = Array.isArray(data.items) ? data.items : [];
        const sourceMode = data.sourceMode;
        const usedAI = Boolean(data.usedAI);

        if (items.length > 0) {
          setLiveOnlineItems((prev) => {
            const map = new Map<string, OnlinePreviewOpportunity>();
            for (const item of [...items, ...prev]) {
              const key = item.slug || slugify(item.title);
              if (!map.has(key)) map.set(key, item);
            }
            return Array.from(map.values());
          });
        }
        if (Array.isArray(data.groundingSources) && data.groundingSources.length > 0) {
          setGroundingSources((prev) => {
            const next = new Map(prev.map((s) => [s.url, s]));
            for (const s of data.groundingSources || []) {
              if (s.url && !next.has(s.url)) next.set(s.url, s);
            }
            return Array.from(next.values()).slice(0, 24);
          });
        }
        if (data.checkedAt) setOnlineUpdatedAt(data.checkedAt);

        let savedCount = 0;
        if (user?.uid && items.length > 0) {
          const existingIds = new Set(dbOnlineItems.map((i) => i.slug || slugify(i.title)));
          savedCount = await saveOnlineOpportunitiesToDB(items, existingIds, query || category || '');
          if (savedCount > 0) {
            const refreshed = await fetchOnlineOpportunities(1000).catch(() => dbOnlineItems);
            setDbOnlineItems(refreshed);
          }
          const originLabel =
            sourceMode === 'google_grounding'
              ? 'via Google Search'
              : sourceMode === 'cache'
                ? 'from recent cache'
                : 'from live feeds & saved database';
          showToast(
            savedCount > 0
              ? `Found ${items.length} opportunities ${originLabel} — saved ${savedCount} new.`
              : `Found ${items.length} opportunities ${originLabel} (already saved).`
          );
        } else if (items.length > 0) {
          showToast(
            `Found ${items.length} recent opportunities. Register or sign in to save new results to the hub.`
          );
        }
        return { found: items.length, saved: savedCount, sourceMode, usedAI };
      } catch {
        return { found: 0, saved: 0, error: 'Network error while checking online sources.' };
      } finally {
        setCheckingOnline(false);
      }
    },
    [user?.uid, dbOnlineItems]
  );

  const handleToggleSave = async (opp: Opportunity) => {
    if (!user) {
      showToast('Please sign in to save opportunities and set deadline reminders.');
      try {
        await signIn();
      } catch {
        return;
      }
      return;
    }
    if (savedIds.has(opp.id)) {
      await removeSavedOpportunity(user.uid, opp.id);
      showToast('Removed from saved opportunities.');
    } else {
      await saveOpportunityBookmark(user.uid, opp);
      showToast('Saved to your dashboard with deadline reminders.');
    }
    await loadSaved();
  };

  const handleOpenOpportunity = (opp: Opportunity) => {
    navigate(`/opportunities/${opp.category.toLowerCase()}/${opp.slug}`);
  };

  const handleOpenSlug = (slug: string, category = 'grants') => {
    navigate(`/opportunities/${category.toLowerCase()}/${slug}`);
  };

  const handleRequireRegister = useCallback(
    (message = 'Create a free account to see more opportunities and full details.') => {
      showToast(message);
      navigate('/register');
    },
    [navigate]
  );

  const renderRoute = () => {
    const isAuthenticated = Boolean(user);

    if (path === '/') {
      return (
        <HomePage
          opportunities={allOpportunities}
          onlineHighlights={combinedOnlineItems}
          groundingSources={groundingSources}
          onlineLoading={onlineLoading}
          checkingOnline={checkingOnline}
          onlineUpdatedAt={effectiveUpdatedAt}
          nextRefreshAt={onlineNextRefreshAt}
          totalDbCount={allOpportunities.length}
          resources={resources}
          announcements={announcements}
          savedIds={savedIds}
          loading={loading}
          isAuthenticated={isAuthenticated}
          onCheckOnline={handleCheckOnline}
          onToggleSave={handleToggleSave}
          onOpenOpportunity={handleOpenOpportunity}
          onRequireRegister={handleRequireRegister}
          onNavigate={navigate}
        />
      );
    }

    if (path === '/opportunities') {
      return (
        <DiscoverPage
          opportunities={allOpportunities}
          groundingSources={groundingSources}
          initialCategory="All"
          initialSearch={initialSearch}
          savedIds={savedIds}
          loading={loading}
          checkingOnline={checkingOnline}
          onlineUpdatedAt={effectiveUpdatedAt}
          nextRefreshAt={onlineNextRefreshAt}
          isAuthenticated={isAuthenticated}
          onCheckOnline={handleCheckOnline}
          onToggleSave={handleToggleSave}
          onOpenOpportunity={handleOpenOpportunity}
          onRequireRegister={handleRequireRegister}
          onNavigate={navigate}
        />
      );
    }

    if (path.startsWith('/opportunities/')) {
      const parts = path.split('/').filter(Boolean);
      if (parts.length >= 3) {
        const opp = allOpportunities.find((o) => o.slug === parts[2]);
        if (opp) {
          return (
            <OpportunityDetail
              opportunity={opp}
              allOpportunities={allOpportunities}
              isSaved={savedIds.has(opp.id)}
              onToggleSave={handleToggleSave}
              onOpen={handleOpenOpportunity}
              onOpenInStudio={(prefill) => {
                setStudioPrefill(prefill);
                navigate('/ngo-studio');
              }}
              onBack={() => navigate('/opportunities')}
            />
          );
        }
        return (
          <div className="max-w-xl mx-auto px-5 py-20 text-center space-y-4">
            <h1 className="font-display text-2xl font-semibold">Opportunity not found</h1>
            <button
              type="button"
              onClick={() => navigate('/opportunities')}
              className="px-5 py-2.5 text-sm font-semibold bg-[#134E2E] text-white cursor-pointer"
            >
              Browse All Opportunities
            </button>
          </div>
        );
      }
      const rawCat = parts[1] ? decodeURIComponent(parts[1]).toLowerCase() : '';
      const catParam = !rawCat
        ? 'All'
        : rawCat === 'international-days' || rawCat === 'international days'
          ? 'International Days'
          : rawCat.charAt(0).toUpperCase() + rawCat.slice(1);
      return (
        <DiscoverPage
          opportunities={allOpportunities}
          groundingSources={groundingSources}
          initialCategory={catParam}
          initialSearch={initialSearch}
          savedIds={savedIds}
          loading={loading}
          checkingOnline={checkingOnline}
          onlineUpdatedAt={effectiveUpdatedAt}
          nextRefreshAt={onlineNextRefreshAt}
          isAuthenticated={isAuthenticated}
          onCheckOnline={handleCheckOnline}
          onToggleSave={handleToggleSave}
          onOpenOpportunity={handleOpenOpportunity}
          onRequireRegister={handleRequireRegister}
          onNavigate={navigate}
        />
      );
    }

    if (path === '/resources') {
      return (
        <ResourcesPage
          resources={resources}
          platforms={platforms}
          loading={loading}
          isAdmin={isAdmin}
          onNavigate={navigate}
        />
      );
    }
    if (path === '/ai-assistant') {
      return (
        <AIAssistantPage
          opportunities={allOpportunities}
          initialPrompt={initialSearch}
          onOpenOpportunityBySlug={handleOpenSlug}
        />
      );
    }
    if (path === '/ngo-studio') {
      return (
        <NGOStudioPage
          prefill={studioPrefill}
          onClearPrefill={() => setStudioPrefill(null)}
        />
      );
    }
    if (path === '/submit') return <SubmitOpportunityPage />;
    if (path === '/dashboard') {
      return (
        <UserDashboardPage
          opportunities={allOpportunities}
          savedItems={savedItems}
          savedIds={savedIds}
          onRefreshSaved={loadSaved}
          onToggleSave={handleToggleSave}
          onOpenOpportunity={handleOpenOpportunity}
          onOpenSlug={handleOpenSlug}
          onNavigate={navigate}
        />
      );
    }
    if (path === '/admin') {
      return (
        <AdminDashboardPage
          onDataChanged={async () => {
            await Promise.all([loadPublicData(), loadOnlineHighlights(true, true)]);
          }}
        />
      );
    }
    if (path === '/register') return <AuthPage initialMode="register" onNavigate={navigate} />;
    if (path === '/login' || path === '/signin') return <AuthPage initialMode="login" onNavigate={navigate} />;
    if (path === '/about') {
      return (
        <AboutPage
          faqs={announcements.filter((a) => a.kind === 'faq')}
          onNavigate={navigate}
        />
      );
    }
    if (path === '/privacy') return <PrivacyPolicyPage />;
    if (path === '/terms') return <TermsPage />;
    if (path === '/unsubscribe') return <UnsubscribePage />;

    return (
      <HomePage
        opportunities={allOpportunities}
        onlineHighlights={combinedOnlineItems}
        groundingSources={groundingSources}
        onlineLoading={onlineLoading}
        checkingOnline={checkingOnline}
        onlineUpdatedAt={effectiveUpdatedAt}
        nextRefreshAt={onlineNextRefreshAt}
        totalDbCount={allOpportunities.length}
        resources={resources}
        announcements={announcements}
        savedIds={savedIds}
        loading={loading}
        isAuthenticated={isAuthenticated}
        onCheckOnline={handleCheckOnline}
        onToggleSave={handleToggleSave}
        onOpenOpportunity={handleOpenOpportunity}
        onRequireRegister={handleRequireRegister}
        onNavigate={navigate}
      />
    );
  };

  return (
    <Layout currentPath={path} navigate={navigate}>
      {notice && (
        <div className="fixed top-20 right-5 z-50 bg-[#134E2E] text-white text-xs font-medium px-4 py-2.5 shadow-sm max-w-sm">
          {notice}
        </div>
      )}
      <Suspense fallback={<RouteFallback />}>
        <div key={path} className="page-enter">
          {renderRoute()}
        </div>
      </Suspense>
    </Layout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppInner />
      </AuthProvider>
    </ErrorBoundary>
  );
}
