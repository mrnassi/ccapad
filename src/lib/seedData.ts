import type { Opportunity, ResourceItem, AnnouncementItem } from '../types';

/**
 * IMPORTANT TRANSPARENCY NOTICE:
 * All sample entries below are explicitly marked with `isDemo: true` and
 * `verificationStatus: 'Demonstration record'` so administrators can clearly
 * distinguish starter testing records from verified live donor announcements
 * and remove all demonstration records with one click before production.
 * Official reference links point strictly to well-known public hubs (e.g.
 * UN, Commonwealth, Chevening, ccapadngo.org) — no fabricated grant URLs or
 * invented live deadlines are presented as verified facts.
 */

export const DEMO_OPPORTUNITIES: Omit<Opportunity, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>[] = [
  {
    slug: 'demo-grassroots-peacebuilding-small-grants',
    title: 'Sample Grassroots Peacebuilding & Community Dialogue Small Grant',
    shortDescription:
      'Demonstration record illustrating how small grants for CAC-registered Nigerian community organisations appear once verified by CCAPAD admins.',
    fullDescription:
      'This is a clearly labelled demonstration listing showing the full structured format for small community peacebuilding grants open to grassroots NGOs and CBOs in Nigeria. Before production launch, CCAPAD administrators can replace this record with active calls discovered via the Gemini AI Discovery Engine or submitted by verified donors.\n\nIn a real grant listing, this section presents the donor background, eligible intervention themes (such as interfaith dialogue, farmer-herder peace committees, and youth cohesion), reporting requirements, and selection process strictly copied from the official call for proposals.',
    category: 'Grants',
    subcategory: 'Peacebuilding & Small Grants',
    organisation: 'Sample Donor Reference (Demo)',
    countryOfOrigin: 'International',
    eligibleCountries: ['Nigeria'],
    nigeriaEligibility: 'Eligible',
    applicationType: 'Online Portal',
    targetAudience: ['Registered NGOs', 'CBOs', 'Youth-led Organisations', 'Women-led Organisations'],
    orgEligibility: 'Example criteria: CAC-registered community-based organisation operating in Nigeria with basic governance and bank account records.',
    individualEligibility: 'Not eligible (organisational applications only)',
    minQualification: 'Not specified by the source',
    ageRequirement: 'Not specified by the source',
    fundingAmount: 'Not specified by the source',
    currency: 'USD',
    fundingType: 'Small Grant',
    benefits: [
      'Direct project implementation support (illustrative)',
      'Capacity-building and reporting guidance (illustrative)',
    ],
    requiredDocuments: [
      'CAC Registration Certificate',
      'Project Concept Note / Proposal',
      'Preliminary Project Budget',
      'Organisational Safeguarding Policy',
    ],
    applicationInstructions:
      'Demonstration record only. Use the CCAPAD Admin > AI Discovery tab to pull live, Google Search-grounded funding calls with official deadlines and application links.',
    openingDate: 'Not specified by the source',
    deadline: '',
    sourceUrl: 'https://ccapadngo.org',
    applicationUrl: 'https://ccapadngo.org',
    sourcePublicationDate: 'Not specified by the source',
    dateDiscovered: '2026-12-23',
    lastCheckedDate: '2026-12-23',
    verificationStatus: 'Demonstration record',
    status: 'Rolling application',
    featured: true,
    published: true,
    isDemo: true,
    tags: ['peacebuilding', 'nigeria-ngos', 'grassroots', 'demo'],
    educationLevel: 'Not specified by the source',
    workMode: 'On-site',
  },
  {
    slug: 'demo-women-youth-empowerment-fund',
    title: 'Sample Women & Youth Economic Empowerment Community Fund',
    shortDescription:
      'Demonstration record showcasing funding listings tailored to women-led civil society organisations and rural youth livelihood initiatives across Nigeria.',
    fullDescription:
      'This demonstration listing illustrates the structure for women and youth empowerment grants, including clear breakdown of Nigerian eligibility, applicant type, required documents, and safeguarding prerequisites.\n\nSmall grassroots groups can use the AI NGO Studio to draft concept notes, budgets, and safeguarding policies before applying to verified opportunities.',
    category: 'Grants',
    subcategory: 'Women & Youth Empowerment',
    organisation: 'Sample Development Trust (Demo)',
    countryOfOrigin: 'Global',
    eligibleCountries: ['Nigeria', 'West Africa'],
    nigeriaEligibility: 'Eligible',
    applicationType: 'Concept Note First',
    targetAudience: ['Women-led Organisations', 'Youth-led Organisations', 'Social Enterprises'],
    orgEligibility: 'Illustrative: Active community projects led by women or young people in Nigeria.',
    individualEligibility: 'Not specified by the source',
    minQualification: 'Not specified by the source',
    ageRequirement: 'Not specified by the source',
    fundingAmount: 'Not specified by the source',
    currency: 'NGN',
    fundingType: 'Core & Project Grant',
    benefits: ['Multi-month community livelihood funding (illustrative)', 'Peer learning network (illustrative)'],
    requiredDocuments: ['Concept Note', 'Budget Estimate', 'Evidence of Previous Community Work'],
    applicationInstructions:
      'Demonstration entry for interface preview. Always run live grounded searches or consult official donor websites before preparing submissions.',
    openingDate: 'Not specified by the source',
    deadline: '',
    sourceUrl: 'https://ccapadngo.org',
    applicationUrl: 'https://ccapadngo.org',
    dateDiscovered: '2026-12-23',
    lastCheckedDate: '2026-12-23',
    verificationStatus: 'Demonstration record',
    status: 'Open',
    featured: true,
    published: true,
    isDemo: true,
    tags: ['women', 'youth', 'livelihoods', 'demo'],
    workMode: 'On-site',
  },
  {
    slug: 'demo-postgraduate-development-scholarship',
    title: 'Sample International Postgraduate Scholarship for Nigerians (Reference)',
    shortDescription:
      'Demonstration card showing how fully funded Master’s and PhD scholarship gateways appear for Nigerian graduates. Check official scholarship portals for current cycles.',
    fullDescription:
      'This demonstration record mirrors how CCAPAD Opportunity Hub structures postgraduate scholarship listings (such as Chevening, Commonwealth, or DAAD portals). Always confirm exact annual opening dates, closing dates, and eligible courses directly on the official scholarship website.\n\nNo fabricated deadline or stipend figure is shown here.',
    category: 'Scholarships',
    subcategory: 'Master’s & Postgraduate',
    organisation: 'Sample Scholarship Portal (Demo)',
    countryOfOrigin: 'United Kingdom',
    eligibleCountries: ['Nigeria', 'Commonwealth Nations'],
    nigeriaEligibility: 'Eligible',
    applicationType: 'Online Portal',
    targetAudience: ['Graduates', 'Young Professionals', 'Development Practitioners'],
    orgEligibility: 'Not applicable (individual scholarship)',
    individualEligibility: 'Nigerian citizens holding an undergraduate degree seeking postgraduate study in development, governance, or public policy.',
    minQualification: 'Bachelor’s Degree',
    ageRequirement: 'Not specified by the source',
    fundingAmount: 'Not specified by the source',
    currency: 'GBP',
    fundingType: 'Full Scholarship',
    benefits: ['Tuition coverage reference', 'Living allowance reference', 'Global alumni network'],
    requiredDocuments: ['Academic Transcripts', 'Personal Statement', 'Two References', 'Proof of Citizenship'],
    applicationInstructions:
      'Demonstration record. Visit official scholarship portals (e.g. Chevening, Commonwealth Scholarship Commission, DAAD) or use the AI Discovery tool to check active cycles.',
    openingDate: 'Not specified by the source',
    deadline: '',
    sourceUrl: 'https://www.chevening.org',
    applicationUrl: 'https://www.chevening.org',
    dateDiscovered: '2026-12-23',
    lastCheckedDate: '2026-12-23',
    verificationStatus: 'Demonstration record',
    status: 'Upcoming',
    featured: true,
    published: true,
    isDemo: true,
    tags: ['scholarship', 'postgraduate', 'nigeria', 'demo'],
    educationLevel: 'Postgraduate',
    workMode: 'On-site',
  },
  {
    slug: 'demo-me-officer-development-job',
    title: 'Sample Monitoring & Evaluation (M&E) Officer — Development Sector',
    shortDescription:
      'Demonstration listing representing humanitarian and NGO career opportunities across Abuja, Jos, Maiduguri, and remote Nigerian roles.',
    fullDescription:
      'This sample career listing illustrates how jobs from international NGOs, UN agencies, and local civil society organisations are presented with work mode, location, minimum qualification, and safeguarding notice.',
    category: 'Jobs',
    subcategory: 'Monitoring & Evaluation',
    organisation: 'Sample Humanitarian Agency (Demo)',
    countryOfOrigin: 'Nigeria',
    eligibleCountries: ['Nigeria'],
    nigeriaEligibility: 'Eligible',
    applicationType: 'CV & Cover Letter',
    targetAudience: ['Development Practitioners', 'Graduates', 'Researchers'],
    individualEligibility: 'Experience in community data collection, indicator tracking, and participatory evaluation.',
    minQualification: 'Bachelor’s Degree in Social Sciences, Statistics, or related field',
    ageRequirement: 'Not specified by the source',
    fundingAmount: 'Not specified by the source',
    currency: 'NGN',
    fundingType: 'Full-Time Role',
    benefits: ['Structured NGO career track (illustrative)', 'Field learning opportunities (illustrative)'],
    requiredDocuments: ['Updated CV', 'Cover Letter', 'Academic Credentials'],
    applicationInstructions:
      'Sample listing for layout preview. Check official ReliefWeb, UN Careers, or NGO career portals via AI Discovery for active vacancies.',
    deadline: '',
    sourceUrl: 'https://reliefweb.int/jobs',
    applicationUrl: 'https://reliefweb.int/jobs',
    dateDiscovered: '2026-12-23',
    lastCheckedDate: '2026-12-23',
    verificationStatus: 'Demonstration record',
    status: 'Open',
    featured: false,
    published: true,
    isDemo: true,
    tags: ['jobs', 'monitoring-evaluation', 'abuja', 'demo'],
    educationLevel: 'Undergraduate',
    workMode: 'Hybrid',
  },
  {
    slug: 'demo-young-african-leadership-fellowship',
    title: 'Sample Civic & Peacebuilding Fellowship for Young African Leaders',
    shortDescription:
      'Demonstration record illustrating leadership fellowships, civic exchanges, and mentoring cohorts accepting Nigerian changemakers.',
    fullDescription:
      'Leadership fellowships connect emerging Nigerian civic actors, women leaders, and peacebuilders with continental mentoring networks, policy dialogues, and peer learning. This demonstration record shows the structured presentation format pending admin-approved live calls.',
    category: 'Fellowships',
    subcategory: 'Youth & Peacebuilding Leadership',
    organisation: 'Sample African Leadership Network (Demo)',
    countryOfOrigin: 'Pan-African',
    eligibleCountries: ['Nigeria', 'Sub-Saharan Africa'],
    nigeriaEligibility: 'Eligible',
    applicationType: 'Online Application',
    targetAudience: ['Young Professionals', 'Women Leaders', 'Community Advocates'],
    individualEligibility: 'Track record of community service, civic leadership, or peace advocacy in Nigeria.',
    minQualification: 'Not specified by the source',
    ageRequirement: 'Not specified by the source',
    fundingAmount: 'Not specified by the source',
    currency: 'USD',
    fundingType: 'Fellowship Programme',
    benefits: ['Leadership mentorship (illustrative)', 'Peer exchange cohort (illustrative)'],
    requiredDocuments: ['Leadership Essays', 'Community Impact Summary', 'Reference Letter'],
    applicationInstructions: 'Demonstration listing only. Confirm active cohorts on official fellowship websites.',
    deadline: '',
    sourceUrl: 'https://ccapadngo.org',
    applicationUrl: 'https://ccapadngo.org',
    dateDiscovered: '2026-12-23',
    lastCheckedDate: '2026-12-23',
    verificationStatus: 'Demonstration record',
    status: 'Rolling application',
    featured: true,
    published: true,
    isDemo: true,
    tags: ['fellowship', 'leadership', 'youth', 'demo'],
    workMode: 'Hybrid',
  },
  {
    slug: 'demo-ngo-proposal-writing-training',
    title: 'Sample Practical Proposal Writing & Grant Compliance Course',
    shortDescription:
      'Demonstration listing for free online NGO capacity-building trainings in proposal development, financial accountability, and safeguarding.',
    fullDescription:
      'Many small Nigerian NGOs miss funding due to incomplete proposals or missing compliance policies. This demonstration training card shows how online capacity-building courses from trusted development hubs are displayed in CCAPAD Opportunity Hub.',
    category: 'Training',
    subcategory: 'Proposal Writing & Grant Management',
    organisation: 'Sample NGO Learning Hub (Demo)',
    countryOfOrigin: 'Global',
    eligibleCountries: ['Nigeria', 'Global'],
    nigeriaEligibility: 'Eligible',
    applicationType: 'Self-paced Registration',
    targetAudience: ['Registered NGOs', 'CBOs', 'Development Practitioners', 'Volunteers'],
    individualEligibility: 'Open to NGO staff, volunteers, and community development learners.',
    minQualification: 'None',
    ageRequirement: 'Not specified by the source',
    fundingAmount: 'Not specified by the source',
    currency: 'USD',
    fundingType: 'Free Online Course',
    benefits: ['Self-paced modules (illustrative)', 'Practical proposal checklists (illustrative)'],
    requiredDocuments: ['Email Registration'],
    applicationInstructions: 'Demonstration record. Also explore CCAPAD’s NGO Resource Centre for ready-to-edit downloadable guides and templates.',
    deadline: '',
    sourceUrl: 'https://ccapadngo.org',
    applicationUrl: 'https://ccapadngo.org',
    dateDiscovered: '2026-12-23',
    lastCheckedDate: '2026-12-23',
    verificationStatus: 'Demonstration record',
    status: 'Rolling application',
    featured: false,
    published: true,
    isDemo: true,
    tags: ['training', 'proposal-writing', 'capacity-building', 'demo'],
    workMode: 'Online',
  },
  {
    slug: 'demo-climate-resilience-consultancy-call',
    title: 'Sample Expression of Interest: Community Climate Resilience Study',
    shortDescription:
      'Demonstration listing showing how Requests for Proposals (RFPs), Expressions of Interest, and consultancy tenders are categorised.',
    fullDescription:
      'This demonstration record illustrates consultancy and tender listings for development researchers, local firms, and civil society consortia in Nigeria. Deadlines and financial terms are left unspecified until populated from real official notices.',
    category: 'Calls',
    subcategory: 'Consultancy & Research Tenders',
    organisation: 'Sample Policy Consortium (Demo)',
    countryOfOrigin: 'Nigeria',
    eligibleCountries: ['Nigeria'],
    nigeriaEligibility: 'Eligible',
    applicationType: 'Technical & Financial Proposal',
    targetAudience: ['Research & Advocacy Organisations', 'Consultants', 'Development Practitioners'],
    orgEligibility: 'Illustrative: Nigerian research teams or registered consultancies with prior field assessment experience.',
    fundingAmount: 'Not specified by the source',
    currency: 'NGN',
    fundingType: 'Consultancy',
    benefits: ['Contracted baseline study engagement (illustrative)'],
    requiredDocuments: ['Expression of Interest', 'Methodology Brief', 'Team CVs', 'Financial Proposal'],
    applicationInstructions: 'Demonstration listing only. Publish real calls via Admin > Opportunities or Submissions Review.',
    deadline: '',
    sourceUrl: 'https://ccapadngo.org',
    applicationUrl: 'https://ccapadngo.org',
    dateDiscovered: '2026-12-23',
    lastCheckedDate: '2026-12-23',
    verificationStatus: 'Demonstration record',
    status: 'Under review',
    featured: false,
    published: true,
    isDemo: true,
    tags: ['consultancy', 'climate', 'eoi', 'demo'],
    workMode: 'Hybrid',
  },
  {
    slug: 'demo-west-africa-civic-forum-event',
    title: 'Sample Regional Peace & Development Dialogue Forum',
    shortDescription:
      'Demonstration record illustrating international conferences, youth summits, webinars, and policy dialogues relevant to Nigeria.',
    fullDescription:
      'Use the Conferences & Events category to share civic webinars, NGO workshops, national policy dialogues, and international development summits with Nigerian participants.',
    category: 'Events',
    subcategory: 'Policy Dialogues & Webinars',
    organisation: 'Sample Civic Coalition (Demo)',
    countryOfOrigin: 'Nigeria',
    eligibleCountries: ['Nigeria', 'ECOWAS'],
    nigeriaEligibility: 'Eligible',
    applicationType: 'RSVP Registration',
    targetAudience: ['Registered NGOs', 'Students', 'Youth Leaders', 'Researchers'],
    fundingAmount: 'Not specified by the source',
    currency: 'NGN',
    fundingType: 'Open Forum',
    benefits: ['Networking with regional CSOs (illustrative)', 'Policy briefing notes (illustrative)'],
    requiredDocuments: ['Participant Registration Form'],
    applicationInstructions: 'Demonstration listing only. Verify real event dates before registering.',
    deadline: '',
    sourceUrl: 'https://ccapadngo.org',
    applicationUrl: 'https://ccapadngo.org',
    dateDiscovered: '2026-12-23',
    lastCheckedDate: '2026-12-23',
    verificationStatus: 'Demonstration record',
    status: 'Upcoming',
    featured: false,
    published: true,
    isDemo: true,
    tags: ['event', 'dialogue', 'webinar', 'demo'],
    workMode: 'Hybrid',
  },
];

