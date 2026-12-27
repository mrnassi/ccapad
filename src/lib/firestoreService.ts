import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import type {
  AIConversation,
  AIDiscovery,
  AIDocument,
  AnalyticsEventItem,
  AnnouncementItem,
  AuditLogItem,
  ChatMessage,
  DiscoverySchedule,
  ExternalSubmission,
  NewsletterCampaign,
  NewsletterSubscriber,
  NGOToolType,
  OnlinePreviewOpportunity,
  Opportunity,
  OpportunityReport,
  OpportunityStatus,
  PlatformItem,
  RecentlyViewedItem,
  ResourceItem,
  SavedOpportunity,
  UserProfile,
  UserRole,
} from '../types';
import { DEFAULT_ANNOUNCEMENTS, DEMO_OPPORTUNITIES, DEMO_RESOURCES } from './seedData';
import { normalizePlatformUrl, STARTER_PLATFORMS } from './platformDirectory';

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120) || 'opportunity';
}

export function computeEffectiveStatus(opp: Opportunity): OpportunityStatus {
  if (opp.status === 'Suspended' || opp.status === 'Under review') {
    return opp.status;
  }
  if (!opp.deadline || opp.deadline === 'Not specified by the source' || opp.deadline.trim() === '') {
    return opp.status;
  }
  const parsed = Date.parse(opp.deadline);
  if (Number.isNaN(parsed)) {
    return opp.status;
  }
  const now = Date.now();
  const daysLeft = Math.ceil((parsed - now) / (1000 * 60 * 60 * 24));
  if (daysLeft < 0) return 'Expired';
  if (daysLeft <= 14) return 'Closing soon';
  return opp.status === 'Upcoming' ? 'Upcoming' : 'Open';
}

export function daysUntilDeadline(deadline?: string): number | null {
  if (!deadline) return null;
  const trimmed = deadline.trim();
  if (!trimmed || /not specified|rolling|ongoing|varies|varying|until filled/i.test(trimmed)) {
    return null;
  }
  const isoMatch = trimmed.match(/^(\d{4}-\d{2}-\d{2})(?:$|[T\s])/);
  const parsed = isoMatch ? Date.parse(`${isoMatch[1]}T23:59:59Z`) : Date.parse(trimmed);
  if (Number.isNaN(parsed)) return null;
  return Math.floor((parsed - Date.now()) / (1000 * 60 * 60 * 24));
}

export function computeRecommendationMatches(
  opp: Opportunity,
  profile: UserProfile | null
): { score: number; reasons: string[] } {
  if (!profile) return { score: 0, reasons: [] };
  const reasons: string[] = [];
  let score = 0;

  if (profile.preferredCategories?.includes(opp.category)) {
    score += 3;
    reasons.push(`Matches your preferred category (${opp.category})`);
  }

  if (profile.accountType === 'ngo') {
    const audienceText = (opp.targetAudience || []).join(' ').toLowerCase();
    const orgElig = (opp.orgEligibility || '').toLowerCase();
    if (
      audienceText.includes('ngo') ||
      audienceText.includes('cbo') ||
      audienceText.includes('women-led') ||
      audienceText.includes('youth-led') ||
      orgElig.includes('ngo') ||
      orgElig.includes('community')
    ) {
      score += 3;
      reasons.push('Relevant for NGOs / community organisations');
    }
    if (opp.nigeriaEligibility === 'Eligible') {
      score += 2;
      reasons.push('Accepts Nigerian organisations');
    }
  } else {
    const audienceText = (opp.targetAudience || []).join(' ').toLowerCase();
    if (
      audienceText.includes('student') ||
      audienceText.includes('graduate') ||
      audienceText.includes('professional') ||
      audienceText.includes('practitioner') ||
      audienceText.includes('researcher') ||
      audienceText.includes('youth') ||
      audienceText.includes('volunteer')
    ) {
      score += 2;
      reasons.push('Open to individual applicants');
    }
    if (opp.nigeriaEligibility === 'Eligible') {
      score += 2;
      reasons.push('Nigeria listed as eligible');
    }
  }

  const hay = `${opp.title} ${opp.shortDescription} ${opp.subcategory || ''} ${(opp.tags || []).join(' ')}`.toLowerCase();
  const matchedInterests = (profile.interests || []).filter((interest) => {
    const token = interest.toLowerCase().split(' ')[0];
    return token.length > 3 && hay.includes(token);
  });
  if (matchedInterests.length > 0) {
    score += matchedInterests.length * 2;
    reasons.push(`Aligns with ${matchedInterests.slice(0, 2).join(' & ')}`);
  }

  return { score, reasons };
}

export function cleanOptionalStrings<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out as T;
}

// ---- Opportunities ----
export async function fetchPublishedOpportunities(maxCount = 100): Promise<Opportunity[]> {
  try {
    const q = query(
      collection(db, 'opportunities'),
      where('published', '==', true),
      limit(maxCount)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Omit<Opportunity, 'id'>;
      const opp: Opportunity = { id: d.id, ...data };
      return { ...opp, status: computeEffectiveStatus(opp) };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'opportunities');
  }
}

