import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

// ---- 1. Persisted Daily AI Budget Guardrail ----
const USAGE_FILE = path.join(process.cwd(), 'data', 'ai-usage.json');
const DEFAULT_DAILY_AI_LIMIT = Math.max(5, Number(process.env.DAILY_AI_LIMIT) || 35);
const DEFAULT_DAILY_SEARCH_AI_LIMIT = Math.max(2, Number(process.env.DAILY_SEARCH_AI_LIMIT) || 10);

interface UsageState {
  day: string;
  standardCalls: number;
  searchCalls: number;
  savedByCacheOrLocal: number;
  lastSearchRefreshAt: number;
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function loadUsageState(): UsageState {
  const day = todayKey();
  try {
    if (fs.existsSync(USAGE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(USAGE_FILE, 'utf8')) as Partial<UsageState>;
      if (parsed.day === day) {
        return {
          day,
          standardCalls: Number(parsed.standardCalls) || 0,
          searchCalls: Number(parsed.searchCalls) || 0,
          savedByCacheOrLocal: Number(parsed.savedByCacheOrLocal) || 0,
          lastSearchRefreshAt: Number(parsed.lastSearchRefreshAt) || 0,
        };
      }
    }
  } catch {
    // ignore corrupt usage file
  }
  return {
    day,
    standardCalls: 0,
    searchCalls: 0,
    savedByCacheOrLocal: 0,
    lastSearchRefreshAt: 0,
  };
}

let usageState: UsageState = loadUsageState();
let persistTimer: NodeJS.Timeout | null = null;

function ensureFreshDay() {
  const day = todayKey();
  if (usageState.day !== day) {
    usageState = {
      day,
      standardCalls: 0,
      searchCalls: 0,
      savedByCacheOrLocal: 0,
      lastSearchRefreshAt: 0,
    };
  }
}

function schedulePersistUsage() {
  if (persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    try {
      fs.mkdirSync(path.dirname(USAGE_FILE), { recursive: true });
      fs.writeFileSync(USAGE_FILE, JSON.stringify(usageState, null, 2), 'utf8');
    } catch {
      // non-fatal on read-only containers
    }
  }, 1500);
  persistTimer.unref?.();
}

export function canSpendAi(kind: 'standard' | 'search'): boolean {
  ensureFreshDay();
  const total = usageState.standardCalls + usageState.searchCalls;
  if (total >= DEFAULT_DAILY_AI_LIMIT) return false;
  if (kind === 'search' && usageState.searchCalls >= DEFAULT_DAILY_SEARCH_AI_LIMIT) return false;
  return true;
}

export function recordAiSpend(kind: 'standard' | 'search'): void {
  ensureFreshDay();
  if (kind === 'search') {
    usageState.searchCalls += 1;
    usageState.lastSearchRefreshAt = Date.now();
  } else {
    usageState.standardCalls += 1;
  }
  schedulePersistUsage();
}

export function recordAiSaved(): void {
  ensureFreshDay();
  usageState.savedByCacheOrLocal += 1;
  schedulePersistUsage();
}

export function getLastAutoSearchRefreshAt(): number {
  ensureFreshDay();
  return usageState.lastSearchRefreshAt;
}

export function getAiUsageSummary() {
  ensureFreshDay();
  const totalUsed = usageState.standardCalls + usageState.searchCalls;
  return {
    day: usageState.day,
    totalUsed,
    dailyLimit: DEFAULT_DAILY_AI_LIMIT,
    searchUsed: usageState.searchCalls,
    dailySearchLimit: DEFAULT_DAILY_SEARCH_AI_LIMIT,
    savedByCacheOrLocal: usageState.savedByCacheOrLocal,
    remaining: Math.max(0, DEFAULT_DAILY_AI_LIMIT - totalUsed),
  };
}

export function hashCacheKey(input: string): string {
  return crypto.createHash('sha256').update(input.trim().toLowerCase()).digest('hex').slice(0, 24);
}

// ---- 2. Synonym-Aware Zero-Credit Knowledge & Matching Engine ----
const CATEGORY_SYNONYMS: Record<string, string[]> = {
  Grants: ['grant', 'grants', 'funding', 'fund', 'money', 'donor', 'donors', 'seed', 'microgrant', 'subgrant', 'proposal'],
  Scholarships: ['scholarship', 'scholarships', 'masters', 'msc', 'phd', 'bursary', 'tuition', 'study', 'abroad', 'chevening', 'commonwealth', 'erasmus', 'fulbright', 'daad', 'undergraduate', 'postgraduate'],
  Jobs: ['job', 'jobs', 'work', 'career', 'vacancy', 'vacancies', 'hiring', 'intern', 'internship', 'officer', 'coordinator', 'manager', 'salary', 'employment', 'recruit'],
  Fellowships: ['fellowship', 'fellowships', 'fellow', 'yali', 'mandela', 'exchange', 'leadership', 'cohort', 'residency'],
  Training: ['training', 'trainings', 'course', 'courses', 'learn', 'learning', 'bootcamp', 'workshop', 'webinar', 'certificate', 'academy', 'skill', 'skills', 'mooc'],
  Calls: ['call', 'calls', 'rfp', 'eoi', 'tender', 'consultancy', 'consultant', 'competition', 'challenge', 'contest', 'pitch', 'papers'],
  Events: ['event', 'events', 'conference', 'summit', 'forum', 'symposium', 'dialogue', 'expo'],
  'International Days': ['international day', 'international days', 'world ngo day', 'observance', 'advocacy day', 'awareness day', 'un day'],
};

