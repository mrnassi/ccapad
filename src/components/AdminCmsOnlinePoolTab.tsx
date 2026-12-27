import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Database,
  Download,
  ExternalLink,
  Globe,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  OPPORTUNITY_CATEGORIES,
  type NigeriaEligibility,
  type OnlinePreviewOpportunity,
  type OpportunityCategory,
} from '../types';
import { auth } from '../lib/firebase';
import {
  deleteOnlineOpportunityAdmin,
  saveOnlineOpportunitiesToDB,
  saveOpportunity,
  saveOrUpdateOnlineOpportunityAdmin,
  slugify,
} from '../lib/firestoreService';
import { ConfirmActionModal } from './ConfirmActionModal';
import { MarkdownEditor } from './MarkdownEditor';

interface AdminCmsOnlinePoolTabProps {
  dbOnlineItems: OnlinePreviewOpportunity[];
  cachedOnlineItems: OnlinePreviewOpportunity[];
  flash: (msg: string) => void;
  onRefresh: () => Promise<void>;
}

const ELIGIBILITY_OPTIONS: NigeriaEligibility[] = [
  'Eligible',
  'Potentially eligible',
  'Not eligible',
  'Not specified by the source',
];

const splitCsv = (val: string, max: number) =>
  val
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, max);

const splitLines = (val: string, max: number) =>
  val
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, max);

function csvCell(v: unknown): string {
  return `"${String(v ?? '').replace(/"/g, '""')}"`;
}

function isEnriched(item: OnlinePreviewOpportunity): boolean {
  return Boolean(
    item.fullDescription?.trim() ||
      item.fundingAmount?.trim() ||
      (item.benefits && item.benefits.length > 0) ||
      (item.requiredDocuments && item.requiredDocuments.length > 0) ||
      item.applicationInstructions?.trim() ||
      item.adminNotes?.trim() ||
      (item.tags && item.tags.length > 0)
  );
}

