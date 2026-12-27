import type { LocalNgoInput } from './smartLocalEngine.ts';

interface SectorPack {
  key: string;
  pattern: RegExp;
  label: string;
  problemAngles: string[];
  objectives: string[];
  activities: string[];
  outcomes: string[];
  indicators: string[];
  risks: string[];
  budgetItems: { category: string; item: string; qty: number; justification: string }[];
}

const SECTOR_PACKS: SectorPack[] = [
  {
    key: 'peace',
    pattern: /\b(peace|conflict|dialogu|mediat|reconcil|early warning|inter.?communal|security|social cohesion|farmer.?herder)\b/i,
    label: 'Peacebuilding & Social Cohesion',
    problemAngles: [
      'Recurring local tensions and weak trust channels between neighbouring groups disrupt livelihoods and limit shared community progress.',
      'Limited inclusive spaces for early dialogue mean small disputes escalate before respected local mediators can intervene constructively.',
      'Young people and women are often excluded from community conflict-prevention structures despite bearing the heaviest social and economic impact.',
    ],
    objectives: [
      'Strengthen community-owned early warning and rapid dialogue mechanisms linking youth, women, and traditional leaders.',
      'Equip local mediators with practical negotiation, conflict-sensitivity, and trauma-informed facilitation skills.',
      'Facilitate joint community action initiatives that rebuild everyday trust across dividing lines.',
    ],
    activities: [
      'Participatory conflict mapping and listening sessions with elders, women’s groups, and youth representatives',
      'Practical mediation and Do No Harm training for community peace committee volunteers',
      'Cross-community town halls, radio peace dialogues, and quarterly conflict-review forums',
      'Small collaborative community projects bringing diverse groups together around shared priorities',
    ],
    outcomes: [
      'Faster, peaceful local resolution of disputes before escalation.',
      'Stronger representation of women and youth inside community peace committees.',
      'Improved perceptions of safety and mutual trust measured between baseline and endline.',
    ],
    indicators: [
      '# of community disputes peacefully mediated or referred early by trained committees',
      '% of surveyed community members reporting improved trust in local dialogue forums (disaggregated by sex & age)',
      '# of joint community action initiatives completed across participating LGAs',
    ],
    risks: [
      'Sudden local tension spikes — mitigate with flexible venue scheduling and real-time liaison with community leaders.',
      'Elite capture of peace committees — mitigate through transparent nomination criteria reserving seats for women, youth, and persons with disabilities.',
    ],
    budgetItems: [
      { category: 'Activities', item: 'Mediation & conflict-sensitivity workshops', qty: 3, justification: 'Training local peace committee members' },
      { category: 'Activities', item: 'Inter-community dialogue town halls', qty: 4, justification: 'Inclusive quarterly dialogue forums' },
      { category: 'Activities', item: 'Local radio peace messaging & jingles', qty: 1, justification: 'Community-wide non-violence outreach' },
      { category: 'Activities', item: 'Early warning reporting airtime/notebooks', qty: 30, justification: 'Low-cost field monitoring by volunteers' },
    ],
  },
  {
    key: 'women_gbv',
    pattern: /\b(women|girl|gender|gbv|sexual|survivor|maternal|dignity|vsla|empowerment|gesi|widow|female)\b/i,
    label: 'Gender Equity & Women’s Resilience',
    problemAngles: [
      'Unequal access to assets, safe spaces, and decision-making continues to constrain women’s and girls’ economic independence and safety.',
      'Under-resourced survivor referral pathways and social stigma prevent vulnerable women and adolescent girls from seeking timely support.',
      'Household and care burdens, coupled with limited financial literacy, lock many women-headed households into fragile seasonal income.',
    ],
    objectives: [
      'Expand safe, confidential awareness and referral pathways supporting women and girls at risk.',
      'Strengthen women-led savings, business management, and peer-mentorship networks.',
      'Engage men, boys, and community gatekeepers as active allies for positive gender norms.',
    ],
    activities: [
      'Community gender-norms dialogues engaging women, men, traditional, and religious leaders',
      'Formation and coaching of Village Savings and Loan Associations (VSLAs) and enterprise circles',
      'Mapping and sharing confidential referral directories (health, psychosocial, legal aid)',
      'Leadership and safe-reporting orientation for local women mentors and focal persons',
    ],
    outcomes: [
      'Measurable gains in household savings, business confidence, and autonomous decision-making.',
      'Faster, survivor-centred referrals anchored by trained community focal points.',
      'Increased visibility of women’s voices in community governance spaces.',
    ],
    indicators: [
      '# of women actively participating in VSLA/enterprise groups with monthly savings logs',
      '% of trained community allies demonstrating positive shifts in gender-equity attitudes (pre/post)',
      '# of updated referral guides distributed safely to frontline community points',
    ],
    risks: [
      'Backlash against women’s economic or leadership gains — mitigate by involving male household/community leaders early through respectful dialogue.',
      'Breach of survivor confidentiality — mitigate via strict informed-consent protocols and locked, anonymized records.',
    ],
    budgetItems: [
      { category: 'Activities', item: 'VSLA starter kits, cash boxes & passbooks', qty: 10, justification: 'Supporting women-led savings groups' },
      { category: 'Activities', item: 'Gender-norms & allyship community sessions', qty: 4, justification: 'Engaging men, women & local leaders' },
      { category: 'Safeguarding', item: 'Referral pathway printing & dignity packs', qty: 1, justification: 'Safe, survivor-centred support resources' },
      { category: 'Activities', item: 'Enterprise & financial literacy clinics', qty: 2, justification: 'Hands-on bookkeeping & market skills' },
    ],
  },
  {
    key: 'youth_skills',
    pattern: /\b(youth|skills|vocational|digital|employ|startup|entrepreneur|bootcamp|civic|job|coding|artisan|out.?of.?school|teen)\b/i,
    label: 'Youth Skills, Livelihoods & Civic Action',
    problemAngles: [
      'High youth underemployment leaves energetic young people disconnected from decent income pathways and positive civic roles.',
      'Training programmes too often focus on theory alone, lacking hands-on mentorship, starter inputs, and realistic local market links.',
      'Young Nigerians bring strong creativity and digital curiosity, yet face steep barriers accessing practical coaching and starter capital.',
    ],
    objectives: [
      'Deliver hands-on, market-relevant vocational, digital, or civic skills tailored to local demand.',
      'Pair participants with experienced mentors, internship placements, or peer accountability hubs.',
      'Strengthen youth readiness for formal employment, micro-enterprise launch, or local advocacy.',
    ],
    activities: [
      'Rapid local market scan and transparent, inclusive youth cohort selection',
      'Intensive practical bootcamps combining technical modules with workplace ethics and financial literacy',
      'Structured mentorship pairings, mock interviews, and demo/showcase days with local employers',
      'Starter toolkit distribution or mini-action project micro-grants with 60–90 day follow-up checks',
    ],
    outcomes: [
      'Participants transition into income-generating work, internships, or youth-led enterprises.',
      'Stronger employability confidence, digital fluency, and peer support networks.',
      'Local employers and civic offices actively engage trained youth talent.',
    ],
    indicators: [
      '# and % of enrolled youth completing ≥80% of practical training sessions',
      '% of graduates employed, interning, or earning enterprise income 90 days post-training',
      '# of mentorship check-ins or civic action outputs documented',
    ],
    risks: [
      'Participant dropout due to transport/data costs — mitigate with modest attendance-linked commuter stipends and offline-friendly guides.',
      'Skill mismatch with local buyers — mitigate by consulting local artisans, SMEs, and market associations before finalizing curriculum.',
    ],
    budgetItems: [
      { category: 'Activities', item: 'Practical facilitator & trainer fees', qty: 2, justification: 'Technical & soft-skills bootcamp delivery' },
      { category: 'Equipment', item: 'Participant starter toolkits / learning kits', qty: 40, justification: 'Verify 3 vendor quotes locally' },
      { category: 'Activities', item: 'Mentorship & local employer showcase day', qty: 1, justification: 'Linking youth directly to opportunities' },
      { category: 'Activities', item: 'Training venue, power backup & refreshments', qty: 10, justification: 'Hands-on workshop days' },
    ],
  },
  {
    key: 'education_wash',
    pattern: /\b(school|education|literacy|student|teacher|wash|water|sanitation|hygiene|borehole|toilet|menstrual|learning)\b/i,
    label: 'Education Quality & School WASH',
    problemAngles: [
      'Overcrowded classrooms, inadequate water and sanitation facilities, and limited teaching aids disproportionately erode attendance—especially for adolescent girls.',
      'Without reliable handwashing stations and safe private toilets, preventable illness and missed school days undermine community learning outcomes.',
      'Teachers and School-Based Management Committees (SBMCs) need practical, low-cost tools to maintain safe, inclusive learning spaces.',
    ],
    objectives: [
      'Improve safe, accessible WASH infrastructure and hygiene routines in participating schools.',
      'Equip educators and SBMCs with practical safeguarding, inclusive teaching, and maintenance plans.',
      'Increase regular school attendance and learner confidence through supportive community engagement.',
    ],
    activities: [
      'Joint school facility audit with headteachers, PTAs/SBMCs, and local education officers',
      'Targeted rehabilitation of handwashing stations, boreholes, or gender-segregated sanitation blocks',
      'Teacher orientation on inclusive pedagogy, child safeguarding, and hygiene club leadership',
      'Distribution of student learning packs, hygiene/dignity kits, and ongoing maintenance schedules',
    ],
    outcomes: [
      'Safer, cleaner, more welcoming school environments supporting daily attendance.',
      'Active student hygiene clubs and SBMC maintenance funds sustaining repairs.',
      'Improved teacher confidence handling safeguarding and inclusive classroom needs.',
    ],
    indicators: [
      '# of school WASH/water points restored and functional 6 months post-handover',
      '% change in termly attendance among enrolled boys and girls (compared to baseline)',
      '# of teachers and SBMC members completing safeguarding & maintenance orientation',
    ],
    risks: [
      'Facility breakdown after handover — mitigate by training local caretakers and establishing a small SBMC maintenance reserve.',
      'Disruptions during school exam/holiday calendars — mitigate by aligning civil works and clubs tightly with the state academic term.',
    ],
    budgetItems: [
      { category: 'Equipment', item: 'WASH / borehole rehabilitation materials', qty: 1, justification: 'Technical bill of quantities required' },
      { category: 'Activities', item: 'Student hygiene / dignity & learning kits', qty: 200, justification: 'Locally sourced school supplies' },
      { category: 'Activities', item: 'Teacher & SBMC safeguarding workshop', qty: 2, justification: 'Child safety & facility maintenance' },
      { category: 'M&E', item: 'Termly school attendance & functionality audit', qty: 3, justification: 'Verification of sustained impact' },
    ],
  },
  {
    key: 'climate_agri',
    pattern: /\b(climate|agri|farm|flood|tree|solar|energy|environment|food|crop|soil|drought|waste|recycl|green)\b/i,
    label: 'Climate Resilience & Sustainable Agriculture',
    problemAngles: [
      'Erratic rainfall, flooding, and soil degradation are shrinking harvests and forcing smallholder families into increasingly risky coping strategies.',
      'High fuel costs and limited access to climate-smart inputs make it difficult for rural farmers to adapt without practical demonstration plots.',
      'Community-led conservation and renewable-energy solutions remain underfunded despite delivering immediate livelihood and resilience benefits.',
    ],
    objectives: [
      'Demonstrate practical, low-cost climate-smart farming or clean-energy techniques adapted to local conditions.',
      'Strengthen cooperative input access, post-harvest handling, and local market linkages.',
      'Advance community-led environmental restoration and disaster-preparedness planning.',
    ],
    activities: [
      'Farmer-field-school demonstration plots testing drought-tolerant or dry-season crops',
      'Distribution of improved seeds, organic soil inputs, or community tree seedlings',
      'Hands-on workshops on flood preparedness, post-harvest storage, and cooperative marketing',
      'Local radio weather/advisory broadcasts and establishment of community green stewardship groups',
    ],
    outcomes: [
      'Higher adoption of resilient soil, water, and post-harvest practices by trained households.',
      'Reduced seasonal crop loss and stronger cooperative bargaining power.',
      'Expanded local vegetation cover and clearer community flood-response habits.',
    ],
    indicators: [
      '# of farmers adopting ≥2 climate-smart practices verified on field spot-checks',
      '# of tree seedlings planted and surviving after 6 months',
      '% change in reported post-harvest loss or dry-season household yield',
    ],
    risks: [
      'Extreme weather damaging pilot plots — mitigate by diversifying planting windows and selecting locally validated hardy varieties.',
      'Low seedling survival — mitigate by pairing every planting site with a named youth/women caretaker group.',
    ],
    budgetItems: [
      { category: 'Equipment', item: 'Improved seeds / seedlings & starter farm inputs', qty: 100, justification: 'Verified with local agro-dealers' },
      { category: 'Activities', item: 'Farmer field school & demonstration plots', qty: 4, justification: 'Hands-on seasonal adaptation training' },
      { category: 'Activities', item: 'Post-harvest storage & cooperative clinic', qty: 2, justification: 'Reducing spoilage & boosting income' },
      { category: 'M&E', item: 'Survival / yield verification field visits', qty: 3, justification: 'Tracking real seasonal outcomes' },
    ],
  },
  {
    key: 'health_nutrition',
    pattern: /\b(health|nutrition|malaria|hiv|mental|immuniz|clinic|primary care|maternal|psychosocial|sanitation|disease)\b/i,
    label: 'Community Health & Nutrition',
    problemAngles: [
      'Preventable health and nutrition challenges persist where distance, out-of-pocket costs, and limited accurate health information delay early care.',
      'Frontline community health workers need refreshed practical tools and trusted referral links to primary healthcare facilities.',
      'Misinformation and stigma reduce uptake of essential preventive services, particularly among adolescents, mothers, and rural households.',
    ],
    objectives: [
      'Increase accurate, culturally respectful community knowledge on preventive health and nutrition.',
      'Strengthen practical coordination between volunteer health mobilisers and local primary healthcare centres.',
      'Improve early screening, referral completion, and household follow-up for priority vulnerable groups.',
    ],
    activities: [
      'House-to-house outreach and trusted community health talks in local languages',
      'Refresher orientation and job aids for community health volunteers and traditional birth/care allies',
      'Joint referral-tracking check-ins with primary healthcare facility officers',
      'Interactive radio call-in shows dispelling common health myths safely',
    ],
    outcomes: [
      'Higher timely uptake of preventive care and facility referrals in target wards.',
      'Reduced misinformation and stigma around priority health topics.',
      'Stronger trust and coordination linking residents with local clinics.',
    ],
    indicators: [
      '# of community members reached with verified health outreach messages',
      '# and % of referred clients completing follow-up at partner primary healthcare centres',
      '% increase in accurate prevention knowledge measured via quick pre/post polls',
    ],
    risks: [
      'Clinical stock-outs at partner facilities — mitigate by coordinating schedules ahead with LGA health teams.',
      'Privacy concerns in sensitive health outreach — mitigate by strictly prohibiting identifiable records during group talks.',
    ],
    budgetItems: [
      { category: 'Activities', item: 'Local-language IEC materials & job aids', qty: 1, justification: 'Culturally appropriate outreach printouts' },
      { category: 'Activities', item: 'Health volunteer refresher & stipends', qty: 20, justification: 'Supporting community mobilisers' },
      { category: 'Activities', item: 'Community sensitisation & radio call-ins', qty: 4, justification: 'Addressing myths & guiding referrals' },
      { category: 'M&E', item: 'PHC referral tracking & review meetings', qty: 4, justification: 'Quarterly coordination with clinics' },
    ],
  },
  {
    key: 'governance',
    pattern: /\b(governance|accountab|budget|transparen|civic|advocacy|policy|election|corruption|human rights|justice|paralegal|tax|foi)\b/i,
    label: 'Accountable Governance & Civic Engagement',
    problemAngles: [
      'Citizens—especially women, youth, and persons with disabilities—often lack accessible budget information and structured channels to engage local decision-makers.',
      'Weak feedback loops between communities and local authorities contribute to stalled public projects and declining civic trust.',
      'Practical, evidence-based citizen advocacy achieves far stronger results when paired with constructive, non-partisan dialogue forums.',
    ],
    objectives: [
      'Build citizen and CSO capacity to track public budgets, service delivery, and local commitments responsibly.',
      'Create constructive, evidence-backed dialogue forums connecting residents with local government officials.',
      'Translate community findings into concise, actionable policy briefs and public trackers.',
    ],
    activities: [
      'Practical training for civic monitors on budget tracking, ethics, and fact-checking',
      'Participatory public-service scorecards covering priority clinics, schools, or roads',
      'Quarterly town halls presenting verified findings constructively to local officials',
      'Publication of plain-language citizen briefs in English and local languages',
    ],
    outcomes: [
      'Greater public awareness of local entitlements, budgets, and service commitments.',
      'Constructive official responses or corrective actions documented on priority community gaps.',
      'Stronger coalition voice for local civic groups and marginalised residents.',
    ],
    indicators: [
      '# of verified community service scorecards or policy briefs published',
      '# of town hall commitments publicly tracked to follow-up review',
      '# of trained citizen monitors submitting accurate quarterly reports',
    ],
    risks: [
      'Perceived political bias — mitigate through strictly non-partisan evidence rules, transparent methodology, and open invitations to stakeholders.',
      'Volunteer fatigue or safety — mitigate with team-based field visits, clear ethics protocols, and periodic recognition.',
    ],
    budgetItems: [
      { category: 'Activities', item: 'Civic monitoring & fact-checking workshop', qty: 2, justification: 'Training local accountability champions' },
      { category: 'Activities', item: 'Plain-language policy brief printing & design', qty: 3, justification: 'Accessible citizen-facing reports' },
      { category: 'Activities', item: 'Quarterly LGA accountability town halls', qty: 4, justification: 'Constructive resident-official dialogues' },
      { category: 'M&E', item: 'Scorecard data verification & synthesis', qty: 1, justification: 'Quality-checked evidence tracking' },
    ],
  },
];