export function expandQueryWithSynonyms(raw: string): string {
  const lower = raw.toLowerCase();
  const additions: string[] = [];
  for (const [cat, words] of Object.entries(CATEGORY_SYNONYMS)) {
    if (words.some((w) => new RegExp(`\\b${w}\\b`, 'i').test(lower))) {
      additions.push(cat);
    }
  }
  return additions.length > 0 ? `${raw} ${additions.join(' ')}` : raw;
}

interface KnowledgeTopic {
  pattern: RegExp;
  reply: string;
}

const LOCAL_KNOWLEDGE_BASE: KnowledgeTopic[] = [
  {
    pattern: /\b(cac|incorporated trustee|register(?:ing)? an? ngo|ngo registration)\b/i,
    reply: `To register an NGO or community-based organisation in Nigeria, registration is completed through the **Corporate Affairs Commission (CAC)** under **Incorporated Trustees** (Part F of CAMA 2020).

Typical steps include:
- Reserve a unique organisation name on the official CAC portal (**cac.gov.ng**).
- Prepare your Constitution, Board of Trustees list (minimum 2 trustees), ID documents, and passport photographs.
- Publish the required public notice in approved newspapers and submit the trustee declaration/application online.
- After approval, follow up with **TIN registration** (TaxPro Max / Nigeria Revenue Service) and **SCUML** clearance where required for institutional bank accounts and donor grants.

*Tip: Open **Resources → Important Platforms** for direct links to CAC, SCUML, NDPC, and TaxPro Max.*`,
  },
  {
    pattern: /\b(scuml|efcc|anti.?money laundering|aml)\b/i,
    reply: `**SCUML** (Special Control Unit Against Money Laundering, under EFCC) certification is commonly required for registered Nigerian NGOs opening institutional bank accounts and undergoing donor due diligence.

- Visit the official SCUML portal (**scuml.efcc.gov.ng**) — listed under **Resources → Important Platforms**.
- Prepare your CAC Certificate of Incorporation, Status Report/Trustees list, Constitution, and Tax Identification Number (TIN).
- Remember: SCUML registration is official and free of hidden "agent guarantees" — always verify instructions directly on the official portal.

*Tip: You can draft an **AML/CFT Policy** in **NGO Studio → Policy Drafter**.*`,
  },
  {
    pattern: /\b(ndpa|ndpc|data protection|privacy policy)\b/i,
    reply: `Organisations collecting beneficiary, volunteer, or donor personal data in Nigeria must follow the **Nigeria Data Protection Act (NDPA 2023)** overseen by the **Nigeria Data Protection Commission (NDPC)**.

Key practical steps:
- Collect only the personal data your programme genuinely needs and record informed consent.
- Store beneficiary and survivor records securely with restricted team access.
- Maintain a written **Data Protection & Privacy Policy (NDPA 2023)** — you can generate a starter framework instantly in **NGO Studio → Policy Drafter**.
- Review compliance updates directly on **ndpc.gov.ng** (linked under **Resources → Important Platforms**).`,
  },
  {
    pattern: /\b(tin|tax clearance|tcc|firs|nrs|taxpromax)\b/i,
    reply: `Many Nigerian institutional donors and tenders request a **Tax Identification Number (TIN)** and sometimes a **Tax Clearance Certificate (TCC)** even for tax-exempt nonprofits.

- Check filing and compliance instructions on the official portal (**taxpromax.firs.gov.ng**), linked under **Resources → Important Platforms**.
- Keep annual CAC returns, audited financial statements, and board minutes organized together in a grant-readiness folder.`,
  },
  {
    pattern: /\b(how to write|draft|template|proposal|concept note|logframe|budget|policy|strategic plan)\b/i,
    reply: `You can draft all of those right inside **NGO Studio** — with an instant **0 AI credits** starter mode as well as optional AI drafting:

- **Proposal Writer** & **Concept Note** — donor-ready structures tailored to Nigeria.
- **Budget Assistant** — interactive line-item calculator with CSV, PDF, and DOCX export.
- **Logframe Builder** — SMART Goal, Outcome, Output, MoV, and Assumption tables.
- **Policy Drafter** — 35+ NGO policy templates (Safeguarding, PSEA, Finance, HR, NDPA 2023, Governance, Security, MEAL) plus **Other (Custom Policy Title)**.
- **Report Writer** & **Strategic Plan** — ready to edit and export as PDF or DOCX.`,
  },
  {
    pattern: /\b(free course|free training|learn online|toolkit|platforms?|where to find grants|best grant sites)\b/i,
    reply: `Open **Resources → Important Platforms** to browse **31 verified external portals** grouped by category:

- **Grant & Donor Portals**: fundsforNGOs, GlobalGiving, EU Funding & Tenders, Terra Viva Grants, UNDP Nigeria.
- **Scholarships & Fellowships**: Chevening, Commonwealth, Fulbright Nigeria, YALI Mandela Washington Fellowship, Erasmus Mundus, DAAD, Mastercard Foundation, Scholars4Dev.
- **NGO & UN Jobs**: ReliefWeb, UN Careers, Impactpool, Devex, NGO Jobs in Africa, MyJobMag Nigeria, UN Volunteers.
- **Free Learning & Toolkits**: DisasterReady, Candid Learning, Philanthropy University, OpenLearn.`,
  },
];

