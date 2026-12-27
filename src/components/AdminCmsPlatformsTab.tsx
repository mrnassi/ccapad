import React, { useMemo, useState } from 'react';
import {
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import {
  PLATFORM_CATEGORIES,
  type PlatformCategory,
  type PlatformCost,
  type PlatformItem,
} from '../types';
import {
  deletePlatformById,
  importStarterPlatforms,
  savePlatform,
  slugify,
} from '../lib/firestoreService';
import { normalizePlatformUrl, STARTER_PLATFORMS } from '../lib/platformDirectory';
import { ConfirmActionModal } from './ConfirmActionModal';

interface AdminCmsPlatformsTabProps {
  platforms: PlatformItem[];
  flash: (msg: string) => void;
  onRefresh: () => Promise<void>;
}

const COST_OPTIONS: PlatformCost[] = ['Free', 'Freemium', 'Official Portal'];

export function AdminCmsPlatformsTab({
  platforms,
  flash,
  onRefresh,
}: AdminCmsPlatformsTabProps) {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<'All' | PlatformCategory>('All');
  const [visFilter, setVisFilter] = useState<'all' | 'live' | 'draft'>('all');

  const [editing, setEditing] = useState<Partial<PlatformItem> | null>(null);
  const [tagsText, setTagsText] = useState('');
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<PlatformItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const missingStarterCount = useMemo(() => {
    const urls = new Set(platforms.map((p) => normalizePlatformUrl(p.url)));
    const slugs = new Set(platforms.map((p) => p.slug));
    return STARTER_PLATFORMS.filter(
      (sp) => !urls.has(normalizePlatformUrl(sp.url)) && !slugs.has(sp.slug)
    ).length;
  }, [platforms]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return platforms.filter((p) => {
      if (catFilter !== 'All' && p.category !== catFilter) return false;
      if (visFilter === 'live' && !p.published) return false;
      if (visFilter === 'draft' && p.published) return false;
      if (q) {
        const hay = `${p.name} ${p.url} ${p.category} ${p.audience} ${p.description} ${(p.tags || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [platforms, search, catFilter, visFilter]);

  const openEditor = (item?: PlatformItem) => {
    setFormError('');
    if (item) {
      setEditing(item);
      setTagsText((item.tags || []).join(', '));
    } else {
      setEditing({
        name: '',
        url: '',
        category: catFilter === 'All' ? 'Grant & Donor Portals' : catFilter,
        audience: 'NGOs, youth & professionals',
        cost: 'Free',
        nigeriaFocus: true,
        description: '',
        featured: false,
        published: true,
      });
      setTagsText('');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.name?.trim() || editing.name.trim().length < 2) {
      setFormError('Platform name is required.');
      return;
    }
    const cleanUrl = (editing.url || '').trim();
    if (!/^https?:\/\//i.test(cleanUrl)) {
      setFormError('URL must start with https:// or http://');
      return;
    }
    if (!editing.description?.trim() || editing.description.trim().length < 5) {
      setFormError('Please add a brief description (at least 5 characters).');
      return;
    }
    setFormError('');
    setSaving(true);
    try {
      const tags = tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 10);
      await savePlatform(
        {
          slug: editing.slug || slugify(editing.name),
          name: editing.name.trim(),
          url: cleanUrl,
          category: (editing.category as PlatformCategory) || 'Grant & Donor Portals',
          audience: (editing.audience || 'NGOs & individuals').trim(),
          cost: (editing.cost as PlatformCost) || 'Free',
          nigeriaFocus: Boolean(editing.nigeriaFocus),
          description: editing.description.trim(),
          tags,
          featured: Boolean(editing.featured),
          published: editing.published !== false,
        },
        editing.id
      );
      flash(editing.id ? `Updated "${editing.name}".` : `Posted "${editing.name}" to the Platforms directory.`);
      setEditing(null);
      await onRefresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save platform.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickToggle = async (item: PlatformItem, field: 'published' | 'featured') => {
    try {
      await savePlatform(
        {
          slug: item.slug,
          name: item.name,
          url: item.url,
          category: item.category,
          audience: item.audience,
          cost: item.cost,
          nigeriaFocus: item.nigeriaFocus,
          description: item.description,
          tags: item.tags || [],
          featured: field === 'featured' ? !item.featured : item.featured,
          published: field === 'published' ? !item.published : item.published,
        },
        item.id
      );
      flash(
        field === 'published'
          ? `${item.name} is now ${!item.published ? 'live' : 'hidden (draft)'}.`
          : `${item.name} ${!item.featured ? 'featured' : 'unfeatured'}.`
      );
      await onRefresh();
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleImportStarter = async () => {
    setImporting(true);
    try {
      const added = await importStarterPlatforms(platforms);
      flash(
        added > 0
          ? `Imported ${added} verified platforms into Firestore.`
          : 'All starter platforms are already saved in Firestore.'
      );
      await onRefresh();
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setImporting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deletePlatformById(deleteTarget.id, deleteTarget.name);
      flash(`Removed "${deleteTarget.name}".`);
      setDeleteTarget(null);
      await onRefresh();
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setDeleting(false);
    }
  };

  const liveCount = platforms.filter((p) => p.published).length;
  const featuredCount = platforms.filter((p) => p.featured).length;

  return (
    <div className="space-y-6">
      {/* Header & Summary */}
      <div className="bg-white border border-[#E3E0D8] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#171C19]">
            Essential Platforms Directory
          </h2>
          <p className="text-xs text-[#525C55] mt-1">
            {platforms.length} saved in database ({liveCount} live · {featuredCount} featured)
            {missingStarterCount > 0
              ? ` · ${missingStarterCount} verified starter platforms ready to import for editing`
              : ' · All verified starter platforms imported'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {missingStarterCount > 0 && (
            <button
              type="button"
              disabled={importing}
              onClick={() => void handleImportStarter()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-[#134E2E] text-[#134E2E] bg-white hover:bg-[#F2F5F2] disabled:opacity-60 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {importing ? 'Importing...' : `Import ${missingStarterCount} Starter Platforms`}
            </button>
          )}
          <button
            type="button"
            onClick={() => openEditor()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Post New Platform
          </button>
        </div>
      </div>

      {/* Editor Form */}
      {editing && (
        <form onSubmit={handleSave} className="bg-white border border-[#134E2E] p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#ECE9E1]">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#171C19]">
                {editing.id ? 'Edit Platform Listing' : 'Post New Platform to Resources Page'}
              </h3>
              <p className="text-[11px] text-[#525C55]">
                Verified external links appear immediately in the Resources &rarr; Important Platforms directory.
              </p>
            </div>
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
            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Platform Name *
              </label>
              <input
                required
                minLength={2}
                maxLength={160}
                value={editing.name || ''}
                onChange={(e) => setEditing((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. GlobalGiving"
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Official URL (https://...) *
              </label>
              <input
                required
                type="url"
                value={editing.url || ''}
                onChange={(e) => setEditing((p) => ({ ...p, url: e.target.value }))}
                placeholder="https://www.example.org/"
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">Category</label>
              <select
                value={editing.category || 'Grant & Donor Portals'}
                onChange={(e) =>
                  setEditing((p) => ({ ...p, category: e.target.value as PlatformCategory }))
                }
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm bg-white"
              >
                {PLATFORM_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Who It Helps (Audience) *
              </label>
              <input
                required
                maxLength={160}
                value={editing.audience || ''}
                onChange={(e) => setEditing((p) => ({ ...p, audience: e.target.value }))}
                placeholder="e.g. Grassroots NGOs & CBOs"
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">Access</label>
              <select
                value={editing.cost || 'Free'}
                onChange={(e) =>
                  setEditing((p) => ({ ...p, cost: e.target.value as PlatformCost }))
                }
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm bg-white"
              >
                {COST_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Description *
              </label>
              <textarea
                required
                minLength={5}
                maxLength={800}
                rows={3}
                value={editing.description || ''}
                onChange={(e) => setEditing((p) => ({ ...p, description: e.target.value }))}
                placeholder="Explain what users can find or do on this platform..."
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Tags (comma-separated)
              </label>
              <input
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="grants, fundraising, nigeria, free"
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-5 text-xs text-[#3F4842]">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editing.nigeriaFocus)}
                  onChange={(e) => setEditing((p) => ({ ...p, nigeriaFocus: e.target.checked }))}
                />
                Nigeria-focused
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editing.featured)}
                  onChange={(e) => setEditing((p) => ({ ...p, featured: e.target.checked }))}
                />
                Featured
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.published !== false}
                  onChange={(e) => setEditing((p) => ({ ...p, published: e.target.checked }))}
                />
                Published (live)
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 text-xs font-semibold border border-[#D4CFC4] text-[#525C55] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving...' : editing.id ? 'Save Changes' : 'Publish Platform'}
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter Bar */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="flex items-center flex-1 bg-white border border-[#D4CFC4] px-3 focus-within:border-[#134E2E]">
          <Search className="w-4 h-4 text-[#758079] mr-2 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search saved platforms by name, URL, audience, or tag..."
            className="w-full py-2 text-xs bg-transparent focus:outline-none"
          />
        </div>
        <select
          aria-label="Filter platforms by category"
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value as 'All' | PlatformCategory)}
          className="px-3 py-2 text-xs bg-white border border-[#D4CFC4]"
        >
          <option value="All">All categories</option>
          {PLATFORM_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter platforms by status"
          value={visFilter}
          onChange={(e) => setVisFilter(e.target.value as 'all' | 'live' | 'draft')}
          className="px-3 py-2 text-xs bg-white border border-[#D4CFC4]"
        >
          <option value="all">All statuses</option>
          <option value="live">Live only</option>
          <option value="draft">Hidden / Draft</option>
        </select>
      </div>

      {/* Table / List */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E3E0D8] p-10 text-center space-y-3">
          <Globe className="w-6 h-6 text-[#525C55] mx-auto" />
          <p className="text-sm text-[#525C55]">
            {platforms.length === 0
              ? 'No platforms saved to Firestore yet. Click "Import Starter Platforms" to load 31 verified portals, or post a custom platform.'
              : 'No platforms match your current filter.'}
          </p>
        </div>
      ) : (
        <div className="bg-white border border-[#E3E0D8] overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[680px]">
            <thead className="bg-[#FAF9F6] border-b border-[#E3E0D8] text-[11px] uppercase tracking-wider text-[#525C55]">
              <tr>
                <th className="p-3">Platform</th>
                <th className="p-3">Category</th>
                <th className="p-3">Access</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE9E1]">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-[#FAF9F6]">
                  <td className="p-3 max-w-xs">
                    <div className="flex items-center gap-1.5 font-semibold text-[#171C19]">
                      <span>{p.name}</span>
                      {p.featured && <Star className="w-3 h-3 text-[#A16207] fill-[#A16207]" />}
                    </div>
                    <a
                      href={p.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] text-[#134E2E] hover:underline inline-flex items-center gap-1 truncate max-w-[260px]"
                    >
                      {p.url.replace(/^https?:\/\/(www\.)?/, '')}
                      <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                    </a>
                  </td>
                  <td className="p-3 text-[#3F4842]">{p.category}</td>
                  <td className="p-3 text-[#525C55]">
                    {p.cost}
                    {p.nigeriaFocus ? ' · Nigeria' : ''}
                  </td>
                  <td className="p-3">
                    <span className={p.published ? 'text-[#134E2E] font-medium' : 'text-[#758079]'}>
                      {p.published ? 'Live' : 'Hidden'}
                    </span>
                  </td>
                  <td className="p-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        title={p.featured ? 'Remove featured' : 'Mark featured'}
                        onClick={() => void handleQuickToggle(p, 'featured')}
                        className="p-1 text-[#525C55] hover:text-[#A16207] cursor-pointer"
                      >
                        <Star className={`w-3.5 h-3.5 ${p.featured ? 'fill-[#A16207] text-[#A16207]' : ''}`} />
                      </button>
                      <button
                        type="button"
                        title={p.published ? 'Hide from public' : 'Publish live'}
                        onClick={() => void handleQuickToggle(p, 'published')}
                        className="p-1 text-[#525C55] hover:text-[#134E2E] cursor-pointer"
                      >
                        {p.published ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        title="Edit platform"
                        onClick={() => openEditor(p)}
                        className="p-1 text-[#134E2E] hover:opacity-75 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Delete platform"
                        onClick={() => setDeleteTarget(p)}
                        className="p-1 text-[#991B1B] hover:opacity-75 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmActionModal
        open={Boolean(deleteTarget)}
        title="Delete Platform Listing"
        message={
          deleteTarget
            ? `Remove "${deleteTarget.name}" from the database? If it is one of the starter platforms, you can re-import it later.`
            : ''
        }
        confirmLabel="Delete"
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