// ---- Shared Online Grounded Opportunities (auto-saved for all users) ----
export function onlineToOpportunity(item: OnlinePreviewOpportunity): Opportunity {
  const safeSlug = item.slug || slugify(item.title);
  const defaultFull = `${item.shortDescription || 'Opportunity retrieved from live online sources.'}\n\nNote: This listing was discovered via live online search and saved to CCAPAD Opportunity Hub for quick discovery. Always verify final eligibility, deadlines, and instructions directly on the official website.`;
  const raw: Opportunity = {
    id: item.id || safeSlug,
    slug: safeSlug,
    title: item.title,
    shortDescription: item.shortDescription || 'Retrieved from live online sources.',
    fullDescription: item.fullDescription?.trim() ? item.fullDescription.trim() : defaultFull,
    category: item.category,
    organisation: item.organisation,
    eligibleCountries:
      item.eligibleCountries && item.eligibleCountries.length > 0
        ? item.eligibleCountries
        : item.nigeriaEligibility === 'Eligible'
          ? ['Nigeria']
          : ['Check official source'],
    nigeriaEligibility: item.nigeriaEligibility || 'Not specified by the source',
    fundingAmount: item.fundingAmount || undefined,
    currency: item.currency || undefined,
    benefits: item.benefits && item.benefits.length > 0 ? item.benefits : undefined,
    requiredDocuments:
      item.requiredDocuments && item.requiredDocuments.length > 0
        ? item.requiredDocuments
        : undefined,
    applicationInstructions: item.applicationInstructions || undefined,
    tags: item.tags && item.tags.length > 0 ? item.tags : undefined,
    deadline:
      item.deadline && item.deadline !== 'Not specified by the source' ? item.deadline : '',
    sourceUrl: item.sourceUrl || '',
    applicationUrl: item.applicationUrl || item.sourceUrl || '',
    dateDiscovered: item.discoveredAt ? item.discoveredAt.slice(0, 10) : new Date().toISOString().slice(0, 10),
    lastCheckedDate: item.updatedAt
      ? item.updatedAt.slice(0, 10)
      : item.discoveredAt
        ? item.discoveredAt.slice(0, 10)
        : new Date().toISOString().slice(0, 10),
    verificationStatus: 'Official source cited',
    status: item.deadline && /rolling/i.test(item.deadline) ? 'Rolling application' : 'Open',
    featured: false,
    published: true,
    isDemo: false,
    targetAudience:
      item.targetAudience && item.targetAudience.length > 0
        ? item.targetAudience
        : ['NGOs & Individuals'],
    createdBy: 'system',
  };
  return { ...raw, status: computeEffectiveStatus(raw) };
}

export async function fetchOnlineOpportunities(maxCount = 1000): Promise<OnlinePreviewOpportunity[]> {
  try {
    const q = query(
      collection(db, 'onlineOpportunities'),
      where('published', '==', true),
      limit(maxCount)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        slug: String(data.slug || d.id),
        category: data.category as OnlinePreviewOpportunity['category'],
        title: String(data.title || ''),
        organisation: String(data.organisation || 'Not specified by the source'),
        shortDescription: String(data.shortDescription || ''),
        fullDescription: typeof data.fullDescription === 'string' ? data.fullDescription : undefined,
        nigeriaEligibility: (data.nigeriaEligibility as OnlinePreviewOpportunity['nigeriaEligibility']) || 'Not specified by the source',
        deadline: String(data.deadline || 'Not specified by the source'),
        sourceUrl: String(data.sourceUrl || ''),
        applicationUrl: String(data.applicationUrl || ''),
        sourceTitle: typeof data.sourceTitle === 'string' ? data.sourceTitle : '',
        searchQuery: typeof data.searchQuery === 'string' ? data.searchQuery : '',
        discoveredAt: typeof data.discoveredAt === 'string' ? data.discoveredAt : '',
        groundingSources: Array.isArray(data.groundingSources)
          ? (data.groundingSources as OnlinePreviewOpportunity['groundingSources'])
          : [],
        fundingAmount: typeof data.fundingAmount === 'string' ? data.fundingAmount : undefined,
        currency: typeof data.currency === 'string' ? data.currency : undefined,
        eligibleCountries: Array.isArray(data.eligibleCountries)
          ? (data.eligibleCountries as string[])
          : undefined,
        targetAudience: Array.isArray(data.targetAudience)
          ? (data.targetAudience as string[])
          : undefined,
        benefits: Array.isArray(data.benefits) ? (data.benefits as string[]) : undefined,
        requiredDocuments: Array.isArray(data.requiredDocuments)
          ? (data.requiredDocuments as string[])
          : undefined,
        applicationInstructions:
          typeof data.applicationInstructions === 'string'
            ? data.applicationInstructions
            : undefined,
        tags: Array.isArray(data.tags) ? (data.tags as string[]) : undefined,
        adminNotes: typeof data.adminNotes === 'string' ? data.adminNotes : undefined,
        updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : undefined,
        isSavedInDb: true,
        isOnlineLive: true,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'onlineOpportunities');
  }
}