export interface HubCandidateItem {
  slug: string;
  title: string;
  organisation: string;
  category: string;
  nigeriaEligibility: string;
  deadline?: string;
  verificationStatus: string;
  shortDescription: string;
  sourceUrl?: string;
  applicationUrl?: string;
}

export function tryBuildLocalAssistantReply(
  message: string,
  rankedMatches: HubCandidateItem[],
  useWebSearch: boolean
): {
  reply: string;
  matchedOpportunities: {
    title: string;
    organisation: string;
    eligibility: string;
    deadline: string;
    relevance: string;
    verificationStatus: string;
    sourceUrl?: string;
    applicationUrl?: string;
    slug?: string;
    category?: string;
  }[];
} | null {
  const trimmed = message.trim();
  const lower = trimmed.toLowerCase();

  // 1. Simple greetings / thanks
  if (/^(hi|hello|hey|good morning|good afternoon|good evening|thanks|thank you|ok|okay|help)[!.\s]*$/.test(lower)) {
    return {
      reply:
        'Hello! Tell me what you are looking for — for example **grants for Nigerian NGOs**, **fully funded Master’s scholarships**, **NGO jobs in Nigeria**, **fellowships**, **free training**, or **CAC/SCUML compliance** — and I will match the best results from CCAPAD Opportunity Hub right away.',
      matchedOpportunities: [],
    };
  }

  // 2. Authoritative local NGO knowledge base (when web search is off)
  if (!useWebSearch) {
    for (const topic of LOCAL_KNOWLEDGE_BASE) {
      if (topic.pattern.test(lower)) {
        const extra =
          rankedMatches.length > 0 && /\b(grant|training|course|scholarship|job)\b/i.test(lower)
            ? `\n\n### Related Saved Opportunities\n${rankedMatches
                .slice(0, 3)
                .map((o) => `- **${o.title}** (${o.organisation}) — Deadline: ${o.deadline || 'Not specified by the source'}`)
                .join('\n')}`
            : '';
        return {
          reply: `${topic.reply}${extra}`,
          matchedOpportunities: rankedMatches.slice(0, 3).map((o) => ({
            title: o.title,
            organisation: o.organisation,
            eligibility: o.nigeriaEligibility,
            deadline: o.deadline || 'Not specified by the source',
            relevance: `Matched from CCAPAD Opportunity Hub (${o.category})`,
            verificationStatus: o.verificationStatus,
            sourceUrl: o.sourceUrl || '',
            applicationUrl: o.applicationUrl || '',
            slug: o.slug,
            category: o.category,
          })),
        };
      }
    }
  }

  // 3. Direct opportunity search match against the saved/live-feed database (0 AI credits!)
  if (!useWebSearch && rankedMatches.length > 0) {
    const top = rankedMatches.slice(0, 5);
    const bulletList = top
      .map(
        (o) =>
          `- **${o.title}** (${o.organisation}) — ${o.nigeriaEligibility} · Deadline: ${o.deadline || 'Not specified by the source'}`
      )
      .join('\n');

    return {
      reply: `Here are the closest current matches saved in **CCAPAD Opportunity Hub** (instant database search — 0 AI credits used):\n\n${bulletList}\n\nOpen any card below to check eligibility and visit the official source link. Turn on **Search live web too (uses AI)** if you want to search outside our saved database.`,
      matchedOpportunities: top.map((o) => ({
        title: o.title,
        organisation: o.organisation,
        eligibility: o.nigeriaEligibility,
        deadline: o.deadline || 'Not specified by the source',
        relevance: `Matched from CCAPAD Opportunity Hub (${o.category})`,
        verificationStatus: o.verificationStatus,
        sourceUrl: o.sourceUrl || '',
        applicationUrl: o.applicationUrl || '',
        slug: o.slug,
        category: o.category,
      })),
    };
  }

  return null;
}

// ---- 3. Smart Zero-Credit NGO Studio Document Generator ----
export interface LocalNgoInput {
  toolType: 'proposal' | 'concept_note' | 'budget' | 'logframe' | 'report' | 'policy' | 'strategic_plan';
  organisationName: string;
  location: string;
  focusArea: string;
  details: string;
  currency: 'NGN' | 'USD' | 'GBP' | 'EUR';
  duration: string;
  donorName?: string;
  targetBeneficiaries?: string;
  policyType?: string;
  tone?: 'donor_formal' | 'concise' | 'plain_english';
}

const CURRENCY_SYM: Record<string, string> = {
  NGN: '₦',
  USD: '$',
  GBP: '£',
  EUR: '€',
};