const DEFAULT_SECTOR: SectorPack = {
  key: 'community',
  pattern: /.*/,
  label: 'Community Development',
  problemAngles: [
    'Persistent service gaps and uneven access to practical resources hold back households and community groups from reaching their full potential.',
    'Well-intentioned local efforts often struggle to sustain impact without structured coordination, community ownership, and simple monitoring tools.',
    'Historically underserved residents—including women, youth, and persons with disabilities—require tailored entry points to participate meaningfully.',
  ],
  objectives: [
    'Deliver practical, community-validated activities addressing immediate local priorities.',
    'Build the technical and organisational readiness of local champions to sustain results.',
    'Embed transparent feedback, safeguarding, and inclusive learning throughout implementation.',
  ],
  activities: [
    'Participatory community entry, stakeholder mapping, and baseline assessment',
    'Hands-on capacity-building workshops, mentoring, and peer-exchange clinics',
    'Targeted outreach and distribution of practical toolkits or local-language guides',
    'Routine monitoring visits, adaptive reflection reviews, and final handover forum',
  ],
  outcomes: [
    'Demonstrated gains in participant skills, confidence, or service access.',
    'Local committees equipped to carry forward practical action plans.',
    'Stronger trust and accountability connecting partners and residents.',
  ],
  indicators: [
    '# of unique direct beneficiaries reached (disaggregated by sex, age & disability)',
    '% of participants reporting measurable skill or access improvement at endline',
    '# of community action plans actively implemented post-training',
  ],
  risks: [
    'Access or scheduling disruptions — mitigate through early local consultation and flexible delivery windows.',
    'Limited post-project continuity — mitigate by training local volunteers and documenting plain-language tools from Month 1.',
  ],
  budgetItems: [
    { category: 'Activities', item: 'Stakeholder consultation & launch forum', qty: 1, justification: 'Community entry & alignment' },
    { category: 'Activities', item: 'Core capacity-building workshops', qty: 3, justification: 'Hands-on training & materials' },
    { category: 'Activities', item: 'Participant transport stipends', qty: 60, justification: 'Accessible local attendance' },
    { category: 'Activities', item: 'Community outreach & printed guides', qty: 1, justification: 'Plain-language local tools' },
  ],
};

function stableHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function pick<T>(arr: T[], seed: number, offset = 0): T {
  return arr[(seed + offset) % arr.length];
}

function detectSector(text: string): SectorPack {
  for (const pack of SECTOR_PACKS) {
    if (pack.pattern.test(text)) return pack;
  }
  return DEFAULT_SECTOR;
}

function extractHighlightsFromDetails(details: string): {
  quantities: string[];
  summarySentence: string;
} {
  const quantities = Array.from(
    new Set(
      (details.match(/\b\d{1,4}\s+(?:youth|women|girls|men|boys|farmers|households|students|pupils|teachers|volunteers|staff|leaders|lgas?|communities|schools?|wards?|states?|months?|days?|weeks?|workshops?|mediators|participants|beneficiaries|smes?|businesses|clinics?|cbo(?:s)?|ngos?)\b/gi) || [])
        .map((s) => s.trim())
    )
  ).slice(0, 6);

  const clean = details.replace(/\s+/g, ' ').trim();
  const sentences = clean.split(/(?<=[.!?])\s+/).filter((s) => s.length >= 18);
  const summarySentence = (sentences[0] || clean).slice(0, 260);
  return { quantities, summarySentence };
}

export const CREATIVE_ANGLES = [
  {
    id: 'community_led',
    label: 'Community-Led & Participatory',
    aiDirective: 'Frame around grassroots local ownership, lived community wisdom, participatory design, and co-created solutions.',
  },
  {
    id: 'systems_evidence',
    label: 'Evidence & Systems-Strengthening',
    aiDirective: 'Frame around measurable systems change, institutional sustainability, rigorous MEL evidence, and policy/stakeholder alignment.',
  },
  {
    id: 'innovation_adaptive',
    label: 'Innovation & Adaptive Learning',
    aiDirective: 'Frame around agile pilots, practical innovation, peer-learning loops, and scalable low-cost local models.',
  },
  {
    id: 'inclusion_resilience',
    label: 'Equity, Inclusion & Resilience',
    aiDirective: 'Frame around protecting the most marginalized (women, youth, persons with disabilities, displaced families), Do No Harm, and long-term resilience.',
  },
  {
    id: 'partnership_leverage',
    label: 'Coalition & Partnership-Driven',
    aiDirective: 'Frame around cross-sector collaboration, local government linkages, shared value, and leveraging existing community networks.',
  },
];

