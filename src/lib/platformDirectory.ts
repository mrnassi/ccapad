import type { PlatformItem } from '../types';

export type StarterPlatform = Omit<PlatformItem, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>;

export const STARTER_PLATFORMS: StarterPlatform[] = [
  // ---- Grant & Donor Portals ----
  {
    slug: 'fundsforngos',
    name: 'fundsforNGOs',
    url: 'https://www.fundsforngos.org/',
    category: 'Grant & Donor Portals',
    audience: 'NGOs, CBOs & social enterprises',
    cost: 'Freemium',
    nigeriaFocus: true,
    description:
      'One of the largest global directories of open grants, foundation calls, proposal writing tips, and donor profiles for civil society organisations.',
    tags: ['grants', 'donors', 'proposals', 'ngos'],
    featured: true,
    published: true,
  },
  {
    slug: 'globalgiving',
    name: 'GlobalGiving',
    url: 'https://www.globalgiving.org/',
    category: 'Grant & Donor Portals',
    audience: 'Registered grassroots nonprofits',
    cost: 'Free',
    nigeriaFocus: true,
    description:
      'Global crowdfunding and grantmaking network that helps vetted local nonprofits raise unrestricted funding, access corporate matching, and build fundraising capacity.',
    tags: ['crowdfunding', 'grassroots', 'grants', 'fundraising'],
    featured: true,
    published: true,
  },
  {
    slug: 'eu-funding-tenders',
    name: 'EU Funding & Tenders Portal',
    url: 'https://ec.europa.eu/info/funding-tenders/opportunities/portal/screen/home',
    category: 'Grant & Donor Portals',
    audience: 'NGOs, consortia & research institutions',
    cost: 'Official Portal',
    nigeriaFocus: false,
    description:
      'Official European Commission portal listing open calls for proposals, tenders, and development cooperation grants, including calls open to African partner organisations.',
    tags: ['eu', 'tenders', 'consortium', 'institutional'],
    featured: true,
    published: true,
  },
  {
    slug: 'terra-viva-grants',
    name: 'Terra Viva Grants Directory',
    url: 'https://www.terravivagrants.org/',
    category: 'Grant & Donor Portals',
    audience: 'Agriculture, climate & rural NGOs',
    cost: 'Free',
    nigeriaFocus: true,
    description:
      'Focused directory tracking grants for agriculture, energy, environment, and natural resources across developing countries, with dedicated Africa listings.',
    tags: ['climate', 'agriculture', 'environment', 'grants'],
    featured: false,
    published: true,
  },
  {
    slug: 'undp-nigeria',
    name: 'UNDP Nigeria',
    url: 'https://www.undp.org/nigeria',
    category: 'Grant & Donor Portals',
    audience: 'Nigerian CSOs, innovators & consultants',
    cost: 'Official Portal',
    nigeriaFocus: true,
    description:
      'United Nations Development Programme Nigeria hub featuring local procurement notices, small grant windows, innovation challenges, and development publications.',
    tags: ['un', 'nigeria', 'peacebuilding', 'governance'],
    featured: false,
    published: true,
  },

  // ---- Scholarships & Fellowships ----
  {
    slug: 'chevening-scholarships',
    name: 'Chevening Scholarships (UK)',
    url: 'https://www.chevening.org/',
    category: 'Scholarships & Fellowships',
    audience: 'Nigerian graduates & mid-career leaders',
    cost: 'Official Portal',
    nigeriaFocus: true,
    description:
      'The UK government’s fully funded global scholarship programme supporting one-year Master’s degrees in the United Kingdom for emerging leaders from Nigeria.',
    tags: ['uk', 'masters', 'fully-funded', 'leadership'],
    featured: true,
    published: true,
  },
  {
    slug: 'commonwealth-scholarships',
    name: 'Commonwealth Scholarships (CSC UK)',
    url: 'https://cscuk.fcdo.gov.uk/',
    category: 'Scholarships & Fellowships',
    audience: 'Master’s, PhD & distance-learning applicants',
    cost: 'Official Portal',
    nigeriaFocus: true,
    description:
      'Official UK Foreign, Commonwealth & Development Office portal for Commonwealth Master’s, PhD, Shared, and Split-site scholarships open to eligible Nigerians.',
    tags: ['uk', 'phd', 'masters', 'commonwealth'],
    featured: true,
    published: true,
  },
  {
    slug: 'us-embassy-nigeria-education',
    name: 'U.S. Embassy Nigeria Education & Fulbright',
    url: 'https://ng.usembassy.gov/education/',
    category: 'Scholarships & Fellowships',
    audience: 'Students, scholars & exchange fellows',
    cost: 'Official Portal',
    nigeriaFocus: true,
    description:
      'Official U.S. Mission Nigeria gateway for Fulbright Foreign Student & Scholar calls, EducationUSA advising, and U.S. government exchange opportunities.',
    tags: ['usa', 'fulbright', 'exchange', 'nigeria'],
    featured: false,
    published: true,
  },
  {
    slug: 'mandela-washington-fellowship',
    name: 'Mandela Washington Fellowship (YALI)',
    url: 'https://www.mandelawashingtonfellowship.org/',
    category: 'Scholarships & Fellowships',
    audience: 'Young African leaders aged 25–35',
    cost: 'Official Portal',
    nigeriaFocus: true,
    description:
      'Flagship fellowship of the Young African Leaders Initiative bringing civic, business, and public management leaders from Sub-Saharan Africa to U.S. universities.',
    tags: ['yali', 'fellowship', 'leadership', 'africa'],
    featured: true,
    published: true,
  },
  {
    slug: 'erasmus-mundus-catalogue',
    name: 'Erasmus Mundus Joint Masters Catalogue',
    url: 'https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en',
    category: 'Scholarships & Fellowships',
    audience: 'Postgraduate students worldwide',
    cost: 'Official Portal',
    nigeriaFocus: false,
    description:
      'Official European Union catalogue of fully funded joint Master’s programmes studied across multiple European universities, open to Nigerian applicants.',
    tags: ['europe', 'masters', 'fully-funded', 'eu'],
    featured: false,
    published: true,
  },
  {
    slug: 'daad-scholarships',
    name: 'DAAD Scholarships (Germany)',
    url: 'https://www.daad.de/en/',
    category: 'Scholarships & Fellowships',
    audience: 'Graduates, researchers & development professionals',
    cost: 'Official Portal',
    nigeriaFocus: false,
    description:
      'German Academic Exchange Service database featuring EPOS development-related postgraduate courses, PhD fellowships, and research grants.',
    tags: ['germany', 'research', 'phd', 'epos'],
    featured: false,
    published: true,
  },
  {
    slug: 'mastercard-foundation',
    name: 'Mastercard Foundation Scholars Program',
    url: 'https://mastercardfdn.org/',
    category: 'Scholarships & Fellowships',
    audience: 'Talented African youth & undergraduates/graduates',
    cost: 'Official Portal',
    nigeriaFocus: true,
    description:
      'Partner-university scholarship network providing comprehensive financial, academic, and leadership support for African students and youth-focused changemakers.',
    tags: ['africa', 'fully-funded', 'youth', 'universities'],
    featured: false,
    published: true,
  },
  {
    slug: 'scholars4dev',
    name: 'Scholars4Dev',
    url: 'https://www.scholars4dev.com/',
    category: 'Scholarships & Fellowships',
    audience: 'International & African students',
    cost: 'Free',
    nigeriaFocus: true,
    description:
      'Continuously updated scholarship aggregator curating verified undergraduate, Master’s, and PhD funding specifically open to students from developing countries.',
    tags: ['scholarships', 'africa', 'postgraduate', 'aggregator'],
    featured: false,
    published: true,
  },

  // ---- NGO, UN & Development Jobs ----
  {
    slug: 'reliefweb',
    name: 'ReliefWeb',
    url: 'https://reliefweb.int/',
    category: 'NGO, UN & Development Jobs',
    audience: 'Humanitarian & development professionals',
    cost: 'Free',
    nigeriaFocus: true,
    description:
      'Premier humanitarian information service run by UN OCHA hosting global and Nigeria-specific NGO jobs, training courses, and crisis situation reports.',
    tags: ['humanitarian', 'un', 'jobs', 'training'],
    featured: true,
    published: true,
  },
  {
    slug: 'un-careers',
    name: 'UN Careers',
    url: 'https://careers.un.org/',
    category: 'NGO, UN & Development Jobs',
    audience: 'Graduates, specialists & consultants',
    cost: 'Official Portal',
    nigeriaFocus: true,
    description:
      'Official United Nations Secretariat recruitment portal for staff positions, internships, consultancies, and Young Professionals Programme announcements.',
    tags: ['un', 'careers', 'internships', 'consultancy'],
    featured: true,
    published: true,
  },
  {
    slug: 'impactpool',
    name: 'Impactpool',
    url: 'https://www.impactpool.org/',
    category: 'NGO, UN & Development Jobs',
    audience: 'Development, UN & INGO job seekers',
    cost: 'Freemium',
    nigeriaFocus: true,
    description:
      'Dedicated career platform aggregating roles across UN agencies, multilateral banks, foundations, and international NGOs with country and remote filters.',
    tags: ['ingo', 'un', 'remote', 'careers'],
    featured: false,
    published: true,
  },
  {
    slug: 'devex',
    name: 'Devex',
    url: 'https://www.devex.com/',
    category: 'NGO, UN & Development Jobs',
    audience: 'NGO executives, donors & consultants',
    cost: 'Freemium',
    nigeriaFocus: false,
    description:
      'Global development media and opportunity hub covering donor strategies, funding trends, international tenders, and senior humanitarian vacancies.',
    tags: ['development', 'tenders', 'donors', 'jobs'],
    featured: false,
    published: true,
  },
  {
    slug: 'ngojobsinafrica',
    name: 'NGO Jobs in Africa',
    url: 'https://ngojobsinafrica.com/',
    category: 'NGO, UN & Development Jobs',
    audience: 'African NGO staff & programme officers',
    cost: 'Free',
    nigeriaFocus: true,
    description:
      'Regional job board highlighting NGO, humanitarian, M&E, finance, and field coordination positions across West, East, and Southern Africa.',
    tags: ['africa', 'ngo', 'jobs', 'm-e'],
    featured: false,
    published: true,
  },
  {
    slug: 'myjobmag-nigeria',
    name: 'MyJobMag Nigeria',
    url: 'https://www.myjobmag.com/',
    category: 'NGO, UN & Development Jobs',
    audience: 'Nigerian job seekers & NGO professionals',
    cost: 'Free',
    nigeriaFocus: true,
    description:
      'Major Nigerian recruitment board tracking daily openings across NGOs, federal/state agencies, graduate schemes, and private-sector employers nationwide.',
    tags: ['nigeria', 'jobs', 'graduate', 'recruitment'],
    featured: false,
    published: true,
  },
  {
    slug: 'un-volunteers',
    name: 'UN Volunteers (Unified Platform)',
    url: 'https://app.unv.org/',
    category: 'NGO, UN & Development Jobs',
    audience: 'Skilled professionals & youth volunteers',
    cost: 'Official Portal',
    nigeriaFocus: true,
    description:
      'Official United Nations Volunteers portal for national, international, and online volunteering assignments supporting UN agencies in Nigeria and worldwide.',
    tags: ['volunteering', 'un', 'online', 'youth'],
    featured: false,
    published: true,
  },

  // ---- Free Learning & Toolkits ----
  {
    slug: 'disasterready',
    name: 'DisasterReady',
    url: 'https://www.disasterready.org/',
    category: 'Free Learning & Toolkits',
    audience: 'NGO staff & humanitarian workers',
    cost: 'Free',
    nigeriaFocus: false,
    description:
      'Free online learning library built for aid and development professionals covering safeguarding, grant writing, security, M&E, and leadership certificates.',
    tags: ['free-courses', 'safeguarding', 'm-e', 'certificates'],
    featured: true,
    published: true,
  },
  {
    slug: 'candid-learning',
    name: 'Candid Learning',
    url: 'https://learning.candid.org/',
    category: 'Free Learning & Toolkits',
    audience: 'Nonprofit leaders & fundraisers',
    cost: 'Free',
    nigeriaFocus: false,
    description:
      'Nonprofit training hub with free webinars, proposal-writing guides, board governance toolkits, and practical fundraising checklists for growing organisations.',
    tags: ['fundraising', 'proposals', 'governance', 'webinars'],
    featured: false,
    published: true,
  },
  {
    slug: 'philanthropy-university',
    name: 'Philanthropy University',
    url: 'https://www.philanthropyu.org/',
    category: 'Free Learning & Toolkits',
    audience: 'Local NGO teams & social leaders',
    cost: 'Free',
    nigeriaFocus: true,
    description:
      'Free, self-paced courses designed specifically for Global South civil society organisations on fundraising, financial management, strategy, and impact measurement.',
    tags: ['nonprofit', 'capacity-building', 'fundraising', 'free'],
    featured: true,
    published: true,
  },
  {
    slug: 'openlearn',
    name: 'OpenLearn (The Open University)',
    url: 'https://www.open.edu/openlearn/',
    category: 'Free Learning & Toolkits',
    audience: 'Youth, students & charity managers',
    cost: 'Free',
    nigeriaFocus: false,
    description:
      'Open-access university courses covering project management, leadership, safeguarding, community engagement, and research skills with free digital badges.',
    tags: ['courses', 'project-management', 'badges', 'free'],
    featured: false,
    published: true,
  },

  // ---- Nigerian Regulatory & Compliance ----
  {
    slug: 'cac-nigeria',
    name: 'Corporate Affairs Commission (CAC)',
    url: 'https://www.cac.gov.ng/',
    category: 'Nigerian Regulatory & Compliance',
    audience: 'NGOs, Incorporated Trustees & enterprises',
    cost: 'Official Portal',
    nigeriaFocus: true,
    description:
      'Official federal registry for registering Incorporated Trustees (NGOs/CBOs), filing annual returns, and verifying corporate legal status in Nigeria.',
    tags: ['cac', 'registration', 'incorporated-trustees', 'compliance'],
    featured: true,
    published: true,
  },
  {
    slug: 'ndpc-nigeria',
    name: 'Nigeria Data Protection Commission (NDPC)',
    url: 'https://ndpc.gov.ng/',
    category: 'Nigerian Regulatory & Compliance',
    audience: 'Organisations handling beneficiary data',
    cost: 'Official Portal',
    nigeriaFocus: true,
    description:
      'Official regulatory body overseeing the Nigeria Data Protection Act (NDPA 2023), compliance audits, privacy standards, and data protection guidance.',
    tags: ['ndpa', 'privacy', 'compliance', 'nigeria'],
    featured: false,
    published: true,
  },
  {
    slug: 'scuml-efcc',
    name: 'SCUML (EFCC Nigeria)',
    url: 'https://scuml.efcc.gov.ng/',
    category: 'Nigerian Regulatory & Compliance',
    audience: 'NGOs & designated non-financial bodies',
    cost: 'Official Portal',
    nigeriaFocus: true,
    description:
      'Special Control Unit Against Money Laundering portal required for Nigerian NGOs opening institutional bank accounts and demonstrating donor compliance.',
    tags: ['scuml', 'aml', 'banking', 'compliance'],
    featured: true,
    published: true,
  },
  {
    slug: 'nrs-taxpromax-nigeria',
    name: 'Nigeria Revenue Service / TaxPro Max',
    url: 'https://taxpromax.firs.gov.ng/',
    category: 'Nigerian Regulatory & Compliance',
    audience: 'Registered Nigerian NGOs & employers',
    cost: 'Official Portal',
    nigeriaFocus: true,
    description:
      'Official federal tax filing and TIN/Tax Clearance Certificate portal needed by Nigerian NGOs when applying for institutional grants and government tenders.',
    tags: ['tin', 'tax-clearance', 'compliance', 'grants'],
    featured: false,
    published: true,
  },

  // ---- African Opportunity Aggregators ----
  {
    slug: 'opportunities-for-africans',
    name: 'Opportunities For Africans',
    url: 'https://www.opportunitiesforafricans.com/',
    category: 'African Opportunity Aggregators',
    audience: 'African youth, NGOs & professionals',
    cost: 'Free',
    nigeriaFocus: true,
    description:
      'Daily curated platform spotlighting grants, scholarships, fellowships, contests, internships, and jobs open to African citizens and organisations.',
    tags: ['africa', 'grants', 'fellowships', 'daily'],
    featured: true,
    published: true,
  },
  {
    slug: 'opportunity-desk',
    name: 'Opportunity Desk',
    url: 'https://opportunitydesk.org/',
    category: 'African Opportunity Aggregators',
    audience: 'Youth, changemakers & NGOs',
    cost: 'Free',
    nigeriaFocus: true,
    description:
      'Trusted opportunity discovery site covering global fellowships, leadership conferences, awards, internships, and community-action grants.',
    tags: ['fellowships', 'conferences', 'youth', 'grants'],
    featured: true,
    published: true,
  },
  {
    slug: 'afterschoolafrica',
    name: 'AfterSchoolAfrica',
    url: 'https://www.afterschoolafrica.com/',
    category: 'African Opportunity Aggregators',
    audience: 'Students, graduates & early-career Africans',
    cost: 'Free',
    nigeriaFocus: true,
    description:
      'African-focused education and career portal publishing scholarship guides, fellowship deadlines, entrepreneurship funds, and study-abroad resources.',
    tags: ['scholarships', 'entrepreneurship', 'study-abroad', 'africa'],
    featured: false,
    published: true,
  },
];

export function normalizePlatformUrl(raw: string): string {
  try {
    const parsed = new URL(raw.trim());
    parsed.hash = '';
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    let path = parsed.pathname.replace(/\/+$/, '');
    if (!path) path = '';
    return `${host}${path}`.toLowerCase();
  } catch {
    return raw.trim().toLowerCase().replace(/\/+$/, '');
  }
}
