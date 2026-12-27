import React, { useMemo, useState } from 'react';
import {
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  RESOURCE_CATEGORIES,
  type ResourceCategory,
  type ResourceItem,
} from '../types';
import { auth } from '../lib/firebase';
import { deleteResourceById, saveResource, slugify } from '../lib/firestoreService';
import { ConfirmActionModal } from './ConfirmActionModal';
import { MarkdownEditor, type MarkdownTemplate } from './MarkdownEditor';

export interface UploadedCmsFile {
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  resourceType: 'PDF' | 'DOCX' | 'XLSX' | 'Guide';
  uploadedBy: string;
  uploadedAt: string;
  url: string;
}

interface AdminCmsResourcesTabProps {
  resources: ResourceItem[];
  uploadedFiles: UploadedCmsFile[];
  onUploadedFilesChange: React.Dispatch<React.SetStateAction<UploadedCmsFile[]>>;
  flash: (msg: string) => void;
  onRefresh: () => Promise<void>;
}

const RESOURCE_TEMPLATES: MarkdownTemplate[] = [
  {
    label: 'Concept Note Template',
    content: `## 1. Project Summary
- **Organisation:** [Insert NGO Name]
- **Location (State / LGA):** [Insert Location]
- **Duration:** [e.g., 12 months]
- **Requested Funding:** [Amount & Currency]

## 2. Problem Statement
Describe the community challenge with brief local evidence or beneficiary consultation insights.

## 3. Project Goal & Objectives
1. **Objective 1:** [Measurable change]
2. **Objective 2:** [Measurable change]

## 4. Key Activities & Target Beneficiaries
- Activity 1: ...
- Activity 2: ...

## 5. Monitoring & Sustainability
Explain how you will track results and sustain outcomes after funding ends.`,
  },
  {
    label: 'Safeguarding Policy Checklist',
    content: `## Purpose & Scope
This policy protects children, vulnerable adults, staff, and community members from abuse, exploitation, or harm across all activities.

## Core Commitments
- [ ] Code of Conduct signed by all staff, volunteers, and board members
- [ ] Named Safeguarding Focal Point with clear reporting channel
- [ ] Confidential complaint and survivor-centred referral procedure
- [ ] Safe recruitment checks for staff and consultants
- [ ] Annual refresher training for project teams`,
  },
  {
    label: 'M&E Indicator Matrix',
    content: `## Results & Indicator Matrix

| Objective / Output | Indicator | Baseline | Target | Data Source | Frequency |
| --- | --- | --- | --- | --- | --- |
| Output 1: Community training | # of participants completing training | 0 | 120 | Attendance sheets | Quarterly |
| Output 2: Dialogue sessions | # of peace/townhall meetings held | 0 | 6 | Meeting reports | Bi-annually |`,
  },
  {
    label: 'Donor Report Outline',
    content: `## Executive Summary
Highlight headline achievements, total beneficiaries reached, and key lessons learned during this reporting period.

## Progress Against Planned Activities
- **Completed:** ...
- **In Progress:** ...
- **Delayed (with mitigation plan):** ...

## Financial Summary
Include total budget, expenditure to date, variance notes, and supporting voucher status.`,
  },
];