export function generateSmartLocalNgoDocument(input: LocalNgoInput): string {
  const org = input.organisationName || '[Organisation Name]';
  const loc = input.location || 'Nigeria';
  const focus = input.focusArea || 'Community Development';
  const dur = input.duration || '12 months';
  const donor = input.donorName?.trim() || '[Target Donor / Funder]';
  const beneficiaries = input.targetBeneficiaries?.trim() || '[Target Beneficiaries — disaggregate by sex, age, and disability]';
  const sym = CURRENCY_SYM[input.currency] || '₦';
  const policyTitle = input.policyType?.trim() || 'Organisational Governance & Safeguarding Policy';
  const contextText = input.details.trim();
  const isConcise = input.tone === 'concise';
  const today = new Date().toISOString().slice(0, 10);

  switch (input.toolType) {
    case 'proposal':
      return `## Project Title
${focus} Initiative in ${loc} (${dur})

## Executive Summary
${org} proposes a ${dur} ${focus.toLowerCase()} intervention in ${loc}, designed for submission to ${donor}. Grounded in community-identified needs, the project directly serves ${beneficiaries}.

> **Project Context Provided:** ${contextText}

## Background and Context
Communities across ${loc} continue to face structural barriers related to ${focus.toLowerCase()}. Building on local knowledge and stakeholder relationships, ${org} will coordinate closely with community leaders, local government representatives, and civil society peers to deliver practical, measurable outcomes.

## Problem Statement
[Insert 2–3 verified local statistics or community assessment findings illustrating the specific gap, affected groups, and why timely intervention in ${loc} is necessary.]

## Justification
This initiative aligns with local development priorities and ${donor} strategic objectives by combining community ownership, safeguarding standards, and accountable monitoring. Strengthening local systems ensures benefits endure beyond the ${dur} grant period.

## Overall Goal
To improve equitable outcomes in ${focus.toLowerCase()} for ${beneficiaries} across ${loc} over ${dur}.

## Specific Objectives (SMART)
1. **Objective 1:** Reach at least [Number] direct beneficiaries in ${loc} with core ${focus.toLowerCase()} activities within [Month X].
2. **Objective 2:** Strengthen the knowledge, skills, or institutional capacity of [Number] local leaders/participants, demonstrating [XX%] improvement between baseline and endline assessments.
3. **Objective 3:** Establish functional community accountability and referral/feedback mechanisms across [Number] target communities by [Month X].

## Target Beneficiaries
- **Direct beneficiaries:** ${beneficiaries}
- **Indirect beneficiaries:** [Estimated households / wider community members]
- **Inclusion priority:** Active participation of women, youth, and persons with disabilities.

## Implementation Strategy
- Participatory community entry and stakeholder mapping with traditional, religious, and local government leaders.
- Phased implementation: Inception & Baseline → Core Delivery → Monitoring & Adaptive Learning → Closeout & Handover.
- Continuous feedback loops and safe reporting channels accessible in local languages.

## Key Project Activities
1. Stakeholder engagement, community entry, and baseline assessment.
2. Capacity-building workshops, mentoring sessions, or core service delivery.
3. Peer-learning exchanges, community dialogues, or public awareness campaigns.
4. Routine monitoring visits, mid-term reflection, and endline evaluation.
5. Final donor reporting, knowledge sharing, and sustainability handover.

## Risk & Safeguarding Mitigation
- **Safeguarding / PSEA:** Mandatory staff and volunteer orientation, signed Code of Conduct, and confidential reporting focal person ([Focal Person Email/Phone]).
- **Security & Access:** Flexible scheduling and ongoing local context checks in ${loc}.
- **Data Privacy (NDPA 2023):** Informed consent and secure storage of attendance sheets and survey data.

## Expected Results
- [Insert measurable Output 1 with target number]
- [Insert measurable Output 2 with target number]
- [Insert measurable Outcome demonstrating sustainable community change]

## Sustainability Plan
Local ownership will be embedded by training community volunteers/committees, documenting practical tools in plain language, linking participants with local government offices, and preparing a follow-on resource plan prior to month [X].

## Monitoring and Evaluation Approach
${org} will track progress using signed attendance registers, pre/post competency assessments, monthly activity logs, quarterly review meetings, and an endline evaluation comparing results against baseline indicators.

*Draft notice: Replace all [bracketed placeholders] with verified organisational figures, local statistics, and donor-specific requirements before submission.*`;

    case 'concept_note':
      return `## Concept Title
${focus} Pilot — ${loc}

## Applicant Summary
- **Organisation:** ${org}
- **Location:** ${loc}
- **Registration Status:** [CAC Incorporated Trustees No. / Year Registered]
- **Target Donor:** ${donor}
- **Proposed Duration:** ${dur}
- **Indicative Funding Request:** ${sym}[Insert Total Estimate]

## Context and Problem Statement
${contextText}

[Add 1–2 concise sentences with verified local baseline evidence and why ${org} is positioned to act now.]

## Proposed Intervention
${org} will implement a focused, community-driven ${focus.toLowerCase()} programme in ${loc} emphasizing practical delivery, local leadership, and strong safeguarding controls.

## Objectives and Key Activities
1. **Launch & Assess:** Stakeholder consultation and quick baseline mapping ([Month 1]).
2. **Deliver Core Activities:** [Insert 2–3 specific workshops, dialogues, services, or grants] ([Months 2–${isConcise ? 'X' : 'Y'}]).
3. **Evaluate & Share:** Track reach, document lessons learned, and share recommendations with local stakeholders ([Final Month]).

## Target Communities and Beneficiaries
- **Primary group:** ${beneficiaries}
- **Geographic scope:** [Insert specific LGAs / communities in ${loc}]

## Expected Impact
- [Number] participants directly gain practical skills, services, or access.
- [XX%] of sampled beneficiaries report improved outcomes by endline.
- Community structures equipped to sustain activities beyond ${dur}.

## Indicative Duration and Budget Note
- **Duration:** ${dur}
- **Estimated Total:** ${sym}[Amount] (preliminary estimate — verify current local quotes and donor overhead cap).

## Organisational Capacity
${org} brings local presence in ${loc}, community trust, and accountable financial/programme oversight. [Insert 2–3 relevant past projects and key team qualifications.]

*Draft notice: Confirm ${donor} page limits and replace all [bracketed placeholders] before submitting.*`;

    case 'budget':
      return `## Preliminary Project Budget — ${org}
**Project Focus:** ${focus} | **Location:** ${loc} | **Duration:** ${dur} | **Currency:** ${input.currency}

> **Context:** ${contextText}

*All amounts below are **PRELIMINARY ESTIMATES** in ${input.currency} (${sym}). Verify every unit cost against current Nigerian market quotes and confirm ${donor} caps (especially indirect/admin costs, commonly 7–15%).*

| Category | Line Item | Qty | Unit Cost | Total | Justification |
| --- | --- | ---: | ---: | ---: | --- |
| Personnel | Project Coordinator allowance | 6 | ${sym}0 | ${sym}0 | Part-time field coordination & reporting |
| Personnel | Finance / Admin Officer (LOE %) | 6 | ${sym}0 | ${sym}0 | Accounting, vouchers & donor compliance |
| Activities | Training / workshop venue & materials | 2 | ${sym}0 | ${sym}0 | Local venue, stationery & printed guides |
| Activities | Participant transport stipends | 50 | ${sym}0 | ${sym}0 | Standard local reimbursement |
| Activities | Community outreach / communication | 1 | ${sym}0 | ${sym}0 | Radio jingles, banners, or SMS notices |
| Equipment | Project supplies / starter kits | 1 | ${sym}0 | ${sym}0 | Verify quotes from 3 local vendors |
| M&E | Baseline, field visits & endline survey | 1 | ${sym}0 | ${sym}0 | Enumerators, data tools & reporting |
| Safeguarding | Inclusion, accessibility & focal support | 1 | ${sym}0 | ${sym}0 | Safeguarding materials & sign language/access |
| Indirect Cost | Office ops, bank charges & audit ([XX%]) | 1 | ${sym}0 | ${sym}0 | Confirm allowable donor overhead ceiling |
| **TOTAL** | **Total Preliminary Estimate** | — | — | **${sym}0** | **Update unit costs using calculator above** |

### Budget Notes & Compliance Checklist
- Use the **Interactive Budget Calculator** above to insert live unit costs, auto-calculate totals, and export CSV.
- Obtain written vendor quotations before finalizing equipment or venue figures.
- Retain receipts, signed attendance sheets, and bank statements aligned to donor reporting rules.`;

    case 'logframe':
      return `## Logical Framework (Logframe) — ${org}
**Focus Area:** ${focus} | **Location:** ${loc} | **Duration:** ${dur} | **Donor:** ${donor}

> **Project Summary:** ${contextText}

| Hierarchy | Summary Narrative | Objectively Verifiable Indicators | Means of Verification | Assumptions & Risks |
| --- | --- | --- | --- | --- |
| **Goal** | Improved, equitable ${focus.toLowerCase()} outcomes for ${beneficiaries} in ${loc}. | [XX%] measurable improvement in target community indicator by endline. | Independent endline survey; LGA/community records. | Local stability and supportive civic environment continue. |
| **Outcome 1** | Target participants actively apply new knowledge, skills, or services. | [# / %] of participants demonstrating sustained practice at 3–6 months (disaggregated by sex, age, disability). | Post-intervention follow-up survey; case records. | Participants remain accessible and motivated to apply learning. |
| **Outcome 2** | Community and local structures adopt accountable, inclusive practices. | [#] community committees or local offices implementing agreed action plans. | Signed minutes; action plan tracking sheets. | Local leaders remain engaged throughout ${dur}. |
| **Output 1** | Core workshops, dialogues, or service sessions delivered as planned. | [#] sessions completed; [#] unique beneficiaries reached (target: [XX%] women/youth). | Signed attendance registers; session photos & reports. | Weather, venue access, and local schedules permit delivery. |
| **Output 2** | Practical tools, referral guides, or safeguarding frameworks distributed. | [#] guides/kits distributed and [XX%] staff/volunteers trained. | Distribution logs; pre/post test sheets. | Materials translated/adapted to local context. |
| **Activities** | 1. Baseline & entry · 2. Core delivery · 3. Safeguarding & inclusion checks · 4. Routine M&E & endline | Timely completion per monthly workplan; budget variance within ±10%. | Monthly progress logs; financial reports; field notes. | Timely disbursement of grant funds from ${donor}. |

*Review vertical logic (Activities → Outputs → Outcomes → Goal) and replace all [bracketed targets] before submission.*`;

    case 'report':
      return `## Report Title and Summary
${focus} Progress / Activity Report — ${org}

## Reporting Period & Location
- **Period Covered:** [Insert Start Date – End Date]
- **Location:** ${loc}
- **Donor / Partner:** ${donor}
- **Report Prepared By:** [Name, Role] · Date: ${today}

## Objectives for the Period
1. Deliver scheduled ${focus.toLowerCase()} activities aligned with the approved workplan.
2. Reach planned beneficiaries (${beneficiaries}) while upholding safeguarding and inclusion standards.
3. Document early outcomes, challenges, and adaptive learning.

## Activities Implemented
${contextText}

| Activity | Date / Venue | Planned Reach | Actual Reach | Key Notes |
| --- | --- | ---: | ---: | --- |
| [Activity 1] | [Date / LGA] | [Target] | [Actual] | [Brief observation] |
| [Activity 2] | [Date / LGA] | [Target] | [Actual] | [Brief observation] |

## Results and Beneficiary Reach
- **Total Direct Reach:** [Number] (Women: [X] · Men: [X] · Youth: [X] · Persons with Disabilities: [X])
- **Key Qualitative Feedback:** [Summarize themes from participant evaluation forms.]

## Financial Burn & Value-for-Money Note
- **Budget Spent This Period:** ${sym}[Amount] ([XX%] of period allocation)
- **Variance Note:** [Explain any over/under-spend and mitigation steps.]

## Challenges and Mitigation
- **[Challenge 1]:** [Describe operational/access/timing challenge] → **Action Taken:** [How the team adapted.]

## Lessons Learned
- [Lesson 1 on community engagement, timing, language, or partnership coordination.]

## Success Story Outline (mark any placeholder details clearly)
> *[Insert anonymized participant quote/story ONLY after recording written informed consent — do NOT include identifiable details of minors or survivors without protection clearance.]*

## Next Steps
1. [Priority action 1 — Responsible person — Due date]
2. [Priority action 2 — Responsible person — Due date]
3. [Upcoming monitoring check or donor deliverable]`;

    case 'policy':
      return `## ${policyTitle}
**Organisation:** ${org} · **Location:** ${loc} · **Version:** Draft 1.0 · **Date:** ${today}
**Status:** Draft for Board Review & Legal Check

> **Tailored Context:** ${contextText}

## 1. Purpose
This **${policyTitle}** establishes clear principles, standards, and accountability procedures for ${org} to protect people, uphold ethical conduct, meet donor due-diligence expectations, and maintain strong governance in ${loc}.

## 2. Scope
This policy applies to all Board members, executive leadership, full-time and part-time staff, interns, volunteers, consultants, contractors, sub-grantees, and partner representatives acting on behalf of ${org} across all offices, field sites, and digital channels.

## 3. Definitions
- **${org}:** The registered organisation implementing programmes in ${loc}.
- **Designated Focal Person:** [Insert Title & Email] responsible for receiving reports and coordinating compliance.
- **Compliance Breach:** Any failure to observe the mandatory standards set out in this policy.
- **[Policy-Specific Term]:** [Add 2–3 definitions specific to ${policyTitle}.]

## 4. Policy Commitments & Standards
1. **Zero Tolerance & Integrity:** ${org} commits to upholding strict, transparent standards under this **${policyTitle}**.
2. **Written Documentation:** All decisions, approvals, assessments, and incidents related to this policy must be documented accurately and stored securely.
3. **Training & Acknowledgement:** Every team member and volunteer must receive an orientation on this policy at onboarding and sign an annual acknowledgement form.
4. **Local Alignment:** Procedures are designed to operate fairly and practically in ${loc}, respecting cultural context without weakening universal human rights, safety, or donor standards.
5. **Specific Operational Rules:** [Insert 4–6 actionable rules directly governing ${policyTitle} based on your team size and activities.]

## 5. Roles & Responsibilities
- **Board of Trustees:** Formally adopts this policy, oversees high-risk cases, and reviews annual compliance reports.
- **Executive Director / Team Lead:** Ensures adequate resources, staff training, and day-to-day enforcement.
- **Designated Focal Person ([Insert Name/Role]):** Acts as first point of contact for guidance, monitoring, and confidential reporting.
- **All Staff, Volunteers & Partners:** Read, comply with, and promptly report suspected breaches without fear of retaliation.

## 6. Reporting, Complaint & Whistleblowing Mechanism
- Reports may be submitted confidentially via: **[Insert Dedicated Email]**, **[Insert Phone/WhatsApp Hotline]**, or sealed feedback box at **[Office Location]**.
- Anonymous good-faith reports are accepted and reviewed promptly.
- **Non-Retaliation Guarantee:** No person raising a concern in good faith may face dismissal, harassment, or penalty.
- Suspected serious incidents must be escalated within **24–48 hours** to the Executive Director and/or Board Chair (excluding any implicated party).

## 7. Confidentiality & Data Handling
Personal information collected under this policy must follow the **Nigeria Data Protection Act (NDPA 2023)** principles: lawful basis, strict need-to-know access, secure locked/encrypted storage, minimal retention, and informed consent before external sharing (except where required by law or immediate life-safety obligations).

## 8. Consequences of Breach, Compliance & Review Cycle
- Verified breaches may lead to corrective coaching, formal warning, suspension, termination of contract/volunteering, partnership termination, or referral to relevant Nigerian authorities where unlawful conduct occurs.
- **Review Cycle:** This policy is reviewed **annually** (next review: [Insert Month/Year]) or immediately following a major incident, donor requirement update, or regulatory change.

### Board Adoption & Sign-Off
- **Adopted By:** Board of Trustees, ${org}
- **Chair Name & Signature:** ________________________ · **Date:** ____________
- **Executive Director Name & Signature:** ________________________ · **Date:** ____________

*Important Notice: This starter draft is a structured template and does NOT constitute legal advice. Verify legal references (including CAC Incorporated Trustees duties and NDPA 2023 compliance where applicable) with qualified Nigerian legal counsel prior to formal Board adoption.*`;

    case 'strategic_plan':
    default:
      return `## Vision
[Insert a bold 1-sentence vision of the change ${org} seeks to see in ${loc} over the next 3–5 years.]

## Mission
${org} exists to advance ${focus.toLowerCase()} in ${loc} by empowering ${beneficiaries} through community-led action, evidence, and accountable partnerships.

## Core Values
- **Integrity & Accountability** — transparent stewardship of donor and community trust.
- **Inclusion & Dignity** — meaningful participation of women, youth, and vulnerable groups.
- **Local Ownership** — solutions designed with, not just for, communities.
- **Safeguarding First** — Do No Harm across every programme and partnership.
- **Learning & Evidence** — adapting based on honest monitoring data.

## Situational Context & SWOT Summary
> **Organisational Brief:** ${contextText}

| Strengths | Weaknesses | Opportunities | Threats |
| --- | --- | --- | --- |
| Local community trust & presence in ${loc} | [e.g. Limited core funding / small team] | Growing localisation & consortium grants | Economic inflation / funding shifts |
| [Core programmatic expertise] | [Systems to strengthen, e.g. MEL/IT] | Free learning & digital tools | Security or climate disruptions |

## Strategic Objectives (${dur} Horizon)
1. **Programme Impact:** Scale evidence-based ${focus.toLowerCase()} initiatives reaching [Target #] beneficiaries.
2. **Organisational Systems:** Strengthen governance, safeguarding, financial controls, and NDPA 2023 compliance.
3. **Resource Diversification:** Secure funding from at least [3–5] distinct donors/partners and build flexible reserves.
4. **Partnerships & Influence:** Expand collaboration with local government, CSO coalitions, and community leaders.

## Key Strategic Activities
- Annual community consultations and baseline data updates.
- Board governance refresh, annual audits, and policy adoption.
- Targeted grant pipeline management, consortium building, and visibility updates.

## Key Performance Indicators (KPIs)
| Strategic Pillar | KPI | Year 1 Target | Year 3 Target |
| --- | --- | --- | --- |
| Programme Impact | Direct beneficiaries reached | [Number] | [Number] |
| Funding Health | Active institutional donors | [Number] | [Number] |
| Compliance | Core policies adopted & audited annually | [XX%] | 100% |

## Resource Mobilisation & Governance
Track monthly grant opportunities, maintain a rolling pipeline of concept notes, hold quarterly Board reviews, and publish concise annual impact summaries.

## Implementation Roadmap
- **Year 1:** Core policies, governance strengthening, pilot expansion, and donor readiness.
- **Year 2:** Multi-year grant delivery, consortium partnerships, and mid-term strategic review.
- **Year 3:** Scale-up, sustainability evaluation, and next strategic planning cycle.

*Draft notice: Validate priorities and KPIs collaboratively with Board members, staff, and community representatives.*`;
  }
}

