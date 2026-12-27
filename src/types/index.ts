export type OpportunityCategory =
  | 'Grants'
  | 'Scholarships'
  | 'Jobs'
  | 'Fellowships'
  | 'Training'
  | 'Calls'
  | 'Events'
  | 'International Days';

export type NigeriaEligibility =
  | 'Eligible'
  | 'Potentially eligible'
  | 'Not eligible'
  | 'Not specified by the source';

export type OpportunityStatus =
  | 'Open'
  | 'Closing soon'
  | 'Expired'
  | 'Rolling application'
  | 'Upcoming'
  | 'Under review'
  | 'Suspended';

export type VerificationStatus =
  | 'Verified'
  | 'Needs review'
  | 'Official source cited'
  | 'Demonstration record';

export type WorkMode =
  | 'Remote'
  | 'On-site'
  | 'Hybrid'
  | 'Online'
  | 'Not specified by the source';

export type UserRole = 'user' | 'reviewer' | 'editor' | 'admin' | 'super_admin';

export type ResourceCategory =
  | 'Organisational Development'
  | 'Project Management'
  | 'Monitoring and Evaluation'
  | 'Financial Management'
  | 'Safeguarding and Protection'
  | 'Communication and Visibility'
  | 'Development Knowledge';

export type NGOToolType =
  | 'proposal'
  | 'concept_note'
  | 'budget'
  | 'logframe'
  | 'report'
  | 'policy'
  | 'strategic_plan';

