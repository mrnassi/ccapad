import type { NGOToolType } from '../types';

export interface StudioToolMeta {
  id: NGOToolType;
  label: string;
  shortLabel: string;
  description: string;
  placeholder: string;
  starters: { label: string; text: string }[];
  checklist: string[];
  nextSteps: { tool: NGOToolType; label: string }[];
}

export const CURRENCY_SYMBOLS: Record<'NGN' | 'USD' | 'GBP' | 'EUR', string> = {
  NGN: '₦',
  USD: '$',
  GBP: '£',
  EUR: '€',
};

export const OTHER_POLICY_OPTION = 'Other (Custom Policy Title)';

export interface PolicyTypeGroup {
  label: string;
  options: string[];
}

export const POLICY_TYPE_GROUPS: PolicyTypeGroup[] = [
  {
    label: 'Safeguarding, Ethics & Protection',
    options: [
      'Child Protection & Safeguarding Policy',
      'PSEA (Protection from Sexual Exploitation & Abuse) Policy',
      'Safeguarding & Vulnerable Adults Policy',
      'Anti-Bribery, Fraud & Whistleblowing Policy',
      'Code of Conduct & Conflict of Interest Policy',
      'Complaints, Feedback & Grievance Redress Policy',
      'Do No Harm & Conflict Sensitivity Policy',
    ],
  },
  {
    label: 'Finance, Grants & Compliance',
    options: [
      'Financial Management & Internal Controls Policy',
      'Procurement & Vendor Management Policy',
      'Asset & Inventory Management Policy',
      'Sub-Granting & Partner Due Diligence Policy',
      'Anti-Money Laundering & Counter-Terrorism Financing (AML/CFT) Policy',
      'Travel, Per Diem & Expense Reimbursement Policy',
      'Cost Allocation & Indirect Cost Policy',
    ],
  },
  {
    label: 'Governance & Legal',
    options: [
      'Board Governance & Charter Policy',
      'Risk Management & Business Continuity Policy',
      'Document Retention & Archiving Policy',
      'Partnerships & MOU Management Policy',
      'Data Protection & Privacy Policy (NDPA 2023)',
    ],
  },
  {
    label: 'HR, Workplace & Inclusion',
    options: [
      'HR & Employee Handbook Policy',
      'Volunteer & Internship Management Policy',
      'Recruitment & Equal Opportunity Policy',
      'Gender Equity & Social Inclusion (GESI) Policy',
      'Disability Inclusion & Accessibility Policy',
      'Anti-Harassment, Bullying & Workplace Safety Policy',
      'Leave, Remote Work & Performance Appraisal Policy',
    ],
  },
  {
    label: 'Operations, Security & Environment',
    options: [
      'Safety, Security & Duty of Care Policy',
      'Health, Safety & Environment (HSE) Policy',
      'Environmental & Climate Sustainability Policy',
      'Vehicle, Fleet & Logistics Management Policy',
    ],
  },
  {
    label: 'Programmes, MEL & Communications',
    options: [
      'Monitoring, Evaluation, Accountability & Learning (MEAL) Policy',
      'Communications, Media & Informed Consent Policy',
      'Social Media & Branding Guidelines Policy',
      'IT, Cybersecurity & Acceptable Use Policy',
      'Knowledge Management & Open Data Policy',
    ],
  },
];

export const POLICY_TYPE_OPTIONS: string[] = [
  ...POLICY_TYPE_GROUPS.flatMap((group) => group.options),
  OTHER_POLICY_OPTION,
];

