import type { Opportunity, UserProfile } from '../types';

export type TrackerStage = 'Saved' | 'Preparing' | 'Submitted' | 'Won' | 'Closed';

export const TRACKER_STAGES: TrackerStage[] = [
  'Saved',
  'Preparing',
  'Submitted',
  'Won',
  'Closed',
];

export function normalizeTrackerStage(status?: string): TrackerStage {
  if (!status) return 'Saved';
  if (TRACKER_STAGES.includes(status as TrackerStage)) return status as TrackerStage;
  return 'Saved';
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function formatIcsDate(ms: number): string {
  const d = new Date(ms);
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  return `${yyyy}${mm}${dd}`;
}

export function parseDeadlineMs(deadline?: string): number | null {
  if (!deadline) return null;
  const trimmed = deadline.trim();
  if (!trimmed || /not specified|rolling|ongoing|varies|varying|until filled|see official|check source/i.test(trimmed)) {
    return null;
  }
  // Treat pure ISO YYYY-MM-DD as end-of-day UTC so deadlines TODAY never show as expired
  const isoMatch = trimmed.match(/^(\d{4}-\d{2}-\d{2})(?:$|[T\s])/);
  if (isoMatch) {
    const ms = Date.parse(`${isoMatch[1]}T23:59:59Z`);
    return Number.isNaN(ms) ? null : ms;
  }
  const parsed = Date.parse(trimmed);
  return Number.isNaN(parsed) ? null : parsed;
}

export interface FormattedDeadline {
  text: string;
  shortDate: string;
  daysLeft: number | null;
  isUrgent: boolean;
  isExpired: boolean;
  isFixedDate: boolean;
}

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatDeadlineDisplay(deadline?: string, status?: string): FormattedDeadline {
  const raw = (deadline || '').trim();
  if (!raw || /^not specified/i.test(raw)) {
    if (status === 'Rolling application') {
      return { text: 'Rolling', shortDate: 'Rolling', daysLeft: null, isUrgent: false, isExpired: false, isFixedDate: false };
    }
    return { text: 'See official link', shortDate: 'See official link', daysLeft: null, isUrgent: false, isExpired: false, isFixedDate: false };
  }
  if (/^rolling/i.test(raw)) {
    return { text: 'Rolling', shortDate: 'Rolling', daysLeft: null, isUrgent: false, isExpired: false, isFixedDate: false };
  }
  if (/^ongoing/i.test(raw)) {
    return { text: 'Ongoing', shortDate: 'Ongoing', daysLeft: null, isUrgent: false, isExpired: false, isFixedDate: false };
  }
  if (/varying|varies/i.test(raw)) {
    return { text: 'Varies by institution', shortDate: 'Varies by institution', daysLeft: null, isUrgent: false, isExpired: false, isFixedDate: false };
  }
  if (/until filled/i.test(raw)) {
    return { text: 'Open until filled', shortDate: 'Open until filled', daysLeft: null, isUrgent: false, isExpired: false, isFixedDate: false };
  }

  const ms = parseDeadlineMs(raw);
  if (ms === null) {
    return { text: raw, shortDate: raw, daysLeft: null, isUrgent: false, isExpired: false, isFixedDate: false };
  }

  const d = new Date(ms);
  const shortDate = `${d.getUTCDate()} ${SHORT_MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  const daysLeft = Math.floor((ms - Date.now()) / (1000 * 60 * 60 * 24));
  if (daysLeft < 0) {
    return { text: `${shortDate} (Closed)`, shortDate, daysLeft, isUrgent: false, isExpired: true, isFixedDate: true };
  }
  if (daysLeft === 0) {
    return { text: `${shortDate} (Today)`, shortDate, daysLeft: 0, isUrgent: true, isExpired: false, isFixedDate: true };
  }
  if (daysLeft === 1) {
    return { text: `${shortDate} (Tomorrow)`, shortDate, daysLeft: 1, isUrgent: true, isExpired: false, isFixedDate: true };
  }
  return {
    text: `${shortDate} (${daysLeft}d left)`,
    shortDate,
    daysLeft,
    isUrgent: daysLeft <= 7,
    isExpired: false,
    isFixedDate: true,
  };
}

export function canExportDeadline(deadline?: string): boolean {
  return parseDeadlineMs(deadline) !== null;
}

export function downloadDeadlineICS(params: {
  title: string;
  organisation?: string;
  deadline: string;
  url?: string;
  description?: string;
}): boolean {
  const parsed = parseDeadlineMs(params.deadline);
  if (parsed === null) return false;

  const startDate = formatIcsDate(parsed);
  const endDate = formatIcsDate(parsed + 24 * 60 * 60 * 1000);
  const dtStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const uid = `ccapad-${parsed}-${Math.random().toString(36).slice(2, 9)}@opportunityhub`;

  const descParts = [
    params.organisation ? `Organisation: ${params.organisation}` : '',
    params.description ? params.description.slice(0, 300) : '',
    params.url ? `Official link: ${params.url}` : '',
    'Added from CCAPAD Opportunity Hub. Always verify final deadlines on the official website.',
  ].filter(Boolean);

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CCAPAD Opportunity Hub//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART;VALUE=DATE:${startDate}`,
    `DTEND;VALUE=DATE:${endDate}`,
    `SUMMARY:${escapeIcsText(`Deadline: ${params.title}`)}`,
    `DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`,
    params.url && /^https?:\/\//i.test(params.url) ? `URL:${params.url}` : '',
    'BEGIN:VALARM',
    'TRIGGER:-P3D',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(`3 days left: ${params.title}`)}`,
    'END:VALARM',
    'BEGIN:VALARM',
    'TRIGGER:-P1D',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(`Tomorrow is the deadline: ${params.title}`)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean);

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = params.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50) || 'opportunity';
  a.href = objectUrl;
  a.download = `deadline-${safeName}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  return true;
}

