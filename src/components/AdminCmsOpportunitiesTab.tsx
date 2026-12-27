import React, { useMemo, useState } from 'react';
import {
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import {
  OPPORTUNITY_CATEGORIES,
  type NigeriaEligibility,
  type Opportunity,
  type OpportunityCategory,
  type OpportunityStatus,
  type VerificationStatus,
  type WorkMode,
} from '../types';
import { deleteOpportunityById, saveOpportunity, slugify } from '../lib/firestoreService';
import { ConfirmActionModal } from './ConfirmActionModal';
import { MarkdownEditor } from './MarkdownEditor';

interface AdminCmsOpportunitiesTabProps {
  opportunities: Opportunity[];
  flash: (msg: string) => void;
  onRefresh: () => Promise<void>;
}

const STATUS_OPTIONS: OpportunityStatus[] = [
  'Open',
  'Closing soon',
  'Rolling application',
  'Upcoming',
  'Under review',
  'Expired',
  'Suspended',
];

const ELIGIBILITY_OPTIONS: NigeriaEligibility[] = [
  'Eligible',
  'Potentially eligible',
  'Not eligible',
  'Not specified by the source',
];

const VERIFICATION_OPTIONS: VerificationStatus[] = [
  'Verified',
  'Official source cited',
  'Needs review',
  'Demonstration record',
];

const WORK_MODE_OPTIONS: WorkMode[] = [
  'Not specified by the source',
  'Remote',
  'Online',
  'Hybrid',
  'On-site',
];

const splitCsv = (val: string, max: number) =>
  val
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, max);

const splitLines = (val: string, max: number) =>
  val
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, max);