export const STUDIO_TOOLS: StudioToolMeta[] = [
  {
    id: 'proposal',
    label: 'Proposal Writer',
    shortLabel: 'Proposal',
    description: 'Draft a structured grant proposal with Executive Summary, SMART objectives, safeguarding, MEL, and sustainability.',
    placeholder: 'Describe the community problem, target LGA/state, beneficiaries (e.g., 200 youths and women), and planned activities...',
    starters: [
      {
        label: 'Youth peacebuilding',
        text: 'A 12-month youth-led peacebuilding and early warning dialogue project across 3 LGAs in Plateau State, training 150 youth and women mediators, holding monthly community town halls, and linking peace committees with local leaders.',
      },
      {
        label: 'Women livelihoods',
        text: 'An economic resilience programme supporting 200 rural women-headed households in Adamawa State with climate-smart agriculture training, village savings and loan associations (VSLAs), and starter inputs.',
      },
      {
        label: 'Girls education & WASH',
        text: 'Improving school attendance and menstrual hygiene for 600 adolescent girls in 6 public secondary schools in Bauchi State through WASH rehabilitation, dignity kits, and teacher safeguarding orientation.',
      },
    ],
    checklist: [
      'Confirm CAC registration & TIN / SCUML status if donor requires',
      'Replace all [bracketed placeholders] with real verified figures',
      'Align objectives, activities, logframe, and budget totals',
      'Attach organisational profile, safeguarding policy, and bank reference',
    ],
    nextSteps: [
      { tool: 'logframe', label: 'Build Logframe' },
      { tool: 'budget', label: 'Draft Budget' },
      { tool: 'policy', label: 'Draft Safeguarding Policy' },
      { tool: 'report', label: 'Prepare Report Outline' },
    ],
  },
  {
    id: 'concept_note',
    label: 'Concept Note',
    shortLabel: 'Concept Note',
    description: 'Generate a concise, donor-ready 2-page concept note from your core project idea.',
    placeholder: 'Briefly explain the issue, proposed intervention, location, and expected community impact...',
    starters: [
      {
        label: 'Civic tech & accountability',
        text: 'A citizen monitoring concept enabling youth volunteers in 2 states to track local primary healthcare and school budget releases and present findings at quarterly LGA town halls.',
      },
      {
        label: 'Climate adaptation',
        text: 'Community tree planting, solar-powered borehole repair, and dry-season farming pilots for 120 smallholder farmers affected by flooding in Benue State.',
      },
    ],
    checklist: [
      'Verify the donor’s page/word limit (usually 2–3 pages)',
      'Lead with a clear problem statement backed by local context',
      'Ensure indicative budget matches donor grant ceiling',
    ],
    nextSteps: [
      { tool: 'proposal', label: 'Turn into Full Proposal' },
      { tool: 'logframe', label: 'Build Logframe' },
      { tool: 'budget', label: 'Draft Budget' },
    ],
  },
  {
    id: 'budget',
    label: 'Budget Assistant',
    shortLabel: 'Budget',
    description: 'Create preliminary budget tables and use the interactive calculator below for unit costs, overhead %, and CSV export.',
    placeholder: 'List the major project activities, training workshops, staffing, transport, equipment, and M&E you need budgeted...',
    starters: [
      {
        label: 'Community dialogue (6 mo)',
        text: '6-month community peacebuilding project with 1 part-time coordinator, 1 finance officer (25% LOE), 3 LGA dialogue workshops (40 participants each), radio jingles, transport stipends, and baseline/endline survey.',
      },
      {
        label: 'Youth skills training',
        text: '3-month vocational and digital skills training for 80 out-of-school youth including venue rental, facilitators, starter toolkits, refreshments, safeguarding focal person, and monitoring visits.',
      },
    ],
    checklist: [
      'Verify every unit cost against current local Nigerian market quotes',
      'Check donor caps on indirect/overhead costs (often 7–15%)',
      'Include bank charges, audit fees, and transport stipends honestly',
      'Confirm currency matches the grant call (NGN, USD, GBP, or EUR)',
    ],
    nextSteps: [
      { tool: 'proposal', label: 'Draft Matching Proposal' },
      { tool: 'logframe', label: 'Build Logframe' },
    ],
  },
  {
    id: 'logframe',
    label: 'Logframe Builder',
    shortLabel: 'Logframe',
    description: 'Generate a Logical Framework matrix with Goal, Outcomes, Outputs, SMART Indicators, MoV, and Assumptions.',
    placeholder: 'Describe your project goal, key outcomes/outputs, target groups, and timeline...',
    starters: [
      {
        label: 'GBV prevention & response',
        text: 'Reduce gender-based violence incidence and strengthen survivor referral pathways in 4 communities over 12 months through community dialogues, paralegal training, and safe space referrals.',
      },
      {
        label: 'Youth civic participation',
        text: 'Increase meaningful youth participation in local governance across 3 LGAs through leadership bootcamps, policy briefs, and joint youth-council accountability forums.',
      },
    ],
    checklist: [
      'Check vertical logic: Activities → Outputs → Outcomes → Goal',
      'Disaggregate indicators by sex, age, and disability where possible',
      'Confirm Means of Verification (attendance sheets, surveys) are realistic',
    ],
    nextSteps: [
      { tool: 'budget', label: 'Draft Budget' },
      { tool: 'proposal', label: 'Write Full Proposal' },
      { tool: 'report', label: 'Create Report Template' },
    ],
  },
  {
    id: 'report',
    label: 'Report Writer',
    shortLabel: 'Report',
    description: 'Prepare activity, monthly, quarterly, or annual narrative reports with beneficiary reach and lessons learned.',
    placeholder: 'Share what activities happened, reporting period, numbers reached, challenges faced, and next steps...',
    starters: [
      {
        label: 'Quarterly donor report',
        text: 'Q2 narrative report covering 2 community town halls (95 participants: 52 women, 43 men), 1 radio sensitisation series, and distribution of peace toolkits. Challenge: heavy rains delayed one LGA visit.',
      },
      {
        label: 'Workshop activity report',
        text: '2-day capacity-building workshop on grant writing and safeguarding for 30 grassroots CBO leaders. Pre/post test scores improved from [XX%] to [XX%]. Next step: 60-day mentorship check-ins.',
      },
    ],
    checklist: [
      'Cross-check beneficiary figures against signed attendance registers',
      'Report challenges honestly alongside mitigation actions taken',
      'Remove any identifiable survivor/minor details without written consent',
    ],
    nextSteps: [
      { tool: 'proposal', label: 'Draft Follow-on Proposal' },
      { tool: 'concept_note', label: 'Write Scale-Up Concept' },
    ],
  },
  {
    id: 'policy',
    label: 'Policy Drafter',
    shortLabel: 'Policy',
    description: 'Choose from 35+ NGO policies (Safeguarding, Finance, Governance, HR, Security, MEAL, NDPA 2023, and more) or type your own custom policy title.',
    placeholder: 'Specify your organisation/team size, whether you work with minors or vulnerable groups, donor requirements, and reporting structure...',
    starters: [
      {
        label: 'Small NGO (5–15 staff)',
        text: 'Community-based NGO with 8 staff, 15 community volunteers, and a 5-member Board of Trustees working with youth, women, and internally displaced families in Northern Nigeria.',
      },
      {
        label: 'Grant-ready safeguarding',
        text: 'Donor due-diligence requires a formal Child Protection & PSEA Policy with clear focal person duties, confidential reporting channels, and annual staff sign-off.',
      },
    ],
    checklist: [
      'Insert your actual Safeguarding/Ethics Focal Person role and email',
      'Review with qualified Nigerian legal counsel where required',
      'Have the Board of Trustees formally adopt and sign the policy',
      'Train all staff and volunteers and keep signed acknowledgements',
    ],
    nextSteps: [
      { tool: 'strategic_plan', label: 'Draft Strategic Plan' },
      { tool: 'proposal', label: 'Start Grant Proposal' },
    ],
  },
  {
    id: 'strategic_plan',
    label: 'Strategic Plan',
    shortLabel: 'Strategy',
    description: 'Develop Vision, Mission, Core Values, SWOT summary, Strategic Objectives, KPIs, and an implementation roadmap.',
    placeholder: 'Describe your organisation’s history, core focus areas, states served, team strength, and 3–5 year ambitions...',
    starters: [
      {
        label: '3-year community NGO plan',
        text: 'A 3-year strategic plan (2026–2029) for a registered Nigerian NGO focused on peacebuilding, women’s empowerment, and inclusive governance, aiming to diversify funding and strengthen MEL systems.',
      },
    ],
    checklist: [
      'Validate priorities with Board, staff, and community representatives',
      'Link KPIs to realistic staffing and fundraising capacity',
      'Schedule annual mid-year review milestones',
    ],
    nextSteps: [
      { tool: 'concept_note', label: 'Draft Flagship Concept Note' },
      { tool: 'policy', label: 'Draft Governance Policy' },
    ],
  },
];