function buildOnlineDocPayload(
  item: OnlinePreviewOpportunity,
  safeSlug: string,
  uid: string,
  nowIso: string,
  safeQuery: string
) {
  const cleanSource =
    item.sourceUrl && /^https?:\/\//i.test(item.sourceUrl) ? item.sourceUrl.slice(0, 500) : '';
  const cleanApp =
    item.applicationUrl && /^https?:\/\//i.test(item.applicationUrl)
      ? item.applicationUrl.slice(0, 500)
      : cleanSource;
  if (!cleanSource && !cleanApp) return null;

  const cleanSources = (item.groundingSources || [])
    .filter((s) => s && typeof s.url === 'string' && /^https?:\/\//i.test(s.url))
    .slice(0, 10)
    .map((s) => ({
      url: s.url.slice(0, 500),
      title: typeof s.title === 'string' ? s.title.slice(0, 160) : '',
    }));

  const safeTitle = (item.title || '').trim().slice(0, 220);
  if (safeTitle.length < 3) return null;
  const safeOrg = (item.organisation || 'Not specified by the source').trim().slice(0, 180);
  if (safeOrg.length < 2) return null;

  return {
    slug: safeSlug,
    title: safeTitle,
    organisation: safeOrg,
    category: item.category,
    shortDescription: (item.shortDescription || '').slice(0, 500),
    nigeriaEligibility: item.nigeriaEligibility || 'Not specified by the source',
    deadline: (item.deadline || 'Not specified by the source').slice(0, 60),
    sourceUrl: cleanSource || cleanApp,
    applicationUrl: cleanApp || cleanSource,
    sourceTitle: (item.sourceTitle || '').slice(0, 220),
    searchQuery: safeQuery || (item.searchQuery || '').slice(0, 260),
    groundingSources: cleanSources,
    verificationStatus: 'Official source cited' as const,
    published: true,
    discoveredAt: (item.discoveredAt || nowIso).slice(0, 40),
    createdBy: uid,
    createdAt: serverTimestamp(),
  };
}

export async function saveOnlineOpportunitiesToDB(
  items: OnlinePreviewOpportunity[],
  existingIds: Set<string>,
  searchQuery = ''
): Promise<number> {
  const uid = auth.currentUser?.uid;
  if (!uid || items.length === 0) return 0;

  const nowIso = new Date().toISOString();
  const safeQuery = searchQuery.trim().slice(0, 260);

  // Deduplicate candidate batch upfront against existingIds & intra-batch collisions
  const pending: { safeSlug: string; payload: NonNullable<ReturnType<typeof buildOnlineDocPayload>> }[] = [];
  const seenBatch = new Set<string>();

  for (const item of items.slice(0, 500)) {
    const safeSlug = slugify(item.slug || item.title).slice(0, 120);
    if (
      !safeSlug ||
      safeSlug.length < 2 ||
      !/^[a-z0-9-]+$/.test(safeSlug) ||
      existingIds.has(safeSlug) ||
      seenBatch.has(safeSlug)
    ) {
      continue;
    }
    const payload = buildOnlineDocPayload(item, safeSlug, uid, nowIso, safeQuery);
    if (!payload) continue;
    seenBatch.add(safeSlug);
    pending.push({ safeSlug, payload });
  }

  if (pending.length === 0) return 0;

  // Commit in fast writeBatch chunks of 40 docs (no per-doc getDoc latency)
  const CHUNK_SIZE = 40;
  let savedCount = 0;

  for (let i = 0; i < pending.length; i += CHUNK_SIZE) {
    const chunk = pending.slice(i, i + CHUNK_SIZE);
    try {
      const batch = writeBatch(db);
      for (const entry of chunk) {
        batch.set(doc(db, 'onlineOpportunities', entry.safeSlug), entry.payload);
      }
      await batch.commit();
      for (const entry of chunk) existingIds.add(entry.safeSlug);
      savedCount += chunk.length;
    } catch {
      // If a batch hits an already-existing doc or single rule rejection, fallback per item
      for (const entry of chunk) {
        try {
          const ref = doc(db, 'onlineOpportunities', entry.safeSlug);
          const snap = await getDoc(ref);
          if (snap.exists()) {
            existingIds.add(entry.safeSlug);
            continue;
          }
          await setDoc(ref, entry.payload);
          existingIds.add(entry.safeSlug);
          savedCount++;
        } catch (err) {
          console.warn(
            `Could not save online opportunity "${entry.safeSlug}":`,
            err instanceof Error ? err.message : String(err)
          );
        }
      }
    }
  }
  return savedCount;
}

export async function saveOrUpdateOnlineOpportunityAdmin(
  item: OnlinePreviewOpportunity
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required');
  const safeSlug = slugify(item.slug || item.title).slice(0, 120);
  if (!safeSlug || safeSlug.length < 2) {
    throw new Error('Title or slug is too short.');
  }
  const nowIso = new Date().toISOString();
  const cleanSource =
    item.sourceUrl && /^https?:\/\//i.test(item.sourceUrl) ? item.sourceUrl.slice(0, 500) : '';
  const cleanApp =
    item.applicationUrl && /^https?:\/\//i.test(item.applicationUrl)
      ? item.applicationUrl.slice(0, 500)
      : cleanSource;

  const basePayload = {
    slug: safeSlug,
    title: item.title.trim().slice(0, 220),
    organisation: (item.organisation || 'Not specified by the source').trim().slice(0, 180),
    category: item.category,
    shortDescription: (item.shortDescription || '').trim().slice(0, 500),
    nigeriaEligibility: item.nigeriaEligibility || 'Not specified by the source',
    deadline: (item.deadline || 'Not specified by the source').trim().slice(0, 60),
    sourceUrl: cleanSource,
    applicationUrl: cleanApp,
    sourceTitle: (item.sourceTitle || '').trim().slice(0, 220),
    searchQuery: (item.searchQuery || 'Updated by administrator').trim().slice(0, 260),
    groundingSources: (item.groundingSources || [])
      .filter((s) => s && typeof s.url === 'string' && /^https?:\/\//i.test(s.url))
      .slice(0, 10)
      .map((s) => ({
        url: s.url.slice(0, 500),
        title: typeof s.title === 'string' ? s.title.slice(0, 160) : '',
      })),
    verificationStatus: 'Official source cited',
    published: true,
    discoveredAt: (item.discoveredAt || nowIso).slice(0, 40),
  };

  const enrichmentPayload: Record<string, unknown> = {
    updatedAt: nowIso,
    fullDescription: item.fullDescription?.trim() || '',
    fundingAmount: item.fundingAmount?.trim() || '',
    currency: item.currency?.trim() || '',
    eligibleCountries: item.eligibleCountries || [],
    targetAudience: item.targetAudience || [],
    benefits: item.benefits || [],
    requiredDocuments: item.requiredDocuments || [],
    applicationInstructions: item.applicationInstructions?.trim() || '',
    tags: item.tags || [],
    adminNotes: item.adminNotes?.trim() || '',
  };

  try {
    const ref = doc(db, 'onlineOpportunities', safeSlug);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      // First create with strict isValidOnlineOpportunity keys
      await setDoc(ref, {
        ...basePayload,
        createdBy: uid,
        createdAt: serverTimestamp(),
      });
    }
    // Then apply admin update including any enriched fields
    await updateDoc(ref, {
      ...basePayload,
      ...enrichmentPayload,
    });
    await logAudit(
      snap.exists() ? 'update_online_opportunity' : 'create_online_opportunity',
      'online_opportunity',
      safeSlug,
      `Saved searched/online item: "${basePayload.title}"`
    );
    return safeSlug;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'onlineOpportunities');
  }
}

