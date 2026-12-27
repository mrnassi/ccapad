export type FeedCategory =
  | 'Grants'
  | 'Scholarships'
  | 'Jobs'
  | 'Fellowships'
  | 'Training'
  | 'Calls'
  | 'Events'
  | 'International Days';

export interface SmartFeedItem {
  id: string;
  slug: string;
  category: FeedCategory;
  title: string;
  organisation: string;
  shortDescription: string;
  nigeriaEligibility:
    | 'Eligible'
    | 'Potentially eligible'
    | 'Not eligible'
    | 'Not specified by the source';
  deadline: string;
  sourceUrl: string;
  applicationUrl: string;
  sourceTitle: string;
  searchQuery: string;
  discoveredAt: string;
  groundingSources: { url: string; title?: string }[];
  isOnlineLive: true;
}

export interface FeedSourceBreakdown {
  sourceName: string;
  count: number;
}

interface FeedSource {
  url: string;
  sourceName: string;
  defaultCategory: FeedCategory | null;
  maxItems?: number;
  nigeriaSpecific?: boolean;
}

export const LIVE_RSS_FEEDS: FeedSource[] = [
  {
    url: 'https://www.opportunitiesforafricans.com/category/grants/feed/',
    sourceName: 'Opportunities For Africans',
    defaultCategory: 'Grants',
    maxItems: 14,
  },
  {
    url: 'https://www.opportunitiesforafricans.com/category/scholarships/feed/',
    sourceName: 'Opportunities For Africans',
    defaultCategory: 'Scholarships',
    maxItems: 14,
  },
  {
    url: 'https://www.opportunitiesforafricans.com/category/jobs/feed/',
    sourceName: 'Opportunities For Africans',
    defaultCategory: 'Jobs',
    maxItems: 12,
  },
  {
    url: 'https://www.opportunitiesforafricans.com/category/fellowships/feed/',
    sourceName: 'Opportunities For Africans',
    defaultCategory: 'Fellowships',
    maxItems: 12,
  },
  {
    url: 'https://www.opportunitiesforafricans.com/category/contests/feed/',
    sourceName: 'Opportunities For Africans',
    defaultCategory: 'Calls',
    maxItems: 10,
  },
  {
    url: 'https://www.opportunitiesforafricans.com/feed/',
    sourceName: 'Opportunities For Africans',
    defaultCategory: null,
    maxItems: 15,
  },
  {
    url: 'https://www2.fundsforngos.org/feed/',
    sourceName: 'fundsforNGOs',
    defaultCategory: 'Grants',
    maxItems: 15,
  },
  {
    url: 'https://www.fundsforngos.org/feed/',
    sourceName: 'fundsforNGOs',
    defaultCategory: 'Grants',
    maxItems: 15,
  },
  {
    url: 'https://opportunitydesk.org/feed/',
    sourceName: 'Opportunity Desk',
    defaultCategory: null,
    maxItems: 14,
  },
  {
    url: 'https://opportunitydesk.org/category/jobs-and-internships/feed/',
    sourceName: 'Opportunity Desk',
    defaultCategory: 'Jobs',
    maxItems: 12,
  },
  {
    url: 'https://opportunitydesk.org/category/grants/feed/',
    sourceName: 'Opportunity Desk',
    defaultCategory: 'Grants',
    maxItems: 12,
  },
  {
    url: 'https://opportunitydesk.org/category/fellowships/feed/',
    sourceName: 'Opportunity Desk',
    defaultCategory: 'Fellowships',
    maxItems: 10,
  },
  {
    url: 'https://www.scholars4dev.com/feed/',
    sourceName: 'Scholars4Dev',
    defaultCategory: 'Scholarships',
    maxItems: 12,
  },
  {
    url: 'https://www.scholars4dev.com/category/scholarships-in-africa/feed/',
    sourceName: 'Scholars4Dev',
    defaultCategory: 'Scholarships',
    maxItems: 10,
  },
  {
    url: 'https://www.scholars4dev.com/category/target-groups/african-students/feed/',
    sourceName: 'Scholars4Dev',
    defaultCategory: 'Scholarships',
    maxItems: 10,
  },
  {
    url: 'https://www.ngojobsinafrica.com/feed/',
    sourceName: 'NGO Jobs in Africa',
    defaultCategory: 'Jobs',
    maxItems: 10,
  },
  {
    url: 'https://www.myjobmag.com/jobsxml.xml',
    sourceName: 'MyJobMag Nigeria',
    defaultCategory: 'Jobs',
    maxItems: 14,
    nigeriaSpecific: true,
  },
  {
    url: 'https://www.hotnigerianjobs.com/feed/',
    sourceName: 'HotNigerianJobs',
    defaultCategory: 'Jobs',
    maxItems: 14,
    nigeriaSpecific: true,
  },
];

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'are', 'open', 'your', 'into',
  'about', 'apply', 'now', 'call', 'calls', 'program', 'programme', 'opportunity',
  'opportunities', 'online', 'find', 'search', 'latest', 'recent', 'new', 'how', 'can',
  'what', 'which', 'where', 'have', 'will', 'all', 'any', 'our', 'their', 'more', 'most',
  '2025', '2026', '2027', '2028',
]);