export function AdminCmsOnlinePoolTab({
  dbOnlineItems,
  cachedOnlineItems,
  flash,
  onRefresh,
}: AdminCmsOnlinePoolTabProps) {
  const [catFilter, setCatFilter] = useState<'All' | OpportunityCategory>('All');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'db' | 'cache' | 'enriched'>('all');
  const [eligFilter, setEligFilter] = useState<'All' | NigeriaEligibility>('All');
  const [search, setSearch] = useState('');
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);

  const [editing, setEditing] = useState<Partial<OnlinePreviewOpportunity> | null>(null);
  const [isNewItem, setIsNewItem] = useState(false);
  const [countriesText, setCountriesText] = useState('');
  const [audienceText, setAudienceText] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [benefitsText, setBenefitsText] = useState('');
  const [docsText, setDocsText] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<OnlinePreviewOpportunity | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // On-demand manual Search & Save panel
  const [liveQuery, setLiveQuery] = useState('');
  const [liveCategory, setLiveCategory] = useState<'All' | OpportunityCategory>('All');
  const [runningLiveMode, setRunningLiveMode] = useState<'rss' | 'web' | 'both' | 'sync' | null>(null);
  const [liveStatus, setLiveStatus] = useState('');
  const [liveError, setLiveError] = useState('');

  // Merge Firestore saved records + server cache, preferring whichever was updated most recently
  const mergedItems = useMemo(() => {
    const dbMap = new Map<string, OnlinePreviewOpportunity>();
    for (const d of dbOnlineItems) {
      dbMap.set(d.slug || slugify(d.title), d);
    }
    const cacheMap = new Map<string, OnlinePreviewOpportunity>();
    for (const c of cachedOnlineItems) {
      cacheMap.set(c.slug || slugify(c.title), c);
    }

    const allKeys = new Set([...dbMap.keys(), ...cacheMap.keys()]);
    const result: (OnlinePreviewOpportunity & { inDb: boolean; inCache: boolean })[] = [];
    for (const key of allKeys) {
      const dbItem = dbMap.get(key);
      const cacheItem = cacheMap.get(key);
      const base = (() => {
        if (dbItem && cacheItem) {
          const dt = dbItem.updatedAt ? Date.parse(dbItem.updatedAt) : 0;
          const ct = cacheItem.updatedAt ? Date.parse(cacheItem.updatedAt) : 0;
          return ct > dt ? { ...dbItem, ...cacheItem } : { ...cacheItem, ...dbItem };
        }
        return dbItem || cacheItem!;
      })();
      result.push({
        ...base,
        slug: key,
        inDb: Boolean(dbItem),
        inCache: Boolean(cacheItem),
      });
    }
    return result.sort((a, b) => {
      const ta = Date.parse(a.updatedAt || a.discoveredAt || '') || 0;
      const tb = Date.parse(b.updatedAt || b.discoveredAt || '') || 0;
      return tb - ta;
    });
  }, [dbOnlineItems, cachedOnlineItems]);

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = { All: mergedItems.length };
    for (const c of OPPORTUNITY_CATEGORIES) map[c] = 0;
    for (const it of mergedItems) {
      map[it.category] = (map[it.category] || 0) + 1;
    }
    return map;
  }, [mergedItems]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mergedItems.filter((it) => {
      if (catFilter !== 'All' && it.category !== catFilter) return false;
      if (eligFilter !== 'All' && it.nigeriaEligibility !== eligFilter) return false;
      if (sourceFilter === 'db' && !it.inDb) return false;
      if (sourceFilter === 'cache' && it.inDb) return false;
      if (sourceFilter === 'enriched' && !isEnriched(it)) return false;
      if (q) {
        const hay = `${it.title} ${it.organisation} ${it.category} ${it.searchQuery || ''} ${it.sourceTitle || ''} ${it.shortDescription} ${(it.tags || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [mergedItems, catFilter, eligFilter, sourceFilter, search]);

  const cacheOnlyItems = useMemo(
    () => mergedItems.filter((it) => !it.inDb),
    [mergedItems]
  );

  const handleManualSearchAndSave = async (mode: 'rss' | 'web' | 'both') => {
    setLiveError('');
    setLiveStatus('');
    setRunningLiveMode(mode);
    try {
      const idToken = await auth.currentUser?.getIdToken();
      if (!idToken) throw new Error('Please sign in again to search and save.');
      const res = await fetch('/api/cms/online-items/search-now', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          mode,
          query: liveQuery.trim(),
          category: liveCategory,
          country: 'Nigeria',
        }),
      });
      const data = (await res.json()) as {
        addedItems?: OnlinePreviewOpportunity[];
        addedCount?: number;
        fetchedCount?: number;
        feedCount?: number;
        sourceBreakdown?: { sourceName: string; count: number }[];
        usedAI?: boolean;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'Search failed.');

      const addedItems = Array.isArray(data.addedItems) ? data.addedItems : [];
      let savedToDb = 0;
      if (addedItems.length > 0) {
        const existingDbSlugs = new Set(dbOnlineItems.map((i) => i.slug || slugify(i.title)));
        const label =
          liveQuery.trim() ||
          (mode === 'rss'
            ? 'Admin manual live feed refresh'
            : mode === 'both'
              ? `Admin full refresh (Feeds + Web: ${liveCategory})`
              : `Admin manual search (${liveCategory})`);
        savedToDb = await saveOnlineOpportunitiesToDB(addedItems, existingDbSlugs, label);
      }

      const breakdownText =
        data.sourceBreakdown && data.sourceBreakdown.length > 0
          ? ` Sources: ${data.sourceBreakdown.map((s) => `${s.sourceName} (${s.count})`).join(', ')}.`
          : '';
      const sourceText =
        mode === 'rss'
          ? `${data.feedCount || 0} live feeds (${data.fetchedCount || 0} items checked, 0 AI tokens)`
          : mode === 'both'
            ? `${data.feedCount || 0} live feeds + Google Web Search (${data.fetchedCount || 0} items checked)`
            : `Google Web Search (${data.fetchedCount || 0} results found)`;
      const msg =
        addedItems.length > 0
          ? `Done! Checked ${sourceText} — added ${addedItems.length} new (${savedToDb} saved directly to Firestore) for all users to see.${breakdownText}`
          : `Checked ${sourceText} — everything found is already saved in your hub.${breakdownText}`;
      setLiveStatus(msg);
      flash(
        addedItems.length > 0
          ? `Saved ${addedItems.length} new ${addedItems.length === 1 ? 'opportunity' : 'opportunities'} for users.`
          : 'No new duplicates found — hub is up to date.'
      );
      await onRefresh();
    } catch (err) {
      setLiveError(err instanceof Error ? err.message : 'Manual search failed.');
    } finally {
      setRunningLiveMode(null);
    }
  };

  const handleSyncCacheToDb = async () => {
    if (cacheOnlyItems.length === 0) return;
    setLiveError('');
    setLiveStatus('');
    setRunningLiveMode('sync');
    try {
      const existingDbSlugs = new Set(dbOnlineItems.map((i) => i.slug || slugify(i.title)));
      const saved = await saveOnlineOpportunitiesToDB(
        cacheOnlyItems,
        existingDbSlugs,
        'Admin cache-to-DB sync'
      );
      setLiveStatus(
        `Synced ${saved} ${saved === 1 ? 'item' : 'items'} from live cache into the shared Firestore database.`
      );
      flash(`Synced ${saved} items to Firestore.`);
      await onRefresh();
    } catch (err) {
      setLiveError(err instanceof Error ? err.message : 'Sync failed.');
    } finally {
      setRunningLiveMode(null);
    }
  };

  const openEditor = (item?: OnlinePreviewOpportunity) => {
    setFormError('');
    if (item) {
      setIsNewItem(false);
      setEditing(item);
      setCountriesText((item.eligibleCountries || []).join(', '));
      setAudienceText((item.targetAudience || []).join(', '));
      setTagsText((item.tags || []).join(', '));
      setBenefitsText((item.benefits || []).join('\n'));
      setDocsText((item.requiredDocuments || []).join('\n'));
    } else {
      setIsNewItem(true);
      setEditing({
        category: catFilter === 'All' ? 'Grants' : catFilter,
        nigeriaEligibility: 'Eligible',
        deadline: 'Not specified by the source',
        sourceUrl: '',
        applicationUrl: '',
        shortDescription: '',
        isOnlineLive: true,
      });
      setCountriesText('Nigeria');
      setAudienceText('NGOs, Individuals');
      setTagsText('');
      setBenefitsText('');
      setDocsText('');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.title?.trim() || editing.title.trim().length < 3) {
      setFormError('Title must be at least 3 characters.');
      return;
    }
    if (!editing?.organisation?.trim() || editing.organisation.trim().length < 2) {
      setFormError('Organisation is required.');
      return;
    }
    setFormError('');
    setSaving(true);
    try {
      const targetSlug = slugify(editing.slug || editing.title).slice(0, 120);
      const itemPayload: OnlinePreviewOpportunity = {
        id: targetSlug,
        slug: targetSlug,
        category: (editing.category as OpportunityCategory) || 'Grants',
        title: editing.title.trim().slice(0, 220),
        organisation: editing.organisation.trim().slice(0, 180),
        shortDescription: (editing.shortDescription || '').trim().slice(0, 500),
        fullDescription: editing.fullDescription?.trim() || '',
        nigeriaEligibility: editing.nigeriaEligibility || 'Not specified by the source',
        deadline: (editing.deadline || 'Not specified by the source').trim().slice(0, 60),
        sourceUrl: (editing.sourceUrl || '').trim(),
        applicationUrl: (editing.applicationUrl || editing.sourceUrl || '').trim(),
        sourceTitle: (editing.sourceTitle || '').trim(),
        searchQuery: (editing.searchQuery || (isNewItem ? 'Added by administrator' : '')).trim(),
        discoveredAt: editing.discoveredAt || new Date().toISOString(),
        groundingSources: editing.groundingSources || [],
        fundingAmount: editing.fundingAmount?.trim() || '',
        currency: editing.currency?.trim() || '',
        eligibleCountries: splitCsv(countriesText, 20),
        targetAudience: splitCsv(audienceText, 10),
        benefits: splitLines(benefitsText, 15),
        requiredDocuments: splitLines(docsText, 15),
        applicationInstructions: editing.applicationInstructions?.trim() || '',
        tags: splitCsv(tagsText, 10),
        adminNotes: editing.adminNotes?.trim() || '',
        updatedAt: new Date().toISOString(),
        isOnlineLive: true,
      };

      // 1. Update server live cache so Home / Discover reflect edits immediately
      const idToken = await auth.currentUser?.getIdToken();
      if (!idToken) throw new Error('Please sign in again to save changes.');
      const url = isNewItem
        ? '/api/cms/online-items'
        : `/api/cms/online-items/${encodeURIComponent(targetSlug)}`;
      const res = await fetch(url, {
        method: isNewItem ? 'POST' : 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify(itemPayload),
      });
      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errData.error || 'Could not update server cache.');
      }

      // 2. Sync to shared Firestore onlineOpportunities collection
      await saveOrUpdateOnlineOpportunityAdmin(itemPayload);

      flash(
        isNewItem
          ? `Added "${itemPayload.title}" to ${itemPayload.category}.`
          : `Updated "${itemPayload.title}" in both database & live cache.`
      );
      setEditing(null);
      await onRefresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const removeSingleSlug = async (item: OnlinePreviewOpportunity) => {
    const slug = item.slug || slugify(item.title);
    const idToken = await auth.currentUser?.getIdToken();
    if (idToken) {
      await fetch(`/api/cms/online-items/${encodeURIComponent(slug)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${idToken}` },
      });
    }
    await deleteOnlineOpportunityAdmin(slug, item.title);
  };

  const handlePromoteToCurated = async (item: OnlinePreviewOpportunity) => {
    await saveOpportunity({
      slug: slugify(`${item.title}-curated`),
      title: item.title,
      shortDescription: (item.shortDescription || item.title).slice(0, 400),
      fullDescription: (item.fullDescription || item.shortDescription || item.title).slice(0, 8000),
      category: item.category,
      organisation: item.organisation,
      eligibleCountries:
        item.eligibleCountries && item.eligibleCountries.length > 0
          ? item.eligibleCountries
          : item.nigeriaEligibility === 'Eligible'
            ? ['Nigeria']
            : ['Check official source'],
      nigeriaEligibility: item.nigeriaEligibility || 'Not specified by the source',
      targetAudience:
        item.targetAudience && item.targetAudience.length > 0
          ? item.targetAudience
          : ['NGOs', 'Individuals'],
      fundingAmount: item.fundingAmount || 'Not specified by the source',
      currency: item.currency || '',
      benefits: item.benefits || [],
      requiredDocuments: item.requiredDocuments || [],
      applicationInstructions: item.applicationInstructions || '',
      tags: item.tags || [],
      deadline:
        item.deadline && item.deadline !== 'Not specified by the source' ? item.deadline : '',
      sourceUrl: item.sourceUrl || '',
      applicationUrl: item.applicationUrl || item.sourceUrl || '',
      verificationStatus: item.sourceUrl ? 'Verified' : 'Needs review',
      status: 'Open',
      featured: false,
      published: true,
      isDemo: false,
      dateDiscovered: item.discoveredAt ? item.discoveredAt.slice(0, 10) : new Date().toISOString().slice(0, 10),
      lastCheckedDate: new Date().toISOString().slice(0, 10),
    });
    flash(`Promoted "${item.title}" to Curated Opportunities.`);
    await onRefresh();
  };

  const handleExportCsv = () => {
    const header = [
      'Category',
      'Title',
      'Organisation',
      'Nigeria Eligibility',
      'Deadline',
      'Funding Amount',
      'Currency',
      'Search Query',
      'Saved In DB',
      'Source URL',
      'Application URL',
    ];
    const rows = filtered.map((it) =>
      [
        it.category,
        it.title,
        it.organisation,
        it.nigeriaEligibility,
        it.deadline,
        it.fundingAmount || '',
        it.currency || '',
        it.searchQuery || '',
        it.inDb ? 'Yes' : 'Cache only',
        it.sourceUrl,
        it.applicationUrl,
      ]
        .map(csvCell)
        .join(',')
    );
    const blob = new Blob([[header.map(csvCell).join(','), ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ccapad-searched-saved-${catFilter.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    flash(`Exported ${filtered.length} searched & saved items.`);
  };

  const allFilteredSelected =
    filtered.length > 0 && filtered.every((it) => selectedSlugs.includes(it.slug || it.id));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#171C19]">
            Searched &amp; Saved Contents by Category
          </h2>
          <p className="text-xs text-[#525C55] mt-0.5">
            Inspect every live-feed and web-searched opportunity saved across all categories. Edit, enrich with extra details, promote to curated, or remove items permanently.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-[#D4CFC4] bg-white text-[#171C19] hover:border-[#134E2E] disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button
            type="button"
            onClick={() => openEditor()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Item
          </button>
        </div>
      </div>

      {/* On-Demand Manual Search & Save Panel */}
      <div className="bg-white border border-[#134E2E]/40 p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#171C19]">
              Search &amp; Save Live Opportunities Now
            </h3>
            <p className="text-xs text-[#525C55] mt-0.5">
              Even without waiting for automatic updates, you can fetch live feeds or search the web anytime and save new listings straight for all users to see.
            </p>
          </div>
          {cacheOnlyItems.length > 0 && (
            <button
              type="button"
              disabled={runningLiveMode !== null}
              onClick={() => void handleSyncCacheToDb()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold border border-[#134E2E] text-[#134E2E] bg-[#F2F5F2] hover:bg-[#E4EDE7] disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <Database className="w-3.5 h-3.5" />
              {runningLiveMode === 'sync'
                ? 'Syncing...'
                : `Sync ${cacheOnlyItems.length} Cache-Only to DB`}
            </button>
          )}
        </div>

        <div className="space-y-2.5">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-9 flex items-center border border-[#D4CFC4] bg-[#FAF9F6] px-3 focus-within:border-[#134E2E] focus-within:bg-white">
              <Search className="w-3.5 h-3.5 text-[#758079] mr-2 shrink-0" />
              <input
                type="text"
                value={liveQuery}
                onChange={(e) => setLiveQuery(e.target.value)}
                placeholder="Optional keyword (e.g. climate grants for Nigerian NGOs)"
                className="w-full py-2 text-xs bg-transparent focus:outline-none"
              />
            </div>
            <select
              aria-label="Category for live search"
              value={liveCategory}
              onChange={(e) => setLiveCategory(e.target.value as 'All' | OpportunityCategory)}
              className="md:col-span-3 border border-[#D4CFC4] bg-white px-2.5 py-2 text-xs"
            >
              <option value="All">All categories</option>
              {OPPORTUNITY_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={runningLiveMode !== null}
              onClick={() => void handleManualSearchAndSave('rss')}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold border border-[#134E2E] text-[#134E2E] bg-white hover:bg-[#F2F5F2] disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${runningLiveMode === 'rss' ? 'animate-spin' : ''}`}
              />
              {runningLiveMode === 'rss' ? 'Fetching...' : 'Fetch Feeds (Free)'}
            </button>
            <button
              type="button"
              disabled={runningLiveMode !== null}
              onClick={() => void handleManualSearchAndSave('web')}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5" />
              {runningLiveMode === 'web' ? 'Searching...' : 'Search Web & Save'}
            </button>
            <button
              type="button"
              disabled={runningLiveMode !== null}
              onClick={() => void handleManualSearchAndSave('both')}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold border border-[#134E2E] bg-[#F2F5F2] text-[#134E2E] hover:bg-[#E4ECE6] disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {runningLiveMode === 'both' ? 'Syncing all...' : 'Fetch All (Feeds + Web)'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="text-[#525C55] mr-1">Quick ideas:</span>
          {[
            ['Grants', 'Grants for grassroots NGOs in Nigeria'],
            ['Scholarships', 'Fully funded scholarships for Nigerians 2026 2027'],
            ['Jobs', 'Humanitarian and NGO jobs in Nigeria'],
            ['Fellowships', 'Fellowships for African youth and civil society'],
            ['Training', 'Free online training courses for NGO staff'],
            ['Calls', 'Calls for proposals and consultancy Nigeria'],
          ].map(([cat, q]) => (
            <button
              key={q}
              type="button"
              onClick={() => {
                setLiveCategory(cat as OpportunityCategory);
                setLiveQuery(q);
              }}
              className="px-2 py-1 border border-[#E3E0D8] bg-[#FAF9F6] text-[#3F4842] hover:border-[#134E2E] hover:text-[#134E2E] cursor-pointer"
            >
              {cat}: {q.split(' ').slice(0, 3).join(' ')}…
            </button>
          ))}
        </div>

        {liveStatus && (
          <div className="bg-[#F2F5F2] border border-[#134E2E] px-3.5 py-2 text-xs text-[#134E2E] font-medium">
            {liveStatus}
          </div>
        )}
        {liveError && (
          <div className="bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2 text-xs text-[#991B1B]">
            {liveError}
          </div>
        )}
      </div>

      {/* Category Switcher with Live Counts */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(['All', ...OPPORTUNITY_CATEGORIES] as ('All' | OpportunityCategory)[]).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              setCatFilter(cat);
              setSelectedSlugs([]);
            }}
            className={`px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              catFilter === cat
                ? 'bg-[#134E2E] text-white'
                : 'bg-white border border-[#E3E0D8] text-[#525C55] hover:border-[#134E2E]'
            }`}
          >
            {cat} <span className="font-mono opacity-80">({categoryCounts[cat] || 0})</span>
          </button>
        ))}
      </div>

      {/* Editor (Edit / Add Extra Information / Add New) */}
      {editing && (
        <form onSubmit={handleSave} className="bg-white border border-[#134E2E] p-6 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-[#ECE9E1]">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#171C19]">
                {isNewItem ? 'Add New Item to Pool' : 'Edit & Enrich Searched / Saved Content'}
              </h3>
              <p className="text-[11px] text-[#525C55]">
                Changes sync immediately to both the live hub cache and the shared Firestore database.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-xs text-[#525C55] hover:text-[#171C19] cursor-pointer"
            >
              Cancel
            </button>
          </div>

          {formError && (
            <div className="bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2 text-xs text-[#991B1B]">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">Title *</label>
              <input
                required
                minLength={3}
                maxLength={220}
                value={editing.title || ''}
                onChange={(e) => setEditing((p) => ({ ...p, title: e.target.value }))}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">Category</label>
              <select
                value={editing.category || 'Grants'}
                onChange={(e) =>
                  setEditing((p) => ({ ...p, category: e.target.value as OpportunityCategory }))
                }
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm bg-white"
              >
                {OPPORTUNITY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Organisation *
              </label>
              <input
                required
                minLength={2}
                maxLength={180}
                value={editing.organisation || ''}
                onChange={(e) => setEditing((p) => ({ ...p, organisation: e.target.value }))}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Nigeria Eligibility
              </label>
              <select
                value={editing.nigeriaEligibility || 'Not specified by the source'}
                onChange={(e) =>
                  setEditing((p) => ({
                    ...p,
                    nigeriaEligibility: e.target.value as NigeriaEligibility,
                  }))
                }
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm bg-white"
              >
                {ELIGIBILITY_OPTIONS.map((el) => (
                  <option key={el} value={el}>
                    {el}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">Deadline</label>
              <input
                maxLength={60}
                placeholder="YYYY-MM-DD or Rolling"
                value={editing.deadline || ''}
                onChange={(e) => setEditing((p) => ({ ...p, deadline: e.target.value }))}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Funding Amount (extra info)
              </label>
              <input
                maxLength={120}
                placeholder="e.g. $10,000 - $50,000"
                value={editing.fundingAmount || ''}
                onChange={(e) => setEditing((p) => ({ ...p, fundingAmount: e.target.value }))}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">Currency</label>
              <input
                maxLength={20}
                placeholder="USD / NGN / GBP / EUR"
                value={editing.currency || ''}
                onChange={(e) => setEditing((p) => ({ ...p, currency: e.target.value }))}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Tags (comma-separated)
              </label>
              <input
                placeholder="youth, abuja, peacebuilding"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Source URL (https://...)
              </label>
              <input
                type="url"
                value={editing.sourceUrl || ''}
                onChange={(e) => setEditing((p) => ({ ...p, sourceUrl: e.target.value }))}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Application URL (https://...)
              </label>
              <input
                type="url"
                value={editing.applicationUrl || ''}
                onChange={(e) => setEditing((p) => ({ ...p, applicationUrl: e.target.value }))}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Source Label / Search Tag
              </label>
              <input
                maxLength={220}
                value={editing.sourceTitle || ''}
                onChange={(e) => setEditing((p) => ({ ...p, sourceTitle: e.target.value }))}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Eligible Countries (comma-separated)
              </label>
              <input
                value={countriesText}
                onChange={(e) => setCountriesText(e.target.value)}
                placeholder="Nigeria, Ghana, Sub-Saharan Africa"
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Target Audience (comma-separated)
              </label>
              <input
                value={audienceText}
                onChange={(e) => setAudienceText(e.target.value)}
                placeholder="Grassroots NGOs, Women-led CBOs, Master's students"
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[11px] text-[#525C55] mb-1">
              <span className="font-medium">Short Summary</span>
              <span className="font-mono tabular-nums">{(editing.shortDescription || '').length}/500</span>
            </div>
            <textarea
              rows={2}
              maxLength={500}
              value={editing.shortDescription || ''}
              onChange={(e) => setEditing((p) => ({ ...p, shortDescription: e.target.value }))}
              className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
            />
          </div>

          <MarkdownEditor
            label="Full Description / Added Information (shown on public detail page)"
            value={editing.fullDescription || ''}
            onChange={(val) => setEditing((p) => ({ ...p, fullDescription: val }))}
            maxLength={8000}
            rows={6}
            placeholder="Add verified context, Nigerian eligibility guidance, selection tips, or extra details discovered during review..."
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Benefits (one per line)
              </label>
              <textarea
                rows={3}
                value={benefitsText}
                onChange={(e) => setBenefitsText(e.target.value)}
                placeholder={'Up to $25,000 grant\nTechnical mentoring'}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Required Documents (one per line)
              </label>
              <textarea
                rows={3}
                value={docsText}
                onChange={(e) => setDocsText(e.target.value)}
                placeholder={'CAC certificate\nConcept note\nBudget breakdown'}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Application Instructions (public)
              </label>
              <textarea
                rows={2}
                maxLength={2500}
                value={editing.applicationInstructions || ''}
                onChange={(e) =>
                  setEditing((p) => ({ ...p, applicationInstructions: e.target.value }))
                }
                className="w-full border border-[#D4CFC4] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Internal Admin Notes (private)
              </label>
              <textarea
                rows={2}
                maxLength={1500}
                placeholder="Notes for reviewers (not shown on public listing)..."
                value={editing.adminNotes || ''}
                onChange={(e) => setEditing((p) => ({ ...p, adminNotes: e.target.value }))}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#ECE9E1]">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 text-xs border border-[#D4CFC4] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving...' : isNewItem ? 'Add Item' : 'Save Changes'}
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter Row */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="sm:col-span-5 flex items-center bg-white border border-[#D4CFC4] px-3">
          <Search className="w-3.5 h-3.5 text-[#758079] mr-2 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search saved title, org, query, or tag..."
            className="w-full py-2 text-xs bg-transparent focus:outline-none"
          />
        </div>
        <select
          aria-label="Filter by source"
          value={sourceFilter}
          onChange={(e) =>
            setSourceFilter(e.target.value as 'all' | 'db' | 'cache' | 'enriched')
          }
          className="sm:col-span-3 border border-[#D4CFC4] bg-white px-2.5 py-2 text-xs"
        >
          <option value="all">All items ({mergedItems.length})</option>
          <option value="db">Saved in Firestore DB</option>
          <option value="cache">Live feed / cache only</option>
          <option value="enriched">Admin-enriched / edited</option>
        </select>
        <select
          aria-label="Filter by Nigeria eligibility"
          value={eligFilter}
          onChange={(e) => setEligFilter(e.target.value as 'All' | NigeriaEligibility)}
          className="sm:col-span-4 border border-[#D4CFC4] bg-white px-2.5 py-2 text-xs"
        >
          <option value="All">All Nigeria eligibility</option>
          {ELIGIBILITY_OPTIONS.map((el) => (
            <option key={el} value={el}>
              {el}
            </option>
          ))}
        </select>
      </div>

      {/* Bulk Action Bar */}
      {selectedSlugs.length > 0 && (
        <div className="bg-[#FAF9F6] border border-[#134E2E] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="font-semibold text-[#171C19]">
            {selectedSlugs.length} item{selectedSlugs.length === 1 ? '' : 's'} selected
          </span>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setSelectedSlugs([])}
              className="text-[#525C55] hover:text-[#171C19] cursor-pointer"
            >
              Clear selection
            </button>
            <button
              type="button"
              onClick={() => setBulkDeleteOpen(true)}
              className="font-semibold text-[#991B1B] inline-flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Remove Selected
            </button>
          </div>
        </div>
      )}

      {/* Results Table */}
      <div className="overflow-x-auto bg-white border border-[#E3E0D8]">
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="bg-[#F2F5F2] border-b border-[#E3E0D8]">
              <th className="p-3 w-8">
                <input
                  type="checkbox"
                  aria-label="Select all visible items"
                  checked={allFilteredSelected}
                  onChange={(e) =>
                    setSelectedSlugs(
                      e.target.checked ? filtered.map((it) => it.slug || it.id) : []
                    )
                  }
                  className="accent-[#134E2E]"
                />
              </th>
              <th className="p-3">Opportunity</th>
              <th className="p-3">Category</th>
              <th className="p-3">Deadline</th>
              <th className="p-3">Storage</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ECE9E1]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-[#525C55]">
                  No searched or saved items match your filters.
                </td>
              </tr>
            ) : (
              filtered.map((it) => {
                const key = it.slug || it.id;
                const enriched = isEnriched(it);
                return (
                  <tr key={key} className="hover:bg-[#FCFBF8]">
                    <td className="p-3 align-top">
                      <input
                        type="checkbox"
                        aria-label={`Select ${it.title}`}
                        checked={selectedSlugs.includes(key)}
                        onChange={(e) =>
                          setSelectedSlugs((prev) =>
                            e.target.checked ? [...prev, key] : prev.filter((s) => s !== key)
                          )
                        }
                        className="accent-[#134E2E]"
                      />
                    </td>
                    <td className="p-3 max-w-[300px]">
                      <p className="font-semibold text-[#171C19] leading-snug">{it.title}</p>
                      <p className="text-[11px] text-[#525C55] truncate mt-0.5">
                        {it.organisation} · {it.nigeriaEligibility}
                        {it.fundingAmount ? ` · ${it.fundingAmount}` : ''}
                      </p>
                      {it.searchQuery && (
                        <p className="text-[10px] text-[#758079] truncate mt-0.5">
                          Source/query: {it.searchQuery}
                        </p>
                      )}
                    </td>
                    <td className="p-3 whitespace-nowrap">{it.category}</td>
                    <td className="p-3 whitespace-nowrap font-mono tabular-nums text-[#3F4842]">
                      {it.deadline === 'Not specified by the source' ? '—' : it.deadline}
                    </td>
                    <td className="p-3 whitespace-nowrap text-[11px]">
                      <div className="flex flex-col gap-0.5">
                        <span className={it.inDb ? 'text-[#134E2E] font-medium' : 'text-[#525C55]'}>
                          {it.inDb ? 'Firestore DB' : 'Cache only'}
                        </span>
                        {enriched && (
                          <span className="inline-flex items-center gap-0.5 text-[#B45309] font-medium">
                            <Sparkles className="w-3 h-3" /> Enriched
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-3 text-right whitespace-nowrap space-x-2.5">
                      {it.sourceUrl && /^https?:\/\//i.test(it.sourceUrl) && (
                        <a
                          href={it.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Open official source"
                          className="inline-flex items-center text-[#525C55] hover:text-[#134E2E]"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => void handlePromoteToCurated(it)}
                        title="Promote to Curated Opportunities"
                        className="inline-flex items-center gap-0.5 text-[#525C55] hover:text-[#134E2E] font-medium cursor-pointer"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" /> Curate
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditor(it)}
                        className="text-[#134E2E] font-semibold cursor-pointer"
                      >
                        Edit / Add Info
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(it)}
                        className="text-[#991B1B] cursor-pointer"
                        title="Remove from hub"
                      >
                        <Trash2 className="w-3.5 h-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Single Delete Confirm */}
      <ConfirmActionModal
        open={Boolean(deleteTarget)}
        title="Remove Searched / Saved Item?"
        message={`This removes "${deleteTarget?.title || ''}" from both the live hub cache and the shared Firestore database. Future automatic RSS syncs will skip re-adding it.`}
        confirmLabel="Remove Item"
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setDeleting(true);
          try {
            await removeSingleSlug(deleteTarget);
            setSelectedSlugs((prev) =>
              prev.filter((s) => s !== (deleteTarget.slug || deleteTarget.id))
            );
            flash(`Removed "${deleteTarget.title}".`);
            setDeleteTarget(null);
            await onRefresh();
          } finally {
            setDeleting(false);
          }
        }}
      />

      {/* Bulk Delete Confirm */}
      <ConfirmActionModal
        open={bulkDeleteOpen}
        title={`Remove ${selectedSlugs.length} Selected Items?`}
        message="This removes all selected opportunities from both the live hub cache and the shared Firestore database."
        confirmLabel="Remove Selected"
        busy={deleting}
        onCancel={() => setBulkDeleteOpen(false)}
        onConfirm={async () => {
          setDeleting(true);
          try {
            for (const slug of selectedSlugs) {
              const target = mergedItems.find((it) => (it.slug || it.id) === slug);
              if (target) {
                await removeSingleSlug(target);
              }
            }
            flash(`Removed ${selectedSlugs.length} items.`);
            setSelectedSlugs([]);
            setBulkDeleteOpen(false);
            await onRefresh();
          } finally {
            setDeleting(false);
          }
        }}
      />
    </div>
  );
}