export async function deleteOnlineOpportunityAdmin(slug: string, title: string): Promise<void> {
  const safeSlug = slugify(slug).slice(0, 120);
  if (!safeSlug) return;
  try {
    const ref = doc(db, 'onlineOpportunities', safeSlug);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await deleteDoc(ref);
      await logAudit(
        'delete_online_opportunity',
        'online_opportunity',
        safeSlug,
        `Removed searched/online item: "${title}"`
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'onlineOpportunities');
  }
}

export async function fetchAllOpportunitiesAdmin(maxCount = 150): Promise<Opportunity[]> {
  try {
    const q = query(collection(db, 'opportunities'), limit(maxCount));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Opportunity, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'opportunities');
  }
}

export async function saveOpportunity(
  data: Omit<Opportunity, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>,
  existingId?: string
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required');
  const safeSlug = slugify(data.slug || data.title);
  const { id: _id, createdAt: _cAt, updatedAt: _uAt, createdBy: _cBy, ...safeData } =
    data as Opportunity;
  const payload = cleanOptionalStrings({
    ...safeData,
    slug: safeSlug,
    eligibleCountries: (data.eligibleCountries || []).slice(0, 20),
    targetAudience: (data.targetAudience || []).slice(0, 10),
    benefits: (data.benefits || []).slice(0, 15),
    requiredDocuments: (data.requiredDocuments || []).slice(0, 15),
    tags: (data.tags || []).slice(0, 10),
    sourceUrl: data.sourceUrl && /^https?:\/\//i.test(data.sourceUrl) ? data.sourceUrl : '',
    applicationUrl: data.applicationUrl && /^https?:\/\//i.test(data.applicationUrl) ? data.applicationUrl : '',
    title: data.title.slice(0, 220),
    shortDescription: data.shortDescription.slice(0, 400),
    fullDescription: data.fullDescription.slice(0, 8000),
    organisation: data.organisation.slice(0, 180),
    deadline: data.deadline ? data.deadline.slice(0, 40) : '',
    fundingAmount: data.fundingAmount ? data.fundingAmount.slice(0, 120) : undefined,
    currency: data.currency ? data.currency.slice(0, 20) : undefined,
  });

  try {
    if (existingId) {
      await updateDoc(doc(db, 'opportunities', existingId), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
      await logAudit('update_opportunity', 'opportunity', existingId, `Updated "${payload.title}"`);
      return existingId;
    } else {
      const ref = doc(collection(db, 'opportunities'));
      await setDoc(ref, {
        ...payload,
        createdBy: uid,
        createdAt: serverTimestamp(),
      });
      await logAudit('create_opportunity', 'opportunity', ref.id, `Created "${payload.title}"`);
      return ref.id;
    }
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, 'opportunities');
  }
}

export async function deleteOpportunityById(id: string, title: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'opportunities', id));
    await logAudit('delete_opportunity', 'opportunity', id, `Deleted "${title}"`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `opportunities/${id}`);
  }
}

export async function removeAllDemoRecords(): Promise<number> {
  try {
    const oppSnap = await getDocs(query(collection(db, 'opportunities'), where('isDemo', '==', true), limit(100)));
    const resSnap = await getDocs(query(collection(db, 'resources'), where('isDemo', '==', true), limit(100)));
    const batch = writeBatch(db);
    oppSnap.docs.forEach((d) => batch.delete(d.ref));
    resSnap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
    const total = oppSnap.size + resSnap.size;
    await logAudit('clear_demo_records', 'system', 'demo', `Removed ${total} demonstration records`);
    return total;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'opportunities');
  }
}

// ---- Demo Seeding (explicit admin action, guarded by sentinel) ----
export async function checkDemoSeeded(): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'appMeta', 'demoSeedStatus'));
    return snap.exists() && snap.data()?.demoSeeded === true;
  } catch {
    return false;
  }
}

export async function seedDemoContent(): Promise<{ opportunities: number; resources: number }> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Admin sign-in required');
  try {
    const batch = writeBatch(db);
    for (const opp of DEMO_OPPORTUNITIES) {
      const ref = doc(db, 'opportunities', opp.slug);
      batch.set(ref, {
        ...opp,
        createdBy: uid,
        createdAt: serverTimestamp(),
      });
    }
    for (const res of DEMO_RESOURCES) {
      const ref = doc(db, 'resources', res.slug);
      batch.set(ref, {
        ...res,
        createdAt: serverTimestamp(),
      });
    }
    for (let i = 0; i < DEFAULT_ANNOUNCEMENTS.length; i++) {
      const ref = doc(db, 'announcements', `faq-${i + 1}`);
      batch.set(ref, {
        ...DEFAULT_ANNOUNCEMENTS[i],
        createdAt: serverTimestamp(),
      });
    }
    batch.set(doc(db, 'appMeta', 'demoSeedStatus'), {
      demoSeeded: true,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    await logAudit('seed_demo_content', 'system', 'demoSeedStatus', 'Seeded clearly-labelled demonstration records');
    return { opportunities: DEMO_OPPORTUNITIES.length, resources: DEMO_RESOURCES.length };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'appMeta/demoSeedStatus');
  }
}