const NOISE_TITLE_RE =
  /\b(job goody bag|weekly roundup|daily roundup|weekly recap|\(recap\)|jobs today|vacancies today|list of .* above usd|top \d+ (grants|scholarships|fellowships|jobs)|\d+\s+(?:hot\s+)?[a-z&\s-]{0,30}job opportunities currently open|currently open\s*[–-]\s*[a-z]+\s+\d{1,2},?\s+202\d|closing soon\s*[–-]\s*[a-z]+\s+\d{1,2},?\s+202\d)\b/i;

export function isNoiseOpportunityTitle(title: string): boolean {
  return NOISE_TITLE_RE.test(title || '');
}

export function toSlug(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 120) || 'opportunity'
  );
}

export function normalizeUrl(raw?: string | null): string {
  if (!raw || typeof raw !== 'string') return '';
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    // Strip tracking params for reliable deduplication
    const dropParams = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'ref', 'fbclid'];
    for (const p of dropParams) parsed.searchParams.delete(p);
    parsed.hash = '';
    let out = parsed.toString();
    if (out.endsWith('/') && parsed.pathname !== '/') {
      out = out.slice(0, -1);
    }
    return out.slice(0, 500);
  } catch {
    return '';
  }
}

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
}

export function normalizeQueryKey(query: string, category = 'All'): string {
  const uniqueTokens = Array.from(new Set(tokenize(query))).sort().slice(0, 10);
  return `${category.toLowerCase()}::${uniqueTokens.join('_') || 'general'}`;
}

export function jaccardSimilarity(a: string, b: string): number {
  const sa = new Set(tokenize(a));
  const sb = new Set(tokenize(b));
  if (sa.size === 0 || sb.size === 0) return 0;
  let overlap = 0;
  for (const tok of sa) {
    if (sb.has(tok)) overlap++;
  }
  const union = sa.size + sb.size - overlap;
  return union === 0 ? 0 : overlap / union;
}

export function isDuplicateOpportunity(
  candidate: { slug: string; title: string; sourceUrl?: string; applicationUrl?: string },
  existing: { slug: string; title: string; sourceUrl?: string; applicationUrl?: string }[]
): boolean {
  const candUrl = normalizeUrl(candidate.sourceUrl || candidate.applicationUrl);
  for (const ex of existing) {
    if (ex.slug === candidate.slug) return true;
    if (candUrl) {
      const exUrl = normalizeUrl(ex.sourceUrl || ex.applicationUrl);
      if (exUrl && exUrl === candUrl) return true;
    }
    if (candidate.title.length >= 16 && ex.title.length >= 16) {
      if (jaccardSimilarity(candidate.title, ex.title) >= 0.78) return true;
    }
  }
  return false;
}

