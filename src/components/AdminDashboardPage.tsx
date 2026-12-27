import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Check, ExternalLink, Plus, Search, X } from 'lucide-react';
import {
  OPPORTUNITY_CATEGORIES,
  type AIDiscovery,
  type AnalyticsEventItem,
  type AnnouncementItem,
  type AuditLogItem,
  type DiscoverySchedule,
  type ExternalSubmission,
  type NewsletterCampaign,
  type NewsletterSubscriber,
  type OnlinePreviewOpportunity,
  type Opportunity,
  type OpportunityCategory,
  type OpportunityReport,
  type PlatformItem,
  type ResourceItem,
  type UserProfile,
  type UserRole,
} from '../types';
import { useAuth } from '../context/AuthContext';
import { auth } from '../lib/firebase';
import {
  deleteDiscoverySchedule,
  fetchAIDiscoveries,
  fetchAllAnnouncementsAdmin,
  fetchAllOpportunitiesAdmin,
  fetchAllPlatformsAdmin,
  fetchAllResourcesAdmin,
  fetchAllUsersAdmin,
  fetchAnalyticsEventsAdmin,
  fetchAuditLogsAdmin,
  fetchCampaignsAdmin,
  fetchDiscoverySchedules,
  fetchOnlineOpportunities,
  fetchReportsAdmin,
  fetchSubmissionsAdmin,
  fetchSubscribersAdmin,
  removeAllDemoRecords,
  saveAIDiscovery,
  saveDiscoverySchedule,
  saveNewsletterCampaign,
  saveOpportunity,
  seedDemoContent,
  slugify,
  toggleUserSuspension,
  updateAIDiscoveryStatus,
  updateReportStatus,
  updateSubmissionStatus,
  updateUserRoleSuperAdmin,
} from '../lib/firestoreService';
import { AdminCmsOnlinePoolTab } from './AdminCmsOnlinePoolTab';
import { AdminCmsOpportunitiesTab } from './AdminCmsOpportunitiesTab';
import { AdminCmsPlatformsTab } from './AdminCmsPlatformsTab';
import { AdminCmsPostsTab } from './AdminCmsPostsTab';
import { AdminCmsResourcesTab, type UploadedCmsFile } from './AdminCmsResourcesTab';

type AdminTab =
  | 'overview'
  | 'online'
  | 'discovery'
  | 'opportunities'
  | 'submissions'
  | 'resources'
  | 'platforms'
  | 'posts'
  | 'newsletter'
  | 'users'
  | 'audit';