// Domain-specific Policy Drafter clauses so each of the 35+ & custom policies reads distinctly
function getPolicyDomainSpec(policyTitle: string): {
  definitions: string[];
  standards: string[];
  legalNote: string;
  escalation: string;
} {
  const lower = policyTitle.toLowerCase();
  if (/child|psea|safeguard|vulnerable|harassment|bullying/.test(lower)) {
    return {
      definitions: [
        '**Child:** Any person under the age of 18 years.',
        '**Safeguarding Harm / Abuse:** Any physical, emotional, sexual, or negligent harm, exploitation, or abuse perpetrated against a beneficiary or colleague.',
        '**Informed Consent:** Freely given, documented permission obtained after explaining purpose, risks, and withdrawal rights in plain language.',
      ],
      standards: [
        'Never engage in sexual relationships with beneficiaries, children, or exchange aid/services for favours.',
        'Apply safe recruitment checks (reference verification, ID checks, and self-declaration) before onboarding staff or volunteers.',
        'Maintain the "two-adult rule" where feasible during field activities involving minors or isolated settings.',
        'Obtain explicit written guardian consent prior to photographing or profiling children, never disclosing home locations or school names alongside identifying stories.',
      ],
      legalNote: 'Child Rights Act / state equivalents, Violence Against Persons (Prohibition) Act considerations where applicable, and donor PSEA expectations.',
      escalation: 'Mandatory immediate reporting within **24 hours** to the Safeguarding Focal Person and Executive Director (bypassing any implicated individual).',
    };
  }
  if (/financ|procure|asset|inventory|sub.?grant|aml|money|travel|per diem|cost|fraud|briber|whistle/.test(lower)) {
    return {
      definitions: [
        '**Segregation of Duties:** Splitting initiation, approval, disbursement, and reconciliation across at least two authorised individuals.',
        '**Conflict of Interest:** Any personal, family, or business tie that could impair objective stewardship of organisational funds.',
        '**Supporting Documentation:** Original vendor invoices, signed quotes, payment vouchers, receipts, and bank statements.',
      ],
      standards: [
        'Require dual signatories on all institutional bank accounts and electronic transfers above [Insert Threshold, e.g. ₦100,000].',
        'Collect at least **three independent written quotations** for purchases exceeding [Insert Procurement Threshold].',
        'Prohibit unreceipted cash advances, facilitation payments, kickbacks, or personal borrowing of organisational funds.',
        'Maintain an up-to-date fixed asset register recording serial numbers, tag IDs, custodians, and annual physical verification dates.',
        'Reconcile bank statements monthly and conduct independent annual audits presented to the Board of Trustees.',
      ],
      legalNote: 'SCUML / AML-CFT obligations for Nigerian NGOs, CAC financial filing duties, FIRS/NRS tax compliance, and donor grant-agreement cost rules.',
      escalation: 'Suspected fraud, diversion, or bribery must be reported confidentially within **24–48 hours** to the Board Chair or Audit Committee.',
    };
  }
  if (/data|privacy|ndpa|cyber|it|knowledge|open data/.test(lower)) {
    return {
      definitions: [
        '**Personal Data:** Any information relating to an identified or identifiable individual (names, phone numbers, photos, NIN, health/case notes).',
        '**Data Minimisation:** Collecting only the specific fields genuinely required for the stated programme purpose.',
        '**Data Breach:** Any accidental or unlawful loss, alteration, leak, or unauthorised access to personal records.',
      ],
      standards: [
        'Record a clear lawful basis and plain-language informed consent before collecting beneficiary or volunteer personal data.',
        'Protect digital devices with strong passwords, multi-factor authentication (MFA), automatic screen locks, and regular encrypted backups.',
        'Restrict sensitive survivor, HR, or financial folders strictly on a need-to-know basis — never circulate unencrypted spreadsheets on public messaging groups.',
        'Dispose of outdated paper registers securely via shredding once donor retention periods expire.',
      ],
      legalNote: 'Nigeria Data Protection Act (NDPA 2023) principles and Nigeria Data Protection Commission (NDPC) guidance.',
      escalation: 'Suspected data breaches must be reported immediately (and no later than **24 hours**) to the designated Data Protection Officer / focal lead to assess statutory notification duties.',
    };
  }
  if (/hr|employee|volunteer|intern|recruit|equal|gesi|gender|disability|leave|remote|performance/.test(lower)) {
    return {
      definitions: [
        '**Equal Opportunity:** Fair, merit-based access to roles, stipends, training, and advancement free from unlawful discrimination.',
        '**Reasonable Accommodation:** Practical workplace or schedule adjustments enabling persons with disabilities to participate fully.',
        '**Probation / Induction:** Initial onboarding period covering policy briefing, role clarity, and performance expectations.',
      ],
      standards: [
        'Advertise paid roles transparently with written job descriptions, objective scoring rubrics, and conflict-free interview panels.',
        'Issue signed letters of engagement/volunteer agreements stating duties, hours, stipends/salary, leave entitlements, and notice periods.',
        'Conduct fair, documented performance check-ins emphasizing coaching, capacity development, and measurable goals.',
        'Ensure zero tolerance for workplace bullying, discrimination, or harassment with accessible grievance resolution.',
      ],
      legalNote: 'Applicable Nigerian labour/workplace standards, tax/pension remittances where statutory thresholds apply, and donor inclusion commitments.',
      escalation: 'Workplace grievances are lodged in writing with HR/Executive Lead within **5 working days** of an unresolved concern, with appeal to the Board.',
    };
  }
  if (/security|safety|hse|vehicle|fleet|logistics|environment|climate/.test(lower)) {
    return {
      definitions: [
        '**Duty of Care:** Reasonable, proactive steps taken to safeguard the physical and mental well-being of team members and volunteers.',
        '**Risk Assessment:** Structured pre-travel or pre-event review identifying hazards, likelihood, and practical mitigations.',
        '**Incident Log:** Written record capturing date, location, action taken, and follow-up lessons.',
      ],
      standards: [
        'Complete a brief pre-trip safety check before field missions to unfamiliar, remote, or elevated-risk LGAs.',
        'Maintain roadworthy vehicles, valid driver licences, seat-belt compliance, and strict zero tolerance for driving under the influence.',
        'Reduce single-use plastics, power waste, and unnecessary print runs during workshops; source locally where practical.',
        'Carry basic first-aid supplies and emergency contact cards on all field visits.',
      ],
      legalNote: 'Applicable Nigerian workplace safety, traffic, and environmental guidelines alongside donor Duty of Care standards.',
      escalation: 'Medical, security, or road incidents must be communicated immediately to the Team Lead via phone/check-in protocol, followed by a written report within **24 hours**.',
    };
  }
  if (/meal|monitoring|evaluation|communication|media|social media|brand|consent/.test(lower)) {
    return {
      definitions: [
        '**Informed Consent for Media:** Written or recorded permission detailing where photos, quotes, or videos may be published.',
        '**Disaggregated Data:** Evidence broken down by sex, age group, location, and disability status where ethically appropriate.',
        '**Attribution & Accuracy:** Representing programme results honestly without exaggerating reach or omitting limitations.',
      ],
      standards: [
        'Verify attendance registers, pre/post tools, and beneficiary totals against source records before publishing external claims.',
        'Do not alter quotes, crop out context misleadingly, or publish unverified donor/partner endorsements.',
        'Pause and verify ownership/licensing before reusing third-party graphics, images, or research statistics.',
        'Maintain a clear brand voice that highlights community agency and dignity rather than depicting people solely as passive recipients.',
      ],
      legalNote: 'NDPA 2023 media-consent standards, copyright respect, and donor visibility/branding obligations.',
      escalation: 'Inaccurate public posts, consent withdrawals, or takedown requests must be acted upon promptly (within **24–48 hours**) by the Communications Lead.',
    };
  }
  return {
    definitions: [
      `**Scope of ${policyTitle}:** All operational, governance, and ethical commitments governed by this document.`,
      '**Policy Custodian:** Designated manager or focal officer responsible for guidance, tracking, and annual updates.',
      '**Deviation / Exception:** Any justified temporary departure requiring prior written Executive Director or Board approval.',
    ],
    standards: [
      `Establish clear, practical day-to-day procedures implementing **${policyTitle}** across offices, field sites, and partner engagements.`,
      'Document approvals, exceptions, assessments, and monitoring checks accurately in a secure shared folder.',
      'Brief every new staff member, volunteer, and vendor/partner relevant to this policy during onboarding.',
      'Measure effectiveness annually using at least 2–3 concrete internal compliance indicators reviewed by leadership.',
    ],
    legalNote: 'Corporate Affairs Commission (CAC) Incorporated Trustees governance duties, NDPA 2023 data safeguards where personal data is touched, and active donor requirements.',
    escalation: 'Concerns or suspected violations must be raised promptly within **24–48 hours** through the confidential reporting channel without fear of retaliation.',
  };
}