export function isExpiredDeadline(deadline: string): boolean {
  if (!deadline || !/^\d{4}-\d{2}-\d{2}/.test(deadline)) return false;
  const iso = deadline.slice(0, 10);
  // Treat a deadline as valid until end of that day UTC (23:59:59Z)
  const parsed = Date.parse(`${iso}T23:59:59Z`);
  if (Number.isNaN(parsed)) return false;
  return parsed < Date.now();
}

export function rankOpportunitiesByQuery<
  T extends {
    title: string;
    organisation: string;
    category: string;
    shortDescription?: string;
    nigeriaEligibility?: string;
    deadline?: string;
  }
>(items: T[], query: string, category = 'All', maxResults = 12): T[] {
  const qTokens = tokenize(query);
  const catLower = category.toLowerCase();
  const todayMs = Date.now();

  const scored = items
    .map((item) => {
      if (catLower !== 'all' && item.category.toLowerCase() !== catLower) {
        return { item, score: -1 };
      }
      const titleLower = item.title.toLowerCase();
      const hay = `${titleLower} ${item.organisation} ${item.category} ${item.shortDescription || ''}`.toLowerCase();

      let score = 0;
      if (qTokens.length > 0) {
        for (const tok of qTokens) {
          if (titleLower.includes(tok)) score += 4;
          else if (hay.includes(tok)) score += 1.5;
        }
        // Require at least one keyword hit when a specific query is supplied
        if (score === 0) return { item, score: 0 };
      } else {
        score = 1;
      }

      if (item.nigeriaEligibility === 'Eligible') score += 1.5;
      else if (item.nigeriaEligibility === 'Potentially eligible') score += 0.5;

      // Demote clearly expired ISO deadlines so active items surface first
      if (item.deadline && /^\d{4}-\d{2}-\d{2}/.test(item.deadline)) {
        const dMs = Date.parse(item.deadline);
        if (!Number.isNaN(dMs)) {
          if (dMs < todayMs) score -= 5;
          else if (dMs - todayMs <= 30 * 24 * 60 * 60 * 1000) score += 1;
        }
      }
      return { item, score };
    })
    .filter((entry) => entry.score > 0);

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, maxResults).map((s) => s.item);
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&rsquo;|&lsquo;/g, "'")
    .replace(/&rdquo;|&ldquo;/g, '"')
    .replace(/&ndash;|&mdash;/g, '–')
    .replace(/&hellip;/g, '...');
}