// ---- Resources ----
export async function fetchPublishedResources(maxCount = 80): Promise<ResourceItem[]> {
  try {
    const q = query(collection(db, 'resources'), where('published', '==', true), limit(maxCount));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ResourceItem, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'resources');
  }
}

export async function fetchAllResourcesAdmin(maxCount = 100): Promise<ResourceItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'resources'), limit(maxCount)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ResourceItem, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'resources');
  }
}

export async function saveResource(
  data: Omit<ResourceItem, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const { id: _id, createdAt: _cAt, updatedAt: _uAt, ...safeData } = data as ResourceItem;
  const payload = cleanOptionalStrings({
    ...safeData,
    slug: slugify(data.slug || data.title),
    tags: (data.tags || []).slice(0, 10),
    contentMarkdown: (data.contentMarkdown || '').slice(0, 15000),
    externalUrl: data.externalUrl && /^https?:\/\//i.test(data.externalUrl) ? data.externalUrl : '',
  });
  try {
    if (existingId) {
      await updateDoc(doc(db, 'resources', existingId), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
      await logAudit('update_resource', 'resource', existingId, `Updated resource "${payload.title}"`);
      return existingId;
    } else {
      const ref = doc(collection(db, 'resources'));
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
      await logAudit('create_resource', 'resource', ref.id, `Created resource "${payload.title}"`);
      return ref.id;
    }
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, 'resources');
  }
}

export async function deleteResourceById(id: string, title: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'resources', id));
    await logAudit('delete_resource', 'resource', id, `Deleted resource "${title}"`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `resources/${id}`);
  }
}

// ---- External Platforms Directory ----
export async function fetchPublishedPlatforms(maxCount = 150): Promise<PlatformItem[]> {
  try {
    const q = query(collection(db, 'platforms'), where('published', '==', true), limit(maxCount));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PlatformItem, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'platforms');
  }
}

export async function fetchAllPlatformsAdmin(maxCount = 200): Promise<PlatformItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'platforms'), limit(maxCount)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PlatformItem, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'platforms');
  }
}

export async function savePlatform(
  data: Omit<PlatformItem, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Administrator authentication required.');
  const safeUrl = data.url.trim();
  if (!/^https?:\/\//i.test(safeUrl)) {
    throw new Error('Platform URL must start with https:// or http://');
  }
  const safeSlug = slugify(data.slug || data.name).slice(0, 140);
  const payload = {
    slug: safeSlug,
    name: data.name.trim().slice(0, 160),
    url: safeUrl.slice(0, 500),
    category: data.category,
    audience: data.audience.trim().slice(0, 160),
    cost: data.cost,
    nigeriaFocus: Boolean(data.nigeriaFocus),
    description: data.description.trim().slice(0, 800),
    tags: (data.tags || []).map((t) => t.trim()).filter(Boolean).slice(0, 10),
    featured: Boolean(data.featured),
    published: Boolean(data.published),
  };
  try {
    if (existingId) {
      await updateDoc(doc(db, 'platforms', existingId), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
      await logAudit('update_platform', 'platform', existingId, `Updated platform "${payload.name}"`);
      return existingId;
    } else {
      const ref = doc(db, 'platforms', safeSlug);
      const existingSnap = await getDoc(ref);
      const targetRef = existingSnap.exists() ? doc(collection(db, 'platforms')) : ref;
      await setDoc(targetRef, {
        ...payload,
        createdBy: uid,
        createdAt: serverTimestamp(),
      });
      await logAudit('create_platform', 'platform', targetRef.id, `Added platform "${payload.name}"`);
      return targetRef.id;
    }
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, 'platforms');
  }
}

export async function deletePlatformById(id: string, name: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'platforms', id));
    await logAudit('delete_platform', 'platform', id, `Deleted platform "${name}"`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `platforms/${id}`);
  }
}

export async function importStarterPlatforms(existing: PlatformItem[]): Promise<number> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Administrator authentication required.');
  const existingUrls = new Set(existing.map((p) => normalizePlatformUrl(p.url)));
  const existingSlugs = new Set(existing.map((p) => p.slug));
  const missing = STARTER_PLATFORMS.filter(
    (sp) => !existingUrls.has(normalizePlatformUrl(sp.url)) && !existingSlugs.has(sp.slug)
  );
  if (missing.length === 0) return 0;

  try {
    const batch = writeBatch(db);
    for (const sp of missing) {
      const ref = doc(db, 'platforms', sp.slug);
      batch.set(ref, {
        slug: sp.slug,
        name: sp.name,
        url: sp.url,
        category: sp.category,
        audience: sp.audience,
        cost: sp.cost,
        nigeriaFocus: sp.nigeriaFocus,
        description: sp.description,
        tags: sp.tags || [],
        featured: sp.featured,
        published: sp.published,
        createdBy: uid,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
    await logAudit(
      'import_starter_platforms',
      'platform',
      'directory',
      `Imported ${missing.length} verified platforms to the directory`
    );
    return missing.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'platforms');
  }
}

// ---- Announcements & FAQs ----
export async function fetchActiveAnnouncements(): Promise<AnnouncementItem[]> {
  try {
    const q = query(collection(db, 'announcements'), where('active', '==', true), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AnnouncementItem, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'announcements');
  }
}

export async function fetchAllAnnouncementsAdmin(): Promise<AnnouncementItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'announcements'), limit(80)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AnnouncementItem, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'announcements');
  }
}