export interface BudgetLine {
  category: string;
  item: string;
  qty: number;
  unitCost: number;
  justification: string;
}

export const BUDGET_PRESETS: { label: string; rows: BudgetLine[] }[] = [
  {
    label: 'Dialogue Workshop',
    rows: [
      { category: 'Personnel', item: 'Project Coordinator allowance', qty: 6, unitCost: 180000, justification: '6 months part-time coordination' },
      { category: 'Activities', item: 'Community dialogue venue & materials', qty: 2, unitCost: 250000, justification: '2 LGA consultations (40 participants)' },
      { category: 'Activities', item: 'Participant transport stipend', qty: 80, unitCost: 5000, justification: 'Local commuter reimbursement' },
      { category: 'M&E', item: 'Baseline & endline data collection', qty: 1, unitCost: 200000, justification: 'Enumerator transport & printing' },
    ],
  },
  {
    label: 'Youth Training',
    rows: [
      { category: 'Personnel', item: 'Lead Trainer & Facilitator fees', qty: 4, unitCost: 120000, justification: '4 training modules' },
      { category: 'Activities', item: 'Training hall & refreshments', qty: 5, unitCost: 180000, justification: '5-day intensive bootcamp' },
      { category: 'Equipment', item: 'Participant starter toolkits', qty: 40, unitCost: 45000, justification: 'Hands-on livelihood kits' },
      { category: 'Safeguarding', item: 'Safeguarding focal point & IEC prints', qty: 1, unitCost: 85000, justification: 'Reporting posters & orientation' },
    ],
  },
  {
    label: 'Field Outreach',
    rows: [
      { category: 'Personnel', item: 'Community Mobilisers (3 staff)', qty: 3, unitCost: 150000, justification: '3 months field outreach' },
      { category: 'Communications', item: 'Local radio sensitisation slots', qty: 8, unitCost: 75000, justification: 'Weekly local-language broadcasts' },
      { category: 'Transport', item: 'Field vehicle hire & fuel', qty: 6, unitCost: 90000, justification: 'Visits to hard-to-reach wards' },
      { category: 'M&E', item: 'Monitoring, documentation & reporting', qty: 1, unitCost: 150000, justification: 'Attendance verification & end report' },
    ],
  },
];