function stripHtml(raw: string): string {
  return decodeHtmlEntities(raw)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s*The post\s+.*?\s+appeared first on.*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(block: string, tagName: string): string {
  const re = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const match = block.match(re);
  return match ? match[1].trim() : '';
}

function extractAtomLink(block: string): string {
  const altMatch = block.match(/<link[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["']/i);
  if (altMatch) return altMatch[1];
  const anyMatch = block.match(/<link[^>]*href=["']([^"']+)["']/i);
  if (anyMatch) return anyMatch[1];
  return stripHtml(extractTag(block, 'link'));
}

function extractAllTags(block: string, tagName: string): string[] {
  const re = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, 'gi');
  const out: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = re.exec(block)) !== null) {
    const cleaned = stripHtml(match[1]);
    if (cleaned) out.push(cleaned);
  }
  return out;
}

function classifyCategory(
  title: string,
  description: string,
  tags: string[],
  defaultCategory: FeedCategory | null
): FeedCategory {
  const combined = `${title} ${tags.join(' ')} ${description}`.toLowerCase();
  const scores: Record<FeedCategory, number> = {
    Grants: 0,
    Scholarships: 0,
    Jobs: 0,
    Fellowships: 0,
    Training: 0,
    Calls: 0,
    Events: 0,
    'International Days': 0,
  };

  if (/\b(scholarship|bursary|masters|master's|phd|undergraduate|postgraduate|tuition|mba)\b/.test(combined)) scores.Scholarships += 4;
  if (/\b(fellowship|fellows|leadership program|exchange program|cohort)\b/.test(combined)) scores.Fellowships += 4;
  if (/\b(grant|grants|seed fund|funding call|small grant|micro-grant|fund for ngos|funds for)\b/.test(combined)) scores.Grants += 4;
  if (/\b(job|vacancy|vacancies|recruitment|intern|internship|officer|coordinator|manager|director|specialist|analyst|hiring|career)\b/.test(combined)) scores.Jobs += 3.5;
  if (/\b(training|course|bootcamp|workshop|webinar|capacity building|academy|mooc|e-learning|certificate program)\b/.test(combined)) scores.Training += 4;
  if (/\b(call for proposals|rfp|eoi|expression of interest|tender|consultancy|consultant|competition|challenge|contest|hack|pitch|call for papers|call for applications)\b/.test(combined)) scores.Calls += 4;
  if (/\b(conference|summit|forum|symposium|expo|festival|dialogue|convention|event)\b/.test(combined)) scores.Events += 4;
  if (/\b(international day|world .* day|observance|16 days of activism)\b/.test(combined)) scores['International Days'] += 3;

  // Give slight weight to feed default category
  if (defaultCategory) scores[defaultCategory] += 1.8;

  let best: FeedCategory = defaultCategory || 'Grants';
  let bestScore = -1;
  for (const [cat, score] of Object.entries(scores) as [FeedCategory, number][]) {
    if (score > bestScore) {
      bestScore = score;
      best = cat;
    }
  }
  return best;
}

const MONTH_MAP: Record<string, string> = {
  jan: '01', january: '01',
  feb: '02', february: '02',
  mar: '03', march: '03',
  apr: '04', april: '04',
  may: '05',
  jun: '06', june: '06',
  jul: '07', july: '07',
  aug: '08', august: '08',
  sep: '09', sept: '09', september: '09',
  oct: '10', october: '10',
  nov: '11', november: '11',
  dec: '12', december: '12',
};

function isValidYmd(year: number, month: number, day: number): boolean {
  if (year < 2020 || year > 2035 || month < 1 || month > 12 || day < 1 || day > 31) return false;
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
}

function toIsoDate(year: number, month: number, day: number): string | null {
  if (!isValidYmd(year, month, day)) return null;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function inferYearForMonthDay(month: number, day: number, referenceMs = Date.now()): number {
  const now = new Date(referenceMs);
  const currentYear = now.getUTCFullYear();
  const candidate = Date.UTC(currentYear, month - 1, day, 23, 59, 59);
  // If more than 45 days in the past, assume next year's cycle
  if (candidate < referenceMs - 45 * 24 * 60 * 60 * 1000) {
    return currentYear + 1;
  }
  return currentYear;
}

const MONTH_ALT =
  'jan(?:uary|\\.)?|feb(?:ruary|\\.)?|mar(?:ch|\\.)?|apr(?:il|\\.)?|may|jun(?:e|\\.)?|jul(?:y|\\.)?|aug(?:ust|\\.)?|sep(?:t(?:ember|\\.)?|\\.)?|oct(?:ober|\\.)?|nov(?:ember|\\.)?|dec(?:ember|\\.)?';

const DEADLINE_LABEL =
  '(?:application\\s+deadline|submission\\s+deadline|entry\\s+deadline|nomination\\s+deadline|proposal\\s+deadline|registration\\s+deadline|closing\\s+date|last\\s+date(?:\\s+to\\s+apply|\\s+for\\s+submission)?|deadline(?:\\s+is|\\s+for\\s+applications?)?|closes?(?:\\s+on)?|applications?\\s+close(?:\\s+on)?|entries\\s+close(?:\\s+on)?|nominations?\\s+close(?:\\s+on)?|submissions?\\s+close(?:\\s+on)?|apply\\s+(?:by|before|no\\s+later\\s+than|on\\s+or\\s+before)|submit\\s+(?:by|before|no\\s+later\\s+than|on\\s+or\\s+before)|due\\s+(?:by|on|date)|open\\s+until|valid\\s+until|expires?(?:\\s+on)?|ends?(?:\\s+on)?|no\\s+later\\s+than|on\\s+or\\s+before)';

export function extractDeadline(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return 'Not specified by the source';

  // Status-style deadlines first (explicitly stated by source)
  if (/\b(?:deadline|application)\s*[:\-–]?\s*(?:varying|varies)\s+by\s+(?:institution|university|school|country|programme|program|provider)/i.test(clean)) {
    return 'Varying by institution';
  }
  if (/\b(?:open\s+until\s+filled|until\s+position\s+is\s+filled)\b/i.test(clean)) {
    return 'Open until filled';
  }
  if (/\b(?:deadline|application)\s*[:\-–]?\s*(?:ongoing|continuous|open\s+year[- ]round|accepted\s+year[- ]round)\b/i.test(clean)) {
    return 'Ongoing';
  }
  if (/\b(?:rolling\s+(?:basis|deadline|application|admissions?|review)|reviewed\s+on\s+a\s+rolling\s+basis|accepted\s+on\s+a\s+rolling\s+basis)\b/i.test(clean)) {
    return 'Rolling application';
  }

  // 1) ISO YYYY-MM-DD near a deadline label
  const isoLabeled = clean.match(new RegExp(`\\b${DEADLINE_LABEL}[^\\d]{0,40}(20\\d{2})[-/](0?[1-9]|1[0-2])[-/](0?[1-9]|[12]\\d|3[01])\\b`, 'i'));
  if (isoLabeled) {
    const out = toIsoDate(Number(isoLabeled[1]), Number(isoLabeled[2]), Number(isoLabeled[3]));
    if (out) return out;
  }

  // 2) "Month DD, YYYY" near a deadline label
  const mdyLabeled = clean.match(
    new RegExp(`\\b${DEADLINE_LABEL}[^a-zA-Z0-9]{0,42}(${MONTH_ALT})\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(20\\d{2})\\b`, 'i')
  );
  if (mdyLabeled) {
    const mm = Number(MONTH_MAP[mdyLabeled[1].toLowerCase().replace(/\./g, '')]);
    const out = toIsoDate(Number(mdyLabeled[3]), mm, Number(mdyLabeled[2]));
    if (out) return out;
  }

  // 3) "DD Month YYYY" near a deadline label
  const dmyLabeled = clean.match(
    new RegExp(`\\b${DEADLINE_LABEL}[^a-zA-Z0-9]{0,42}(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${MONTH_ALT}),?\\s+(20\\d{2})\\b`, 'i')
  );
  if (dmyLabeled) {
    const mm = Number(MONTH_MAP[dmyLabeled[2].toLowerCase().replace(/\./g, '')]);
    const out = toIsoDate(Number(dmyLabeled[3]), mm, Number(dmyLabeled[1]));
    if (out) return out;
  }

  // 4) Numeric DD/MM/YYYY or DD-MM-YYYY near a deadline label (Nigeria / Commonwealth convention)
  const numericLabeled = clean.match(
    new RegExp(`\\b${DEADLINE_LABEL}[^\\d]{0,40}(\\d{1,2})[./-](\\d{1,2})[./-](20\\d{2})\\b`, 'i')
  );
  if (numericLabeled) {
    const p1 = Number(numericLabeled[1]);
    const p2 = Number(numericLabeled[2]);
    const yr = Number(numericLabeled[3]);
    // If second part > 12, swap as MM/DD/YYYY; otherwise DD/MM/YYYY
    const out = p2 > 12 ? toIsoDate(yr, p1, p2) : toIsoDate(yr, p2, p1);
    if (out) return out;
  }

  // 5) "Month DD" or "DD Month" without year near a strong deadline label
  const mdyNoYear = clean.match(
    new RegExp(`\\b(?:application\\s+deadline|closing\\s+date|last\\s+date\\s+to\\s+apply|deadline|closes?(?:\\s+on)?|apply\\s+by|before)\\s*[:\\-–]?\\s*(${MONTH_ALT})\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?!\\s*,?\\s*20\\d{2})`, 'i')
  );
  if (mdyNoYear) {
    const mm = Number(MONTH_MAP[mdyNoYear[1].toLowerCase().replace(/\./g, '')]);
    const dd = Number(mdyNoYear[2]);
    if (mm && dd >= 1 && dd <= 31) {
      const out = toIsoDate(inferYearForMonthDay(mm, dd), mm, dd);
      if (out) return out;
    }
  }

  const dmyNoYear = clean.match(
    new RegExp(`\\b(?:application\\s+deadline|closing\\s+date|last\\s+date\\s+to\\s+apply|deadline|closes?(?:\\s+on)?|apply\\s+by|before)\\s*[:\\-–]?\\s*(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${MONTH_ALT})\\b(?!\\s*,?\\s*20\\d{2})`, 'i')
  );
  if (dmyNoYear) {
    const dd = Number(dmyNoYear[1]);
    const mm = Number(MONTH_MAP[dmyNoYear[2].toLowerCase().replace(/\./g, '')]);
    if (mm && dd >= 1 && dd <= 31) {
      const out = toIsoDate(inferYearForMonthDay(mm, dd), mm, dd);
      if (out) return out;
    }
  }

  // 6) Standalone "varies" phrasing
  if (/\b(?:deadline|application\s+dates?)\s+var(?:y|ies)\b/i.test(clean)) {
    return 'Varying by institution';
  }

  return 'Not specified by the source';
}

function classifyNigeriaEligibility(
  text: string,
  nigeriaSpecific = false
): SmartFeedItem['nigeriaEligibility'] {
  if (nigeriaSpecific) return 'Eligible';
  const lower = text.toLowerCase();
  if (/\b(nigeria|nigerian|abuja|lagos|kano|ibadan|port harcourt|kaduna|maiduguri|west africa|sub-saharan africa|ecowas|commonwealth|africa|african|all nationalities|global|worldwide)\b/.test(lower)) {
    return 'Eligible';
  }
  if (/\b(developing countries|low- and middle-income|lmic|global south|international applicants)\b/.test(lower)) {
    return 'Potentially eligible';
  }
  return 'Not specified by the source';
}

function extractOrganisation(title: string, sourceName: string): string {
  const byMatch = title.match(/\s+by\s+([A-Z][A-Za-z0-9&.,'’\-\s]{2,50})$/);
  if (byMatch) return byMatch[1].trim().slice(0, 140);
  const atMatch = title.match(/\s+at\s+([A-Z][A-Za-z0-9&.,'’\-\s]{2,50})(?:\s*\(|$)/);
  if (atMatch) return atMatch[1].trim().slice(0, 140);
  const recruitMatch = title.match(/^([A-Z][A-Za-z0-9&.,'’\-()\s]{2,58})\s+Recruitment\b/);
  if (recruitMatch) return recruitMatch[1].trim().slice(0, 140);
  const colonIdx = title.indexOf(':');
  if (colonIdx > 4 && colonIdx <= 48) {
    const prefix = title.slice(0, colonIdx).trim();
    if (!/\b(call|apply|grant|scholarship|fellowship|job|training|conference|funding|applications?|latest|new)\b/i.test(prefix)) {
      return prefix.slice(0, 140);
    }
  }
  return sourceName;
}

export async function fetchLiveRssOpportunities(): Promise<{
  items: SmartFeedItem[];
  sources: { url: string; title?: string }[];
  feedCount: number;
  sourceBreakdown: FeedSourceBreakdown[];
}> {
  const discoveredAt = new Date().toISOString();
  const collected: SmartFeedItem[] = [];
  const sources: { url: string; title?: string }[] = [];
  const seenSourceUrls = new Set<string>();
  const breakdownMap = new Map<string, number>();
  let feedCount = 0;

  const results = await Promise.allSettled(
    LIVE_RSS_FEEDS.map(async (feed) => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 9000);
      try {
        const res = await fetch(feed.url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 CCAPAD-Opportunity-Hub/1.0',
            Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.5',
          },
          signal: controller.signal,
        });
        if (!res.ok) return { feed, xml: '' };
        const xml = await res.text();
        return { feed, xml };
      } finally {
        clearTimeout(timeout);
      }
    })
  );

  for (const r of results) {
    if (r.status !== 'fulfilled' || !r.value.xml) continue;
    const { feed, xml } = r.value;
    const isRss = /<item[\s>]/i.test(xml);
    const isAtom = !isRss && /<entry[\s>]/i.test(xml);
    if (!isRss && !isAtom) continue;

    feedCount++;
    const sourceHome = feed.url
      .replace(/\/feed\/?$/, '/')
      .replace(/\/jobsxml\.xml$/, '/');
    if (!seenSourceUrls.has(sourceHome)) {
      seenSourceUrls.add(sourceHome);
      sources.push({ url: sourceHome, title: `${feed.sourceName} (Live Feed)` });
    }

    const blocks = isRss
      ? xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || []
      : xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) || [];

    const maxItems = feed.maxItems || 12;
    let addedFromFeed = 0;

    for (const block of blocks.slice(0, maxItems)) {
      const rawTitle = extractTag(block, 'title');
      const title = stripHtml(rawTitle).slice(0, 200);
      if (!title || title.length < 6 || NOISE_TITLE_RE.test(title)) continue;

      const rawLink = isAtom ? extractAtomLink(block) : stripHtml(extractTag(block, 'link'));
      const url = normalizeUrl(rawLink);
      if (!url) continue;

      const descTag = extractTag(block, 'description');
      const contentTag = extractTag(block, 'content:encoded') || extractTag(block, 'content');
      const summaryTag = extractTag(block, 'summary');
      const deadlineTag =
        extractTag(block, 'deadline') ||
        extractTag(block, 'closingDate') ||
        extractTag(block, 'expiryDate') ||
        extractTag(block, 'job:deadline');

      const strippedDesc = stripHtml(descTag || summaryTag || contentTag);
      const shortDescription =
        strippedDesc.slice(0, 340) ||
        'Retrieved from a live opportunity feed. Open the official source link to confirm full eligibility and application steps.';
      // Search ALL full XML text fields (never truncated!) so deadlines buried later in the post are captured
      const fullDeadlineText = [
        deadlineTag ? `Deadline: ${stripHtml(deadlineTag)}` : '',
        title,
        strippedDesc,
        contentTag && contentTag !== descTag ? stripHtml(contentTag) : '',
        summaryTag && summaryTag !== descTag ? stripHtml(summaryTag) : '',
      ]
        .filter(Boolean)
        .join(' ')
        .slice(0, 8000);

      const tags = extractAllTags(block, 'category');
      const pubDateRaw = stripHtml(
        extractTag(block, 'pubDate') || extractTag(block, 'updated') || extractTag(block, 'published')
      );
      const parsedPubDate = pubDateRaw ? Date.parse(pubDateRaw) : NaN;
      const itemDiscovered = !Number.isNaN(parsedPubDate)
        ? new Date(parsedPubDate).toISOString()
        : discoveredAt;

      const deadline = extractDeadline(fullDeadlineText);
      if (isExpiredDeadline(deadline)) continue;

      const category = classifyCategory(title, shortDescription, tags, feed.defaultCategory);
      const nigeriaEligibility = classifyNigeriaEligibility(
        `${title} ${shortDescription} ${tags.join(' ')} ${feed.sourceName}`,
        feed.nigeriaSpecific
      );
      const organisation = extractOrganisation(title, feed.sourceName);
      const slug = toSlug(title);

      if (isDuplicateOpportunity({ slug, title, sourceUrl: url }, collected)) {
        continue;
      }

      collected.push({
        id: slug,
        slug,
        category,
        title,
        organisation,
        shortDescription,
        nigeriaEligibility,
        deadline,
        sourceUrl: url,
        applicationUrl: url,
        sourceTitle: feed.sourceName,
        searchQuery: `Live Feed (${feed.sourceName})`,
        discoveredAt: itemDiscovered,
        groundingSources: [{ url, title: `${feed.sourceName} — ${title.slice(0, 60)}` }],
        isOnlineLive: true,
      });
      addedFromFeed++;
    }

    if (addedFromFeed > 0) {
      breakdownMap.set(feed.sourceName, (breakdownMap.get(feed.sourceName) || 0) + addedFromFeed);
    }
  }

  const sourceBreakdown: FeedSourceBreakdown[] = Array.from(breakdownMap.entries())
    .map(([sourceName, count]) => ({ sourceName, count }))
    .sort((a, b) => b.count - a.count);

  return { items: collected, sources, feedCount, sourceBreakdown };
}

const TRUSTED_DEADLINE_HOSTS = [
  'opportunitiesforafricans.com',
  'opportunitydesk.org',
  'scholars4dev.com',
  'fundsforngos.org',
  'ngojobsinafrica.com',
  'myjobmag.com',
  'hotnigerianjobs.com',
];

function isTrustedDeadlineUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return TRUSTED_DEADLINE_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

/**
 * Zero-AI-credit background enrichment: for active items from trusted RSS feeds
 * whose XML omitted the deadline, fetch the official post HTML and extract the real deadline.
 */
export async function enrichMissingDeadlinesFromPages<
  T extends { sourceUrl?: string; applicationUrl?: string; deadline?: string; title: string }
>(items: T[], maxFetch = 24): Promise<{ updatedCount: number; expiredSlugs: Set<string>; updates: Map<string, string> }> {
  const candidates = items
    .filter((it) => {
      const dl = (it.deadline || '').trim();
      if (dl && dl !== 'Not specified by the source') return false;
      const url = it.sourceUrl || it.applicationUrl || '';
      return url && isTrustedDeadlineUrl(url);
    })
    .slice(0, maxFetch);

  const updates = new Map<string, string>();
  const expiredSlugs = new Set<string>();
  const CONCURRENCY = 6;

  for (let i = 0; i < candidates.length; i += CONCURRENCY) {
    const batch = candidates.slice(i, i + CONCURRENCY);
    await Promise.allSettled(
      batch.map(async (item) => {
        const url = normalizeUrl(item.sourceUrl || item.applicationUrl);
        if (!url) return;
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 5500);
        try {
          const res = await fetch(url, {
            headers: {
              'User-Agent': 'Mozilla/5.0 CCAPAD-Opportunity-Hub/1.0',
              Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5',
            },
            signal: controller.signal,
            redirect: 'follow',
          });
          if (!res.ok) return;
          const contentType = res.headers.get('content-type') || '';
          if (!contentType.includes('html')) return;
          const html = (await res.text()).slice(0, 180000);
          // Focus on main article area if available to avoid sidebar/footer dates
          const mainMatch = html.match(/<(?:article|main)[\s\S]*?<\/(?:article|main)>/i);
          const cleanText = stripHtml(mainMatch ? mainMatch[0] : html).slice(0, 14000);
          const found = extractDeadline(cleanText);
          if (found && found !== 'Not specified by the source') {
            updates.set(url, found);
            if (isExpiredDeadline(found)) {
              expiredSlugs.add(url);
            }
          }
        } catch {
          // Ignore individual timeout/fetch errors gracefully
        } finally {
          clearTimeout(timeout);
        }
      })
    );
  }

  return { updatedCount: updates.size, expiredSlugs, updates };
}