export async function saveAnnouncement(data: Omit<AnnouncementItem, 'id' | 'createdAt'>): Promise<void> {
  try {
    await addDoc(collection(db, 'announcements'), { ...data, createdAt: serverTimestamp() });
    await logAudit('create_announcement', 'announcement', data.kind, `Added ${data.kind}: "${data.title}"`);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'announcements');
  }
}

export async function updateAnnouncement(
  id: string,
  data: Pick<AnnouncementItem, 'kind' | 'title' | 'body' | 'active'>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'announcements', id), {
      kind: data.kind,
      title: data.title.slice(0, 200),
      body: data.body.slice(0, 1500),
      active: data.active,
    });
    await logAudit('update_announcement', 'announcement', id, `Updated ${data.kind}: "${data.title}"`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `announcements/${id}`);
  }
}

export async function deleteAnnouncementById(id: string, title: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'announcements', id));
    await logAudit('delete_announcement', 'announcement', id, `Deleted post: "${title}"`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `announcements/${id}`);
  }
}

// ---- AI Discoveries (Admin Only) ----
export async function fetchAIDiscoveries(): Promise<AIDiscovery[]> {
  try {
    const snap = await getDocs(query(collection(db, 'aiDiscoveries'), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AIDiscovery, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'aiDiscoveries');
  }
}

export async function saveAIDiscovery(
  data: Omit<AIDiscovery, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Admin sign-in required');
  try {
    const ref = doc(collection(db, 'aiDiscoveries'));
    await setDoc(
      ref,
      cleanOptionalStrings({
        ...data,
        query: data.query.slice(0, 300),
        title: data.title.slice(0, 240),
        organisation: data.organisation.slice(0, 180),
        description: data.description.slice(0, 2500),
        eligibleCountries: (data.eligibleCountries || []).slice(0, 20),
        applicantType: (data.applicantType || []).slice(0, 10),
        requirements: (data.requirements || []).slice(0, 15),
        benefits: (data.benefits || []).slice(0, 15),
        groundingSources: (data.groundingSources || []).slice(0, 20),
        applicationUrl: data.applicationUrl && /^https?:\/\//i.test(data.applicationUrl) ? data.applicationUrl : '',
        sourceUrl: data.sourceUrl && /^https?:\/\//i.test(data.sourceUrl) ? data.sourceUrl : '',
        createdBy: uid,
        createdAt: serverTimestamp(),
      })
    );
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'aiDiscoveries');
  }
}

export async function updateAIDiscoveryStatus(
  id: string,
  reviewStatus: 'approved' | 'rejected',
  adminNotes = ''
): Promise<void> {
  try {
    await updateDoc(doc(db, 'aiDiscoveries', id), {
      reviewStatus,
      adminNotes: adminNotes.slice(0, 1000),
      updatedAt: serverTimestamp(),
    });
    await logAudit('review_ai_discovery', 'aiDiscovery', id, `Marked discovery as ${reviewStatus}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `aiDiscoveries/${id}`);
  }
}

export async function fetchDiscoverySchedules(): Promise<DiscoverySchedule[]> {
  try {
    const snap = await getDocs(query(collection(db, 'discoverySchedules'), limit(40)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DiscoverySchedule, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'discoverySchedules');
  }
}

export async function saveDiscoverySchedule(
  data: Omit<DiscoverySchedule, 'id' | 'createdAt' | 'createdBy'>
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Admin sign-in required');
  try {
    await addDoc(collection(db, 'discoverySchedules'), {
      ...data,
      createdBy: uid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'discoverySchedules');
  }
}

export async function deleteDiscoverySchedule(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'discoverySchedules', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `discoverySchedules/${id}`);
  }
}

// ---- External Submissions & Reports ----
export async function submitExternalOpportunity(
  data: Omit<ExternalSubmission, 'id' | 'status' | 'createdAt' | 'updatedAt' | 'adminNotes'>
): Promise<void> {
  try {
    const ref = doc(collection(db, 'submissions'));
    await setDoc(
      ref,
      cleanOptionalStrings({
        ...data,
        status: 'pending_review',
        createdAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'submissions');
  }
}

export async function fetchSubmissionsAdmin(): Promise<ExternalSubmission[]> {
  try {
    const snap = await getDocs(query(collection(db, 'submissions'), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ExternalSubmission, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'submissions');
  }
}

export async function updateSubmissionStatus(
  id: string,
  status: 'approved' | 'rejected',
  adminNotes = ''
): Promise<void> {
  try {
    await updateDoc(doc(db, 'submissions', id), {
      status,
      adminNotes: adminNotes.slice(0, 1000),
      updatedAt: serverTimestamp(),
    });
    await logAudit('review_submission', 'submission', id, `Marked external submission as ${status}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `submissions/${id}`);
  }
}

