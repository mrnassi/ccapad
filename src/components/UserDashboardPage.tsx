import React, { useEffect, useMemo, useState } from 'react';
import { CalendarPlus, LogOut, MessageCircle, Trash2 } from 'lucide-react';
import {
  INTERVENTION_AREAS,
  NIGERIAN_STATES,
  OPPORTUNITY_CATEGORIES,
  type Opportunity,
  type RecentlyViewedItem,
  type SavedOpportunity,
  type UserProfile,
} from '../types';
import { useAuth } from '../context/AuthContext';
import {
  computeRecommendationMatches,
  daysUntilDeadline,
  deleteUserAccountData,
  fetchRecentlyViewed,
  removeSavedOpportunity,
  updateSavedOpportunity,
  updateUserProfile,
} from '../lib/firestoreService';
import {
  buildWhatsAppShareUrl,
  canExportDeadline,
  downloadDeadlineICS,
  getLastVisitSeen,
  markVisitSeen,
  normalizeTrackerStage,
  TRACKER_STAGES,
  type TrackerStage,
} from '../lib/smartHelpers';
import { OpportunityCard } from './OpportunityCard';

interface UserDashboardPageProps {
  opportunities: Opportunity[];
  savedItems: SavedOpportunity[];
  savedIds: Set<string>;
  onRefreshSaved: () => Promise<void>;
  onToggleSave: (opp: Opportunity) => void;
  onOpenOpportunity: (opp: Opportunity) => void;
  onOpenSlug: (slug: string, category?: string) => void;
  onNavigate: (path: string) => void;
}