export function buildCreativeLocalDocument(input: LocalNgoInput, variation = 0): {
  content: string;
  angleLabel: string;
} {
  const org = input.organisationName || '[Organisation Name]';
  const loc = input.location || 'Nigeria';
  const focus = input.focusArea || 'Community Development';
  const dur = input.duration || '12 months';
  const donor = input.donorName?.trim() || '[Target Donor / Funder]';
  const beneficiaries =
    input.targetBeneficiaries?.trim() ||
    '[Target Beneficiaries — disaggregated by sex, age, and disability]';
  const sym =
    input.currency === 'USD'
      ? '$'
      : input.currency === 'GBP'
        ? '£'
        : input.currency === 'EUR'
          ? '€'
          : '₦';
  const policyTitle = input.policyType?.trim() || 'Organisational Governance & Safeguarding Policy';
  const contextText = input.details.trim();
  const today = new Date().toISOString().slice(0, 10);

  // Deterministic-per-request-yet-distinct seed combining user identity + project + explicit variation
  const seed = stableHash(`${org}|${loc}|${focus}|${policyTitle}|${contextText.slice(0, 80)}`) + variation * 7;
  const angle = CREATIVE_ANGLES[seed % CREATIVE_ANGLES.length];
  const sector = detectSector(`${focus} ${contextText} ${policyTitle}`);
  const { quantities, summarySentence } = extractHighlightsFromDetails(contextText);
  const qtyLine =
    quantities.length > 0 ? quantities.join(', ') : `target participants across ${loc}`;

  const titlePatterns = [
    `${focus}: A ${dur} ${angle.label} Programme in ${loc}`,
    `Advancing ${sector.label} Through ${org} (${loc}, ${dur})`,
    `Strengthening Local Impact in ${loc} — ${focus}`,
    `Building Lasting ${sector.label} Outcomes in ${loc}`,
    `${org} ${focus} Action Plan for ${loc} (${dur})`,
  ];
  const pickedTitle = pick(titlePatterns, seed, 1);

  const openingHooks = [
    `Grounded in direct engagement across ${loc}, **${org}** presents this ${dur} initiative to address an urgent local priority: ${summarySentence}`,
    `Real change in ${loc} works best when communities lead from day one. Over ${dur}, **${org}** proposes a practical, ${angle.label.toLowerCase()} response centred on ${focus.toLowerCase()}.`,
    `Designed specifically for **${donor}**, this ${dur} proposal pairs **${org}**’s on-the-ground presence in ${loc} with disciplined delivery, safeguarding, and measurable learning.`,
    `Drawing on the priorities shared by local stakeholders—including ${qtyLine}—**${org}** outlines an actionable, value-for-money ${focus.toLowerCase()} programme in ${loc}.`,
  ];

  const isConcise = input.tone === 'concise';
  const isPlain = input.tone === 'plain_english';

  switch (input.toolType) {
    case 'proposal': {
      const problemLead = pick(sector.problemAngles, seed, 2);
      const actRotated = sector.activities.map((_, i) => pick(sector.activities, seed, i));
      const objRotated = sector.objectives.map((_, i) => pick(sector.objectives, seed, i));
      const indRotated = sector.indicators.map((_, i) => pick(sector.indicators, seed, i));

      return {
        angleLabel: angle.label,
        content: `## Project Title
${pickedTitle}

## Executive Summary
${pick(openingHooks, seed, 0)} Working directly with ${beneficiaries}, the intervention focuses on **${sector.label}**—combining ${isPlain ? 'simple, hands-on activities' : 'structured, evidence-informed strategies'} with strong community accountability.

## Background and Context
${contextText}

${isConcise ? '' : `Operating in **${loc}**, ${org} builds on trusted relationships with local leaders, community committees, and civil society peers so activities remain relevant, culturally respectful, and responsive to realities on the ground.`}

## Problem Statement
${problemLead}

[Add 1–2 verified local data points or recent community consultation quotes from ${loc} to strengthen urgency.]

## Justification
${
  angle.id === 'community_led'
    ? `Rather than importing top-down blueprints, this project invests directly in local facilitators, peer groups, and existing community structures in ${loc}—dramatically improving trust and post-grant continuity.`
    : angle.id === 'systems_evidence'
      ? `Pairing field delivery with structured baseline/endline measurement ensures ${donor} can trace verifiable outcomes rather than activity counts alone, informing future policy and scale-up decisions.`
      : angle.id === 'innovation_adaptive'
        ? `Using rapid feedback cycles and low-cost, replicable tools lets the team test what works best in ${loc}, adapt early, and share practical blueprints other Nigerian CBOs can adopt.`
        : angle.id === 'inclusion_resilience'
          ? `Deliberately designing schedules, venues, and outreach for women, youth, and persons with disabilities ensures the most overlooked residents in ${loc} shape and benefit from every milestone.`
          : `Uniting community groups, local government desks, and peer organisations avoids duplication and multiplies each naira/dollar invested by ${donor}.`
}

## Overall Goal
Deliver measurable, sustainable progress in **${focus.toLowerCase()}** for ${beneficiaries} in **${loc}** within **${dur}**.

## Specific Objectives (SMART)
1. ${objRotated[0]} (${qtyLine}).
2. ${objRotated[1]}
3. ${objRotated[2]}

## Target Beneficiaries
- **Direct participants:** ${beneficiaries}
- **Key scope identified:** ${qtyLine}
- **Inclusion target:** Intentional representation of women, youth, and persons with disabilities; safe feedback access for all participants.

## Implementation Strategy
- **Phase 1 — Listen & Map:** Rapid inception, baseline capture, safeguarding orientation, and alignment with local leaders.
- **Phase 2 — Deliver & Coach:** Sequenced practical sessions shaped by **${angle.label}** principles.
- **Phase 3 — Verify & Sustain:** Spot-checks, participatory reflection, handover plans, and final donor learning report.

## Key Project Activities
${actRotated.map((a, i) => `${i + 1}. ${a}.`).join('\n')}

## Risk & Safeguarding Mitigation
${sector.risks.map((r) => `- ${r}`).join('\n')}
- **Safeguarding & PSEA:** Signed Code of Conduct, confidential focal person ([Insert Email/Hotline]), and zero tolerance for abuse or retaliation.
- **Data Protection (NDPA 2023):** Informed consent and secure storage of attendance lists and survey records.

## Expected Results
${sector.outcomes.map((o) => `- ${o}`).join('\n')}

## Sustainability Plan
Community ownership is woven in from month one through trained local focal points, plain-language toolkits, formal handover meetings with local stakeholders, and a realistic follow-on funding roadmap before closeout.

## Monitoring and Evaluation Approach
Progress will be tracked continuously using:
${indRotated.map((ind) => `- ${ind}`).join('\n')}
Data sources include signed attendance registers, quick pre/post polls, field spot-check logs, quarterly review notes, and an endline comparison against baseline findings.

*Creative Angle: ${angle.label} · Replace all [bracketed placeholders] with verified figures before submitting to ${donor}.*`,
      };
    }

    case 'concept_note': {
      const hook = pick(openingHooks, seed, 2);
      const conceptFormats = [
        `## Concept Title\n${pickedTitle}\n\n## Applicant Summary\n- **Lead Organisation:** ${org} (${loc})\n- **Sector Focus:** ${sector.label}\n- **Target Funder:** ${donor}\n- **Duration:** ${dur}\n- **Indicative Request:** ${sym}[Insert Total Estimate]\n\n## Why This Matters Now\n${pick(sector.problemAngles, seed, 1)}\n\n## What Makes Our Approach Different\n${hook}\n\n> **Core Design Brief:** ${contextText}\n\n## Priority Activities & Expected Change\n${sector.activities.slice(0, 3).map((a, i) => `${i + 1}. **${a}** → ${pick(sector.outcomes, seed, i)}`).join('\n')}\n\n## Target Reach\n- ${beneficiaries}\n- Scope cues: ${qtyLine}\n\n## Indicative Duration & Budget Note\nEstimated over **${dur}** in **${input.currency} (${sym})** — attach verified quotes once invited to full proposal.\n\n## Organisational Readiness\n${org} combines local presence in ${loc}, safeguarding accountability, and practical delivery experience. [Add 2 concise past-project proofs.]`,
        `## Concept Title\n${focus} — ${org} (${loc})\n\n## The Challenge in ${loc}\n${contextText}\n\n${pick(sector.problemAngles, seed, 0)}\n\n## Proposed Solution (${angle.label})\n${hook}\n\n## Three Core Pillars\n1. **Prepare & Align:** ${sector.activities[0]}.\n2. **Equip & Deliver:** ${sector.activities[1]}.\n3. **Embed & Scale:** ${sector.activities[2]}.\n\n## Who Benefits & Indicative Results\nServing **${beneficiaries}** (${qtyLine}) over **${dur}**, targeting:\n${sector.indicators.slice(0, 3).map((ind) => `- ${ind}`).join('\n')}\n\n## Applicant & Funding Snapshot\n- **Organisation:** ${org} | **CAC Status:** [Registered / Pending]\n- **Donor:** ${donor} | **Estimate:** ${sym}[Amount] (preliminary)`,
      ];
      return {
        angleLabel: angle.label,
        content: `${pick(conceptFormats, seed, 0)}\n\n*Creative Angle: ${angle.label} · Verify ${donor} page limits and replace [bracketed placeholders].*`,
      };
    }

    case 'budget': {
      const budgetRows = [
        { category: 'Personnel', item: 'Project Lead / Coordinator (LOE)', qty: 6, justification: 'Field leadership & donor reporting' },
        { category: 'Personnel', item: 'Finance & Compliance Officer (LOE)', qty: 6, justification: 'Vouchers, banking & audit readiness' },
        ...sector.budgetItems,
        { category: 'M&E', item: 'Baseline / Endline & Field Verification', qty: 1, justification: 'Evidence tracking & learning report' },
        { category: 'Safeguarding', item: 'Inclusion, Accessibility & Focal Support', qty: 1, justification: 'Safe reporting & disability access' },
        { category: 'Indirect', item: 'Shared office ops & bank charges ([XX%])', qty: 1, justification: `Confirm ${donor} overhead cap` },
      ];
      const table = budgetRows
        .map((r) => `| ${r.category} | ${r.item} | ${r.qty} | ${sym}0 | ${sym}0 | ${r.justification} |`)
        .join('\n');
      return {
        angleLabel: `${sector.label} Budget`,
        content: `## Preliminary Budget Framework — ${org}
**Sector:** ${sector.label} · **Location:** ${loc} · **Duration:** ${dur} · **Currency:** ${input.currency} (${sym})

*All figures start at ${sym}0 as **PRELIMINARY PLACEHOLDERS**. Load real current Nigerian vendor quotes using the Interactive Budget Calculator above and check ${donor} cost caps.*

| Category | Line Item | Qty | Unit Cost | Total | Justification |
| --- | --- | ---: | ---: | ---: | --- |
${table}
| **TOTAL** | **Preliminary Total Estimate** | — | — | **${sym}0** | **Update unit costs before submission** |

### Smart Budgeting Notes (${angle.label})
- **Context Reflected:** ${summarySentence}
- Reserve modest budget for accessibility (sign-language, ramps, transport stipends) so vulnerable participants can attend fully.
- Always gather **3 written vendor quotes** for equipment or venue line items above your procurement threshold.`,
      };
    }

    case 'logframe': {
      const ind = sector.indicators;
      return {
        angleLabel: `${angle.label} Logframe`,
        content: `## Logical Framework (Logframe) — ${pickedTitle}
**Organisation:** ${org} · **Sector:** ${sector.label} · **Duration:** ${dur} · **Donor:** ${donor}

| Hierarchy | Summary Narrative | Objectively Verifiable Indicators | Means of Verification | Assumptions & Risks |
| --- | --- | --- | --- | --- |
| **Goal** | Lasting progress in ${focus.toLowerCase()} for ${beneficiaries} in ${loc}. | ${ind[0]} | Endline evaluation; local stakeholder records. | Local context permits safe, consistent community participation. |
| **Outcome 1** | ${sector.outcomes[0]} | ${ind[1]} | Pre/post surveys; follow-up spot checks. | Participants remain reachable during ${dur}. |
| **Outcome 2** | ${sector.outcomes[1]} | ${ind[2]} | Action-plan logs; signed meeting minutes. | Community leaders support inclusive participation. |
| **Output 1** | ${sector.activities[0]} | [#] consultations completed with [XX%] women/youth representation. | Signed attendance registers; consultation notes. | Stakeholder calendars align smoothly. |
| **Output 2** | ${sector.activities[1]} | [#] core sessions delivered; [XX%] pass/completion rate. | Training reports; pre/post scorecards. | Venues, materials & facilitators remain available. |
| **Output 3** | ${sector.activities[2]} | [#] outreach items/toolkits distributed safely. | Distribution logs; photo consent archive. | Messages adapted cleanly to local languages. |
| **Activities** | Key milestones covering ${qtyLine} | Monthly workplan completion ≥85%; budget variance ±10%. | Monthly progress logs & financial vouchers. | Timely grant disbursement from ${donor}. |

*Angle: ${angle.label} · Confirm vertical logic and replace [bracketed targets] with baseline-informed numbers.*`,
      };
    }

    case 'report': {
      const reportHeadings =
        variation % 2 === 0
          ? ['## Executive Snapshot', '## What Happened This Period', '## Reach & Disaggregation', '## Challenges & Adaptive Decisions', '## Stories & Community Voice', '## Next Period Priorities']
          : ['## Period Highlights & Summary', '## Progress Against Workplan', '## Beneficiary Reach & Early Outcomes', '## Risks, Issues & Mitigations', '## Key Lessons Learned', '## Upcoming Milestones'];
      return {
        angleLabel: `${angle.label} Report`,
        content: `## ${sector.label} Progress Report — ${org}
**Location:** ${loc} · **Period:** [Insert Start – End Date] · **Donor:** ${donor} · **Date:** ${today}

${reportHeadings[0]}
${summarySentence} This period prioritised **${angle.label.toLowerCase()}** delivery targeting ${beneficiaries}.

${reportHeadings[1]}
${sector.activities.slice(0, 3).map((a, i) => `${i + 1}. **${a}:** [Insert completion date, venue/LGA, and verified turnout.]`).join('\n')}

| Activity | Planned | Actual | Variance Note |
| --- | ---: | ---: | --- |
| [Core Activity 1] | [Target] | [Actual] | [Brief reason for over/under reach] |
| [Core Activity 2] | [Target] | [Actual] | [Brief reason for over/under reach] |

${reportHeadings[2]}
- **Direct reach (${qtyLine}):** Women [X] · Men [X] · Youth [X] · Persons with Disabilities [X]
- **Spend to date:** ${sym}[Amount] ([XX%] burn rate against period plan)
- **Early evidence:** ${sector.outcomes[0]}

${reportHeadings[3]}
- ${sector.risks[0]}
- **Additional field note:** [Insert any logistics, weather, or pricing shift and how ${org} responded.]

${reportHeadings[4]}
> *[Optional anonymized quote from a participant — ONLY include after written informed consent, omitting identifying details of minors or survivors.]*

${reportHeadings[5]}
1. [Priority action — Owner — Target date]
2. [Follow-up verification / monitoring check]
3. [Upcoming donor deliverable]`,
      };
    }

    case 'policy': {
      const spec = getPolicyDomainSpec(policyTitle);
      const introStyles = [
        `This **${policyTitle}** sets clear, practical rules guiding how **${org}** operates across **${loc}**. Written for real-world team use, it balances high international donor expectations with everyday feasibility.`,
        `Adopted to protect people, reputation, and resources, this **${policyTitle}** establishes mandatory expectations for everyone representing **${org}** in **${loc}** and online.`,
        `**${org}** maintains this **${policyTitle}** as a living accountability framework—ensuring consistent decisions, fair treatment, and transparent stewardship across all ${sector.label.toLowerCase()} activities.`,
      ];
      return {
        angleLabel: `${angle.label} Policy`,
        content: `## ${policyTitle}
**Organisation:** ${org} · **Location:** ${loc} · **Framing:** ${angle.label} · **Draft Date:** ${today}
**Status:** Draft for Board Adoption & Legal Review

## 1. Purpose
${pick(introStyles, seed, 0)}

**Organisational Context Applied:** ${summarySentence}

## 2. Scope
Applies to all Board Trustees, Executive Leadership, staff, interns, volunteers, consultants, sub-grantees, and partner representatives carrying out activities on behalf of **${org}**—in offices, field locations across ${loc}, and digital channels.

## 3. Key Definitions
${spec.definitions.map((d) => `- ${d}`).join('\n')}

## 4. Policy Commitments & Operational Standards
${spec.standards.map((s, i) => `${i + 1}. ${s}`).join('\n')}
${spec.standards.length + 1}. **Context-Specific Rule:** [Add 1–2 tailored rules reflecting ${org}’s exact team size, donor terms, and field workflow.]

## 5. Roles & Responsibilities
- **Board of Trustees:** Formally adopts this policy, resolves escalated high-risk cases, and reviews annual compliance summaries.
- **Executive Director / Team Lead:** Allocates time and budget for orientation, spot-checks, and consistent enforcement.
- **Designated Custodian / Focal Person ([Insert Title & Email]):** Provides practical guidance, maintains records, and receives confidential reports.
- **All Team Members & Partners:** Complete induction, comply daily, and report suspected concerns promptly.

## 6. Reporting, Complaints & Whistleblowing Mechanism
- Confidential channels: **[Dedicated Email]**, **[Phone / WhatsApp Hotline]**, or sealed feedback box at **[Office Address]**.
- Anonymous good-faith reports are accepted and reviewed objectively.
- **Non-Retaliation:** Any retaliation against a person reporting in good faith is itself a serious breach.
- **Timeline:** ${spec.escalation}

## 7. Confidentiality & Data Handling
Records linked to this policy are stored securely under strict need-to-know access following **Nigeria Data Protection Act (NDPA 2023)** principles (data minimisation, lawful basis, secure storage, and informed consent before external sharing except where law or immediate safety requires disclosure).

## 8. Breach Consequences, Compliance & Review Cycle
- Verified breaches trigger proportionate action: coaching, formal warning, suspension, termination of contract/volunteering, partner exit, or lawful referral to Nigerian authorities.
- **Review Cycle:** Reviewed **annually** (next review: [Month/Year]) or immediately following a major incident or regulatory update.
- **Legal Reference Note:** Verify alignment with ${spec.legalNote}

### Board Adoption Record
- **Board Chair Name & Signature:** ________________________ · **Date:** ____________
- **Executive Director Name & Signature:** ________________________ · **Date:** ____________

*Notice: This starter framework is NOT legal advice. Obtain Board adoption and qualified Nigerian legal review before publishing as final policy.*`,
      };
    }

    case 'strategic_plan':
    default: {
      const horizons = [
        `## Vision\n[Insert a bold, memorable 1-sentence vision of the change **${org}** imagines for **${loc}**.]\n\n## Mission\nThrough a **${angle.label.toLowerCase()}** model, **${org}** empowers ${beneficiaries} in **${loc}** to achieve lasting gains in **${sector.label.toLowerCase()}**.`,
        `## Strategic Direction (${dur})\n**${org}** is entering its next chapter in **${loc}**—moving from isolated activities to deeper, more resilient **${sector.label.toLowerCase()}** impact.\n\n## Vision\n[One vivid sentence describing ${loc} when this mission succeeds.]\n\n## Mission\nWe partner with ${beneficiaries} using ${angle.label.toLowerCase()} strategies backed by accountability and practical evidence.`,
      ];
      return {
        angleLabel: angle.label,
        content: `${pick(horizons, seed, 0)}

## Core Values
- **Community Dignity & Ownership** — co-designing solutions with local residents.
- **Stewardship & Integrity** — transparent reporting and zero tolerance for fraud.
- **Inclusion & Safeguarding** — protecting women, youth, children, and persons with disabilities.
- **Honest Learning** — measuring what genuinely changes, not just what is easy to count.

## Situational Context & SWOT Summary
> **Starting Brief:** ${contextText}

| Strengths | Weaknesses | Opportunities | Threats |
| --- | --- | --- | --- |
| Local roots & trust in ${loc} | [e.g. Small core team / thin reserves] | Localisation & consortium grants | Inflation & funding cycles |
| Practical ${sector.label.toLowerCase()} insight | [Systems to build, e.g. MEL / IT] | Free NGO learning platforms | Security or climate shocks |

## Strategic Objectives
1. **Deepen Programme Impact:** ${sector.objectives[0]}
2. **Institutional Strength:** Formalise core policies, safeguarding, NDPA 2023 controls, and annual audits.
3. **Funding Resilience:** Diversify into [3–5] distinct grant, partnership, and flexible-support streams.
4. **Visible Influence:** Build constructive partnerships with local authorities, coalitions, and peer CBOs.

## Priority Initiatives & KPIs
| Pillar | Priority Initiative | Key Indicator (KPI) | Target |
| --- | --- | --- | --- |
| Impact | ${sector.activities[0]} | ${sector.indicators[0]} | [Year 1 / Year 3] |
| Systems | Annual policy & financial review | Core policies adopted & signed | 100% |
| Funding | Rolling concept-note pipeline | Active institutional donors | [Number] |

## Implementation Roadmap (${dur})
- **Phase 1 (Foundations):** Core governance policies, Board refresh, baseline mapping, and pilot refinement.
- **Phase 2 (Scale & Partnerships):** Multi-year grants, consortium bids, and stronger community visibility.
- **Phase 3 (Sustainability):** Mid-term review, alumni/community handover, and next-cycle strategy refresh.

*Creative Angle: ${angle.label} · Co-validate priorities and targets with Board, staff, and community representatives.*`,
      };
    }
  }
}