export async function submitOpportunityReport(
  data: Omit<OpportunityReport, 'id' | 'status' | 'createdAt'>
): Promise<void> {
  try {
    const ref = doc(collection(db, 'reports'));
    await setDoc(
      ref,
      cleanOptionalStrings({
        ...data,
        status: 'open',
        createdAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'reports');
  }
}

export async function fetchReportsAdmin(): Promise<OpportunityReport[]> {
  try {
    const snap = await getDocs(query(collection(db, 'reports'), limit(80)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OpportunityReport, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reports');
  }
}

export async function updateReportStatus(id: string, status: 'resolved' | 'dismissed'): Promise<void> {
  try {
    await updateDoc(doc(db, 'reports', id), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reports/${id}`);
  }
}

// ---- Newsletter ----
export async function subscribeNewsletter(
  data: Omit<NewsletterSubscriber, 'id' | 'active' | 'createdAt'>
): Promise<void> {
  try {
    const ref = doc(collection(db, 'newsletterSubscribers'));
    await setDoc(ref, {
      name: data.name.slice(0, 120),
      email: data.email.toLowerCase().trim().slice(0, 200),
      audienceType: data.audienceType,
      preferredCategories: data.preferredCategories.slice(0, 10),
      active: true,
      consentGiven: true,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'newsletterSubscribers');
  }
}

export async function submitUnsubscribeRequest(email: string, reason = ''): Promise<void> {
  try {
    const ref = doc(collection(db, 'unsubscribeRequests'));
    await setDoc(ref, {
      email: email.toLowerCase().trim().slice(0, 200),
      reason: reason.slice(0, 400),
      status: 'pending',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'unsubscribeRequests');
  }
}

export async function fetchSubscribersAdmin(): Promise<NewsletterSubscriber[]> {
  try {
    const snap = await getDocs(query(collection(db, 'newsletterSubscribers'), limit(200)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NewsletterSubscriber, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'newsletterSubscribers');
  }
}

export async function fetchCampaignsAdmin(): Promise<NewsletterCampaign[]> {
  try {
    const snap = await getDocs(query(collection(db, 'newsletterCampaigns'), limit(50)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NewsletterCampaign, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'newsletterCampaigns');
  }
}

export async function saveNewsletterCampaign(
  data: Omit<NewsletterCampaign, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Admin sign-in required');
  try {
    await addDoc(collection(db, 'newsletterCampaigns'), {
      ...data,
      createdBy: uid,
      createdAt: serverTimestamp(),
    });
    await logAudit('save_newsletter_campaign', 'newsletter', data.status, `Saved campaign "${data.subject}"`);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'newsletterCampaigns');
  }
}

// ---- User Personal Features ----
export async function updateUserProfile(uid: string, updates: Partial<UserProfile>): Promise<void> {
  const safe = cleanOptionalStrings({
    ...updates,
    displayName: updates.displayName?.slice(0, 120),
    address: updates.address?.slice(0, 300),
    phoneNumber: updates.phoneNumber?.slice(0, 40),
    organisationName: updates.organisationName?.slice(0, 180),
    interests: updates.interests?.slice(0, 15),
    preferredCategories: updates.preferredCategories?.slice(0, 10),
    organisationWebsite:
      updates.organisationWebsite && /^https?:\/\//i.test(updates.organisationWebsite)
        ? updates.organisationWebsite
        : updates.organisationWebsite === ''
          ? ''
          : undefined,
    updatedAt: serverTimestamp(),
  });
  delete (safe as Record<string, unknown>).role;
  delete (safe as Record<string, unknown>).suspended;
  delete (safe as Record<string, unknown>).uid;
  delete (safe as Record<string, unknown>).createdAt;

  try {
    await updateDoc(doc(db, 'users', uid), safe);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function deleteUserAccountData(uid: string): Promise<void> {
  try {
    const savedSnap = await getDocs(query(collection(db, 'users', uid, 'savedOpportunities'), limit(100)));
    const recentSnap = await getDocs(query(collection(db, 'users', uid, 'recentlyViewed'), limit(100)));
    const convSnap = await getDocs(query(collection(db, 'users', uid, 'aiConversations'), limit(50)));
    const docSnap = await getDocs(query(collection(db, 'users', uid, 'aiDocuments'), limit(50)));
    const batch = writeBatch(db);
    savedSnap.docs.forEach((d) => batch.delete(d.ref));
    recentSnap.docs.forEach((d) => batch.delete(d.ref));
    convSnap.docs.forEach((d) => batch.delete(d.ref));
    docSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'users', uid));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
  }
}

export async function fetchSavedOpportunities(uid: string): Promise<SavedOpportunity[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, 'savedOpportunities'), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SavedOpportunity, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/savedOpportunities`);
  }
}

export async function saveOpportunityBookmark(uid: string, opp: Opportunity): Promise<void> {
  try {
    await setDoc(doc(db, 'users', uid, 'savedOpportunities', opp.id), {
      opportunityId: opp.id,
      title: opp.title.slice(0, 220),
      organisation: opp.organisation.slice(0, 180),
      category: opp.category,
      slug: opp.slug,
      deadline: opp.deadline || '',
      status: opp.status,
      notes: '',
      reminderDays: [14, 7, 3, 1],
      ownerId: uid,
      createdAt: serverTimestamp(),
    });
    recordAnalyticsEvent('save', opp.category, opp.id, opp.title);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}/savedOpportunities/${opp.id}`);
  }
}

export async function updateSavedOpportunity(
  uid: string,
  oppId: string,
  updates: { notes?: string; reminderDays?: number[]; status?: string }
): Promise<void> {
  try {
    await updateDoc(
      doc(db, 'users', uid, 'savedOpportunities', oppId),
      cleanOptionalStrings({
        notes: updates.notes?.slice(0, 2000),
        reminderDays: updates.reminderDays?.slice(0, 4),
        status: updates.status?.slice(0, 60),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/savedOpportunities/${oppId}`);
  }
}

export async function removeSavedOpportunity(uid: string, oppId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', uid, 'savedOpportunities', oppId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}/savedOpportunities/${oppId}`);
  }
}

export async function recordRecentlyViewed(uid: string, opp: Opportunity): Promise<void> {
  try {
    const ref = doc(db, 'users', uid, 'recentlyViewed', opp.id);
    const exists = await getDoc(ref);
    if (exists.exists()) {
      await updateDoc(ref, {
        title: opp.title.slice(0, 220),
        organisation: opp.organisation.slice(0, 180),
        category: opp.category,
        slug: opp.slug,
        viewedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        opportunityId: opp.id,
        title: opp.title.slice(0, 220),
        organisation: opp.organisation.slice(0, 180),
        category: opp.category,
        slug: opp.slug,
        ownerId: uid,
        viewedAt: serverTimestamp(),
      });
    }
  } catch {
    // Non-critical tracking failure should not disrupt reading
  }
}

export async function fetchRecentlyViewed(uid: string): Promise<RecentlyViewedItem[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'users', uid, 'recentlyViewed'), orderBy('viewedAt', 'desc'), limit(10))
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RecentlyViewedItem, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/recentlyViewed`);
  }
}

// ---- Private AI Conversations & Documents ----
export async function saveAIConversation(
  uid: string,
  title: string,
  messages: ChatMessage[],
  existingId?: string
): Promise<string> {
  const safeMsgs = messages.slice(-20).map((m) => ({
    role: m.role,
    text: m.text.slice(0, 4000),
    timestamp: m.timestamp,
    sources: (m.sources || []).slice(0, 8),
  }));
  try {
    if (existingId) {
      await updateDoc(doc(db, 'users', uid, 'aiConversations', existingId), {
        title: title.slice(0, 180),
        messages: safeMsgs,
        updatedAt: serverTimestamp(),
      });
      return existingId;
    } else {
      const ref = doc(collection(db, 'users', uid, 'aiConversations'));
      await setDoc(ref, {
        title: title.slice(0, 180),
        messages: safeMsgs,
        ownerId: uid,
        createdAt: serverTimestamp(),
      });
      return ref.id;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/aiConversations`);
  }
}