export interface Opportunity {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  fullDescription: string;
  category: OpportunityCategory;
  subcategory?: string;
  organisation: string;
  countryOfOrigin?: string;
  eligibleCountries?: string[];
  nigeriaEligibility: NigeriaEligibility;
  applicationType?: string;
  targetAudience?: string[];
  orgEligibility?: string;
  individualEligibility?: string;
  minQualification?: string;
  ageRequirement?: string;
  fundingAmount?: string;
  currency?: string;
  fundingType?: string;
  benefits?: string[];
  requiredDocuments?: string[];
  applicationInstructions?: string;
  openingDate?: string;
  deadline?: string;
  sourceUrl?: string;
  applicationUrl?: string;
  sourcePublicationDate?: string;
  dateDiscovered?: string;
  lastCheckedDate?: string;
  verificationStatus: VerificationStatus;
  status: OpportunityStatus;
  featured: boolean;
  published: boolean;
  isDemo: boolean;
  tags?: string[];
  educationLevel?: string;
  workMode?: WorkMode;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ResourceItem {
  id: string;
  slug: string;
  title: string;
  category: ResourceCategory;
  description: string;
  author: string;
  fileType: 'PDF' | 'DOCX' | 'XLSX' | 'Guide';
  contentMarkdown?: string;
  externalUrl?: string;
  publicationDate?: string;
  tags?: string[];
  language?: string;
  featured: boolean;
  published: boolean;
  isDemo: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type PlatformCategory =
  | 'Grant & Donor Portals'
  | 'Scholarships & Fellowships'
  | 'NGO, UN & Development Jobs'
  | 'Free Learning & Toolkits'
  | 'Nigerian Regulatory & Compliance'
  | 'African Opportunity Aggregators';

export type PlatformCost = 'Free' | 'Freemium' | 'Official Portal';

export interface PlatformItem {
  id: string;
  slug: string;
  name: string;
  url: string;
  category: PlatformCategory;
  audience: string;
  cost: PlatformCost;
  nigeriaFocus: boolean;
  description: string;
  tags?: string[];
  featured: boolean;
  published: boolean;
  createdBy?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GroundingSource {
  url: string;
  title?: string;
}

export interface OnlinePreviewOpportunity {
  id: string;
  slug?: string;
  category: OpportunityCategory;
  title: string;
  organisation: string;
  shortDescription: string;
  fullDescription?: string;
  nigeriaEligibility: NigeriaEligibility;
  deadline: string;
  sourceUrl: string;
  applicationUrl: string;
  sourceTitle?: string;
  searchQuery?: string;
  discoveredAt?: string;
  groundingSources?: GroundingSource[];
  fundingAmount?: string;
  currency?: string;
  eligibleCountries?: string[];
  targetAudience?: string[];
  benefits?: string[];
  requiredDocuments?: string[];
  applicationInstructions?: string;
  tags?: string[];
  adminNotes?: string;
  updatedAt?: string;
  isSavedInDb?: boolean;
  isOnlineLive: true;
}

export interface AIDiscovery {
  id: string;
  query: string;
  title: string;
  organisation: string;
  category: string;
  description: string;
  eligibleCountries?: string[];
  nigeriaEligibility?: string;
  applicantType?: string[];
  fundingAmount?: string;
  currency?: string;
  deadline?: string;
  applicationUrl?: string;
  sourceUrl?: string;
  sourceTitle?: string;
  recommendedVerification?: string;
  requirements?: string[];
  benefits?: string[];
  groundingSources?: GroundingSource[];
  duplicateAlert?: string;
  reviewStatus: 'pending_review' | 'approved' | 'rejected';
  adminNotes?: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DiscoverySchedule {
  id: string;
  name: string;
  query: string;
  category: string;
  country?: string;
  frequency: 'daily' | 'weekly' | 'manual';
  enabled: boolean;
  lastRunAt?: string;
  createdBy: string;
  createdAt?: unknown;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  accountType: 'individual' | 'ngo';
  role: UserRole;
  suspended: boolean;
  country?: string;
  state?: string;
  address?: string;
  phoneNumber?: string;
  educationLevel?: string;
  interests?: string[];
  preferredCategories?: string[];
  careerInterests?: string;
  organisationName?: string;
  organisationEmail?: string;
  organisationWebsite?: string;
  registrationStatus?: string;
  cacNumber?: string;
  yearEstablished?: string;
  organisationSize?: string;
  organisationType?: string;
  targetBeneficiaries?: string;
  previousExperience?: string;
  organisationDescription?: string;
  emailReminders?: boolean;
  newsletterOptIn?: boolean;
  consentAccepted?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavedOpportunity {
  id: string;
  opportunityId: string;
  title: string;
  organisation: string;
  category: string;
  slug?: string;
  deadline?: string;
  status?: string;
  notes?: string;
  reminderDays?: number[];
  ownerId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RecentlyViewedItem {
  id: string;
  opportunityId: string;
  title: string;
  organisation: string;
  category: string;
  slug: string;
  ownerId: string;
  viewedAt?: unknown;
}

export interface ExternalSubmission {
  id: string;
  title: string;
  category: OpportunityCategory;
  organisation: string;
  description: string;
  officialWebsite: string;
  applicationUrl: string;
  deadline?: string;
  eligibleCountries?: string;
  contactInfo?: string;
  supportingInfo?: string;
  submitterName: string;
  submitterEmail: string;
  status: 'pending_review' | 'approved' | 'rejected';
  adminNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OpportunityReport {
  id: string;
  opportunityId: string;
  opportunityTitle: string;
  reason: string;
  details?: string;
  reporterEmail?: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAt?: unknown;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  sources?: GroundingSource[];
  matchedOpportunities?: {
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
  followUpQuestions?: string[];
  timestamp: string;
}

export interface AIConversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  ownerId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AIDocument {
  id: string;
  toolType: NGOToolType;
  title: string;
  content: string;
  budgetCurrency?: string;
  ownerId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudioPrefill {
  toolType: NGOToolType;
  title?: string;
  focusArea?: string;
  location?: string;
  currency?: 'NGN' | 'USD' | 'GBP' | 'EUR';
  details: string;
  sourceLabel?: string;
}

export interface NewsletterSubscriber {
  id: string;
  name: string;
  email: string;
  audienceType: 'individual' | 'ngo' | 'both';
  preferredCategories: string[];
  active: boolean;
  consentGiven: boolean;
  createdAt?: unknown;
}

export interface NewsletterCampaign {
  id: string;
  subject: string;
  intro?: string;
  bodyMarkdown: string;
  featuredIds?: string[];
  status: 'draft' | 'scheduled' | 'sent';
  scheduledDate?: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AnnouncementItem {
  id: string;
  kind: 'banner' | 'faq' | 'notice';
  title: string;
  body: string;
  active: boolean;
  createdAt?: unknown;
}

export interface AuditLogItem {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId?: string;
  summary: string;
  createdAt?: unknown;
}

export interface AnalyticsEventItem {
  id: string;
  eventType: 'view' | 'click' | 'search' | 'download' | 'ai_query' | 'save';
  category?: string;
  targetId?: string;
  label?: string;
  createdAt?: unknown;
}

export const OPPORTUNITY_CATEGORIES: OpportunityCategory[] = [
  'Grants',
  'Scholarships',
  'Jobs',
  'Fellowships',
  'Training',
  'Calls',
  'Events',
  'International Days',
];

export const CATEGORY_LABELS: Record<OpportunityCategory, string> = {
  Grants: 'Grants & Funding',
  Scholarships: 'Scholarships & Education',
  Jobs: 'Jobs & Careers',
  Fellowships: 'Fellowships & Leadership',
  Training: 'Training & Capacity Building',
  Calls: 'Calls & Consultancy',
  Events: 'Conferences & Events',
  'International Days': 'International Days for NGOs',
};

export const RESOURCE_CATEGORIES: ResourceCategory[] = [
  'Organisational Development',
  'Project Management',
  'Monitoring and Evaluation',
  'Financial Management',
  'Safeguarding and Protection',
  'Communication and Visibility',
  'Development Knowledge',
];

export const PLATFORM_CATEGORIES: PlatformCategory[] = [
  'Grant & Donor Portals',
  'Scholarships & Fellowships',
  'NGO, UN & Development Jobs',
  'Free Learning & Toolkits',
  'Nigerian Regulatory & Compliance',
  'African Opportunity Aggregators',
];

export const NIGERIAN_STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno',
  'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT - Abuja', 'Gombe',
  'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos',
  'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto',
  'Taraba', 'Yobe', 'Zamfara', 'Outside Nigeria',
];

export const INTERVENTION_AREAS = [
  'Peacebuilding & Conflict Resolution',
  'Youth Empowerment',
  'Women & Girls Empowerment',
  'Community Development',
  'Good Governance',
  'Human Rights',
  'Gender Equality',
  'Education',
  'Economic Empowerment',
  'Climate & Environment',
  'Health & Nutrition',
  'Humanitarian Response',
  'Safeguarding & Child Protection',
  'Research & Advocacy',
];

export const BOOTSTRAPPED_ADMIN_EMAIL = 'dejosmayor@gmail.com';

export const HERO_IMAGE = '/src/assets/images/hero_ccapad_community_1798054219159.jpg';
export const WORKSHOP_IMAGE = '/src/assets/images/ngo_workshop_training_1798054218709.jpg';
export const SCHOLARSHIP_IMAGE = '/src/assets/images/scholarship_university_campus_1798054218712.jpg';
export const PEACEBUILDING_IMAGE = '/src/assets/images/peacebuilding_dialogue_1798054219996.jpg';