export function AdminDashboardPage({ onDataChanged }: { onDataChanged: () => Promise<void> }) {
  const { user, isAdmin, isSuperAdmin, isSigningIn, role, signIn } = useAuth();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  // Admin datasets
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [onlineItems, setOnlineItems] = useState<OnlinePreviewOpportunity[]>([]);
  const [cachedOnlineItems, setCachedOnlineItems] = useState<OnlinePreviewOpportunity[]>([]);
  const [discoveries, setDiscoveries] = useState<AIDiscovery[]>([]);
  const [schedules, setSchedules] = useState<DiscoverySchedule[]>([]);
  const [submissions, setSubmissions] = useState<ExternalSubmission[]>([]);
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [platforms, setPlatforms] = useState<PlatformItem[]>([]);
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [campaigns, setCampaigns] = useState<NewsletterCampaign[]>([]);
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [reports, setReports] = useState<OpportunityReport[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsEventItem[]>([]);

  // AI Discovery form
  const [discQuery, setDiscQuery] = useState('Grants for small grassroots NGOs in Nigeria peacebuilding youth');
  const [discCategory, setDiscCategory] = useState('Grants');
  const [discCountry, setDiscCountry] = useState('Nigeria');
  const [runningDiscovery, setRunningDiscovery] = useState(false);
  const [discError, setDiscError] = useState('');
  const [schedName, setSchedName] = useState('');
  const [schedFreq, setSchedFreq] = useState<'daily' | 'weekly' | 'manual'>('weekly');

  // CMS uploaded media & site posts state
  const [uploadedFiles, setUploadedFiles] = useState<UploadedCmsFile[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);

  // Newsletter Composer
  const [nlSubject, setNlSubject] = useState('');
  const [nlBody, setNlBody] = useState('');
  const [draftingNl, setDraftingNl] = useState(false);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [opps, online, disc, sched, subs, res, plats, anns, nsub, ncamp, usrs, reps, logs, evts] =
        await Promise.all([
          fetchAllOpportunitiesAdmin(),
          fetchOnlineOpportunities(1000).catch(() => [] as OnlinePreviewOpportunity[]),
          fetchAIDiscoveries(),
          fetchDiscoverySchedules(),
          fetchSubmissionsAdmin(),
          fetchAllResourcesAdmin(),
          fetchAllPlatformsAdmin().catch(() => [] as PlatformItem[]),
          fetchAllAnnouncementsAdmin().catch(() => [] as AnnouncementItem[]),
          fetchSubscribersAdmin(),
          fetchCampaignsAdmin(),
          fetchAllUsersAdmin(),
          fetchReportsAdmin(),
          fetchAuditLogsAdmin(),
          fetchAnalyticsEventsAdmin(),
        ]);
      setOpportunities(opps);
      setOnlineItems(online);
      setDiscoveries(disc);
      setSchedules(sched);
      setSubmissions(subs);
      setResources(res);
      setPlatforms(plats);
      setAnnouncements(anns);
      setSubscribers(nsub);
      setCampaigns(ncamp);
      setUsersList(usrs);
      setReports(reps);
      setAuditLogs(logs);
      setAnalytics(evts);

      // Load CMS uploaded files library & live server online pool using admin ID token
      const idToken = await auth.currentUser?.getIdToken().catch(() => '');
      if (idToken) {
        const [filesRes, poolRes] = await Promise.all([
          fetch('/api/cms/uploads', { headers: { Authorization: `Bearer ${idToken}` } }).catch(() => null),
          fetch('/api/cms/online-items', { headers: { Authorization: `Bearer ${idToken}` } }).catch(() => null),
        ]);
        if (filesRes && filesRes.ok) {
          const filesData = (await filesRes.json()) as { files?: UploadedCmsFile[] };
          setUploadedFiles(Array.isArray(filesData.files) ? filesData.files : []);
        }
        if (poolRes && poolRes.ok) {
          const poolData = (await poolRes.json()) as { items?: OnlinePreviewOpportunity[] };
          setCachedOnlineItems(Array.isArray(poolData.items) ? poolData.items : []);
        }
      }
    } catch (err) {
      console.error('Admin load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin && user) {
      loadAll();
    } else {
      setLoading(false);
    }
  }, [isAdmin, user]);

  const uniqueOnlinePool = useMemo(() => {
    const map = new Map<string, OnlinePreviewOpportunity>();
    for (const item of [...cachedOnlineItems, ...onlineItems]) {
      const k = item.slug || slugify(item.title);
      if (!map.has(k)) map.set(k, item);
    }
    return Array.from(map.values());
  }, [cachedOnlineItems, onlineItems]);

  const categoryChartData = useMemo(() => {
    return OPPORTUNITY_CATEGORIES.map((cat) => ({
      category: cat,
      count:
        opportunities.filter((o) => o.category === cat).length +
        uniqueOnlinePool.filter((o) => o.category === cat).length,
    }));
  }, [opportunities, uniqueOnlinePool]);

  const eventChartData = useMemo(() => {
    const counts: Record<string, number> = {};
    analytics.forEach((e) => {
      counts[e.eventType] = (counts[e.eventType] || 0) + 1;
    });
    return ['view', 'click', 'search', 'download', 'ai_query', 'save'].map((k) => ({
      event: k.replace('_', ' '),
      total: counts[k] || 0,
    }));
  }, [analytics]);

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-5 py-20 text-center space-y-5">
        <h1 className="font-display text-3xl font-semibold text-[#171C19]">Administrator Portal</h1>
        <p className="text-sm text-[#525C55]">Sign in with an authorised CCAPAD administrator account.</p>
        <button
          type="button"
          disabled={isSigningIn}
          onClick={() => void signIn()}
          className="px-6 py-3 text-sm font-semibold bg-[#134E2E] text-white disabled:opacity-60 cursor-pointer"
        >
          {isSigningIn ? 'Signing in...' : 'Sign in with Google'}
        </button>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-5 py-20 text-center space-y-3">
        <h1 className="font-display text-2xl font-semibold text-[#991B1B]">Restricted Access</h1>
        <p className="text-sm text-[#525C55]">
          Your account ({user.email}) does not currently have administrator permissions. Contact the
          CCAPAD Super Admin to request access.
        </p>
      </div>
    );
  }

  const handleRunDiscovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setDiscError('');
    setRunningDiscovery(true);
    try {
      const res = await fetch('/api/ai/discover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: discQuery,
          category: discCategory,
          country: discCountry,
          existingTitles: opportunities.map((o) => o.title).slice(0, 60),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Discovery search failed.');

      const items = data.discoveries || [];
      for (const item of items) {
        await saveAIDiscovery({
          query: discQuery,
          title: item.title,
          organisation: item.organisation,
          category: item.category,
          description: item.description,
          eligibleCountries: item.eligibleCountries || [],
          nigeriaEligibility: item.nigeriaEligibility || 'Not specified by the source',
          applicantType: item.applicantType || [],
          fundingAmount: item.fundingAmount || 'Not specified by the source',
          currency: item.currency || '',
          deadline: item.deadline || 'Not specified by the source',
          applicationUrl: item.applicationUrl || '',
          sourceUrl: item.sourceUrl || '',
          sourceTitle: item.sourceTitle || '',
          recommendedVerification: item.recommendedVerification || 'Needs review',
          requirements: item.requirements || [],
          benefits: item.benefits || [],
          groundingSources: item.groundingSources || [],
          duplicateAlert: item.duplicateAlert || '',
          reviewStatus: 'pending_review',
        });
      }
      flash(`Found ${items.length} candidates — added to pending review queue.`);
      await loadAll();
    } catch (err) {
      setDiscError(err instanceof Error ? err.message : 'Discovery failed.');
    } finally {
      setRunningDiscovery(false);
    }
  };

  const handleApproveDiscovery = async (d: AIDiscovery) => {
    await saveOpportunity({
      slug: slugify(`${d.title}-${Date.now().toString().slice(-4)}`),
      title: d.title,
      shortDescription: d.description.slice(0, 380),
      fullDescription: d.description,
      category: (OPPORTUNITY_CATEGORIES.includes(d.category as OpportunityCategory)
        ? d.category
        : 'Grants') as OpportunityCategory,
      organisation: d.organisation,
      eligibleCountries: d.eligibleCountries || ['Nigeria'],
      nigeriaEligibility:
        d.nigeriaEligibility === 'Eligible' ||
        d.nigeriaEligibility === 'Potentially eligible' ||
        d.nigeriaEligibility === 'Not eligible'
          ? d.nigeriaEligibility
          : 'Not specified by the source',
      targetAudience: d.applicantType || [],
      fundingAmount: d.fundingAmount || 'Not specified by the source',
      currency: d.currency || '',
      deadline: d.deadline === 'Not specified by the source' ? '' : d.deadline || '',
      sourceUrl: d.sourceUrl || '',
      applicationUrl: d.applicationUrl || d.sourceUrl || '',
      benefits: d.benefits || [],
      requiredDocuments: d.requirements || [],
      verificationStatus: d.sourceUrl ? 'Official source cited' : 'Verified',
      status: 'Open',
      featured: false,
      published: true,
      isDemo: false,
      dateDiscovered: new Date().toISOString().slice(0, 10),
      lastCheckedDate: new Date().toISOString().slice(0, 10),
    });
    await updateAIDiscoveryStatus(d.id, 'approved', 'Approved and published by administrator');
    flash(`Approved & published "${d.title}".`);
    await loadAll();
    await onDataChanged();
  };

  const handleApproveSubmission = async (s: ExternalSubmission) => {
    await saveOpportunity({
      slug: slugify(`${s.title}-${Date.now().toString().slice(-4)}`),
      title: s.title,
      shortDescription: s.description.slice(0, 380),
      fullDescription: s.description,
      category: s.category,
      organisation: s.organisation,
      eligibleCountries: s.eligibleCountries ? s.eligibleCountries.split(',').map((c) => c.trim()) : ['Nigeria'],
      nigeriaEligibility: 'Potentially eligible',
      deadline: s.deadline || '',
      sourceUrl: s.officialWebsite,
      applicationUrl: s.applicationUrl,
      verificationStatus: 'Verified',
      status: 'Open',
      featured: false,
      published: true,
      isDemo: false,
      lastCheckedDate: new Date().toISOString().slice(0, 10),
    });
    await updateSubmissionStatus(s.id, 'approved', 'Approved and published');
    flash(`Approved submission "${s.title}".`);
    await loadAll();
    await onDataChanged();
  };

  const refreshCmsAndSite = async () => {
    await loadAll();
    await onDataChanged();
  };

  const handleGenerateNewsletter = async () => {
    const selected = opportunities.filter((o) => o.published).slice(0, 6);
    if (!selected.length) {
      flash('Publish at least one opportunity first.');
      return;
    }
    setDraftingNl(true);
    try {
      const res = await fetch('/api/ai/newsletter-draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          opportunities: selected.map((o) => ({
            title: o.title,
            organisation: o.organisation,
            category: o.category,
            deadline: o.deadline || 'Not specified',
            shortDescription: o.shortDescription,
            applicationUrl: o.applicationUrl || '',
          })),
          featuredResourceTitle: resources[0]?.title,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not draft digest.');
      setNlSubject(data.subject);
      setNlBody(data.bodyMarkdown);
      flash('AI newsletter draft generated.');
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Failed to draft newsletter.');
    } finally {
      setDraftingNl(false);
    }
  };

  const pendingDiscoveries = discoveries.filter((d) => d.reviewStatus === 'pending_review');
  const pendingSubs = submissions.filter((s) => s.status === 'pending_review');
  const demoCount = opportunities.filter((o) => o.isDemo).length;

  return (
    <div className="max-w-7xl mx-auto px-5 md:px-8 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E3E0D8] mb-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#134E2E] mb-1">
            Role: {role.replace('_', ' ')}
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#171C19]">
            CCAPAD Administrator Dashboard
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={async () => {
              const res = await seedDemoContent();
              flash(`Loaded ${res.opportunities} sample opportunities & ${res.resources} NGO resources.`);
              await loadAll();
              await onDataChanged();
            }}
            className="px-3.5 py-2 text-xs font-semibold border border-[#134E2E] text-[#134E2E] bg-white hover:bg-[#F2F5F2] cursor-pointer"
          >
            Seed Preview Data
          </button>
          {demoCount > 0 && (
            <button
              type="button"
              onClick={async () => {
                const count = await removeAllDemoRecords();
                flash(`Removed ${count} demonstration records.`);
                await loadAll();
                await onDataChanged();
              }}
              className="px-3.5 py-2 text-xs font-semibold border border-[#991B1B] text-[#991B1B] bg-white cursor-pointer"
            >
              Clear Demo Data ({demoCount})
            </button>
          )}
        </div>
      </div>

      {toast && (
        <div className="mb-6 bg-[#F2F5F2] border border-[#134E2E] px-4 py-2.5 text-xs font-medium text-[#134E2E]">
          {toast}
        </div>
      )}

      {/* Admin Navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-4 mb-6 border-b border-[#E3E0D8]">
        {(
          [
            ['overview', 'Overview'],
            ['online', `Searched & Saved (${uniqueOnlinePool.length})`],
            ['discovery', `AI Discovery (${pendingDiscoveries.length})`],
            ['opportunities', `Opportunities (${opportunities.length})`],
            ['submissions', `Submissions (${pendingSubs.length})`],
            ['resources', `Resources (${resources.length})`],
            ['platforms', `Platforms (${platforms.length})`],
            ['posts', `Content & Posts (${announcements.length})`],
            ['newsletter', `Newsletter (${subscribers.length})`],
            ['users', `Users (${usersList.length})`],
            ['audit', 'Reports & Audit'],
          ] as [AdminTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              tab === id
                ? 'bg-[#134E2E] text-white'
                : 'bg-white border border-[#E3E0D8] text-[#525C55] hover:border-[#134E2E]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-16 text-center text-sm text-[#525C55]">Loading administrator workspace...</div>
      ) : (
        <>
          {/* OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-8">
              {/* CMS Quick Actions */}
              <div className="bg-white border border-[#E3E0D8] p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#171C19]">
                    CMS Quick Actions
                  </h2>
                  <p className="text-xs text-[#525C55]">
                    {resources.length} resources · {uploadedFiles.length} uploaded files ·{' '}
                    {announcements.filter((a) => a.active).length} live site posts
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setTab('online')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] cursor-pointer"
                  >
                    Manage Searched &amp; Saved ({uniqueOnlinePool.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('opportunities')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-[#134E2E] text-[#134E2E] bg-white hover:bg-[#F2F5F2] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Curated Opportunities
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('resources')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-[#134E2E] text-[#134E2E] bg-white hover:bg-[#F2F5F2] cursor-pointer"
                  >
                    Upload Resource
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('platforms')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-[#134E2E] text-[#134E2E] bg-white hover:bg-[#F2F5F2] cursor-pointer"
                  >
                    Post Platform
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('posts')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-[#D4CFC4] text-[#171C19] bg-white hover:border-[#134E2E] cursor-pointer"
                  >
                    Post Notice / FAQ
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  ['Curated Opportunities', opportunities.length],
                  ['Searched & Saved Pool', uniqueOnlinePool.length],
                  ['Published Curated', opportunities.filter((o) => o.published).length],
                  ['Pending AI Queue', pendingDiscoveries.length],
                  ['Resources & Guides', resources.length],
                  ['Uploaded CMS Files', uploadedFiles.length],
                  ['Live Notices & FAQs', announcements.filter((a) => a.active).length],
                  ['Registered Users', usersList.length],
                ].map(([label, val]) => (
                  <div key={String(label)} className="bg-white border border-[#E3E0D8] p-4">
                    <p className="text-xs text-[#525C55]">{label}</p>
                    <p className="font-mono text-2xl font-semibold tabular-nums text-[#171C19] mt-1">
                      {val}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-[#E3E0D8] p-5">
                  <h2 className="font-display text-lg font-semibold text-[#171C19] mb-4">
                    Opportunities by Category
                  </h2>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={categoryChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#ECE9E1" />
                        <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#134E2E" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white border border-[#E3E0D8] p-5">
                  <h2 className="font-display text-lg font-semibold text-[#171C19] mb-4">
                    Recent Engagement Events
                  </h2>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={eventChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#ECE9E1" />
                        <XAxis dataKey="event" tick={{ fontSize: 11 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="total" fill="#2D6A4F" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-[#E3E0D8] p-5">
                <h2 className="font-display text-lg font-semibold text-[#171C19] mb-3">
                  Recent Administrative Activity
                </h2>
                {auditLogs.length === 0 ? (
                  <p className="text-xs text-[#525C55]">No audit events logged yet.</p>
                ) : (
                  <div className="divide-y divide-[#ECE9E1] text-xs">
                    {auditLogs.slice(0, 8).map((log) => (
                      <div key={log.id} className="py-2.5 flex justify-between gap-4">
                        <span className="text-[#171C19]">{log.summary}</span>
                        <span className="text-[#525C55] shrink-0">{log.actorEmail}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* AI DISCOVERY */}
          {tab === 'discovery' && (
            <div className="space-y-8">
              <form onSubmit={handleRunDiscovery} className="bg-white border border-[#E3E0D8] p-6 space-y-4">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#171C19]">
                    Gemini AI Discovery Engine (Google Search Grounding)
                  </h2>
                  <p className="text-xs text-[#525C55] mt-1">
                    Searches public web sources and places extracted candidates into the pending review
                    queue. Nothing is published or verified automatically.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  <div className="md:col-span-6">
                    <label className="block text-xs font-medium text-[#525C55] mb-1">Search Query</label>
                    <input
                      required
                      value={discQuery}
                      onChange={(e) => setDiscQuery(e.target.value)}
                      className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <label className="block text-xs font-medium text-[#525C55] mb-1">Category</label>
                    <select
                      value={discCategory}
                      onChange={(e) => setDiscCategory(e.target.value)}
                      className="w-full border border-[#D4CFC4] px-3 py-2 text-sm bg-white"
                    >
                      <option value="All">All Categories</option>
                      {OPPORTUNITY_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-3">
                    <label className="block text-xs font-medium text-[#525C55] mb-1">Country Focus</label>
                    <input
                      value={discCountry}
                      onChange={(e) => setDiscCountry(e.target.value)}
                      className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                {discError && <p className="text-xs text-[#991B1B]">{discError}</p>}

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={runningDiscovery}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] disabled:opacity-60 cursor-pointer"
                  >
                    <Search className="w-3.5 h-3.5" />
                    {runningDiscovery ? 'Searching web sources...' : 'Run Grounded Discovery'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await saveDiscoverySchedule({
                        name: schedName || `${discCategory} — ${discCountry}`,
                        query: discQuery,
                        category: discCategory,
                        country: discCountry,
                        frequency: schedFreq,
                        enabled: true,
                      });
                      setSchedName('');
                      flash('Discovery schedule preset saved.');
                      await loadAll();
                    }}
                    className="px-4 py-2.5 text-xs font-semibold border border-[#D4CFC4] bg-white cursor-pointer"
                  >
                    Save as Preset ({schedFreq})
                  </button>
                  <select
                    value={schedFreq}
                    onChange={(e) => setSchedFreq(e.target.value as 'daily' | 'weekly' | 'manual')}
                    className="border border-[#D4CFC4] px-2.5 py-2 text-xs bg-white"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="manual">Manual</option>
                  </select>
                </div>
              </form>

              {/* Saved Presets */}
              {schedules.length > 0 && (
                <div className="bg-white border border-[#E3E0D8] p-5 space-y-2">
                  <h3 className="font-display text-base font-semibold text-[#171C19]">
                    Saved Discovery Presets
                  </h3>
                  <div className="divide-y divide-[#ECE9E1]">
                    {schedules.map((sc) => (
                      <div key={sc.id} className="py-2.5 flex items-center justify-between gap-4 text-xs">
                        <div>
                          <strong>{sc.name}</strong> · {sc.frequency} · <span className="text-[#525C55]">{sc.query}</span>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setDiscQuery(sc.query);
                              setDiscCategory(sc.category);
                              setDiscCountry(sc.country || 'Nigeria');
                            }}
                            className="text-[#134E2E] font-semibold cursor-pointer"
                          >
                            Load
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteDiscoverySchedule(sc.id);
                              await loadAll();
                            }}
                            className="text-[#991B1B] cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Pending Review Queue */}
              <div className="space-y-4">
                <h3 className="font-display text-xl font-semibold text-[#171C19]">
                  Pending AI Review Queue ({pendingDiscoveries.length})
                </h3>
                {pendingDiscoveries.length === 0 ? (
                  <div className="bg-white border border-[#E3E0D8] p-8 text-sm text-[#525C55]">
                    No pending AI discoveries right now. Run a grounded search above to populate candidates.
                  </div>
                ) : (
                  pendingDiscoveries.map((d) => (
                    <div key={d.id} className="bg-white border border-[#E3E0D8] p-5 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div>
                          <p className="text-xs text-[#134E2E] font-medium">
                            {d.category} · {d.nigeriaEligibility} · {d.recommendedVerification}
                          </p>
                          <h4 className="font-display text-lg font-semibold text-[#171C19]">{d.title}</h4>
                          <p className="text-xs text-[#525C55]">{d.organisation} · Deadline: {d.deadline || 'Not specified'}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleApproveDiscovery(d)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-[#134E2E] text-white cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" /> Approve &amp; Publish
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await updateAIDiscoveryStatus(d.id, 'rejected', 'Rejected during review');
                              await loadAll();
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-[#991B1B] text-[#991B1B] cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" /> Reject
                          </button>
                        </div>
                      </div>
                      <p className="text-xs text-[#3F4842] leading-relaxed">{d.description}</p>
                      {d.duplicateAlert && (
                        <p className="text-xs text-[#A16207] bg-[#FDF8EC] px-3 py-2">
                          Duplicate alert: {d.duplicateAlert}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-4 text-xs pt-2 border-t border-[#ECE9E1]">
                        {d.sourceUrl && (
                          <a href={d.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-[#134E2E] inline-flex items-center gap-1 underline">
                            Source URL <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        {d.applicationUrl && (
                          <a href={d.applicationUrl} target="_blank" rel="noopener noreferrer" className="text-[#134E2E] inline-flex items-center gap-1 underline">
                            Application URL <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* SEARCHED & SAVED ONLINE POOL CMS */}
          {tab === 'online' && (
            <AdminCmsOnlinePoolTab
              dbOnlineItems={onlineItems}
              cachedOnlineItems={cachedOnlineItems}
              flash={flash}
              onRefresh={refreshCmsAndSite}
            />
          )}

          {/* OPPORTUNITIES CMS */}
          {tab === 'opportunities' && (
            <AdminCmsOpportunitiesTab
              opportunities={opportunities}
              flash={flash}
              onRefresh={refreshCmsAndSite}
            />
          )}

          {/* PLATFORMS DIRECTORY CMS */}
          {tab === 'platforms' && (
            <AdminCmsPlatformsTab
              platforms={platforms}
              flash={flash}
              onRefresh={refreshCmsAndSite}
            />
          )}

          {/* SUBMISSIONS */}
          {tab === 'submissions' && (
            <div className="space-y-4">
              {submissions.length === 0 ? (
                <div className="bg-white border border-[#E3E0D8] p-8 text-sm text-[#525C55]">
                  No external submissions yet.
                </div>
              ) : (
                submissions.map((s) => (
                  <div key={s.id} className="bg-white border border-[#E3E0D8] p-5 space-y-2">
                    <div className="flex justify-between gap-4">
                      <div>
                        <p className="text-xs text-[#134E2E] font-medium">{s.category} · {s.status}</p>
                        <h3 className="font-display text-lg font-semibold text-[#171C19]">{s.title}</h3>
                        <p className="text-xs text-[#525C55]">{s.organisation} · Submitted by {s.submitterName} ({s.submitterEmail})</p>
                      </div>
                      {s.status === 'pending_review' && (
                        <div className="flex gap-2 shrink-0">
                          <button type="button" onClick={() => handleApproveSubmission(s)} className="px-3 py-1.5 text-xs font-semibold bg-[#134E2E] text-white cursor-pointer">
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await updateSubmissionStatus(s.id, 'rejected', 'Rejected during review');
                              await loadAll();
                            }}
                            className="px-3 py-1.5 text-xs border border-[#991B1B] text-[#991B1B] cursor-pointer"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-[#3F4842]">{s.description}</p>
                  </div>
                ))
              )}
            </div>
          )}

          {/* RESOURCES & MEDIA LIBRARY CMS */}
          {tab === 'resources' && (
            <AdminCmsResourcesTab
              resources={resources}
              uploadedFiles={uploadedFiles}
              onUploadedFilesChange={setUploadedFiles}
              flash={flash}
              onRefresh={refreshCmsAndSite}
            />
          )}

          {/* CONTENT, NOTICES & FAQS CMS */}
          {tab === 'posts' && (
            <AdminCmsPostsTab
              announcements={announcements}
              flash={flash}
              onRefresh={refreshCmsAndSite}
            />
          )}

          {/* NEWSLETTER */}
          {tab === 'newsletter' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white border border-[#E3E0D8] p-6 space-y-4">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <h2 className="font-display text-xl font-semibold text-[#171C19]">
                    Compose Weekly Digest
                  </h2>
                  <button
                    type="button"
                    disabled={draftingNl}
                    onClick={handleGenerateNewsletter}
                    className="px-3.5 py-2 text-xs font-semibold border border-[#134E2E] text-[#134E2E] cursor-pointer"
                  >
                    {draftingNl ? 'Drafting...' : 'Draft with Gemini AI'}
                  </button>
                </div>
                <input
                  value={nlSubject}
                  onChange={(e) => setNlSubject(e.target.value)}
                  placeholder="Email Subject"
                  className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
                />
                <textarea
                  rows={10}
                  value={nlBody}
                  onChange={(e) => setNlBody(e.target.value)}
                  placeholder="Newsletter content (Markdown)..."
                  className="w-full border border-[#D4CFC4] px-3 py-2 text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!nlSubject || !nlBody) return;
                    await saveNewsletterCampaign({
                      subject: nlSubject,
                      bodyMarkdown: nlBody,
                      status: 'draft',
                    });
                    flash('Newsletter campaign draft saved.');
                    await loadAll();
                  }}
                  className="px-5 py-2 text-xs font-semibold bg-[#134E2E] text-white cursor-pointer"
                >
                  Save Campaign Draft
                </button>
              </div>
              <div className="lg:col-span-5 space-y-5">
                <div className="bg-white border border-[#E3E0D8] p-5">
                  <h3 className="font-display text-base font-semibold text-[#171C19] mb-2">
                    Subscribers ({subscribers.length})
                  </h3>
                  <div className="max-h-56 overflow-y-auto divide-y divide-[#ECE9E1] text-xs">
                    {subscribers.map((s) => (
                      <div key={s.id} className="py-2 flex justify-between gap-2">
                        <span className="truncate">{s.name} ({s.email})</span>
                        <span className="text-[#525C55] shrink-0">{s.audienceType}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="bg-white border border-[#E3E0D8] p-5">
                  <h3 className="font-display text-base font-semibold text-[#171C19] mb-2">
                    Saved Campaigns ({campaigns.length})
                  </h3>
                  <div className="divide-y divide-[#ECE9E1] text-xs">
                    {campaigns.map((c) => (
                      <div key={c.id} className="py-2 flex justify-between gap-2">
                        <span className="truncate font-medium">{c.subject}</span>
                        <span className="text-[#525C55] capitalize">{c.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* USERS & ROLES */}
          {tab === 'users' && (
            <div className="overflow-x-auto bg-white border border-[#E3E0D8]">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-[#F2F5F2] border-b border-[#E3E0D8]">
                    <th className="p-3">User / Org</th>
                    <th className="p-3">Email</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Role</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE9E1]">
                  {usersList.map((u) => (
                    <tr key={u.uid}>
                      <td className="p-3 font-medium">{u.organisationName || u.displayName}</td>
                      <td className="p-3">{u.email}</td>
                      <td className="p-3 uppercase text-[10px]">{u.accountType}</td>
                      <td className="p-3">
                        {isSuperAdmin && u.uid !== user.uid ? (
                          <select
                            value={u.role}
                            onChange={async (e) => {
                              await updateUserRoleSuperAdmin(u, e.target.value as UserRole);
                              flash(`Updated role for ${u.email}.`);
                              await loadAll();
                            }}
                            className="border border-[#D4CFC4] px-2 py-1 text-xs bg-white"
                          >
                            <option value="user">user</option>
                            <option value="reviewer">reviewer</option>
                            <option value="editor">editor</option>
                            <option value="admin">admin</option>
                            <option value="super_admin">super_admin</option>
                          </select>
                        ) : (
                          u.role
                        )}
                      </td>
                      <td className="p-3">{u.suspended ? 'Suspended' : 'Active'}</td>
                      <td className="p-3 text-right">
                        {u.uid !== user.uid && (
                          <button
                            type="button"
                            onClick={async () => {
                              await toggleUserSuspension(u.uid, !u.suspended);
                              await loadAll();
                            }}
                            className="text-[#134E2E] font-semibold cursor-pointer"
                          >
                            {u.suspended ? 'Reactivate' : 'Suspend'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* REPORTS & AUDIT */}
          {tab === 'audit' && (
            <div className="space-y-8">
              <section className="space-y-3">
                <h2 className="font-display text-xl font-semibold text-[#171C19]">
                  Reported Opportunities ({reports.length})
                </h2>
                {reports.length === 0 ? (
                  <p className="text-xs text-[#525C55]">No reported listings.</p>
                ) : (
                  <div className="divide-y divide-[#ECE9E1] bg-white border border-[#E3E0D8]">
                    {reports.map((r) => (
                      <div key={r.id} className="p-4 flex justify-between gap-4 text-xs">
                        <div>
                          <p className="font-semibold text-[#171C19]">{r.opportunityTitle}</p>
                          <p className="text-[#525C55]">{r.reason} · {r.details}</p>
                        </div>
                        <div className="flex gap-2 shrink-0 items-center">
                          <span className="text-[#525C55] capitalize">{r.status}</span>
                          {r.status === 'open' && (
                            <button
                              type="button"
                              onClick={async () => {
                                await updateReportStatus(r.id, 'resolved');
                                await loadAll();
                              }}
                              className="text-[#134E2E] font-semibold cursor-pointer"
                            >
                              Resolve
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="space-y-3">
                <h2 className="font-display text-xl font-semibold text-[#171C19]">
                  Immutable Audit Log
                </h2>
                <div className="divide-y divide-[#ECE9E1] bg-white border border-[#E3E0D8] text-xs">
                  {auditLogs.map((l) => (
                    <div key={l.id} className="p-3.5 flex justify-between gap-4">
                      <span>
                        <strong className="text-[#134E2E]">{l.action}</strong> — {l.summary}
                      </span>
                      <span className="text-[#525C55] shrink-0">{l.actorEmail}</span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </>
      )}
    </div>
  );
}