export const REFINE_QUICK_ACTIONS: { label: string; instruction: string }[] = [
  {
    label: 'Make more concise',
    instruction: 'Tighten wording across all sections to be concise and executive-ready while keeping every heading and key fact.',
  },
  {
    label: 'Strengthen M&E',
    instruction: 'Strengthen measurable SMART indicators, disaggregation (gender, age, disability), baseline/endline tracking, and verification methods.',
  },
  {
    label: 'More donor-formal',
    instruction: 'Elevate the tone to polished institutional donor language suitable for FCDO, EU, UN, or international foundation reviewers.',
  },
  {
    label: 'Add risk & safeguarding',
    instruction: 'Add practical Nigerian operational risks, Do-No-Harm considerations, PSEA/safeguarding measures, and concrete mitigations.',
  },
  {
    label: 'Improve budget detail',
    instruction: 'Clarify cost justifications, value-for-money reasoning, and mark preliminary market estimates clearly.',
  },
];

export function extractPlaceholders(markdown: string): string[] {
  const matches = markdown.match(/\[[^\[\]\n]{2,60}\]/g) || [];
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const raw of matches) {
    const clean = raw.trim();
    // Skip Markdown link labels like [Title](url)
    if (markdown.includes(`${clean}(`)) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(clean);
    }
    if (unique.length >= 20) break;
  }
  return unique;
}

export function getWordStats(markdown: string): { words: number; estPages: string } {
  const text = markdown.replace(/[#*|`_>]/g, ' ').trim();
  const words = text ? text.split(/\s+/).length : 0;
  const pages = Math.max(0.5, Math.round((words / 450) * 2) / 2);
  return { words, estPages: words === 0 ? '0' : `~${pages}` };
}