function csvCell(v: unknown): string {
  const s = String(v ?? '').replace(/"/g, '""');
  return `"${s}"`;
}

export function AdminCmsOpportunitiesTab({
  opportunities,
  flash,
  onRefresh,
}: AdminCmsOpportunitiesTabProps) {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<'All' | OpportunityCategory>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | OpportunityStatus>('All');
  const [pubFilter, setPubFilter] = useState<'all' | 'published' | 'draft' | 'featured'>('all');

  const [editing, setEditing] = useState<Partial<Opportunity> | null>(null);
  const [countriesText, setCountriesText] = useState('Nigeria');
  const [audienceText, setAudienceText] = useState('NGOs, Individuals');
  const [tagsText, setTagsText] = useState('');
  const [benefitsText, setBenefitsText] = useState('');
  const [docsText, setDocsText] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Opportunity | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openEditor = (opp?: Partial<Opportunity>) => {
    setFormError('');
    if (opp) {
      setEditing(opp);
      setCountriesText((opp.eligibleCountries || ['Nigeria']).join(', '));
      setAudienceText((opp.targetAudience || []).join(', '));
      setTagsText((opp.tags || []).join(', '));
      setBenefitsText((opp.benefits || []).join('\n'));
      setDocsText((opp.requiredDocuments || []).join('\n'));
    } else {
      setEditing({
        category: 'Grants',
        nigeriaEligibility: 'Eligible',
        status: 'Open',
        verificationStatus: 'Verified',
        workMode: 'Not specified by the source',
        currency: 'USD',
        published: true,
        featured: false,
        isDemo: false,
      });
      setCountriesText('Nigeria');
      setAudienceText('NGOs, Individuals');
      setTagsText('');
      setBenefitsText('');
      setDocsText('');
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return opportunities.filter((o) => {
      if (catFilter !== 'All' && o.category !== catFilter) return false;
      if (statusFilter !== 'All' && o.status !== statusFilter) return false;
      if (pubFilter === 'published' && !o.published) return false;
      if (pubFilter === 'draft' && o.published) return false;
      if (pubFilter === 'featured' && !o.featured) return false;
      if (q) {
        const hay = `${o.title} ${o.organisation} ${o.category} ${o.subcategory || ''} ${(o.tags || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [opportunities, search, catFilter, statusFilter, pubFilter]);

  const stats = useMemo(
    () => ({
      total: opportunities.length,
      published: opportunities.filter((o) => o.published).length,
      drafts: opportunities.filter((o) => !o.published).length,
      featured: opportunities.filter((o) => o.featured).length,
      closingSoon: opportunities.filter((o) => o.status === 'Closing soon').length,
    }),
    [opportunities]
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.title?.trim() || !editing?.organisation?.trim()) {
      setFormError('Title and offering organisation are required.');
      return;
    }
    setFormError('');
    setSaving(true);
    try {
      const cleanShort = (editing.shortDescription || editing.fullDescription || '').trim().slice(0, 400);
      await saveOpportunity(
        {
          slug: slugify(editing.slug || editing.title),
          title: editing.title.trim().slice(0, 220),
          shortDescription: cleanShort,
          fullDescription: (editing.fullDescription || cleanShort).trim().slice(0, 8000),
          category: editing.category || 'Grants',
          subcategory: (editing.subcategory || '').trim().slice(0, 120),
          organisation: editing.organisation.trim().slice(0, 180),
          countryOfOrigin: (editing.countryOfOrigin || 'International').trim().slice(0, 100),
          eligibleCountries: splitCsv(countriesText, 20),
          nigeriaEligibility: editing.nigeriaEligibility || 'Eligible',
          targetAudience: splitCsv(audienceText, 10),
          tags: splitCsv(tagsText, 10),
          benefits: splitLines(benefitsText, 15),
          requiredDocuments: splitLines(docsText, 15),
          applicationInstructions: (editing.applicationInstructions || '').trim().slice(0, 2500),
          educationLevel: (editing.educationLevel || '').trim().slice(0, 80),
          fundingAmount: (editing.fundingAmount || 'Not specified by the source').trim().slice(0, 120),
          currency: (editing.currency || 'USD').trim().slice(0, 20),
          fundingType: (editing.fundingType || 'Not specified by the source').trim().slice(0, 80),
          openingDate: (editing.openingDate || '').trim().slice(0, 40),
          deadline: (editing.deadline || '').trim().slice(0, 40),
          sourceUrl: (editing.sourceUrl || '').trim(),
          applicationUrl: (editing.applicationUrl || '').trim(),
          verificationStatus: editing.verificationStatus || 'Verified',
          status: editing.status || 'Open',
          featured: Boolean(editing.featured),
          published: editing.published ?? true,
          isDemo: Boolean(editing.isDemo),
          workMode: editing.workMode || 'Not specified by the source',
          lastCheckedDate: new Date().toISOString().slice(0, 10),
        },
        editing.id
      );
      flash(editing.id ? 'Opportunity updated.' : 'Opportunity published to the hub.');
      setEditing(null);
      await onRefresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save opportunity.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickPatch = async (
    o: Opportunity,
    patch: Partial<Pick<Opportunity, 'published' | 'featured' | 'status'>>
  ) => {
    const { id, createdAt: _cAt, updatedAt: _uAt, createdBy: _cBy, ...rest } = o;
    await saveOpportunity(
      {
        ...rest,
        published: patch.published ?? o.published,
        featured: patch.featured ?? o.featured,
        status: patch.status ?? o.status,
        lastCheckedDate: new Date().toISOString().slice(0, 10),
      },
      id
    );
    flash(`Updated "${o.title}".`);
    await onRefresh();
  };

  const handleDuplicate = (o: Opportunity) => {
    openEditor({
      ...o,
      id: undefined,
      title: `${o.title} (Copy)`,
      slug: `${o.slug}-copy-${Date.now().toString().slice(-4)}`,
      published: false,
      featured: false,
    });
    flash('Loaded copy into editor as a draft. Review and save.');
  };

  const handleExportCsv = () => {
    const header = [
      'Title',
      'Slug',
      'Category',
      'Organisation',
      'Nigeria Eligibility',
      'Status',
      'Verification',
      'Deadline',
      'Funding Amount',
      'Currency',
      'Published',
      'Featured',
      'Source URL',
      'Application URL',
    ];
    const rows = filtered.map((o) =>
      [
        o.title,
        o.slug,
        o.category,
        o.organisation,
        o.nigeriaEligibility,
        o.status,
        o.verificationStatus,
        o.deadline || '',
        o.fundingAmount || '',
        o.currency || '',
        o.published ? 'Yes' : 'Draft',
        o.featured ? 'Yes' : 'No',
        o.sourceUrl || '',
        o.applicationUrl || '',
      ]
        .map(csvCell)
        .join(',')
    );
    const blob = new Blob([[header.map(csvCell).join(','), ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ccapad-opportunities-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    flash(`Exported ${filtered.length} opportunities to CSV.`);
  };

  return (
    <div className="space-y-6">
      {/* Header & Actions */}
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#171C19]">
            Opportunities CMS
          </h2>
          <p className="text-xs text-[#525C55] mt-0.5">
            Create, filter, duplicate, toggle visibility, or export curated listings.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-[#D4CFC4] bg-white text-[#171C19] hover:border-[#134E2E] disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button
            type="button"
            onClick={() => openEditor()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Opportunity
          </button>
        </div>
      </div>

      {/* CMS Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          ['Total', stats.total],
          ['Published', stats.published],
          ['Drafts', stats.drafts],
          ['Featured', stats.featured],
          ['Closing soon', stats.closingSoon],
        ].map(([label, val]) => (
          <div key={String(label)} className="bg-white border border-[#E3E0D8] px-4 py-3">
            <p className="text-[11px] text-[#525C55]">{label}</p>
            <p className="font-mono text-lg font-semibold tabular-nums text-[#171C19]">{val}</p>
          </div>
        ))}
      </div>

      {/* Full Opportunity Editor */}
      {editing && (
        <form onSubmit={handleSave} className="bg-white border border-[#134E2E] p-6 space-y-5">
          <div className="flex justify-between items-center pb-3 border-b border-[#ECE9E1]">
            <h3 className="font-display text-lg font-semibold text-[#171C19]">
              {editing.id ? 'Edit Opportunity' : 'Create New Opportunity'}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-xs text-[#525C55] hover:text-[#171C19] cursor-pointer"
            >
              Cancel
            </button>
          </div>

          {formError && (
            <div className="bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2 text-xs text-[#991B1B]">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">Title *</label>
              <input
                required
                minLength={3}
                maxLength={220}
                placeholder="Opportunity title"
                value={editing.title || ''}
                onChange={(e) => setEditing((p) => ({ ...p, title: e.target.value }))}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                URL Slug (auto if blank)
              </label>
              <input
                placeholder="e.g. youth-peace-grant-2026"
                value={editing.slug || ''}
                onChange={(e) => setEditing((p) => ({ ...p, slug: e.target.value }))}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Offering Organisation *
              </label>
              <input
                required
                minLength={2}
                maxLength={180}
                placeholder="e.g. Ford Foundation"
                value={editing.organisation || ''}
                onChange={(e) => setEditing((p) => ({ ...p, organisation: e.target.value }))}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">Category</label>
              <select
                value={editing.category || 'Grants'}
                onChange={(e) =>
                  setEditing((p) => ({ ...p, category: e.target.value as OpportunityCategory }))
                }
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm bg-white"
              >
                {OPPORTUNITY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Subcategory / Sector
              </label>
              <input
                placeholder="e.g. Peacebuilding, Climate, Health"
                value={editing.subcategory || ''}
                onChange={(e) => setEditing((p) => ({ ...p, subcategory: e.target.value }))}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Nigeria Eligibility
              </label>
              <select
                value={editing.nigeriaEligibility || 'Eligible'}
                onChange={(e) =>
                  setEditing((p) => ({
                    ...p,
                    nigeriaEligibility: e.target.value as NigeriaEligibility,
                  }))
                }
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm bg-white"
              >
                {ELIGIBILITY_OPTIONS.map((el) => (
                  <option key={el} value={el}>
                    {el}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">Status</label>
              <select
                value={editing.status || 'Open'}
                onChange={(e) =>
                  setEditing((p) => ({ ...p, status: e.target.value as OpportunityStatus }))
                }
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm bg-white"
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Verification Level
              </label>
              <select
                value={editing.verificationStatus || 'Verified'}
                onChange={(e) =>
                  setEditing((p) => ({
                    ...p,
                    verificationStatus: e.target.value as VerificationStatus,
                  }))
                }
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm bg-white"
              >
                {VERIFICATION_OPTIONS.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Opening Date
              </label>
              <input
                type="date"
                value={editing.openingDate || ''}
                onChange={(e) => setEditing((p) => ({ ...p, openingDate: e.target.value }))}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Deadline (YYYY-MM-DD or Rolling)
              </label>
              <input
                placeholder="e.g. 2026-12-31"
                value={editing.deadline || ''}
                onChange={(e) => setEditing((p) => ({ ...p, deadline: e.target.value }))}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">Work Mode</label>
              <select
                value={editing.workMode || 'Not specified by the source'}
                onChange={(e) =>
                  setEditing((p) => ({ ...p, workMode: e.target.value as WorkMode }))
                }
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm bg-white"
              >
                {WORK_MODE_OPTIONS.map((wm) => (
                  <option key={wm} value={wm}>
                    {wm}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Funding Amount
              </label>
              <input
                placeholder="e.g. $25,000 - $50,000"
                value={editing.fundingAmount || ''}
                onChange={(e) => setEditing((p) => ({ ...p, fundingAmount: e.target.value }))}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">Currency</label>
              <input
                placeholder="USD / NGN / GBP / EUR"
                maxLength={20}
                value={editing.currency || ''}
                onChange={(e) => setEditing((p) => ({ ...p, currency: e.target.value }))}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Funding / Support Type
              </label>
              <input
                placeholder="e.g. Fully funded, Grant, Stipend"
                value={editing.fundingType || ''}
                onChange={(e) => setEditing((p) => ({ ...p, fundingType: e.target.value }))}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Official Source URL (https://...)
              </label>
              <input
                type="url"
                placeholder="https://..."
                value={editing.sourceUrl || ''}
                onChange={(e) => setEditing((p) => ({ ...p, sourceUrl: e.target.value }))}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Application URL (https://...)
              </label>
              <input
                type="url"
                placeholder="https://..."
                value={editing.applicationUrl || ''}
                onChange={(e) => setEditing((p) => ({ ...p, applicationUrl: e.target.value }))}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Education Level (optional)
              </label>
              <input
                placeholder="e.g. Undergraduate, Master's, Any"
                value={editing.educationLevel || ''}
                onChange={(e) => setEditing((p) => ({ ...p, educationLevel: e.target.value }))}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Eligible Countries (comma-separated)
              </label>
              <input
                value={countriesText}
                onChange={(e) => setCountriesText(e.target.value)}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Target Audience (comma-separated)
              </label>
              <input
                placeholder="NGOs, CBOs, Youth, Students"
                value={audienceText}
                onChange={(e) => setAudienceText(e.target.value)}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Tags (comma-separated, max 10)
              </label>
              <input
                placeholder="peacebuilding, northern-nigeria, youth"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[11px] text-[#525C55] mb-1">
              <span className="font-medium">Short Summary (card preview)</span>
              <span className="font-mono tabular-nums">{(editing.shortDescription || '').length}/400</span>
            </div>
            <textarea
              rows={2}
              maxLength={400}
              placeholder="Concise 1-2 sentence overview shown on cards..."
              value={editing.shortDescription || ''}
              onChange={(e) => setEditing((p) => ({ ...p, shortDescription: e.target.value }))}
              className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
            />
          </div>

          <MarkdownEditor
            label="Full Description"
            value={editing.fullDescription || ''}
            onChange={(val) => setEditing((p) => ({ ...p, fullDescription: val }))}
            maxLength={8000}
            rows={7}
            placeholder="Describe eligibility, thematic priorities, geographic focus, and selection process..."
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Benefits (one per line, max 15)
              </label>
              <textarea
                rows={4}
                value={benefitsText}
                onChange={(e) => setBenefitsText(e.target.value)}
                placeholder={'Tuition waiver\nMonthly stipend\nTravel grant'}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Required Documents (one per line, max 15)
              </label>
              <textarea
                rows={4}
                value={docsText}
                onChange={(e) => setDocsText(e.target.value)}
                placeholder={'CAC Certificate\nConcept Note\n2-page Budget'}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#525C55] mb-1">
              Application Instructions (optional)
            </label>
            <textarea
              rows={2}
              maxLength={2500}
              value={editing.applicationInstructions || ''}
              onChange={(e) =>
                setEditing((p) => ({ ...p, applicationInstructions: e.target.value }))
              }
              className="w-full border border-[#D4CFC4] px-3 py-2 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#ECE9E1]">
            <div className="flex flex-wrap gap-5 text-xs">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.published ?? true}
                  onChange={(e) => setEditing((p) => ({ ...p, published: e.target.checked }))}
                  className="accent-[#134E2E]"
                />
                Published live
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.featured ?? false}
                  onChange={(e) => setEditing((p) => ({ ...p, featured: e.target.checked }))}
                  className="accent-[#134E2E]"
                />
                Featured listing
              </label>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 text-xs border border-[#D4CFC4] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-xs font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Saving...' : editing.id ? 'Save Changes' : 'Publish Opportunity'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Search & Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="sm:col-span-5 flex items-center bg-white border border-[#D4CFC4] px-3">
          <Search className="w-3.5 h-3.5 text-[#758079] mr-2 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, organisation, or tag..."
            className="w-full py-2 text-xs bg-transparent focus:outline-none"
          />
        </div>
        <select
          aria-label="Filter opportunities by category"
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value as 'All' | OpportunityCategory)}
          className="sm:col-span-2 border border-[#D4CFC4] bg-white px-2.5 py-2 text-xs"
        >
          <option value="All">All categories</option>
          {OPPORTUNITY_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter opportunities by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'All' | OpportunityStatus)}
          className="sm:col-span-3 border border-[#D4CFC4] bg-white px-2.5 py-2 text-xs"
        >
          <option value="All">All statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter opportunities by visibility"
          value={pubFilter}
          onChange={(e) =>
            setPubFilter(e.target.value as 'all' | 'published' | 'draft' | 'featured')
          }
          className="sm:col-span-2 border border-[#D4CFC4] bg-white px-2.5 py-2 text-xs"
        >
          <option value="all">All visibility</option>
          <option value="published">Published</option>
          <option value="draft">Drafts</option>
          <option value="featured">Featured</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-x-auto bg-white border border-[#E3E0D8]">
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="bg-[#F2F5F2] border-b border-[#E3E0D8]">
              <th className="p-3">Opportunity</th>
              <th className="p-3">Category</th>
              <th className="p-3">Deadline</th>
              <th className="p-3">Status</th>
              <th className="p-3">Visibility</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ECE9E1]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-[#525C55]">
                  No opportunities match your filters.
                </td>
              </tr>
            ) : (
              filtered.map((o) => (
                <tr key={o.id} className="hover:bg-[#FCFBF8]">
                  <td className="p-3 max-w-[280px]">
                    <p className="font-semibold text-[#171C19] truncate">{o.title}</p>
                    <p className="text-[11px] text-[#525C55] truncate">
                      {o.organisation} · {o.verificationStatus}
                    </p>
                  </td>
                  <td className="p-3 whitespace-nowrap">{o.category}</td>
                  <td className="p-3 whitespace-nowrap font-mono tabular-nums text-[#3F4842]">
                    {o.deadline || '—'}
                  </td>
                  <td className="p-3">
                    <select
                      aria-label={`Change status for ${o.title}`}
                      value={o.status}
                      onChange={(e) =>
                        void handleQuickPatch(o, { status: e.target.value as OpportunityStatus })
                      }
                      className="border border-[#E3E0D8] bg-white px-2 py-1 text-[11px]"
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="p-3 whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleQuickPatch(o, { published: !o.published })}
                        title={o.published ? 'Move to Draft' : 'Publish Live'}
                        className={`inline-flex items-center gap-1 font-semibold cursor-pointer ${
                          o.published ? 'text-[#134E2E]' : 'text-[#758079]'
                        }`}
                      >
                        {o.published ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        {o.published ? 'Live' : 'Draft'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleQuickPatch(o, { featured: !o.featured })}
                        title={o.featured ? 'Remove featured' : 'Mark featured'}
                        className={`cursor-pointer ${
                          o.featured ? 'text-[#B45309]' : 'text-[#B9C1BC] hover:text-[#B45309]'
                        }`}
                      >
                        <Star className="w-3.5 h-3.5" fill={o.featured ? 'currentColor' : 'none'} />
                      </button>
                    </div>
                  </td>
                  <td className="p-3 text-right whitespace-nowrap space-x-2.5">
                    {o.published && (
                      <a
                        href={`/opportunities/${o.category.toLowerCase()}/${o.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Open live page"
                        className="inline-flex items-center text-[#525C55] hover:text-[#134E2E]"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDuplicate(o)}
                      title="Duplicate as draft"
                      className="inline-flex items-center text-[#525C55] hover:text-[#134E2E] cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditor(o)}
                      className="text-[#134E2E] font-semibold cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(o)}
                      className="text-[#991B1B] cursor-pointer"
                      title="Delete opportunity"
                    >
                      <Trash2 className="w-3.5 h-3.5 inline" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <ConfirmActionModal
        open={Boolean(deleteTarget)}
        title="Delete Opportunity?"
        message={`This permanently removes "${deleteTarget?.title || ''}" from the curated database.`}
        confirmLabel="Delete Opportunity"
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setDeleting(true);
          try {
            await deleteOpportunityById(deleteTarget.id, deleteTarget.title);
            flash(`Deleted "${deleteTarget.title}".`);
            setDeleteTarget(null);
            await onRefresh();
          } finally {
            setDeleting(false);
          }
        }}
      />
    </div>
  );
}
