import React, { useMemo, useState } from 'react';
import { Copy, Eye, EyeOff, Plus, Search, Trash2 } from 'lucide-react';
import type { AnnouncementItem } from '../types';
import {
  deleteAnnouncementById,
  saveAnnouncement,
  updateAnnouncement,
} from '../lib/firestoreService';
import { ConfirmActionModal } from './ConfirmActionModal';
import { MarkdownEditor } from './MarkdownEditor';
import { MarkdownView } from './MarkdownView';

interface AdminCmsPostsTabProps {
  announcements: AnnouncementItem[];
  flash: (msg: string) => void;
  onRefresh: () => Promise<void>;
}

const KIND_LABELS: Record<AnnouncementItem['kind'], string> = {
  banner: 'Top Site Banner',
  notice: 'Home Notice / Update',
  faq: 'About Page FAQ',
};

const KIND_HINTS: Record<AnnouncementItem['kind'], string> = {
  banner: 'Shown in the slim dark-green strip at the very top of the Home page.',
  notice: 'Shown in the Latest Updates & Announcements section on the Home page.',
  faq: 'Shown in the Frequently Asked Questions section on the About page.',
};

export function AdminCmsPostsTab({
  announcements,
  flash,
  onRefresh,
}: AdminCmsPostsTabProps) {
  const [kindFilter, setKindFilter] = useState<'all' | AnnouncementItem['kind']>('all');
  const [visFilter, setVisFilter] = useState<'all' | 'active' | 'hidden'>('all');
  const [search, setSearch] = useState('');

  const [editing, setEditing] = useState<Partial<AnnouncementItem> | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<AnnouncementItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return announcements.filter((a) => {
      if (kindFilter !== 'all' && a.kind !== kindFilter) return false;
      if (visFilter === 'active' && !a.active) return false;
      if (visFilter === 'hidden' && a.active) return false;
      if (q) {
        const hay = `${a.title} ${a.body} ${a.kind}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [announcements, kindFilter, visFilter, search]);

  const counts = useMemo(
    () => ({
      total: announcements.length,
      banners: announcements.filter((a) => a.kind === 'banner' && a.active).length,
      notices: announcements.filter((a) => a.kind === 'notice' && a.active).length,
      faqs: announcements.filter((a) => a.kind === 'faq' && a.active).length,
      hidden: announcements.filter((a) => !a.active).length,
    }),
    [announcements]
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.title?.trim() || editing.title.trim().length < 2) {
      setFormError('Title must be at least 2 characters.');
      return;
    }
    if (!editing?.body?.trim()) {
      setFormError('Post body is required.');
      return;
    }
    setFormError('');
    setSaving(true);
    try {
      const payload = {
        kind: (editing.kind as AnnouncementItem['kind']) || 'notice',
        title: editing.title.trim().slice(0, 200),
        body: editing.body.trim().slice(0, 1500),
        active: editing.active ?? true,
      };
      if (editing.id) {
        await updateAnnouncement(editing.id, payload);
        flash('Post updated.');
      } else {
        await saveAnnouncement(payload);
        flash('Post published.');
      }
      setEditing(null);
      await onRefresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save post.');
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = (a: AnnouncementItem) => {
    setFormError('');
    setEditing({
      kind: a.kind,
      title: `${a.title} (Copy)`.slice(0, 200),
      body: a.body,
      active: false,
    });
    flash('Loaded copy as hidden draft.');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#171C19]">
            Content, Notices &amp; FAQs
          </h2>
          <p className="text-xs text-[#525C55] mt-0.5">
            Manage live site-wide banners, Home page announcements, and About page FAQs with instant placement preview.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setFormError('');
            setEditing({ kind: 'notice', title: '', body: '', active: true });
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> New Post
        </button>
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          ['Total Posts', counts.total],
          ['Live Banners', counts.banners],
          ['Live Notices', counts.notices],
          ['Live FAQs', counts.faqs],
          ['Hidden Drafts', counts.hidden],
        ].map(([label, val]) => (
          <div key={String(label)} className="bg-white border border-[#E3E0D8] px-4 py-3">
            <p className="text-[11px] text-[#525C55]">{label}</p>
            <p className="font-mono text-lg font-semibold tabular-nums text-[#171C19]">{val}</p>
          </div>
        ))}
      </div>

      {/* Editor with Live Website Placement Preview */}
      {editing && (
        <form onSubmit={handleSave} className="bg-white border border-[#134E2E] p-6 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-[#ECE9E1]">
            <h3 className="font-display text-lg font-semibold text-[#171C19]">
              {editing.id ? 'Edit Post' : 'Create New Post'}
            </h3>
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setFormError('');
              }}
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Placement Type
              </label>
              <select
                value={editing.kind || 'notice'}
                onChange={(e) =>
                  setEditing((p) => ({
                    ...p,
                    kind: e.target.value as AnnouncementItem['kind'],
                  }))
                }
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm bg-white"
              >
                <option value="notice">Home Notice / Update</option>
                <option value="banner">Top Site Banner</option>
                <option value="faq">About Page FAQ</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <div className="flex justify-between text-[11px] text-[#525C55] mb-1">
                <span className="font-medium">
                  {editing.kind === 'faq' ? 'Question *' : 'Headline / Title *'}
                </span>
                <span className="font-mono tabular-nums">{(editing.title || '').length}/200</span>
              </div>
              <input
                required
                minLength={2}
                maxLength={200}
                placeholder={
                  editing.kind === 'faq'
                    ? 'e.g. How are opportunities verified?'
                    : 'e.g. Q1 2027 Grant Clinic Registration Open'
                }
                value={editing.title || ''}
                onChange={(e) => setEditing((p) => ({ ...p, title: e.target.value }))}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <p className="text-[11px] text-[#134E2E] bg-[#F2F5F2] px-3 py-2">
            <strong>Where it appears:</strong>{' '}
            {KIND_HINTS[(editing.kind as AnnouncementItem['kind']) || 'notice']}
          </p>

          <MarkdownEditor
            label={editing.kind === 'faq' ? 'Answer' : 'Message Body'}
            value={editing.body || ''}
            onChange={(val) => setEditing((p) => ({ ...p, body: val }))}
            maxLength={1500}
            rows={4}
            compact
            placeholder={
              editing.kind === 'faq'
                ? 'Write a clear, helpful answer (links & bold supported)...'
                : 'Write your update or announcement (links & bold supported)...'
            }
          />

          {/* Live Website Placement Preview */}
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#525C55]">
              Live Website Placement Preview
            </p>
            {editing.kind === 'banner' ? (
              <div className="bg-[#134E2E] text-white text-xs py-2.5 px-5 text-center">
                <strong className="font-semibold">
                  {editing.title?.trim() || 'Banner headline'}:
                </strong>{' '}
                {editing.body?.trim() || 'Your short site-wide announcement appears here.'}
              </div>
            ) : editing.kind === 'faq' ? (
              <div className="border-y border-[#E3E0D8] bg-[#FCFBF8] px-5 py-4">
                <h4 className="font-display text-lg font-semibold text-[#171C19] mb-1">
                  {editing.title?.trim() || 'Your FAQ question'}
                </h4>
                <MarkdownView
                  content={editing.body?.trim() || 'Your formatted answer appears here.'}
                  className="text-sm text-[#525C55]"
                />
              </div>
            ) : (
              <div className="border border-[#E3E0D8] bg-[#FCFBF8] p-5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#134E2E] mb-1">
                  Announcement
                </p>
                <h4 className="font-display text-lg font-semibold text-[#171C19] mb-1.5">
                  {editing.title?.trim() || 'Your announcement headline'}
                </h4>
                <MarkdownView
                  content={editing.body?.trim() || 'Your announcement details appear here.'}
                  className="text-sm"
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#ECE9E1]">
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={editing.active ?? true}
                onChange={(e) => setEditing((p) => ({ ...p, active: e.target.checked }))}
                className="accent-[#134E2E]"
              />
              Visible live on the website
            </label>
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
                {saving ? 'Saving...' : editing.id ? 'Save Changes' : 'Publish Post'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(
            [
              ['all', 'All'],
              ['banner', 'Top Banners'],
              ['notice', 'Notices'],
              ['faq', 'FAQs'],
            ] as ['all' | AnnouncementItem['kind'], string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setKindFilter(id)}
              className={`px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                kindFilter === id
                  ? 'bg-[#134E2E] text-white'
                  : 'bg-white border border-[#E3E0D8] text-[#525C55] hover:border-[#134E2E]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center bg-white border border-[#D4CFC4] px-2.5">
            <Search className="w-3.5 h-3.5 text-[#758079] mr-1.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search posts..."
              className="py-1.5 text-xs bg-transparent focus:outline-none w-36"
            />
          </div>
          <select
            aria-label="Filter posts by visibility"
            value={visFilter}
            onChange={(e) => setVisFilter(e.target.value as 'all' | 'active' | 'hidden')}
            className="border border-[#D4CFC4] bg-white px-2.5 py-1.5 text-xs"
          >
            <option value="all">All status</option>
            <option value="active">Live</option>
            <option value="hidden">Hidden</option>
          </select>
        </div>
      </div>

      {/* Posts List */}
      <div className="divide-y divide-[#ECE9E1] bg-white border border-[#E3E0D8]">
        {filtered.length === 0 ? (
          <p className="p-8 text-xs text-center text-[#525C55]">
            No posts match your current filters.
          </p>
        ) : (
          filtered.map((a) => (
            <div
              key={a.id}
              className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 text-xs hover:bg-[#FCFBF8]"
            >
              <div className="space-y-1 max-w-2xl">
                <p className="text-[#134E2E] font-semibold uppercase tracking-wide text-[10px]">
                  {KIND_LABELS[a.kind]} · {a.active ? 'Live' : 'Hidden'}
                </p>
                <p className="font-display font-semibold text-base text-[#171C19]">{a.title}</p>
                <p className="text-[#3F4842] leading-relaxed line-clamp-3">{a.body}</p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={async () => {
                    await updateAnnouncement(a.id, {
                      kind: a.kind,
                      title: a.title,
                      body: a.body,
                      active: !a.active,
                    });
                    flash(a.active ? `Hidden "${a.title}".` : `Published "${a.title}" live.`);
                    await onRefresh();
                  }}
                  className={`inline-flex items-center gap-1 font-semibold cursor-pointer ${
                    a.active ? 'text-[#134E2E]' : 'text-[#758079]'
                  }`}
                >
                  {a.active ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  {a.active ? 'Live' : 'Hidden'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDuplicate(a)}
                  title="Duplicate as hidden draft"
                  className="text-[#525C55] hover:text-[#134E2E] cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFormError('');
                    setEditing(a);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="text-[#134E2E] font-semibold cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(a)}
                  className="text-[#991B1B] cursor-pointer"
                  title="Delete post"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <ConfirmActionModal
        open={Boolean(deleteTarget)}
        title="Delete Post?"
        message={`This permanently removes "${deleteTarget?.title || ''}" from your website content.`}
        confirmLabel="Delete Post"
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setDeleting(true);
          try {
            await deleteAnnouncementById(deleteTarget.id, deleteTarget.title);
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