function isImageUrl(url?: string, mimeType?: string): boolean {
  if (mimeType && mimeType.startsWith('image/')) return true;
  if (!url) return false;
  return /\.(png|jpe?g|webp)(\?.*)?$/i.test(url);
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function AdminCmsResourcesTab({
  resources,
  uploadedFiles,
  onUploadedFilesChange,
  flash,
  onRefresh,
}: AdminCmsResourcesTabProps) {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<'All' | ResourceCategory>('All');
  const [typeFilter, setTypeFilter] = useState<'All' | 'PDF' | 'DOCX' | 'XLSX' | 'Guide'>('All');
  const [visFilter, setVisFilter] = useState<'all' | 'published' | 'draft' | 'featured'>('all');

  const [editing, setEditing] = useState<Partial<ResourceItem> | null>(null);
  const [tagsText, setTagsText] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [showLibraryPicker, setShowLibraryPicker] = useState(false);

  const [fileSearch, setFileSearch] = useState('');
  const [fileKindFilter, setFileKindFilter] = useState<'all' | 'docs' | 'sheets' | 'images'>('all');

  const [deleteResourceTarget, setDeleteResourceTarget] = useState<ResourceItem | null>(null);
  const [deleteFileTarget, setDeleteFileTarget] = useState<UploadedCmsFile | null>(null);
  const [busyDelete, setBusyDelete] = useState(false);

  const openEditor = (res?: Partial<ResourceItem>) => {
    setUploadError('');
    setFormError('');
    setShowLibraryPicker(false);
    if (res) {
      setEditing(res);
      setTagsText((res.tags || []).join(', '));
    } else {
      setEditing({
        category: 'Project Management',
        fileType: 'PDF',
        author: 'CCAPAD',
        language: 'English',
        publicationDate: new Date().toISOString().slice(0, 10),
        published: true,
        featured: false,
        isDemo: false,
      });
      setTagsText('');
    }
  };

  // Map uploaded file URL -> resources using it (prevents accidental broken links)
  const fileUsageMap = useMemo(() => {
    const map = new Map<string, ResourceItem[]>();
    for (const f of uploadedFiles) {
      const usedBy = resources.filter(
        (r) =>
          Boolean(r.externalUrl) &&
          (r.externalUrl === f.url || r.externalUrl?.endsWith(`/api/cms/uploads/${f.filename}`))
      );
      map.set(f.filename, usedBy);
    }
    return map;
  }, [uploadedFiles, resources]);

  const totalStorageBytes = useMemo(
    () => uploadedFiles.reduce((acc, f) => acc + (f.size || 0), 0),
    [uploadedFiles]
  );

  const filteredResources = useMemo(() => {
    const q = search.trim().toLowerCase();
    return resources.filter((r) => {
      if (catFilter !== 'All' && r.category !== catFilter) return false;
      if (typeFilter !== 'All' && r.fileType !== typeFilter) return false;
      if (visFilter === 'published' && !r.published) return false;
      if (visFilter === 'draft' && r.published) return false;
      if (visFilter === 'featured' && !r.featured) return false;
      if (q) {
        const hay = `${r.title} ${r.author} ${r.category} ${r.description} ${(r.tags || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [resources, search, catFilter, typeFilter, visFilter]);

  const filteredFiles = useMemo(() => {
    const q = fileSearch.trim().toLowerCase();
    return uploadedFiles.filter((f) => {
      if (fileKindFilter === 'images' && !f.mimeType.startsWith('image/')) return false;
      if (fileKindFilter === 'docs' && f.resourceType !== 'PDF' && f.resourceType !== 'DOCX') {
        return false;
      }
      if (fileKindFilter === 'sheets' && f.resourceType !== 'XLSX') return false;
      if (q && !f.originalName.toLowerCase().includes(q) && !f.resourceType.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [uploadedFiles, fileSearch, fileKindFilter]);

  const handleUploadFile = async (file: File) => {
    setUploadError('');
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('File exceeds the 10 MB upload limit.');
      return;
    }
    setUploadingFile(true);
    try {
      const idToken = await auth.currentUser?.getIdToken();
      if (!idToken) throw new Error('Please sign in again to upload files.');
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Could not read file.'));
        reader.readAsDataURL(file);
      });
      const res = await fetch('/api/cms/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          originalName: file.name,
          base64Data,
        }),
      });
      const data = (await res.json()) as { file?: UploadedCmsFile; error?: string };
      if (!res.ok || !data.file) throw new Error(data.error || 'Upload failed.');
      const uploaded = data.file;
      onUploadedFilesChange((prev) => [uploaded, ...prev]);
      setEditing((p) => ({
        ...(p || {
          category: 'Project Management',
          author: 'CCAPAD',
          language: 'English',
          publicationDate: new Date().toISOString().slice(0, 10),
          published: true,
          featured: false,
        }),
        externalUrl: uploaded.url,
        fileType: uploaded.resourceType,
        title: p?.title?.trim()
          ? p.title
          : file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim(),
      }));
      flash(`Uploaded "${uploaded.originalName}" — ready to attach or publish.`);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'File upload failed.');
    } finally {
      setUploadingFile(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.title?.trim()) {
      setFormError('Resource title is required.');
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
      await saveResource(
        {
          slug: slugify(editing.slug || editing.title),
          title: editing.title.trim().slice(0, 200),
          category: (editing.category as ResourceCategory) || 'Project Management',
          description: (editing.description || '').trim().slice(0, 1500),
          author: (editing.author || 'CCAPAD').trim().slice(0, 180),
          fileType: editing.fileType || 'PDF',
          contentMarkdown: (editing.contentMarkdown || editing.description || '').slice(0, 15000),
          externalUrl: (editing.externalUrl || '').trim(),
          tags,
          language: (editing.language || 'English').trim().slice(0, 40),
          publicationDate: editing.publicationDate || new Date().toISOString().slice(0, 10),
          featured: Boolean(editing.featured),
          published: editing.published ?? true,
          isDemo: false,
        },
        editing.id
      );
      setEditing(null);
      setUploadError('');
      flash(editing.id ? 'Resource updated.' : 'Resource published to the website.');
      await onRefresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save resource.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickPatch = async (
    r: ResourceItem,
    patch: Partial<Pick<ResourceItem, 'published' | 'featured'>>
  ) => {
    const { id, createdAt: _cAt, updatedAt: _uAt, ...rest } = r;
    await saveResource(
      {
        ...rest,
        published: patch.published ?? r.published,
        featured: patch.featured ?? r.featured,
      },
      id
    );
    flash(`Updated "${r.title}".`);
    await onRefresh();
  };

  const handleDuplicate = (r: ResourceItem) => {
    openEditor({
      ...r,
      id: undefined,
      title: `${r.title} (Copy)`,
      slug: `${r.slug}-copy-${Date.now().toString().slice(-4)}`,
      published: false,
      featured: false,
    });
    flash('Loaded copy into editor as a draft.');
  };

  const deleteFileUsageCount = deleteFileTarget
    ? fileUsageMap.get(deleteFileTarget.filename)?.length || 0
    : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#171C19]">
            Resources &amp; Media Library
          </h2>
          <p className="text-xs text-[#525C55] mt-0.5">
            Drag and drop PDFs, Word docs, spreadsheets, slide decks, or images — or write formatted NGO guides.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openEditor()}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> New Resource / Upload
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          ['Total Resources', resources.length],
          ['Published', resources.filter((r) => r.published).length],
          ['Featured', resources.filter((r) => r.featured).length],
          ['Uploaded Files', uploadedFiles.length],
          ['Storage Used', formatBytes(totalStorageBytes)],
        ].map(([label, val]) => (
          <div key={String(label)} className="bg-white border border-[#E3E0D8] px-4 py-3">
            <p className="text-[11px] text-[#525C55]">{label}</p>
            <p className="font-mono text-lg font-semibold tabular-nums text-[#171C19]">{val}</p>
          </div>
        ))}
      </div>

      {/* Resource Editor */}
      {editing && (
        <form onSubmit={handleSave} className="bg-white border border-[#134E2E] p-6 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-[#ECE9E1]">
            <h3 className="font-display text-lg font-semibold text-[#171C19]">
              {editing.id ? 'Edit Resource' : 'Publish New Resource'}
            </h3>
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setUploadError('');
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

          {/* Drag & Drop File Upload + Library Picker */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              const f = e.dataTransfer.files?.[0];
              if (f) void handleUploadFile(f);
            }}
            className={`border border-dashed p-5 transition-colors space-y-3 ${
              dragOver
                ? 'border-[#134E2E] bg-[#EEF4F0]'
                : 'border-[#134E2E]/50 bg-[#FAF9F6]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-[#171C19]">
                  Drag &amp; drop a file here, or choose from your device
                </p>
                <p className="text-[11px] text-[#525C55]">
                  PDF, DOC/DOCX, XLS/XLSX, PPT/PPTX, CSV, TXT, MD, PNG, JPG, WEBP · Max 10 MB
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {uploadedFiles.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowLibraryPicker((s) => !s)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-[#134E2E] text-[#134E2E] bg-white hover:bg-[#F2F5F2] cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    {showLibraryPicker ? 'Hide Library' : 'Pick from Library'}
                  </button>
                )}
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] cursor-pointer whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingFile ? 'Uploading...' : 'Choose File'}
                  <input
                    type="file"
                    className="sr-only"
                    disabled={uploadingFile}
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.csv,.txt,.md,.png,.jpg,.jpeg,.webp"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleUploadFile(f);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            </div>

            {showLibraryPicker && uploadedFiles.length > 0 && (
              <div className="border border-[#D4CFC4] bg-white max-h-48 overflow-y-auto divide-y divide-[#ECE9E1]">
                {uploadedFiles.map((f) => (
                  <div
                    key={f.filename}
                    className="px-3 py-2 flex items-center justify-between gap-3 text-xs hover:bg-[#FAF9F6]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {f.mimeType.startsWith('image/') ? (
                        <img
                          src={f.url}
                          alt={f.originalName}
                          className="w-7 h-7 object-cover border border-[#E3E0D8] shrink-0"
                        />
                      ) : (
                        <FileText className="w-4 h-4 text-[#134E2E] shrink-0" />
                      )}
                      <span className="truncate font-medium text-[#171C19]">{f.originalName}</span>
                      <span className="text-[11px] text-[#525C55] shrink-0">
                        {formatBytes(f.size)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditing((p) => ({
                          ...(p || {}),
                          externalUrl: f.url,
                          fileType: f.resourceType,
                        }));
                        setShowLibraryPicker(false);
                        flash(`Attached "${f.originalName}".`);
                      }}
                      className="text-[11px] font-semibold text-[#134E2E] hover:underline shrink-0 cursor-pointer"
                    >
                      Attach
                    </button>
                  </div>
                ))}
              </div>
            )}

            {uploadError && <p className="text-xs text-[#991B1B] font-medium">{uploadError}</p>}

            {editing.externalUrl && (
              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#E3E0D8]">
                {isImageUrl(editing.externalUrl) && (
                  <img
                    src={editing.externalUrl}
                    alt="Attached preview"
                    className="w-16 h-12 object-cover border border-[#D4CFC4] bg-white"
                  />
                )}
                <p className="text-[11px] text-[#134E2E] break-all flex-1">
                  <strong>Attached:</strong> {editing.externalUrl}
                </p>
                <button
                  type="button"
                  onClick={() => setEditing((p) => ({ ...p, externalUrl: '' }))}
                  className="text-[11px] text-[#991B1B] hover:underline cursor-pointer"
                >
                  Clear
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Resource Title *
              </label>
              <input
                required
                minLength={3}
                maxLength={200}
                placeholder="e.g. Grassroots NGO Safeguarding Policy Template"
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
                placeholder="safeguarding-policy-template"
                value={editing.slug || ''}
                onChange={(e) => setEditing((p) => ({ ...p, slug: e.target.value }))}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">Category</label>
              <select
                value={editing.category || 'Project Management'}
                onChange={(e) =>
                  setEditing((p) => ({ ...p, category: e.target.value as ResourceCategory }))
                }
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm bg-white"
              >
                {RESOURCE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">Format</label>
              <select
                value={editing.fileType || 'PDF'}
                onChange={(e) =>
                  setEditing((p) => ({
                    ...p,
                    fileType: e.target.value as 'PDF' | 'DOCX' | 'XLSX' | 'Guide',
                  }))
                }
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm bg-white"
              >
                <option value="PDF">PDF</option>
                <option value="DOCX">DOCX</option>
                <option value="XLSX">XLSX</option>
                <option value="Guide">Guide</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Author / Organisation
              </label>
              <input
                maxLength={180}
                value={editing.author || ''}
                onChange={(e) => setEditing((p) => ({ ...p, author: e.target.value }))}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">Language</label>
              <input
                maxLength={40}
                placeholder="English, Hausa, Pidgin..."
                value={editing.language || 'English'}
                onChange={(e) => setEditing((p) => ({ ...p, language: e.target.value }))}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Publication Date
              </label>
              <input
                type="date"
                value={editing.publicationDate || ''}
                onChange={(e) => setEditing((p) => ({ ...p, publicationDate: e.target.value }))}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#525C55] mb-1">
                Tags (comma-separated, max 10)
              </label>
              <input
                placeholder="proposal, budget, safeguarding"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#525C55] mb-1">
              External Download URL (optional if file uploaded above)
            </label>
            <input
              type="url"
              placeholder="https://..."
              value={editing.externalUrl || ''}
              onChange={(e) => setEditing((p) => ({ ...p, externalUrl: e.target.value }))}
              className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <div className="flex justify-between text-[11px] text-[#525C55] mb-1">
              <span className="font-medium">Card Summary</span>
              <span className="font-mono tabular-nums">{(editing.description || '').length}/1500</span>
            </div>
            <textarea
              rows={2}
              maxLength={1500}
              placeholder="Short summary shown on the Resource Centre card..."
              value={editing.description || ''}
              onChange={(e) => setEditing((p) => ({ ...p, description: e.target.value }))}
              className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
            />
          </div>

          <MarkdownEditor
            label="Inline Guide / Template Content"
            value={editing.contentMarkdown || ''}
            onChange={(val) => setEditing((p) => ({ ...p, contentMarkdown: val }))}
            maxLength={15000}
            rows={8}
            templates={RESOURCE_TEMPLATES}
            placeholder="Write a full guide, checklist, or editable template (Markdown supported)..."
          />

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#ECE9E1]">
            <div className="flex flex-wrap gap-5 text-xs">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.published ?? true}
                  onChange={(e) => setEditing((p) => ({ ...p, published: e.target.checked }))}
                  className="accent-[#134E2E]"
                />
                Published on site
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.featured ?? false}
                  onChange={(e) => setEditing((p) => ({ ...p, featured: e.target.checked }))}
                  className="accent-[#134E2E]"
                />
                Featured on Home Page
              </label>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setUploadError('');
                }}
                className="px-4 py-2 text-xs border border-[#D4CFC4] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={uploadingFile || saving}
                className="px-5 py-2 text-xs font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Saving...' : editing.id ? 'Save Changes' : 'Publish Resource'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Resource Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="sm:col-span-5 flex items-center bg-white border border-[#D4CFC4] px-3">
          <Search className="w-3.5 h-3.5 text-[#758079] mr-2 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search resources by title, author, or tag..."
            className="w-full py-2 text-xs bg-transparent focus:outline-none"
          />
        </div>
        <select
          aria-label="Filter resources by category"
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value as 'All' | ResourceCategory)}
          className="sm:col-span-3 border border-[#D4CFC4] bg-white px-2.5 py-2 text-xs"
        >
          <option value="All">All categories</option>
          {RESOURCE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter resources by format"
          value={typeFilter}
          onChange={(e) =>
            setTypeFilter(e.target.value as 'All' | 'PDF' | 'DOCX' | 'XLSX' | 'Guide')
          }
          className="sm:col-span-2 border border-[#D4CFC4] bg-white px-2.5 py-2 text-xs"
        >
          <option value="All">All formats</option>
          <option value="PDF">PDF</option>
          <option value="DOCX">DOCX</option>
          <option value="XLSX">XLSX</option>
          <option value="Guide">Guide</option>
        </select>
        <select
          aria-label="Filter resources by visibility"
          value={visFilter}
          onChange={(e) =>
            setVisFilter(e.target.value as 'all' | 'published' | 'draft' | 'featured')
          }
          className="sm:col-span-2 border border-[#D4CFC4] bg-white px-2.5 py-2 text-xs"
        >
          <option value="all">All visibility</option>
          <option value="published">Published</option>
          <option value="draft">Drafts</option>
          <option value="featured">Featured</option>
        </select>
      </div>

      {/* Resources Table */}
      <div className="divide-y divide-[#ECE9E1] bg-white border border-[#E3E0D8]">
        {filteredResources.length === 0 ? (
          <p className="p-8 text-xs text-center text-[#525C55]">
            No resources match your current filters.
          </p>
        ) : (
          filteredResources.map((r) => (
            <div
              key={r.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs hover:bg-[#FCFBF8]"
            >
              <div className="flex items-start gap-3 min-w-0">
                {r.externalUrl && isImageUrl(r.externalUrl) ? (
                  <img
                    src={r.externalUrl}
                    alt={r.title}
                    className="w-12 h-10 object-cover border border-[#E3E0D8] shrink-0"
                  />
                ) : (
                  <div className="w-10 h-10 bg-[#F2F5F2] border border-[#E3E0D8] flex items-center justify-center text-[#134E2E] font-semibold text-[10px] shrink-0">
                    {r.fileType}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-[#171C19] truncate">{r.title}</p>
                  <p className="text-[#525C55] mt-0.5">
                    {r.category} · {r.author}
                    {r.language && r.language !== 'English' ? ` · ${r.language}` : ''}
                    {r.publicationDate ? ` · ${r.publicationDate}` : ''}
                    {r.externalUrl ? ' · File attached' : ''}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleQuickPatch(r, { published: !r.published })}
                  className={`inline-flex items-center gap-1 font-semibold cursor-pointer ${
                    r.published ? 'text-[#134E2E]' : 'text-[#758079]'
                  }`}
                >
                  {r.published ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  {r.published ? 'Live' : 'Draft'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleQuickPatch(r, { featured: !r.featured })}
                  title={r.featured ? 'Remove featured' : 'Feature on Home Page'}
                  className={`cursor-pointer ${
                    r.featured ? 'text-[#B45309]' : 'text-[#B9C1BC] hover:text-[#B45309]'
                  }`}
                >
                  <Star className="w-3.5 h-3.5" fill={r.featured ? 'currentColor' : 'none'} />
                </button>
                <button
                  type="button"
                  onClick={() => handleDuplicate(r)}
                  title="Duplicate as draft"
                  className="text-[#525C55] hover:text-[#134E2E] cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => openEditor(r)}
                  className="text-[#134E2E] font-semibold cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteResourceTarget(r)}
                  className="text-[#991B1B] cursor-pointer"
                  title="Delete resource"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Uploaded Media Library */}
      <div className="space-y-4 pt-5 border-t border-[#E3E0D8]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#171C19]">
              Uploaded Media &amp; File Library ({uploadedFiles.length})
            </h3>
            <p className="text-xs text-[#525C55]">
              Total size: {formatBytes(totalStorageBytes)} · Files attached to published resources show an in-use indicator.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="flex items-center bg-white border border-[#D4CFC4] px-2.5">
              <Search className="w-3.5 h-3.5 text-[#758079] mr-1.5" />
              <input
                type="text"
                value={fileSearch}
                onChange={(e) => setFileSearch(e.target.value)}
                placeholder="Filter files..."
                className="py-1.5 text-xs bg-transparent focus:outline-none w-36"
              />
            </div>
            <select
              aria-label="Filter media files by type"
              value={fileKindFilter}
              onChange={(e) =>
                setFileKindFilter(e.target.value as 'all' | 'docs' | 'sheets' | 'images')
              }
              className="border border-[#D4CFC4] bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="all">All files</option>
              <option value="docs">PDF &amp; Word</option>
              <option value="sheets">Spreadsheets</option>
              <option value="images">Images</option>
            </select>
          </div>
        </div>

        {filteredFiles.length === 0 ? (
          <p className="text-xs text-[#525C55] bg-white border border-[#E3E0D8] p-6 text-center">
            {uploadedFiles.length === 0
              ? 'No files uploaded yet. Use “New Resource / Upload” above to add PDFs, documents, or images.'
              : 'No uploaded files match your filter.'}
          </p>
        ) : (
          <div className="overflow-x-auto bg-white border border-[#E3E0D8]">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-[#F2F5F2] border-b border-[#E3E0D8]">
                  <th className="p-3">File</th>
                  <th className="p-3">Type</th>
                  <th className="p-3">Size</th>
                  <th className="p-3">Usage</th>
                  <th className="p-3">Uploaded</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE9E1]">
                {filteredFiles.map((f) => {
                  const usedBy = fileUsageMap.get(f.filename) || [];
                  const isImg = isImageUrl(f.url, f.mimeType);
                  return (
                    <tr key={f.filename} className="hover:bg-[#FCFBF8]">
                      <td className="p-3 max-w-[260px]">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {isImg ? (
                            <img
                              src={f.url}
                              alt={f.originalName}
                              className="w-9 h-9 object-cover border border-[#E3E0D8] shrink-0"
                            />
                          ) : (
                            <div className="w-9 h-9 bg-[#F2F5F2] border border-[#E3E0D8] flex items-center justify-center text-[#134E2E] shrink-0">
                              <FileText className="w-4 h-4" />
                            </div>
                          )}
                          <span className="font-medium text-[#171C19] truncate">
                            {f.originalName}
                          </span>
                        </div>
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 text-[#3F4842]">
                          {isImg && <ImageIcon className="w-3 h-3" />}
                          {isImg ? 'Image' : f.resourceType}
                        </span>
                      </td>
                      <td className="p-3 font-mono tabular-nums whitespace-nowrap">
                        {formatBytes(f.size)}
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        {usedBy.length > 0 ? (
                          <span className="text-[#134E2E] font-medium">
                            Used in {usedBy.length} {usedBy.length === 1 ? 'resource' : 'resources'}
                          </span>
                        ) : (
                          <span className="text-[#758079]">Unused</span>
                        )}
                      </td>
                      <td className="p-3 text-[#525C55] whitespace-nowrap">
                        {f.uploadedAt.slice(0, 10)}
                      </td>
                      <td className="p-3 text-right space-x-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            openEditor({
                              title: f.originalName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim(),
                              category: 'Project Management',
                              fileType: f.resourceType,
                              author: 'CCAPAD',
                              language: 'English',
                              publicationDate: new Date().toISOString().slice(0, 10),
                              externalUrl: f.url,
                              published: false,
                              featured: false,
                            });
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="text-[#134E2E] font-semibold cursor-pointer hover:underline"
                        >
                          Use
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard.writeText(f.url);
                            flash('Copied download URL to clipboard.');
                          }}
                          className="inline-flex items-center gap-1 text-[#3F4842] hover:text-[#134E2E] cursor-pointer"
                        >
                          <Copy className="w-3 h-3" /> Copy
                        </button>
                        <a
                          href={f.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#171C19] hover:text-[#134E2E]"
                        >
                          <ExternalLink className="w-3 h-3" /> Open
                        </a>
                        <button
                          type="button"
                          onClick={() => setDeleteFileTarget(f)}
                          className="text-[#991B1B] cursor-pointer"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete Resource Confirm */}
      <ConfirmActionModal
        open={Boolean(deleteResourceTarget)}
        title="Delete Resource?"
        message={`This removes "${deleteResourceTarget?.title || ''}" from the Resource Centre. Any uploaded file remains in the Media Library until deleted separately.`}
        confirmLabel="Delete Resource"
        busy={busyDelete}
        onCancel={() => setDeleteResourceTarget(null)}
        onConfirm={async () => {
          if (!deleteResourceTarget) return;
          setBusyDelete(true);
          try {
            await deleteResourceById(deleteResourceTarget.id, deleteResourceTarget.title);
            flash(`Deleted "${deleteResourceTarget.title}".`);
            setDeleteResourceTarget(null);
            await onRefresh();
          } finally {
            setBusyDelete(false);
          }
        }}
      />

      {/* Delete Uploaded File Confirm */}
      <ConfirmActionModal
        open={Boolean(deleteFileTarget)}
        title="Delete Uploaded File?"
        message={`This permanently removes "${deleteFileTarget?.originalName || ''}" from server storage.`}
        warning={
          deleteFileUsageCount > 0
            ? `Warning: This file is currently attached to ${deleteFileUsageCount} resource${deleteFileUsageCount === 1 ? '' : 's'}. Deleting it will break those download links.`
            : undefined
        }
        confirmLabel="Delete File"
        busy={busyDelete}
        onCancel={() => setDeleteFileTarget(null)}
        onConfirm={async () => {
          if (!deleteFileTarget) return;
          setBusyDelete(true);
          try {
            const idToken = await auth.currentUser?.getIdToken();
            if (!idToken) return;
            const res = await fetch(
              `/api/cms/uploads/${encodeURIComponent(deleteFileTarget.filename)}`,
              {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${idToken}` },
              }
            );
            if (res.ok) {
              onUploadedFilesChange((prev) =>
                prev.filter((f) => f.filename !== deleteFileTarget.filename)
              );
              flash(`Removed "${deleteFileTarget.originalName}" from uploaded files.`);
              setDeleteFileTarget(null);
            } else {
              flash('Could not delete file right now.');
            }
          } finally {
            setBusyDelete(false);
          }
        }}
      />
    </div>
  );
}