// ---- 4. Smart Zero-Credit Local Refiner ----
export function refineSmartLocalDocument(
  content: string,
  instruction: string,
  organisationName = 'Our Organisation'
): string | null {
  const lower = instruction.toLowerCase();
  const base = content.trim();

  if (/\b(safeguard|psea|protection|do no harm)\b/.test(lower)) {
    if (/safeguarding.*mitigation|psea/i.test(base)) {
      return `${base}\n\n## Safeguarding & PSEA Quick Controls (Added)\n- Appoint a named Safeguarding/PSEA Focal Person with a confidential reporting channel.\n- Require signed Code of Conduct acknowledgements from all staff, volunteers, and partners.\n- Maintain zero tolerance for exploitation, abuse, harassment, or retaliation.\n- Review and escalate serious concerns within 24–48 hours while safeguarding survivor privacy.`;
    }
    return `${base}\n\n## Safeguarding, PSEA & Inclusion Commitment\n${organisationName} upholds zero tolerance for sexual exploitation, abuse, harassment, or harm to children and vulnerable adults. All staff, volunteers, and partners must sign the Code of Conduct and report concerns confidentially to **[Focal Person Role & Email]** without fear of retaliation.`;
  }

  if (/\b(board|sign.?off|adopt|approval|signature)\b/.test(lower)) {
    return `${base}\n\n## Board Adoption & Approval Record\n- **Organisation:** ${organisationName}\n- **Resolution / Minute Ref:** [Insert Minute Reference]\n- **Board Chair Signature & Date:** ________________________ · ____________\n- **Executive Director Signature & Date:** ________________________ · ____________`;
  }

  if (/\b(ndpa|compliance|cac|scuml|nigeria|legal|checklist)\b/.test(lower)) {
    return `${base}\n\n## Nigeria Governance & Compliance Check\n- **CAC Incorporated Trustees:** Confirm annual returns and trustee status are current.\n- **TIN / Tax Clearance:** Verify documentation on **taxpromax.firs.gov.ng** where requested by donors.\n- **SCUML:** Maintain active certification if opening institutional accounts or required by funders.\n- **NDPA 2023:** Obtain informed consent and protect all beneficiary personal data.`;
  }

  if (/\b(executive summary|summary|tldr|overview)\b/.test(lower) && !/^##\s*Executive Summary/im.test(base)) {
    return `## Executive Summary\nThis document outlines **${organisationName}**’s practical framework, objectives, accountability standards, and next steps. Review and replace all [bracketed placeholders] with verified organisational specifics prior to external submission.\n\n${base}`;
  }

  if (/\b(shorten|concise|tight|brief|trim)\b/.test(lower)) {
    const compacted = base
      .replace(/\n{3,}/g, '\n\n')
      .split('\n')
      .filter((line) => !line.startsWith('> **Context:**') && line.trim() !== '---')
      .join('\n');
    return `${compacted}\n\n*Compact formatting applied locally (0 AI credits). Edit any section directly for stricter word limits.*`;
  }

  if (/\b(table|stakeholder|matrix|timeline)\b/.test(lower)) {
    return `${base}\n\n## Key Roles & Implementation Matrix\n| Phase / Role | Key Responsibility | Timeline | Verification |\n| --- | --- | --- | --- |\n| Coordinator | Lead planning, community entry & reporting | Months 1–12 | Monthly logs |\n| Finance Officer | Manage funds, receipts & donor compliance | Ongoing | Vouchers & bank statements |\n| Focal Person | Safeguarding, complaints & data privacy | Ongoing | Confidential register |\n| Community / Board | Oversight, feedback & sustainability review | Quarterly | Signed minutes |`;
  }

  return null;
}