export const DEMO_RESOURCES: Omit<ResourceItem, 'id' | 'createdAt' | 'updatedAt'>[] = [
  {
    slug: 'donor-ready-ngo-proposal-template',
    title: 'Donor-Ready NGO Project Proposal Template (Nigeria)',
    category: 'Project Management',
    description:
      'Complete, editable project proposal structure designed for Nigerian grassroots NGOs and CBOs applying to local and international grant calls.',
    author: 'CCAPAD Capacity Building Unit',
    fileType: 'DOCX',
    language: 'English',
    publicationDate: '2026-12-01',
    tags: ['proposal', 'grants', 'template', 'ngos'],
    featured: true,
    published: true,
    isDemo: true,
    contentMarkdown: `## 1. Cover Summary
Organisation Name: [Insert CAC Registered Name]
CAC / Registration Number: [Optional / Insert Number]
Project Title: [Clear, outcome-focused title]
Location (State & LGA): [e.g., Jos North LGA, Plateau State]
Requested Amount & Currency: [Insert Amount]
Project Duration: [e.g., 12 Months]
Primary Contact: [Name, Role, Email, Phone]

## 2. Background & Community Context
Briefly describe the community, current social or economic realities, and why your organisation is well positioned to work there. Include verified local observations or official national statistics where available.

## 3. Problem Statement
Define the core problem clearly in 1-2 paragraphs:
- Who is most affected (women, youth, IDPs, rural households)?
- What are the immediate causes and deeper systemic drivers?
- What happens if no action is taken?

## 4. Goal & Specific Objectives (SMART)
Overall Goal: One broad long-term change the project contributes toward.
Objective 1: [Specific, Measurable, Achievable, Relevant, Time-bound]
Objective 2: [Specific, Measurable, Achievable, Relevant, Time-bound]

## 5. Implementation Strategy & Key Activities
Group activities under each objective. Specify community participation, gender inclusion, conflict sensitivity ("Do No Harm"), and local stakeholder partnerships.

## 6. Monitoring, Evaluation & Learning (MEL)
Describe indicators, data collection tools (attendance sheets, pre/post surveys, feedback boxes), reporting frequency, and how beneficiary feedback shapes adjustments.

## 7. Sustainability & Exit Plan
Explain how community committees, local government partners, or trained volunteers will sustain results after grant funding ends.`,
  },
  {
    slug: 'logical-framework-matrix-guide',
    title: 'Practical Logical Framework (Logframe) Guide & Worksheet',
    category: 'Monitoring and Evaluation',
    description:
      'Step-by-step guide to building clear Goals, Outcomes, Outputs, Indicators, Means of Verification, and Assumptions for donor submissions.',
    author: 'CCAPAD M&E Practice',
    fileType: 'XLSX',
    language: 'English',
    publicationDate: '2026-11-15',
    tags: ['logframe', 'me', 'indicators', 'evaluation'],
    featured: true,
    published: true,
    isDemo: true,
    contentMarkdown: `## How to Build a Strong Logframe
A Logical Framework links what you DO (Activities) to what you PRODUCE (Outputs), what CHANGES (Outcomes), and the wider IMPACT (Goal).

## Core Hierarchy
1. Goal (Impact): Long-term community transformation beyond one project alone.
2. Outcomes: Direct behavioural, capacity, or systems changes among beneficiaries.
3. Outputs: Tangible deliverables produced directly by project activities (e.g., 120 youths trained; 4 peace committees established).
4. Activities: Day-to-day actions funded by the budget.

## Writing Good Indicators
Always include: WHO, WHAT, HOW MUCH, WHERE, and BY WHEN.
Example Output Indicator: "Number of women community leaders trained in conflict mediation across 3 LGAs by Month 6 (disaggregated by age and disability status)."

## Means of Verification (MoV)
List real evidence you can store safely: signed attendance registers, training reports, baseline/endline survey datasets, photos with consent forms, meeting minutes, and financial receipts.

## Assumptions & Risks
Document external factors outside your direct control (e.g., local security conditions, inflation affecting material costs, seasonal farming calendars) alongside realistic mitigation steps.`,
  },
  {
    slug: 'child-protection-safeguarding-policy-starter',
    title: 'Safeguarding & Child Protection Policy Framework',
    category: 'Safeguarding and Protection',
    description:
      'Foundational safeguarding, PSEA, and child protection policy structure for small and medium civil society organisations in Nigeria.',
    author: 'CCAPAD Governance & Protection Desk',
    fileType: 'PDF',
    language: 'English',
    publicationDate: '2026-11-20',
    tags: ['safeguarding', 'psea', 'child-protection', 'policy'],
    featured: true,
    published: true,
    isDemo: true,
    contentMarkdown: `## Notice
This document is an educational starter template. It must be formally adapted, reviewed by qualified legal counsel where applicable, and adopted by your Board of Trustees before serving as an official policy.

## 1. Policy Statement & Zero Tolerance
[Organisation Name] holds zero tolerance for abuse, exploitation, harassment, neglect, or sexual exploitation and abuse (SEA) by staff, volunteers, board members, consultants, or partners.

## 2. Scope
Applies to all personnel, interns, vendors, facilitators, and visitors interacting with beneficiaries, children, and vulnerable adults — both during working hours and in community or digital spaces.

## 3. Code of Conduct Highlights
- Treat every participant with dignity regardless of gender, ethnicity, religion, age, or disability.
- Never engage in abusive, humiliating, or exploitative behaviour.
- Obtain informed written or witnessed consent before taking or publishing photographs or stories of beneficiaries (especially children).
- Never exchange money, food, aid, or opportunities for sexual favours.

## 4. Safe Reporting & Complaint Channels
Establish at least two confidential reporting routes (e.g., dedicated safeguarding focal person email/phone + anonymous physical suggestion box). Guarantee protection from retaliation for good-faith reporters.

## 5. Response & Referral Procedures
Prioritise survivor safety and confidentiality. Escalate immediately to the Executive Director or Board Chair (unless implicated) and refer to verified local psychosocial, medical, or legal protection services.

## 6. Annual Review & Training
Every staff member and volunteer signs the Code of Conduct during onboarding and completes annual safeguarding refresher sessions.`,
  },
  {
    slug: 'ngo-financial-controls-checklist',
    title: 'Financial Accountability & Audit Readiness Checklist',
    category: 'Financial Management',
    description:
      'Practical internal control checklist covering cash handling, dual signatories, procurement quotes, bank reconciliations, and donor audit files.',
    author: 'CCAPAD Finance & Compliance',
    fileType: 'PDF',
    language: 'English',
    publicationDate: '2026-10-30',
    tags: ['finance', 'audit', 'procurement', 'controls'],
    featured: false,
    published: true,
    isDemo: true,
    contentMarkdown: `## 1. Segregation of Duties
Ensure the person who requests a payment is NOT the same person who approves it, disburses the funds, and reconciles the bank statement.

## 2. Banking & Signatories
Maintain a dedicated organisational bank account (never personal accounts) with at least two signatories required for disbursements. Complete monthly bank reconciliations.

## 3. Payment Voucher File Requirements
Every expenditure voucher must include:
- Approved payment request / activity memo
- Vendor invoice or receipt (stamped "PAID" with date and grant code)
- Proof of bank transfer or signed cash receipt
- Attendance list / delivery note confirming goods or services were received

## 4. Procurement Thresholds
Document clear quote thresholds in your Financial Policy (e.g., 1 quote for petty cash, 3 comparative quotes for larger goods/services) and maintain a written vendor selection note.

## 5. Donor Audit Folder
Organise monthly folders digitally and physically: Grant Agreement, Approved Budget, Bank Statements, Cashbook/Ledger, Vouchers, Fixed Asset Register, and Tax/Statutory Remittances.`,
  },
  {
    slug: 'cac-ngo-governance-starter-guide',
    title: 'NGO Governance & Board Management Guide for Nigeria',
    category: 'Organisational Development',
    description:
      'Key governance practices for CAC-registered Incorporated Trustees, Board charter basics, meeting minutes, and conflict-of-interest standards.',
    author: 'CCAPAD Institutional Strengthening Team',
    fileType: 'Guide',
    language: 'English',
    publicationDate: '2026-10-12',
    tags: ['governance', 'cac', 'board', 'registration'],
    featured: false,
    published: true,
    isDemo: true,
    contentMarkdown: `## 1. Core Legal & Statutory Compliance in Nigeria
For registered NGOs (Incorporated Trustees under CAMA / CAC), keep current records of:
- Certificate of Incorporation & Approved Constitution
- Current Board of Trustees Register & Annual Returns filing status
- TIN (Tax Identification Number) & SCUML compliance where applicable
- Active organisational bank mandate

## 2. Effective Board Roles
Boards provide strategic oversight, financial accountability, policy approval, and Executive Director evaluation — while the Secretariat handles daily programme management.

## 3. Essential Annual Governance Records
- Quarterly Board meeting agendas, attendance sheets, and signed minutes
- Annual Conflict of Interest disclosures signed by all Trustees and senior staff
- Approved annual workplan and budget
- External audit report and annual narrative report`,
  },
  {
    slug: 'ethical-storytelling-communications-guide',
    title: 'Ethical Storytelling & NGO Visibility Toolkit',
    category: 'Communication and Visibility',
    description:
      'How to document community impact respectfully, secure informed consent, write concise donor updates, and share lessons on low-bandwidth channels.',
    author: 'CCAPAD Communications Unit',
    fileType: 'Guide',
    language: 'English',
    publicationDate: '2026-10-05',
    tags: ['communications', 'visibility', 'storytelling', 'consent'],
    featured: false,
    published: true,
    isDemo: true,
    contentMarkdown: `## 1. Dignity-First Documentation
Present community members as active partners and leaders of change — never reduce people to passive imagery of hardship.

## 2. Informed Consent Basics
Before photographing, filming, or publishing a quote:
- Explain clearly where the story will appear (website, donor report, social media).
- Confirm participation is completely voluntary and does not affect aid or programme eligibility.
- Use written guardian consent for anyone under 18, and avoid sharing exact home locations of vulnerable survivors.

## 3. Simple Impact Story Structure (300 Words)
1. Context: Community need in 2 sentences.
2. Action: Specific activity implemented with community leadership.
3. Change: Concrete outcome observed (verified fact, no exaggeration).
4. Next Step: How the community plans to carry it forward.`,
  },
];

export const DEFAULT_ANNOUNCEMENTS: Omit<AnnouncementItem, 'id' | 'createdAt'>[] = [
  {
    kind: 'faq',
    title: 'Do I need an account to browse opportunities?',
    body: 'No. Visitors across Nigeria can browse, search, filter, and open official application links without creating an account. Sign in only when you want to save bookmarks, set deadline reminders, get personalised matches, save AI NGO Studio drafts, or access admin tools.',
    active: true,
  },
  {
    kind: 'faq',
    title: 'Are AI-discovered opportunities automatically verified?',
    body: 'No. Every opportunity surfaced by the Gemini AI Discovery Engine or submitted externally enters an administrator review queue first. Only authorised CCAPAD administrators can approve and mark a listing as verified after inspecting the official source.',
    active: true,
  },
  {
    kind: 'faq',
    title: 'Why are some listings labelled "Demonstration record"?',
    body: 'Starter records included during platform setup are clearly labelled as demonstration records so no fabricated deadlines or grants are ever presented as verified calls. Administrators can remove all demonstration records with one click once live listings are approved.',
    active: true,
  },
];