export function UserDashboardPage({
  opportunities,
  savedItems,
  savedIds,
  onRefreshSaved,
  onToggleSave,
  onOpenOpportunity,
  onOpenSlug,
  onNavigate,
}: UserDashboardPageProps) {
  const { user, profile, isAdmin, isSigningIn, signIn, resendVerificationEmail, logOut, refreshProfile } = useAuth();
  const [verifyMsg, setVerifyMsg] = useState('');
  const [tab, setTab] = useState<'overview' | 'saved' | 'profile'>('overview');
  const [recent, setRecent] = useState<RecentlyViewedItem[]>([]);
  const [form, setForm] = useState<Partial<UserProfile>>({});
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [stageFilter, setStageFilter] = useState<'All' | TrackerStage>('All');
  const [lastVisitIso, setLastVisitIso] = useState<string | null>(() => getLastVisitSeen());
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (profile) {
      setForm({ ...profile });
    }
    if (user?.uid) {
      fetchRecentlyViewed(user.uid)
        .then(setRecent)
        .catch(() => {});
    }
  }, [profile, user?.uid]);

  useEffect(() => {
    const map: Record<string, string> = {};
    savedItems.forEach((s) => {
      map[s.opportunityId] = s.notes || '';
    });
    setNotesDraft(map);
  }, [savedItems]);

  const recommendations = useMemo(() => {
    if (!profile) return [];
    return opportunities
      .filter((o) => o.status !== 'Expired' && o.status !== 'Suspended')
      .map((o) => ({ opp: o, ...computeRecommendationMatches(o, profile) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);
  }, [opportunities, profile]);

  const completeness = useMemo(() => {
    if (!profile) return 0;
    const fields =
      profile.accountType === 'ngo'
        ? [
            profile.displayName,
            profile.organisationName,
            profile.state,
            profile.registrationStatus,
            profile.organisationType,
            profile.organisationDescription,
            profile.interests?.length,
            profile.preferredCategories?.length,
          ]
        : [
            profile.displayName,
            profile.country,
            profile.state,
            profile.educationLevel,
            profile.careerInterests,
            profile.interests?.length,
            profile.preferredCategories?.length,
          ];
    const filled = fields.filter(Boolean).length;
    return Math.round((filled / fields.length) * 100);
  }, [profile]);

  const upcomingSaved = savedItems.filter((s) => {
    const d = daysUntilDeadline(s.deadline);
    const stage = normalizeTrackerStage(s.status);
    return (
      d !== null &&
      d >= 0 &&
      s.status !== 'Expired' &&
      s.status !== 'Suspended' &&
      stage !== 'Submitted' &&
      stage !== 'Won' &&
      stage !== 'Closed'
    );
  });

  const dueThisWeek = upcomingSaved.filter((s) => {
    const d = daysUntilDeadline(s.deadline);
    return d !== null && d >= 0 && d <= 7;
  });

  const filteredSaved = useMemo(() => {
    if (stageFilter === 'All') return savedItems;
    return savedItems.filter((s) => normalizeTrackerStage(s.status) === stageFilter);
  }, [savedItems, stageFilter]);

  const newSinceLastVisit = useMemo(() => {
    const preferred = profile?.preferredCategories || [];
    const lastMs = lastVisitIso ? Date.parse(lastVisitIso) : 0;
    return opportunities
      .filter((o) => {
        if (o.status === 'Expired' || o.status === 'Suspended') return false;
        if (preferred.length > 0 && !preferred.includes(o.category)) return false;
        const discMs = o.dateDiscovered ? Date.parse(o.dateDiscovered) : 0;
        if (!lastMs || Number.isNaN(lastMs)) return true;
        return !Number.isNaN(discMs) && discMs >= lastMs - 24 * 60 * 60 * 1000;
      })
      .sort((a, b) => {
        const ta = a.dateDiscovered ? Date.parse(a.dateDiscovered) : 0;
        const tb = b.dateDiscovered ? Date.parse(b.dateDiscovered) : 0;
        return (Number.isNaN(tb) ? 0 : tb) - (Number.isNaN(ta) ? 0 : ta);
      })
      .slice(0, 4);
  }, [opportunities, profile?.preferredCategories, lastVisitIso]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-5 py-20 text-center space-y-5">
        <p className="text-xs font-medium uppercase tracking-wider text-[#134E2E]">Personal Account</p>
        <h1 className="font-display text-3xl font-semibold text-[#171C19]">
          Sign in to access your dashboard
        </h1>
        <p className="text-sm text-[#525C55] leading-relaxed">
          Save opportunities, set deadline reminders, receive tailored recommendations for your
          Individual or NGO profile, and store private AI drafts.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/register')}
            className="w-full sm:w-auto px-6 py-3 text-sm font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] cursor-pointer"
          >
            Create Account
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/login')}
            className="w-full sm:w-auto px-6 py-3 text-sm font-semibold border border-[#D4CFC4] bg-white text-[#171C19] hover:bg-[#FAF9F6] cursor-pointer"
          >
            Sign In with Email
          </button>
        </div>
        <button
          type="button"
          disabled={isSigningIn}
          onClick={() => void signIn()}
          className="text-xs font-medium text-[#134E2E] underline disabled:opacity-60 cursor-pointer"
        >
          {isSigningIn ? 'Signing in...' : 'Or continue with Google'}
        </button>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg('');
    try {
      await updateUserProfile(user.uid, form);
      await refreshProfile();
      setProfileMsg('Profile saved. Your personalised matches have been updated.');
    } catch {
      setProfileMsg('Could not save profile changes. Check website URL formatting (https://).');
    } finally {
      setSavingProfile(false);
    }
  };

  const toggleArrayField = (key: 'interests' | 'preferredCategories', val: string) => {
    const current = (form[key] as string[]) || [];
    const next = current.includes(val) ? current.filter((x) => x !== val) : [...current, val];
    setForm((prev) => ({ ...prev, [key]: next }));
  };

  const toggleReminder = async (item: SavedOpportunity, day: number) => {
    const current = item.reminderDays || [14, 7, 3, 1];
    const next = current.includes(day) ? current.filter((d) => d !== day) : [...current, day].sort((a, b) => b - a);
    await updateSavedOpportunity(user.uid, item.opportunityId, { reminderDays: next });
    await onRefreshSaved();
  };

  const handleDeleteAccount = async () => {
    await deleteUserAccountData(user.uid);
    await logOut();
    onNavigate('/');
  };

  return (
    <div className="max-w-7xl mx-auto px-5 md:px-8 py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E3E0D8] mb-8">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#134E2E] mb-1">
            {profile?.accountType === 'ngo' ? 'NGO / Organisation Account' : 'Individual Account'}
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#171C19]">
            Welcome, {profile?.displayName || user.displayName || 'Member'}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate('/admin')}
              className="px-4 py-2 text-xs font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] cursor-pointer"
            >
              Open Admin Portal
            </button>
          )}
          <button
            type="button"
            onClick={() => logOut()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-[#D4CFC4] bg-white text-[#525C55] hover:text-[#171C19] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </div>

      {!user.emailVerified && (
        <div className="mb-6 bg-[#FEFCE8] border border-[#EAB308]/40 px-4 py-3 text-xs text-[#713F12] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span>
            Please verify your email address ({user.email}) using the link we sent to unlock full
            account security.
          </span>
          <div className="flex items-center gap-3 shrink-0">
            {verifyMsg && <span className="font-medium text-[#134E2E]">{verifyMsg}</span>}
            <button
              type="button"
              onClick={async () => {
                try {
                  await resendVerificationEmail();
                  setVerifyMsg('Verification email resent.');
                } catch {
                  setVerifyMsg('Please wait before resending.');
                }
              }}
              className="font-semibold underline whitespace-nowrap cursor-pointer"
            >
              Resend Email
            </button>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[#E3E0D8] mb-8 overflow-x-auto">
        {[
          { id: 'overview', label: 'Overview & Matches' },
          { id: 'saved', label: `Saved & Reminders (${savedItems.length})` },
          { id: 'profile', label: 'Profile & Privacy' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as 'overview' | 'saved' | 'profile')}
            className={`px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
              tab === t.id
                ? 'border-[#134E2E] text-[#134E2E]'
                : 'border-transparent text-[#525C55] hover:text-[#171C19]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="space-y-10">
          {/* Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="bg-white border border-[#E3E0D8] p-5">
              <p className="text-xs text-[#525C55]">Profile Completeness</p>
              <p className="font-mono text-2xl font-medium tabular-nums text-[#134E2E] mt-1">
                {completeness}%
              </p>
              <div className="h-1.5 bg-[#ECEAE3] mt-3">
                <div className="h-full bg-[#134E2E]" style={{ width: `${completeness}%` }} />
              </div>
            </div>
            <div className="bg-white border border-[#E3E0D8] p-5">
              <p className="text-xs text-[#525C55]">Saved Opportunities</p>
              <p className="font-mono text-2xl font-medium tabular-nums text-[#171C19] mt-1">
                {savedItems.length}
              </p>
              <p className="text-xs text-[#525C55] mt-2">With custom notes &amp; reminders</p>
            </div>
            <div className="bg-white border border-[#E3E0D8] p-5">
              <p className="text-xs text-[#525C55]">Active Upcoming Deadlines</p>
              <p className="font-mono text-2xl font-medium tabular-nums text-[#A16207] mt-1">
                {upcomingSaved.length}
              </p>
              <p className="text-xs text-[#525C55] mt-2">Expired listings automatically excluded</p>
            </div>
          </div>

          {/* New Since Your Last Visit (0-token feed) */}
          {newSinceLastVisit.length > 0 && (
            <section className="bg-[#F2F5F2] border border-[#C9D8CC] p-5 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#134E2E]">
                    Fresh Updates
                  </p>
                  <h2 className="font-display text-lg font-semibold text-[#171C19]">
                    {lastVisitIso ? 'New Since Your Last Visit' : 'Recent Picks for Your Categories'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nowIso = new Date().toISOString();
                    markVisitSeen(nowIso);
                    setLastVisitIso(nowIso);
                  }}
                  className="text-xs font-semibold text-[#134E2E] hover:underline cursor-pointer"
                >
                  Mark as seen
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {newSinceLastVisit.map((opp) => (
                  <button
                    key={opp.id}
                    type="button"
                    onClick={() => onOpenOpportunity(opp)}
                    className="text-left bg-white border border-[#E3E0D8] hover:border-[#134E2E] p-3.5 transition-colors cursor-pointer"
                  >
                    <div className="text-[11px] font-medium text-[#134E2E] mb-1">
                      {opp.category} · {opp.deadline || 'Check source'}
                    </div>
                    <div className="text-sm font-semibold text-[#171C19] line-clamp-1">
                      {opp.title}
                    </div>
                    <div className="text-xs text-[#525C55] truncate mt-0.5">{opp.organisation}</div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Recommendations */}
          <section className="space-y-4">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#171C19]">
                  Recommended for You
                </h2>
                <p className="text-xs text-[#525C55] mt-0.5">
                  Suggestions based on your saved preferences — not a confirmed eligibility decision.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTab('profile')}
                className="text-xs font-semibold text-[#134E2E] hover:underline cursor-pointer"
              >
                Update preferences
              </button>
            </div>
            {recommendations.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {recommendations.map(({ opp, reasons }) => (
                  <OpportunityCard
                    key={opp.id}
                    opportunity={opp}
                    isSaved={savedIds.has(opp.id)}
                    onToggleSave={onToggleSave}
                    onOpen={onOpenOpportunity}
                    reasons={reasons}
                  />
                ))}
              </div>
            ) : (
              <div className="bg-white border border-[#E3E0D8] p-8 text-sm text-[#525C55]">
                Complete your preferred categories and focus areas in the Profile tab to unlock
                tailored matches.
              </div>
            )}
          </section>

          {/* Recently Viewed */}
          {recent.length > 0 && (
            <section className="border-t border-[#E3E0D8] pt-8">
              <h2 className="font-display text-xl font-semibold text-[#171C19] mb-4">
                Recently Viewed
              </h2>
              <div className="divide-y divide-[#E3E0D8] bg-white border border-[#E3E0D8]">
                {recent.map((r) => (
                  <div key={r.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-[#171C19]">{r.title}</p>
                      <p className="text-xs text-[#525C55]">
                        {r.organisation} · {r.category}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenSlug(r.slug, r.category)}
                      className="text-xs font-semibold text-[#134E2E] hover:underline shrink-0 cursor-pointer"
                    >
                      Re-open
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {tab === 'saved' && (
        <div className="space-y-4">
          {dueThisWeek.length > 0 && (
            <div className="bg-[#FEFCE8] border border-[#EAB308]/50 px-5 py-3.5 text-xs text-[#713F12]">
              <strong>Due within 7 days:</strong> {dueThisWeek.length}{' '}
              {dueThisWeek.length === 1 ? 'application needs' : 'applications need'} attention soon (
              {dueThisWeek.slice(0, 2).map((s) => s.title).join('; ')}
              {dueThisWeek.length > 2 ? '…' : ''}).
            </div>
          )}

          {savedItems.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {(['All', ...TRACKER_STAGES] as const).map((st) => {
                const count =
                  st === 'All'
                    ? savedItems.length
                    : savedItems.filter((s) => normalizeTrackerStage(s.status) === st).length;
                const active = stageFilter === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStageFilter(st)}
                    className={`px-3 py-1.5 text-xs font-semibold border whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#134E2E] text-white border-[#134E2E]'
                        : 'bg-white text-[#525C55] border-[#D4CFC4] hover:border-[#134E2E]'
                    }`}
                  >
                    {st} ({count})
                  </button>
                );
              })}
            </div>
          )}

          {savedItems.length === 0 ? (
            <div className="bg-white border border-[#E3E0D8] p-10 text-center space-y-3">
              <p className="text-sm text-[#525C55]">You have not bookmarked any opportunities yet.</p>
              <button
                type="button"
                onClick={() => onNavigate('/opportunities')}
                className="px-4 py-2 text-xs font-semibold bg-[#134E2E] text-white cursor-pointer"
              >
                Explore Opportunities
              </button>
            </div>
          ) : filteredSaved.length === 0 ? (
            <div className="bg-white border border-[#E3E0D8] p-8 text-center text-sm text-[#525C55]">
              No saved opportunities in the “{stageFilter}” stage yet.
            </div>
          ) : (
            filteredSaved.map((item) => {
              const currentStage = normalizeTrackerStage(item.status);
              const exportable = canExportDeadline(item.deadline);
              const itemUrl = item.slug
                ? `${window.location.origin}/opportunities/${item.category.toLowerCase()}/${item.slug}`
                : window.location.origin;
              const waUrl = buildWhatsAppShareUrl({
                title: item.title,
                organisation: item.organisation,
                category: item.category,
                deadline: item.deadline,
                url: itemUrl,
              });
              return (
                <div key={item.id} className="bg-white border border-[#E3E0D8] p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#134E2E] font-medium">
                        {item.category} · Stage: {currentStage}
                      </p>
                      <h3 className="font-display text-xl font-semibold text-[#171C19] mt-0.5">
                        {item.title}
                      </h3>
                      <p className="text-xs text-[#525C55]">
                        {item.organisation} · Deadline: {item.deadline || 'Not specified by the source'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <select
                        aria-label="Application stage"
                        value={currentStage}
                        onChange={async (e) => {
                          await updateSavedOpportunity(user.uid, item.opportunityId, {
                            status: e.target.value,
                          });
                          await onRefreshSaved();
                        }}
                        className="border border-[#D4CFC4] bg-[#FAF9F6] px-2.5 py-1 text-xs font-semibold text-[#171C19]"
                      >
                        {TRACKER_STAGES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                      {item.slug && (
                        <button
                          type="button"
                          onClick={() => onOpenSlug(item.slug!, item.category)}
                          className="text-xs font-semibold text-[#134E2E] underline cursor-pointer"
                        >
                          View
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          await removeSavedOpportunity(user.uid, item.opportunityId);
                          await onRefreshSaved();
                        }}
                        className="text-xs text-[#991B1B] hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#525C55] mb-1">Personal Notes</label>
                    <div className="flex gap-2">
                      <input
                        value={notesDraft[item.opportunityId] ?? ''}
                        onChange={(e) =>
                          setNotesDraft((prev) => ({ ...prev, [item.opportunityId]: e.target.value }))
                        }
                        placeholder="Track required documents, focal person, or draft status..."
                        className="flex-1 border border-[#D4CFC4] px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          await updateSavedOpportunity(user.uid, item.opportunityId, {
                            notes: notesDraft[item.opportunityId] ?? '',
                          });
                          await onRefreshSaved();
                        }}
                        className="px-3 py-1.5 text-xs font-semibold bg-[#134E2E] text-white cursor-pointer"
                      >
                        Save Note
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-1 border-t border-[#ECE9E1]">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-[#525C55]">Reminders:</span>
                      {[14, 7, 3, 1].map((day) => {
                        const active = (item.reminderDays || [14, 7, 3, 1]).includes(day);
                        return (
                          <label key={day} className="inline-flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={active}
                              onChange={() => toggleReminder(item, day)}
                              className="accent-[#134E2E]"
                            />
                            <span>{day}d</span>
                          </label>
                        );
                      })}
                    </div>
                    <div className="flex items-center gap-3">
                      {exportable && (
                        <button
                          type="button"
                          onClick={() =>
                            downloadDeadlineICS({
                              title: item.title,
                              organisation: item.organisation,
                              deadline: item.deadline!,
                              url: itemUrl,
                            })
                          }
                          className="inline-flex items-center gap-1 font-medium text-[#171C19] hover:text-[#134E2E] cursor-pointer"
                        >
                          <CalendarPlus className="w-3.5 h-3.5" /> Add to Calendar
                        </button>
                      )}
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[#134E2E] hover:underline"
                      >
                        <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                      </a>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'profile' && (
        <div className="max-w-3xl space-y-8">
          <form onSubmit={handleSaveProfile} className="bg-white border border-[#E3E0D8] p-6 md:p-8 space-y-5">
            <div className="flex items-center gap-3 pb-4 border-b border-[#E3E0D8]">
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, accountType: 'individual' }))}
                className={`px-4 py-2 text-xs font-semibold border cursor-pointer ${
                  form.accountType !== 'ngo'
                    ? 'bg-[#134E2E] text-white border-[#134E2E]'
                    : 'bg-white text-[#525C55] border-[#D4CFC4]'
                }`}
              >
                Individual Profile
              </button>
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, accountType: 'ngo' }))}
                className={`px-4 py-2 text-xs font-semibold border cursor-pointer ${
                  form.accountType === 'ngo'
                    ? 'bg-[#134E2E] text-white border-[#134E2E]'
                    : 'bg-white text-[#525C55] border-[#D4CFC4]'
                }`}
              >
                NGO / Organisation Profile
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#525C55] mb-1">Full Name</label>
                <input
                  required
                  value={form.displayName || ''}
                  onChange={(e) => setForm((p) => ({ ...p, displayName: e.target.value }))}
                  className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#525C55] mb-1">Phone Number</label>
                <input
                  type="tel"
                  maxLength={40}
                  value={form.phoneNumber || ''}
                  onChange={(e) => setForm((p) => ({ ...p, phoneNumber: e.target.value }))}
                  placeholder="+234..."
                  className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#525C55] mb-1">Address</label>
                <input
                  maxLength={300}
                  value={form.address || ''}
                  onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                  placeholder="Street, city, and state"
                  className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#525C55] mb-1">State of Residence / Operation</label>
                <select
                  value={form.state || ''}
                  onChange={(e) => setForm((p) => ({ ...p, state: e.target.value }))}
                  className="w-full border border-[#D4CFC4] px-3 py-2 text-sm bg-white"
                >
                  <option value="">Select state...</option>
                  {NIGERIAN_STATES.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
            </div>

            {form.accountType === 'ngo' ? (
              <div className="space-y-4 pt-2 border-t border-[#ECE9E1]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#525C55] mb-1">Organisation Name</label>
                    <input
                      value={form.organisationName || ''}
                      onChange={(e) => setForm((p) => ({ ...p, organisationName: e.target.value }))}
                      className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#525C55] mb-1">Registration Status</label>
                    <select
                      value={form.registrationStatus || ''}
                      onChange={(e) => setForm((p) => ({ ...p, registrationStatus: e.target.value }))}
                      className="w-full border border-[#D4CFC4] px-3 py-2 text-sm bg-white"
                    >
                      <option value="">Select...</option>
                      <option>CAC Registered (Incorporated Trustees)</option>
                      <option>CBO / State Registered</option>
                      <option>Social Enterprise / Ltd</option>
                      <option>Unregistered / Emerging Initiative</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#525C55] mb-1">CAC Number (Optional)</label>
                    <input
                      value={form.cacNumber || ''}
                      onChange={(e) => setForm((p) => ({ ...p, cacNumber: e.target.value }))}
                      className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#525C55] mb-1">Organisation Size</label>
                    <select
                      value={form.organisationSize || ''}
                      onChange={(e) => setForm((p) => ({ ...p, organisationSize: e.target.value }))}
                      className="w-full border border-[#D4CFC4] px-3 py-2 text-sm bg-white"
                    >
                      <option value="">Select...</option>
                      <option>Small / Grassroots (1-10 staff)</option>
                      <option>Medium (11-50 staff)</option>
                      <option>Large (50+ staff)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#525C55] mb-1">Organisation Website (https://)</label>
                    <input
                      type="url"
                      value={form.organisationWebsite || ''}
                      onChange={(e) => setForm((p) => ({ ...p, organisationWebsite: e.target.value }))}
                      placeholder="https://..."
                      className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#525C55] mb-1">Year Established</label>
                    <input
                      value={form.yearEstablished || ''}
                      onChange={(e) => setForm((p) => ({ ...p, yearEstablished: e.target.value }))}
                      placeholder="e.g. 2019"
                      className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#525C55] mb-1">Organisation Summary</label>
                  <textarea
                    rows={3}
                    value={form.organisationDescription || ''}
                    onChange={(e) => setForm((p) => ({ ...p, organisationDescription: e.target.value }))}
                    className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#ECE9E1]">
                <div>
                  <label className="block text-xs font-medium text-[#525C55] mb-1">Education Level</label>
                  <select
                    value={form.educationLevel || ''}
                    onChange={(e) => setForm((p) => ({ ...p, educationLevel: e.target.value }))}
                    className="w-full border border-[#D4CFC4] px-3 py-2 text-sm bg-white"
                  >
                    <option value="">Select...</option>
                    <option>Secondary / High School</option>
                    <option>Undergraduate Student</option>
                    <option>Bachelor’s / HND Graduate</option>
                    <option>Master’s Degree</option>
                    <option>PhD / Researcher</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#525C55] mb-1">Career Interests</label>
                  <input
                    value={form.careerInterests || ''}
                    onChange={(e) => setForm((p) => ({ ...p, careerInterests: e.target.value }))}
                    placeholder="e.g. M&E, Public Policy, Peacebuilding"
                    className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
                  />
                </div>
              </div>
            )}

            <div>
              <span className="block text-xs font-medium text-[#525C55] mb-2">Preferred Opportunity Categories</span>
              <div className="flex flex-wrap gap-2">
                {OPPORTUNITY_CATEGORIES.map((cat) => {
                  const active = (form.preferredCategories || []).includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleArrayField('preferredCategories', cat)}
                      className={`px-3 py-1.5 text-xs border cursor-pointer ${
                        active ? 'bg-[#134E2E] text-white border-[#134E2E]' : 'bg-white text-[#525C55] border-[#D4CFC4]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-[#525C55] mb-2">Areas of Intervention / Interest</span>
              <div className="flex flex-wrap gap-2">
                {INTERVENTION_AREAS.map((area) => {
                  const active = (form.interests || []).includes(area);
                  return (
                    <button
                      key={area}
                      type="button"
                      onClick={() => toggleArrayField('interests', area)}
                      className={`px-2.5 py-1 text-[11px] border cursor-pointer ${
                        active ? 'bg-[#F2F5F2] text-[#134E2E] border-[#134E2E] font-medium' : 'bg-white text-[#525C55] border-[#D4CFC4]'
                      }`}
                    >
                      {area}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-6 text-xs text-[#525C55] pt-2">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.emailReminders ?? true}
                  onChange={(e) => setForm((p) => ({ ...p, emailReminders: e.target.checked }))}
                  className="accent-[#134E2E]"
                />
                Enable deadline reminder preferences
              </label>
            </div>

            {profileMsg && <p className="text-xs text-[#134E2E]">{profileMsg}</p>}

            <button
              type="submit"
              disabled={savingProfile}
              className="px-6 py-2.5 text-sm font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] cursor-pointer"
            >
              {savingProfile ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </form>

          {/* NDPA 2023 Account Deletion */}
          <div className="bg-white border border-[#E8CECE] p-6 space-y-3">
            <h3 className="font-display text-lg font-semibold text-[#991B1B]">Delete Account Data</h3>
            <p className="text-xs text-[#525C55] leading-relaxed">
              In compliance with the Nigeria Data Protection Act 2023, you may permanently erase your
              CCAPAD Opportunity Hub profile, saved bookmarks, AI conversations, and saved drafts.
            </p>
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold border border-[#991B1B] text-[#991B1B] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Request Account Deletion
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleDeleteAccount}
                  className="px-4 py-2 text-xs font-semibold bg-[#991B1B] text-white cursor-pointer"
                >
                  Confirm Permanent Deletion
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-4 py-2 text-xs border border-[#D4CFC4] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