// ---- 5. Smart Zero-Credit Weekly Newsletter Digest ----
export function buildZeroCreditNewsletterDigest(
  opportunities: {
    title: string;
    organisation: string;
    category: string;
    deadline?: string;
    shortDescription: string;
    applicationUrl?: string;
  }[],
  featuredResourceTitle?: string
): { subject: string; bodyMarkdown: string } {
  const dateLabel = new Date().toLocaleDateString('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const grouped = new Map<string, typeof opportunities>();
  for (const opp of opportunities) {
    const list = grouped.get(opp.category) || [];
    list.push(opp);
    grouped.set(opp.category, list);
  }

  const sections: string[] = [];
  for (const [cat, items] of grouped) {
    const lines = items.map((o) => {
      const link = o.applicationUrl && /^https?:\/\//i.test(o.applicationUrl)
        ? `[Apply / View Source](${o.applicationUrl})`
        : 'View on CCAPAD Opportunity Hub';
      const due = o.deadline && o.deadline.trim() ? o.deadline.trim() : 'Not specified by the source';
      const desc = (o.shortDescription || '').trim().slice(0, 180);
      return `- **${o.title}** — *${o.organisation}*\n  ${desc}\n  **Deadline:** ${due} · ${link}`;
    });
    sections.push(`### ${cat}\n\n${lines.join('\n\n')}`);
  }

  const resourceBlock = featuredResourceTitle
    ? `\n\n### Featured Resource\nExplore **${featuredResourceTitle}** in the CCAPAD NGO Resource Centre (plus 31 verified grant, scholarship, job, and compliance platforms).`
    : '';

  const bodyMarkdown = `## CCAPAD Weekly Opportunity Digest (${dateLabel})

Hello changemaker,

Here are the latest verified opportunities curated for Nigerian NGOs, youth, students, and development professionals. Always double-check eligibility rules, deadlines, and instructions on the official portal before applying — and never pay an application fee for legitimate grants or UN/NGO jobs.

${sections.join('\n\n')}${resourceBlock}

---
*You are receiving this digest because you subscribed to CCAPAD Opportunity Hub updates. To unsubscribe at any time, visit the Unsubscribe page on our website.*`;

  return {
    subject: `CCAPAD Weekly Opportunity Digest — ${dateLabel}`,
    bodyMarkdown,
  };
}
