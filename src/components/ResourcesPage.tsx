import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Plus,
  Search,
  Star,
} from 'lucide-react';
import {
  PLATFORM_CATEGORIES,
  RESOURCE_CATEGORIES,
  type PlatformItem,
  type ResourceItem,
} from '../types';
import { exportAsDOCX, exportAsPDF } from '../lib/documentExport';
import { recordAnalyticsEvent } from '../lib/firestoreService';
import { normalizePlatformUrl, STARTER_PLATFORMS } from '../lib/platformDirectory';
import { MarkdownView } from './MarkdownView';

interface ResourcesPageProps {
  resources: ResourceItem[];
  platforms: PlatformItem[];
  loading: boolean;
  isAdmin?: boolean;
  onNavigate?: (path: string) => void;
}

export function ResourcesPage({
  resources,
  platforms,
  loading,
  isAdmin = false,
  onNavigate,
}: ResourcesPageProps) {
  const [section, setSection] = useState<'platforms' | 'library'>('platforms');

  // Downloadable Library state
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [fileType, setFileType] = useState('All');
  const [selected, setSelected] = useState<ResourceItem | null>(null);

  // Platforms Directory state
  const [platformSearch, setPlatformSearch] = useState('');
  const [platformCategory, setPlatformCategory] = useState('All');
  const [nigeriaOnly, setNigeriaOnly] = useState(false);

  // Merge published Firestore platforms with verified starter platforms (Firestore overrides by normalized URL)
  const mergedPlatforms = useMemo<PlatformItem[]>(() => {
    const map = new Map<string, PlatformItem>();
    for (const p of platforms) {
      map.set(normalizePlatformUrl(p.url), p);
    }
    for (const sp of STARTER_PLATFORMS) {
      const key = normalizePlatformUrl(sp.url);
      if (!map.has(key)) {
        map.set(key, { ...sp, id: `starter-${sp.slug}` });
      }
    }
    return Array.from(map.values()).sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      if (a.nigeriaFocus !== b.nigeriaFocus) return a.nigeriaFocus ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
  }, [platforms]);

  const filteredPlatforms = useMemo(() => {
    const q = platformSearch.trim().toLowerCase();
    return mergedPlatforms.filter((p) => {
      if (platformCategory !== 'All' && p.category !== platformCategory) return false;
      if (nigeriaOnly && !p.nigeriaFocus) return false;
      if (q) {
        const hay = `${p.name} ${p.category} ${p.audience} ${p.cost} ${p.description} ${(p.tags || []).join(' ')} ${p.url}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [mergedPlatforms, platformSearch, platformCategory, nigeriaOnly]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return resources.filter((r) => {
      if (category !== 'All' && r.category !== category) return false;
      if (fileType !== 'All' && r.fileType !== fileType) return false;
      if (q) {
        const hay = `${r.title} ${r.description} ${r.author} ${r.category} ${(r.tags || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [resources, search, category, fileType]);

  const handleDownloadPDF = async (item: ResourceItem) => {
    await exportAsPDF(
      item.title,
      item.contentMarkdown || item.description,
      `${item.category} · ${item.author}`
    );
    recordAnalyticsEvent('download', item.category, item.id, `${item.title} (PDF)`);
  };

  const handleDownloadDOCX = async (item: ResourceItem) => {
    await exportAsDOCX(
      item.title,
      item.contentMarkdown || item.description,
      `${item.category} · ${item.author}`
    );
    recordAnalyticsEvent('download', item.category, item.id, `${item.title} (DOCX)`);
  };

  return (
    <div className="max-w-7xl mx-auto px-5 md:px-8 py-12">
      {/* Header */}
      <div className="pb-8 border-b border-[#E3E0D8] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#134E2E] mb-1 hero-stagger hero-delay-1">
            NGO Resource Centre
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#171C19] hero-stagger hero-delay-2">
            Trusted Platforms, Templates &amp; Guides
          </h1>
          <p className="text-sm text-[#525C55] mt-2 max-w-2xl hero-stagger hero-delay-3">
            Direct access to verified global &amp; Nigerian grant portals, scholarship boards, NGO job
            sites, compliance portals, free learning libraries, and downloadable CCAPAD toolkits.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 hero-stagger hero-delay-3">
          <div className="inline-flex border border-[#D4CFC4] bg-white p-0.5">
            <button
              type="button"
              onClick={() => setSection('platforms')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold cursor-pointer btn-press ${
                section === 'platforms'
                  ? 'bg-[#134E2E] text-white'
                  : 'text-[#525C55] hover:text-[#171C19]'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              Important Platforms ({mergedPlatforms.length})
            </button>
            <button
              type="button"
              onClick={() => setSection('library')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold cursor-pointer btn-press ${
                section === 'library'
                  ? 'bg-[#134E2E] text-white'
                  : 'text-[#525C55] hover:text-[#171C19]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Templates &amp; Guides ({resources.length})
            </button>
          </div>
          {isAdmin && onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('/admin')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-[#134E2E] text-[#134E2E] bg-white hover:bg-[#F2F5F2] cursor-pointer btn-press"
            >
              <Plus className="w-3.5 h-3.5" />
              Admin: Post New
            </button>
          )}
        </div>
      </div>

      {/* SECTION 1: IMPORTANT PLATFORMS DIRECTORY */}
      {section === 'platforms' && (
        <div className="page-enter">
          <div className="py-6 space-y-4">
            <div className="flex flex-col md:flex-row gap-3">
              <div className="flex items-center flex-1 bg-white border border-[#D4CFC4] px-3.5 focus-within:border-[#134E2E]">
                <Search className="w-4 h-4 text-[#758079] mr-2 shrink-0" />
                <input
                  type="text"
                  value={platformSearch}
                  onChange={(e) => setPlatformSearch(e.target.value)}
                  placeholder="Search portals by name, grants, scholarships, jobs, compliance, or topic..."
                  className="w-full py-2.5 text-sm focus:outline-none bg-transparent"
                />
              </div>
              <button
                type="button"
                onClick={() => setNigeriaOnly((v) => !v)}
                className={`px-4 py-2.5 text-xs font-semibold border whitespace-nowrap cursor-pointer btn-press ${
                  nigeriaOnly
                    ? 'bg-[#134E2E] border-[#134E2E] text-white'
                    : 'bg-white border-[#D4CFC4] text-[#3F4842] hover:border-[#134E2E]'
                }`}
              >
                {nigeriaOnly ? 'Showing Nigeria-Focused Only' : 'Filter: Nigeria-Focused'}
              </button>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {['All', ...PLATFORM_CATEGORIES].map((cat) => {
                const count =
                  cat === 'All'
                    ? mergedPlatforms.length
                    : mergedPlatforms.filter((p) => p.category === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setPlatformCategory(cat)}
                    className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 btn-press cursor-pointer tabular-nums ${
                      platformCategory === cat
                        ? 'bg-[#134E2E] text-white'
                        : 'bg-white border border-[#E3E0D8] text-[#525C55] hover:border-[#134E2E]'
                    }`}
                  >
                    {cat} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {filteredPlatforms.length === 0 ? (
            <div className="bg-white border border-[#E3E0D8] p-12 text-center text-sm text-[#525C55]">
              No platforms match your search. Clear filters to browse all {mergedPlatforms.length} trusted portals.
            </div>
          ) : (
            <div
              key={`${platformCategory}-${nigeriaOnly}`}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 page-enter"
            >
              {filteredPlatforms.map((platform) => {
                const hostname = (() => {
                  try {
                    return new URL(platform.url).hostname.replace(/^www\./, '');
                  } catch {
                    return platform.url;
                  }
                })();

                return (
                  <article
                    key={platform.id}
                    className="bg-white border border-[#E3E0D8] p-6 flex flex-col justify-between h-full card-lift hover:border-[#9EB0A3]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#525C55] mb-3">
                        <span className="truncate font-medium text-[#134E2E]">
                          {platform.category}
                        </span>
                        {platform.featured && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#A16207] shrink-0">
                            <Star className="w-3 h-3 fill-[#A16207]" /> Key
                          </span>
                        )}
                      </div>

                      <h2 className="font-display text-lg font-semibold text-[#171C19] leading-snug mb-1.5">
                        {platform.name}
                      </h2>

                      <p className="text-xs text-[#525C55] mb-3">
                        {platform.cost} · {platform.audience}
                        {platform.nigeriaFocus ? ' · Nigeria' : ''}
                      </p>

                      <p className="text-sm text-[#3F4842] leading-relaxed mb-4">
                        {platform.description}
                      </p>

                      {platform.tags && platform.tags.length > 0 && (
                        <p className="text-[11px] text-[#525C55] mb-4 truncate">
                          {platform.tags.map((t) => `#${t}`).join('  ')}
                        </p>
                      )}
                    </div>

                    <div className="pt-4 border-t border-[#ECE9E1] flex items-center justify-between gap-3">
                      <span className="font-mono text-[11px] text-[#525C55] truncate">
                        {hostname}
                      </span>
                      <a
                        href={platform.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          recordAnalyticsEvent(
                            'click',
                            platform.category,
                            platform.id,
                            `Platform: ${platform.name}`
                          )
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] shrink-0 btn-press"
                      >
                        Visit Portal <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Helpful notice */}
          <div className="mt-10 bg-[#F2F5F2] border border-[#D3E0D6] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs text-[#3F4842] leading-relaxed max-w-3xl">
              Every link above points directly to the official organisation or established opportunity
              portal. Always verify closing dates, eligibility criteria, and submission instructions on
              the destination site — never pay an application fee to apply for a grant or UN job.
            </p>
            <button
              type="button"
              onClick={() => setSection('library')}
              className="px-4 py-2 text-xs font-semibold bg-white border border-[#134E2E] text-[#134E2E] hover:bg-[#134E2E] hover:text-white transition-colors shrink-0 cursor-pointer btn-press"
            >
              Browse Templates &amp; Guides
            </button>
          </div>
        </div>
      )}

      {/* SECTION 2: DOWNLOADABLE TEMPLATES & GUIDES */}
      {section === 'library' && (
        <div className="page-enter">
          <div className="py-6 space-y-4">
            <div className="flex flex-col md:flex-row gap-3">
              <div className="flex items-center flex-1 bg-white border border-[#D4CFC4] px-3.5 focus-within:border-[#134E2E]">
                <Search className="w-4 h-4 text-[#758079] mr-2 shrink-0" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search templates, policies, authors, or keywords..."
                  className="w-full py-2.5 text-sm focus:outline-none bg-transparent"
                />
              </div>
              <select
                aria-label="Filter by file type"
                value={fileType}
                onChange={(e) => setFileType(e.target.value)}
                className="px-3.5 py-2.5 text-xs font-semibold bg-white border border-[#D4CFC4]"
              >
                <option value="All">All formats</option>
                <option value="PDF">PDF</option>
                <option value="DOCX">DOCX</option>
                <option value="XLSX">XLSX</option>
                <option value="Guide">Guide</option>
              </select>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {['All', ...RESOURCE_CATEGORIES].map((cat) => {
                const count =
                  cat === 'All'
                    ? resources.length
                    : resources.filter((r) => r.category === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 btn-press cursor-pointer tabular-nums ${
                      category === cat
                        ? 'bg-[#134E2E] text-white'
                        : 'bg-white border border-[#E3E0D8] text-[#525C55] hover:border-[#134E2E]'
                    }`}
                  >
                    {cat}
                    {count > 0 ? ` (${count})` : ''}
                  </button>
                );
              })}
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="bg-white border border-[#E3E0D8] p-6 space-y-3">
                  <div className="h-3 w-1/3 bg-[#E8E5DC] animate-pulse" />
                  <div className="h-5 w-4/5 bg-[#E8E5DC] animate-pulse" />
                  <div className="h-3 w-1/2 bg-[#EFECE5] animate-pulse" />
                  <div className="h-4 w-full bg-[#EFECE5] animate-pulse" />
                  <div className="h-4 w-2/3 bg-[#EFECE5] animate-pulse" />
                  <div className="pt-4 border-t border-[#ECE9E1] flex justify-between">
                    <div className="h-4 w-20 bg-[#E8E5DC] animate-pulse" />
                    <div className="h-6 w-24 bg-[#EFECE5] animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-white border border-[#E3E0D8] p-12 text-center text-sm text-[#525C55]">
              No resources found for this search. Administrators can publish new guides from the Admin Portal.
            </div>
          ) : (
            <div
              key={`${category}-${fileType}`}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 page-enter"
            >
              {filtered.map((item) => (
                <article
                  key={item.id}
                  className="bg-white border border-[#E3E0D8] p-6 flex flex-col justify-between h-full card-lift media-zoom hover:border-[#9EB0A3]"
                >
                  <div>
                    {item.externalUrl && /\.(png|jpe?g|webp)(\?.*)?$/i.test(item.externalUrl) && (
                      <div className="mb-4 -mx-6 -mt-6 aspect-[16/9] bg-[#F2F5F2] overflow-hidden border-b border-[#ECE9E1]">
                        <img
                          src={item.externalUrl}
                          alt={item.title}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-2 text-xs text-[#525C55] mb-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-semibold text-[#134E2E]">{item.fileType}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{item.category}</span>
                      </div>
                      {item.featured && (
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#134E2E] shrink-0">
                          Featured
                        </span>
                      )}
                    </div>
                    <h2 className="font-display text-lg font-semibold text-[#171C19] leading-snug mb-2">
                      {item.title}
                    </h2>
                    <p className="text-xs text-[#525C55] mb-3">
                      {item.author}
                      {item.publicationDate ? ` · ${item.publicationDate}` : ''}
                    </p>
                    <p className="text-sm text-[#3F4842] leading-relaxed mb-4">{item.description}</p>
                    {item.tags && item.tags.length > 0 && (
                      <p className="text-[11px] text-[#525C55] mb-4 truncate">
                        {item.tags.map((t) => `#${t}`).join('  ')}
                      </p>
                    )}
                  </div>

                  <div className="pt-4 border-t border-[#ECE9E1] flex items-center justify-between gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setSelected(item)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#134E2E] hover:underline cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" /> Read Guide
                    </button>
                    <div className="flex items-center gap-2 flex-wrap">
                      {item.externalUrl && /^https?:\/\//i.test(item.externalUrl) && (
                        <a
                          href={item.externalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() =>
                            recordAnalyticsEvent(
                              'download',
                              item.category,
                              item.id,
                              `${item.title} (File)`
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22]"
                        >
                          <Download className="w-3 h-3" /> Download
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDownloadPDF(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold border border-[#D4CFC4] text-[#171C19] hover:border-[#134E2E] cursor-pointer"
                      >
                        <Download className="w-3 h-3" /> PDF
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadDOCX(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold border border-[#D4CFC4] text-[#171C19] hover:border-[#134E2E] cursor-pointer"
                      >
                        <Download className="w-3 h-3" /> DOCX
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Preview Reader Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-white max-w-3xl w-full max-h-[85vh] flex flex-col border border-[#D4CFC4] modal-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 border-b border-[#E3E0D8] flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#134E2E] font-medium mb-1">
                  {selected.category} · {selected.fileType} · {selected.language || 'English'}
                </p>
                <h3 className="font-display text-2xl font-semibold text-[#171C19]">
                  {selected.title}
                </h3>
                <p className="text-xs text-[#525C55] mt-1">{selected.author}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="text-xs font-semibold text-[#525C55] hover:text-[#171C19] px-2 py-1 cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <MarkdownView content={selected.contentMarkdown || selected.description} />
            </div>
            <div className="p-5 border-t border-[#E3E0D8] bg-[#FAF9F6] flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#525C55]">
                Adapt template fields to match your organisation before submission.
              </span>
              <div className="flex items-center gap-2 flex-wrap">
                {selected.externalUrl && /^https?:\/\//i.test(selected.externalUrl) && (
                  <a
                    href={selected.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      recordAnalyticsEvent(
                        'download',
                        selected.category,
                        selected.id,
                        `${selected.title} (File)`
                      )
                    }
                    className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22]"
                  >
                    <Download className="w-3 h-3" /> Open / Download File{' '}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => handleDownloadPDF(selected)}
                  className="px-3.5 py-2 text-xs font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] cursor-pointer"
                >
                  Download PDF
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadDOCX(selected)}
                  className="px-3.5 py-2 text-xs font-semibold border border-[#134E2E] text-[#134E2E] cursor-pointer"
                >
                  Download DOCX
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