export function buildWhatsAppShareUrl(params: {
  title: string;
  organisation?: string;
  category?: string;
  deadline?: string;
  eligibility?: string;
  url: string;
}): string {
  const lines = [
    `*${params.title}*`,
    params.organisation ? `By: ${params.organisation}` : '',
    params.category ? `Category: ${params.category}` : '',
    params.eligibility ? `Nigeria: ${params.eligibility}` : '',
    params.deadline && params.deadline !== 'Not specified by the source'
      ? `Deadline: ${params.deadline}`
      : 'Deadline: Check official source',
    '',
    `View details: ${params.url}`,
    '(Shared via CCAPAD Opportunity Hub)',
  ].filter((l, i, arr) => !(l === '' && arr[i - 1] === ''));
  return `https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function checkSafetyWarnings(opp: Opportunity): string[] {
  const hay = `${opp.title} ${opp.shortDescription} ${opp.fullDescription} ${opp.applicationInstructions || ''}`.toLowerCase();
  const warnings: string[] = [];

  if (/\b(application fee|registration fee|processing fee|administrative fee|pay to apply|training fee required|commitment fee)\b/.test(hay)) {
    warnings.push(
      'This listing mentions a fee. Legitimate scholarships, NGO grants, and job openings rarely require upfront payments — verify carefully on the official domain.'
    );
  }
  if (/\b(western union|moneygram|crypto|usdt|bitcoin|gift card|personal bank account)\b/.test(hay)) {
    warnings.push(
      'Unusual payment wording was detected. Never transfer money to individuals or unverified accounts.'
    );
  }
  if (
    opp.category === 'Jobs' &&
    /@(gmail|yahoo|hotmail|outlook)\.com\b/.test(hay) &&
    !/official/i.test(opp.verificationStatus)
  ) {
    warnings.push(
      'Applications appear to reference a personal email address. Confirm the employer’s official website before sharing personal documents.'
    );
  }
  return warnings;
}

export interface FitCheckItem {
  label: string;
  ok: boolean | null;
  detail: string;
}

export interface FitSnapshot {
  level: 'strong' | 'partial' | 'review';
  headline: string;
  checks: FitCheckItem[];
}

export function computeFitSnapshot(opp: Opportunity, profile: UserProfile | null): FitSnapshot {
  const checks: FitCheckItem[] = [];
  let positive = 0;
  let caution = 0;

  // 1. Nigeria eligibility
  if (opp.nigeriaEligibility === 'Eligible') {
    positive += 2;
    checks.push({
      label: 'Nigeria Eligibility',
      ok: true,
      detail: 'Nigeria is explicitly eligible according to the listing.',
    });
  } else if (opp.nigeriaEligibility === 'Not eligible') {
    caution += 2;
    checks.push({
      label: 'Nigeria Eligibility',
      ok: false,
      detail: 'Source indicates Nigeria may not be eligible. Verify before applying.',
    });
  } else {
    checks.push({
      label: 'Nigeria Eligibility',
      ok: null,
      detail: `${opp.nigeriaEligibility} — confirm on the official guidelines page.`,
    });
  }

  // 2. Account / applicant type match
  const audText = `${(opp.targetAudience || []).join(' ')} ${opp.orgEligibility || ''} ${opp.individualEligibility || ''} ${opp.shortDescription}`.toLowerCase();
  if (profile) {
    if (profile.accountType === 'ngo') {
      const matchesNgo =
        opp.category === 'Grants' ||
        opp.category === 'Calls' ||
        /\b(ngo|cbo|nonprofit|non-profit|civil society|organisation|organization|community|consortia|grant)\b/.test(audText);
      if (matchesNgo) {
        positive += 1;
        checks.push({
          label: 'Applicant Type',
          ok: true,
          detail: `Fits your NGO / Organisation profile${profile.registrationStatus ? ` (${profile.registrationStatus})` : ''}.`,
        });
      } else {
        checks.push({
          label: 'Applicant Type',
          ok: null,
          detail: 'This category often targets individuals — verify whether organisations can apply.',
        });
      }
    } else {
      const matchesInd =
        opp.category === 'Scholarships' ||
        opp.category === 'Jobs' ||
        opp.category === 'Fellowships' ||
        opp.category === 'Training' ||
        /\b(individual|student|graduate|fellow|researcher|professional|youth|women|applicant|candidate)\b/.test(audText);
      if (matchesInd) {
        positive += 1;
        checks.push({
          label: 'Applicant Type',
          ok: true,
          detail: `Fits your Individual profile${profile.educationLevel ? ` (${profile.educationLevel})` : ''}.`,
        });
      } else {
        checks.push({
          label: 'Applicant Type',
          ok: null,
          detail: 'Confirm whether individual applicants or only registered organisations qualify.',
        });
      }
    }

    // 3. Preferred category
    if (profile.preferredCategories?.includes(opp.category)) {
      positive += 1;
      checks.push({
        label: 'Category Preference',
        ok: true,
        detail: `${opp.category} is in your saved preferences.`,
      });
    }

    // 4. Focus / interest alignment
    const hay = `${opp.title} ${opp.shortDescription} ${opp.subcategory || ''} ${(opp.tags || []).join(' ')}`.toLowerCase();
    const matched = (profile.interests || []).filter((interest) => {
      const token = interest.toLowerCase().split(' ')[0];
      return token.length > 3 && hay.includes(token);
    });
    if (matched.length > 0) {
      positive += 1;
      checks.push({
        label: 'Focus Area',
        ok: true,
        detail: `Aligns with ${matched.slice(0, 2).join(' & ')}.`,
      });
    } else if (profile.interests && profile.interests.length > 0) {
      checks.push({
        label: 'Focus Area',
        ok: null,
        detail: 'No direct keyword match with your saved focus areas — review the full scope.',
      });
    }
  }

  // 5. Deadline status
  if (opp.status === 'Expired') {
    caution += 2;
    checks.push({
      label: 'Deadline Status',
      ok: false,
      detail: 'Deadline appears to have passed — bookmark to track the next cycle.',
    });
  } else if (opp.status === 'Closing soon') {
    checks.push({
      label: 'Deadline Status',
      ok: null,
      detail: 'Closing soon — check required documents and start drafting promptly.',
    });
  } else {
    positive += 1;
    checks.push({
      label: 'Deadline Status',
      ok: true,
      detail: opp.deadline ? `Active (${opp.deadline}).` : 'Open / verify closing date on official portal.',
    });
  }

  if (caution >= 2) {
    return {
      level: 'review',
      headline: 'Check eligibility carefully before applying',
      checks,
    };
  }
  if (positive >= 4) {
    return {
      level: 'strong',
      headline: 'Strong match with your profile',
      checks,
    };
  }
  return {
    level: 'partial',
    headline: 'Promising option — review official criteria',
    checks,
  };
}

const LAST_VISIT_KEY = 'ccapad_last_visit_seen_iso';

export function getLastVisitSeen(): string | null {
  try {
    return window.localStorage.getItem(LAST_VISIT_KEY);
  } catch {
    return null;
  }
}

export function markVisitSeen(iso = new Date().toISOString()): void {
  try {
    window.localStorage.setItem(LAST_VISIT_KEY, iso);
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}