export async function fetchAIConversations(uid: string): Promise<AIConversation[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, 'aiConversations'), limit(20)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AIConversation, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/aiConversations`);
  }
}

export async function saveAIDocument(
  uid: string,
  data: { toolType: NGOToolType; title: string; content: string; budgetCurrency?: string },
  existingId?: string
): Promise<string> {
  try {
    if (existingId) {
      await updateDoc(doc(db, 'users', uid, 'aiDocuments', existingId), {
        title: data.title.slice(0, 220),
        content: data.content.slice(0, 40000),
        budgetCurrency: data.budgetCurrency || 'NGN',
        updatedAt: serverTimestamp(),
      });
      return existingId;
    } else {
      const ref = doc(collection(db, 'users', uid, 'aiDocuments'));
      await setDoc(ref, {
        toolType: data.toolType,
        title: data.title.slice(0, 220),
        content: data.content.slice(0, 40000),
        budgetCurrency: data.budgetCurrency || 'NGN',
        ownerId: uid,
        createdAt: serverTimestamp(),
      });
      return ref.id;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/aiDocuments`);
  }
}

export async function fetchAIDocuments(uid: string): Promise<AIDocument[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, 'aiDocuments'), limit(50)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AIDocument, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/aiDocuments`);
  }
}

export async function deleteAIDocument(uid: string, docId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', uid, 'aiDocuments', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}/aiDocuments/${docId}`);
  }
}

// ---- Admin Users & Roles ----
export async function fetchAllUsersAdmin(): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(150)));
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function toggleUserSuspension(uid: string, suspended: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), { suspended, updatedAt: serverTimestamp() });
    await logAudit(suspended ? 'suspend_user' : 'reactivate_user', 'user', uid, `${suspended ? 'Suspended' : 'Reactivated'} user account`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function updateUserRoleSuperAdmin(targetUser: UserProfile, role: UserRole): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', targetUser.uid), { role, updatedAt: serverTimestamp() });
    if (role === 'user') {
      await deleteDoc(doc(db, 'admins', targetUser.uid));
    } else {
      const adminRef = doc(db, 'admins', targetUser.uid);
      const existingAdmin = await getDoc(adminRef);
      if (existingAdmin.exists()) {
        await updateDoc(adminRef, {
          displayName: targetUser.displayName.slice(0, 120),
          role,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(adminRef, {
          uid: targetUser.uid,
          email: targetUser.email,
          displayName: targetUser.displayName.slice(0, 120),
          role,
          createdAt: serverTimestamp(),
        });
      }
    }
    await logAudit('update_user_role', 'user', targetUser.uid, `Updated role for ${targetUser.email} to ${role}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `admins/${targetUser.uid}`);
  }
}

// ---- Audit & Analytics ----
export async function logAudit(
  action: string,
  targetType: string,
  targetId: string,
  summary: string
): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  try {
    await addDoc(collection(db, 'auditLogs'), {
      actorUid: user.uid,
      actorEmail: user.email || 'admin',
      action: action.slice(0, 120),
      targetType: targetType.slice(0, 80),
      targetId: targetId.slice(0, 160),
      summary: summary.slice(0, 500),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Do not break user flow if logging fails
  }
}

export async function fetchAuditLogsAdmin(): Promise<AuditLogItem[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(60))
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLogItem, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'auditLogs');
  }
}

export function recordAnalyticsEvent(
  eventType: AnalyticsEventItem['eventType'],
  category?: string,
  targetId?: string,
  label?: string
): void {
  const payload = cleanOptionalStrings({
    eventType,
    category: category?.slice(0, 80),
    targetId: targetId?.slice(0, 160),
    label: label?.slice(0, 180),
    createdAt: serverTimestamp(),
  });
  addDoc(collection(db, 'analyticsEvents'), payload).catch(() => {
    // Swallow non-critical telemetry errors silently
  });
}

export async function fetchAnalyticsEventsAdmin(): Promise<AnalyticsEventItem[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'analyticsEvents'), orderBy('createdAt', 'desc'), limit(250))
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AnalyticsEventItem, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'analyticsEvents');
  }
}
