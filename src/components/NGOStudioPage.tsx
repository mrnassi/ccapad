import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Calculator,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Columns2,
  Compass,
  Copy,
  Download,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  Lightbulb,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { AIDocument, NGOToolType, StudioPrefill } from '../types';
import { useAuth } from '../context/AuthContext';
import { deleteAIDocument, fetchAIDocuments, saveAIDocument } from '../lib/firestoreService';
import { exportAsDOCX, exportAsPDF } from '../lib/documentExport';
import { MarkdownView } from './MarkdownView';
import { ConfirmActionModal } from './ConfirmActionModal';
import { NGOBudgetCalculator } from './NGOBudgetCalculator';
import {
  BUDGET_PRESETS,
  OTHER_POLICY_OPTION,
  POLICY_TYPE_GROUPS,
  POLICY_TYPE_OPTIONS,
  REFINE_QUICK_ACTIONS,
  STUDIO_TOOLS,
  extractPlaceholders,
  getWordStats,
  type BudgetLine,
} from './ngoStudioData';

const AUTOSAVE_KEY = 'ccapad_ngo_studio_autosave_v1';

const TOOL_ICONS: Record<NGOToolType, React.ComponentType<{ className?: string }>> = {
  proposal: FileText,
  concept_note: Lightbulb,
  budget: Calculator,
  logframe: FileSpreadsheet,
  report: BarChart3,
  policy: ShieldCheck,
  strategic_plan: Compass,
};

interface AutosavedDraft {
  toolType: NGOToolType;
  orgName: string;
  location: string;
  focusArea: string;
  duration: string;
  currency: 'NGN' | 'USD' | 'GBP' | 'EUR';
  donorName: string;
  targetBeneficiaries: string;
  policyType: string;
  customPolicyType?: string;
  tone: 'donor_formal' | 'concise' | 'plain_english';
  details: string;
  draftTitle: string;
  content: string;
  savedAt: string;
}

interface NGOStudioPageProps {
  prefill?: StudioPrefill | null;
  onClearPrefill?: () => void;
}

export function NGOStudioPage({ prefill, onClearPrefill }: NGOStudioPageProps = {}) {
  const { user, profile, isSigningIn, signIn } = useAuth();
  const orgPrefilledRef = useRef(false);

  const [toolType, setToolType] = useState<NGOToolType>(prefill?.toolType || 'proposal');
  const [orgName, setOrgName] = useState('');
  const [location, setLocation] = useState(prefill?.location || 'Jos, Plateau State, Nigeria');
  const [focusArea, setFocusArea] = useState(prefill?.focusArea || 'Youth Empowerment & Peacebuilding');
  const [duration, setDuration] = useState('12 months');
  const [currency, setCurrency] = useState<'NGN' | 'USD' | 'GBP' | 'EUR'>(prefill?.currency || 'NGN');
  const [donorName, setDonorName] = useState('');
  const [targetBeneficiaries, setTargetBeneficiaries] = useState('');
  const [policyType, setPolicyType] = useState(POLICY_TYPE_OPTIONS[0]);
  const [customPolicyType, setCustomPolicyType] = useState('');
  const [tone, setTone] = useState<'donor_formal' | 'concise' | 'plain_english'>('donor_formal');
  const [draftMode, setDraftMode] = useState<'instant' | 'ai'>('instant');
  const [draftSource, setDraftSource] = useState<'instant' | 'ai' | 'polished' | null>(null);
  const [variation, setVariation] = useState(0);
  const [lastAngleLabel, setLastAngleLabel] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showChecklist, setShowChecklist] = useState(false);
  const [showPlaceholders, setShowPlaceholders] = useState(false);

  const [details, setDetails] = useState(prefill?.details || '');
  const [draftTitle, setDraftTitle] = useState(prefill?.title || '');
  const [content, setContent] = useState('');
  const [previousContent, setPreviousContent] = useState<string | null>(null);
  const [lastSavedSnapshot, setLastSavedSnapshot] = useState('');
  const [activeDocId, setActiveDocId] = useState<string | undefined>(undefined);

  const [savedDocs, setSavedDocs] = useState<AIDocument[]>([]);
  const [docsError, setDocsError] = useState('');
  const [docsSearch, setDocsSearch] = useState('');
  const [docsFilter, setDocsFilter] = useState<'all' | NGOToolType>('all');

  const [generating, setGenerating] = useState(false);
  const [refining, setRefining] = useState(false);
  const [polishing, setPolishing] = useState(false);
  const [refineInstruction, setRefineInstruction] = useState('');
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState<'pdf' | 'docx' | null>(null);
  const [copied, setCopied] = useState(false);

  const [previewMode, setPreviewMode] = useState<'preview' | 'edit' | 'split'>('preview');
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');
  const [prefillBanner, setPrefillBanner] = useState(prefill?.sourceLabel || '');
  const [autosaveBanner, setAutosaveBanner] = useState<AutosavedDraft | null>(null);

  // Confirm modals
  const [pendingDelete, setPendingDelete] = useState<AIDocument | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [pendingLoad, setPendingLoad] = useState<AIDocument | null>(null);
  const [pendingReset, setPendingReset] = useState(false);

  // Interactive Budget Calculator rows
  const [budgetRows, setBudgetRows] = useState<BudgetLine[]>(() =>
    BUDGET_PRESETS[0].rows.map((r) => ({ ...r }))
  );

  // Prefill organisation name ONCE from profile so user can freely edit/clear it
  useEffect(() => {
    if (profile?.organisationName && !orgPrefilledRef.current) {
      orgPrefilledRef.current = true;
      setOrgName((prev) => prev || profile.organisationName || '');
    }
  }, [profile?.organisationName]);

  // Fetch saved drafts ONLY when user changes (fixes per-keystroke re-fetch bug)
  useEffect(() => {
    if (!user?.uid) {
      setSavedDocs([]);
      setDocsError('');
      return;
    }
    let active = true;
    setDocsError('');
    fetchAIDocuments(user.uid)
      .then((docs) => {
        if (!active) return;
        setSavedDocs(docs);
      })
      .catch(() => {
        if (!active) return;
        setDocsError('Could not load saved drafts right now.');
      });
    return () => {
      active = false;
    };
  }, [user?.uid]);

  // Offer restore of local autosave when landing fresh without an explicit prefill
  useEffect(() => {
    if (prefill) return;
    try {
      const raw = window.localStorage.getItem(AUTOSAVE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as AutosavedDraft;
      if (parsed && (parsed.content?.trim() || parsed.details?.trim().length >= 15)) {
        setAutosaveBanner(parsed);
      }
    } catch {
      // ignore corrupted storage
    }
  }, [prefill]);

  // Apply explicit prefill from opportunity detail / elsewhere
  useEffect(() => {
    if (!prefill) return;
    setToolType(prefill.toolType);
    if (prefill.location) setLocation(prefill.location);
    if (prefill.focusArea) setFocusArea(prefill.focusArea);
    if (prefill.currency) setCurrency(prefill.currency);
    if (prefill.title) setDraftTitle(prefill.title);
    setDetails(prefill.details);
    setPrefillBanner(prefill.sourceLabel || 'Selected opportunity');
  }, [prefill]);

  // Debounced local autosave to protect against accidental refresh or flaky connection
  useEffect(() => {
    if (!content.trim() && details.trim().length < 15) return;
    const timer = window.setTimeout(() => {
      try {
        const snapshot: AutosavedDraft = {
          toolType,
          orgName,
          location,
          focusArea,
          duration,
          currency,
          donorName,
          targetBeneficiaries,
          policyType,
          customPolicyType,
          tone,
          details,
          draftTitle,
          content,
          savedAt: new Date().toISOString(),
        };
        window.localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(snapshot));
      } catch {
        // storage quota fallback
      }
    }, 900);
    return () => window.clearTimeout(timer);
  }, [
    toolType,
    orgName,
    location,
    focusArea,
    duration,
    currency,
    donorName,
    targetBeneficiaries,
    policyType,
    customPolicyType,
    tone,
    details,
    draftTitle,
    content,
  ]);

  const activeTool = STUDIO_TOOLS.find((t) => t.id === toolType) || STUDIO_TOOLS[0];
  const hasUnsavedChanges = Boolean(content.trim()) && content !== lastSavedSnapshot;
  const wordStats = useMemo(() => getWordStats(content), [content]);
  const placeholders = useMemo(() => extractPlaceholders(content), [content]);

  const filteredSavedDocs = useMemo(() => {
    const q = docsSearch.trim().toLowerCase();
    return savedDocs.filter((d) => {
      if (docsFilter !== 'all' && d.toolType !== docsFilter) return false;
      if (q) {
        const hay = `${d.title} ${d.toolType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [savedDocs, docsSearch, docsFilter]);

  const restoreAutosave = () => {
    if (!autosaveBanner) return;
    setToolType(autosaveBanner.toolType);
    setOrgName(autosaveBanner.orgName || '');
    setLocation(autosaveBanner.location || 'Jos, Plateau State, Nigeria');
    setFocusArea(autosaveBanner.focusArea || '');
    setDuration(autosaveBanner.duration || '12 months');
    setCurrency(autosaveBanner.currency || 'NGN');
    setDonorName(autosaveBanner.donorName || '');
    setTargetBeneficiaries(autosaveBanner.targetBeneficiaries || '');
    setPolicyType(autosaveBanner.policyType || POLICY_TYPE_OPTIONS[0]);
    setCustomPolicyType(autosaveBanner.customPolicyType || '');
    setTone(autosaveBanner.tone || 'donor_formal');
    setDetails(autosaveBanner.details || '');
    setDraftTitle(autosaveBanner.draftTitle || '');
    setContent(autosaveBanner.content || '');
    setAutosaveBanner(null);
    setStatusMsg('Recovered your unsaved local draft.');
  };

  const clearAutosave = () => {
    try {
      window.localStorage.removeItem(AUTOSAVE_KEY);
    } catch {
      // ignore
    }
    setAutosaveBanner(null);
  };

  const resetToBlankDraft = () => {
    setContent('');
    setPreviousContent(null);
    setLastSavedSnapshot('');
    setActiveDocId(undefined);
    setDraftTitle('');
    setDetails('');
    setRefineInstruction('');
    setDraftSource(null);
    setVariation(0);
    setLastAngleLabel('');
    setStatusMsg('Started a new blank draft.');
    setError('');
    setPendingReset(false);
    clearAutosave();
  };

  const chainDraftTo = (nextTool: NGOToolType) => {
    const nextMeta = STUDIO_TOOLS.find((t) => t.id === nextTool);
    const snippet = content.replace(/[#*`]/g, '').trim().slice(0, 1500);
    setToolType(nextTool);
    setDetails(
      `Based on our previous ${activeTool.label} ("${draftTitle || 'Project Draft'}"):\n\n${snippet}\n\nCreate a matching ${nextMeta?.label || nextTool}.`
    );
    if (nextTool === 'policy' && !policyType) setPolicyType(POLICY_TYPE_OPTIONS[0]);
    setPrefillBanner(`Chained from ${activeTool.label}`);
    setStatusMsg(`Prepared context for ${nextMeta?.label || nextTool}. Review inputs on the left and click Generate.`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGenerate = async (e?: React.FormEvent, variationOverride?: number) => {
    if (e) e.preventDefault();
    setError('');
    setStatusMsg('');
    const effectivePolicyType =
      policyType === OTHER_POLICY_OPTION ? customPolicyType.trim() : policyType;
    if (toolType === 'policy' && policyType === OTHER_POLICY_OPTION && effectivePolicyType.length < 3) {
      setError('Please type your custom policy title (at least 3 characters).');
      return;
    }
    if (details.trim().length < 10) {
      setError('Please enter at least 10 characters describing your project or policy need.');
      return;
    }
    const nextVar = variationOverride ?? 0;
    setGenerating(true);
    try {
      const res = await fetch('/api/ai/ngo-tool', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolType,
          organisationName: orgName.trim() || 'Our Organisation',
          location: location.trim() || 'Nigeria',
          focusArea: focusArea.trim(),
          details: details.trim(),
          currency,
          duration: duration.trim() || '12 months',
          donorName: donorName.trim(),
          targetBeneficiaries: targetBeneficiaries.trim(),
          policyType: toolType === 'policy' ? effectivePolicyType.slice(0, 140) : '',
          tone,
          mode: draftMode,
          variation: nextVar,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate draft.');
      if (content.trim()) setPreviousContent(content);
      setContent(data.content);
      setVariation(nextVar);
      const angleLabel = typeof data.angleLabel === 'string' ? data.angleLabel : '';
      setLastAngleLabel(angleLabel);
      setDraftSource(data.usedAI || data.sourceMode === 'ai_draft' ? 'ai' : 'instant');
      setActiveDocId(undefined);
      setLastSavedSnapshot('');
      setDraftTitle(
        toolType === 'policy'
          ? `${effectivePolicyType} — ${orgName.trim() || 'Draft'}`
          : `${activeTool.label} — ${orgName.trim() || focusArea.trim() || 'Draft'}`
      );
      setPreviewMode('preview');
      const angleNote = angleLabel ? ` using the "${angleLabel}" framing` : '';
      setStatusMsg(
        data.usedAI
          ? `Fresh AI draft created${angleNote}. Review all [bracketed placeholders] before submitting.`
          : data.cached
            ? `Cached draft loaded${angleNote} (0 AI credits). Click "Try New Angle" or "Polish with AI" when ready.`
            : `Instant draft ready${angleNote} (0 AI credits). Refine the structure free, then click "Polish with AI" for donor-ready prose.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Generation failed. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  const handlePolishWithAI = async () => {
    if (!content.trim() || polishing || refining || generating) return;
    setPolishing(true);
    setError('');
    setStatusMsg('');
    try {
      const res = await fetch('/api/ai/ngo-refine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolType,
          content,
          instruction:
            'Transform this structured draft into cohesive, persuasive, donor-ready prose tailored to our organisation and location. Keep all headings, tables, figures, and [bracketed placeholders] intact.',
          organisationName: orgName.trim(),
          currency,
          mode: 'polish',
          forceAI: true,
          tone,
          donorName: donorName.trim(),
          location: location.trim(),
          focusArea: focusArea.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not polish draft with AI.');
      setPreviousContent(content);
      setContent(data.content);
      setDraftSource('polished');
      setPreviewMode('preview');
      setStatusMsg(
        'Draft polished with AI into donor-ready prose (1 AI credit used). Click "Undo last change" anytime to restore your previous version.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI polish failed. Your current draft is unchanged.');
    } finally {
      setPolishing(false);
    }
  };

  const handleRefine = async (instructionOverride?: string) => {
    const instr = (instructionOverride ?? refineInstruction).trim();
    if (!content.trim() || instr.length < 4) {
      setError('Enter a short instruction describing how to improve the current draft.');
      return;
    }
    setRefining(true);
    setError('');
    setStatusMsg('');
    try {
      const res = await fetch('/api/ai/ngo-refine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolType,
          content,
          instruction: instr,
          organisationName: orgName.trim(),
          currency,
          tone,
          donorName: donorName.trim(),
          location: location.trim(),
          focusArea: focusArea.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not refine draft.');
      setPreviousContent(content);
      setContent(data.content);
      setRefineInstruction('');
      setStatusMsg(
        data.usedAI
          ? 'Draft refined with AI. Use "Undo last change" anytime if you prefer the previous version.'
          : 'Smart quick edit applied instantly (0 AI credits used). Use "Undo last change" anytime to revert.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Refinement failed.');
    } finally {
      setRefining(false);
    }
  };

  const handleSaveDraft = async () => {
    if (!user) {
      signIn().catch(() => {});
      return;
    }
    if (!content.trim()) return;
    setSaving(true);
    setError('');
    try {
      const id = await saveAIDocument(
        user.uid,
        {
          toolType,
          title: (draftTitle.trim() || `${activeTool.label} Draft`).slice(0, 220),
          content,
          budgetCurrency: currency,
        },
        activeDocId
      );
      setActiveDocId(id);
      setLastSavedSnapshot(content);
      clearAutosave();
      const updated = await fetchAIDocuments(user.uid);
      setSavedDocs(updated);
      setStatusMsg('Draft saved privately to your account.');
    } catch {
      setError('Could not save draft right now. Your local backup is still preserved.');
    } finally {
      setSaving(false);
    }
  };

  const applyLoadDoc = (docItem: AIDocument) => {
    setToolType(docItem.toolType);
    setDraftTitle(docItem.title);
    setContent(docItem.content);
    setLastSavedSnapshot(docItem.content);
    setPreviousContent(null);
    setActiveDocId(docItem.id);
    if (docItem.budgetCurrency && ['NGN', 'USD', 'GBP', 'EUR'].includes(docItem.budgetCurrency)) {
      setCurrency(docItem.budgetCurrency as 'NGN' | 'USD' | 'GBP' | 'EUR');
    }
    setPreviewMode('preview');
    setStatusMsg(`Loaded "${docItem.title}".`);
    setPendingLoad(null);
  };

  const requestLoadDoc = (docItem: AIDocument) => {
    if (hasUnsavedChanges && docItem.id !== activeDocId) {
      setPendingLoad(docItem);
    } else {
      applyLoadDoc(docItem);
    }
  };

  const confirmDeleteDoc = async () => {
    if (!user || !pendingDelete) return;
    setDeleting(true);
    try {
      await deleteAIDocument(user.uid, pendingDelete.id);
      setSavedDocs((prev) => prev.filter((d) => d.id !== pendingDelete.id));
      if (activeDocId === pendingDelete.id) {
        setActiveDocId(undefined);
        setLastSavedSnapshot('');
      }
      setStatusMsg(`Deleted "${pendingDelete.title}".`);
      setPendingDelete(null);
    } catch {
      setError('Could not delete draft right now.');
    } finally {
      setDeleting(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setStatusMsg('Copied draft text to clipboard.');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Could not access clipboard. Select the text inside Edit Text mode to copy.');
    }
  };

  const handleExportPDF = async () => {
    setExporting('pdf');
    setError('');
    try {
      await exportAsPDF(
        draftTitle.trim() || activeTool.label,
        content,
        `${orgName.trim() || 'CCAPAD NGO Studio'} · ${location}`
      );
      setStatusMsg('PDF downloaded with formatted tables and sections.');
    } catch {
      setError('Could not generate PDF right now.');
    } finally {
      setExporting(null);
    }
  };

  const handleExportDOCX = async () => {
    setExporting('docx');
    setError('');
    try {
      await exportAsDOCX(
        draftTitle.trim() || activeTool.label,
        content,
        `${orgName.trim() || 'CCAPAD NGO Studio'} · ${location}`
      );
      setStatusMsg('Word document (.docx) downloaded with editable tables.');
    } catch {
      setError('Could not generate Word document right now.');
    } finally {
      setExporting(null);
    }
  };

  const handleInsertBudgetTable = (tableMd: string) => {
    setPreviousContent(content || null);
    setContent((prev) => (prev ? `${prev}\n\n${tableMd}` : tableMd));
    setDraftTitle((prev) => prev || `Budget Estimate — ${orgName.trim() || 'Project'}`);
    setPreviewMode('preview');
    setStatusMsg('Inserted full budget table (with subtotals & overhead) into your draft.');
  };

  const ActiveToolIcon = TOOL_ICONS[toolType];

  return (
    <div className="max-w-7xl mx-auto px-5 md:px-8 py-10 md:py-12">
      <div className="pb-6 border-b border-[#E3E0D8] mb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#134E2E] mb-1">
            AI NGO Development Assistant
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#171C19]">
            Organisational Development Studio
          </h1>
          <p className="text-sm text-[#525C55] mt-2 max-w-3xl">
            Prepare editable grant proposals, concept notes, budgets, logframes, reports, organisational
            policies, and strategic plans built for Nigerian civil society. Always review drafts before
            donor submission or Board adoption.
          </p>
        </div>
        {(content.trim() || details.trim()) && (
          <button
            type="button"
            onClick={() => (hasUnsavedChanges ? setPendingReset(true) : resetToBlankDraft())}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-[#D4CFC4] bg-white text-[#171C19] hover:border-[#134E2E] whitespace-nowrap self-start md:self-auto cursor-pointer"
          >
            <FilePlus2 className="w-3.5 h-3.5" /> New Blank Draft
          </button>
        )}
      </div>

      {/* Autosave recovery banner */}
      {autosaveBanner && (
        <div className="mb-5 bg-[#FDF8EC] border border-[#E6D5A8] px-4 py-3 text-xs text-[#7C5808] flex flex-wrap items-center justify-between gap-3">
          <span>
            <strong>Unsaved draft found on this device</strong> ({autosaveBanner.draftTitle || autosaveBanner.toolType.replace('_', ' ')}{' '}
            · saved locally{' '}
            {new Date(autosaveBanner.savedAt).toLocaleString('en-NG', {
              day: 'numeric',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            })}
            ).
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={restoreAutosave}
              className="font-semibold text-[#134E2E] underline cursor-pointer"
            >
              Restore draft
            </button>
            <button
              type="button"
              onClick={clearAutosave}
              className="text-[#7C5808] hover:underline cursor-pointer"
            >
              Discard
            </button>
          </div>
        </div>
      )}

      {prefillBanner && (
        <div className="mb-5 bg-[#F2F5F2] border border-[#C9D8CC] px-4 py-3 text-xs text-[#134E2E] flex items-center justify-between gap-3">
          <span>
            <strong>Pre-filled context:</strong> {prefillBanner}. Add your organisation’s specific
            communities and targets, then click Generate.
          </span>
          <button
            type="button"
            aria-label="Dismiss prefill notice"
            onClick={() => {
              setPrefillBanner('');
              onClearPrefill?.();
            }}
            className="text-[#134E2E] hover:opacity-70 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Tool Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-6 border-b border-[#E3E0D8]">
        {STUDIO_TOOLS.map((t) => {
          const Icon = TOOL_ICONS[t.id];
          const active = toolType === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setToolType(t.id);
                setError('');
                setStatusMsg('');
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#134E2E] text-white'
                  : 'bg-white border border-[#E3E0D8] text-[#525C55] hover:border-[#134E2E] hover:text-[#171C19]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Input Form + Readiness Checklist + Saved Drafts */}
        <div className="lg:col-span-5 space-y-6">
          <form onSubmit={handleGenerate} className="bg-white border border-[#E3E0D8] p-6 space-y-4">
            <div className="flex items-start gap-2.5">
              <ActiveToolIcon className="w-5 h-5 text-[#134E2E] shrink-0 mt-0.5" />
              <div>
                <h2 className="font-display text-xl font-semibold text-[#171C19]">{activeTool.label}</h2>
                <p className="text-xs text-[#525C55] mt-1 leading-relaxed">{activeTool.description}</p>
              </div>
            </div>

            {toolType === 'policy' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-[#525C55] mb-1">
                    Policy Type ({POLICY_TYPE_OPTIONS.length - 1} templates + Other)
                  </label>
                  <select
                    value={policyType}
                    onChange={(e) => setPolicyType(e.target.value)}
                    className="w-full border border-[#D4CFC4] px-3 py-2 text-sm bg-white focus:border-[#134E2E] focus:outline-none"
                  >
                    {POLICY_TYPE_GROUPS.map((group) => (
                      <optgroup key={group.label} label={group.label}>
                        {group.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                    <optgroup label="Custom">
                      <option value={OTHER_POLICY_OPTION}>{OTHER_POLICY_OPTION}</option>
                    </optgroup>
                  </select>
                </div>

                {policyType === OTHER_POLICY_OPTION && (
                  <div className="page-enter">
                    <label className="block text-xs font-medium text-[#134E2E] mb-1">
                      Custom Policy Title *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={140}
                      value={customPolicyType}
                      onChange={(e) => setCustomPolicyType(e.target.value)}
                      placeholder="e.g. Community Radio Editorial Policy, Cash Transfer Policy..."
                      className="w-full border border-[#134E2E] bg-[#FAF9F6] px-3 py-2 text-sm focus:bg-white focus:outline-none"
                    />
                    <p className="text-[11px] text-[#525C55] mt-1">
                      Type the exact policy title you need and the drafter will tailor all sections to it.
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#525C55] mb-1">Organisation Name</label>
                <input
                  type="text"
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  placeholder="e.g. Hope Initiative"
                  className="w-full border border-[#D4CFC4] px-3 py-2 text-sm focus:border-[#134E2E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#525C55] mb-1">State / Location</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full border border-[#D4CFC4] px-3 py-2 text-sm focus:border-[#134E2E] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#525C55] mb-1">Duration</label>
                <input
                  type="text"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className="w-full border border-[#D4CFC4] px-3 py-2 text-sm focus:border-[#134E2E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#525C55] mb-1">Currency</label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as 'NGN' | 'USD' | 'GBP' | 'EUR')}
                  className="w-full border border-[#D4CFC4] px-3 py-2 text-sm bg-white focus:border-[#134E2E] focus:outline-none"
                >
                  <option value="NGN">NGN (₦)</option>
                  <option value="USD">USD ($)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="EUR">EUR (€)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#525C55] mb-1">Focus Area</label>
                <input
                  type="text"
                  value={focusArea}
                  onChange={(e) => setFocusArea(e.target.value)}
                  className="w-full border border-[#D4CFC4] px-3 py-2 text-sm focus:border-[#134E2E] focus:outline-none"
                />
              </div>
            </div>

            {/* Optional donor / audience / tone drawer */}
            <div className="border-t border-[#ECE9E1] pt-3">
              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                className="flex items-center justify-between w-full text-xs font-medium text-[#134E2E] cursor-pointer"
              >
                <span>Optional donor, beneficiaries &amp; writing style</span>
                {showAdvanced ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
              {showAdvanced && (
                <div className="mt-3 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#525C55] mb-1">Target Donor / Funder</label>
                      <input
                        type="text"
                        value={donorName}
                        onChange={(e) => setDonorName(e.target.value)}
                        placeholder="e.g. FCDO, EU, MacArthur"
                        className="w-full border border-[#D4CFC4] px-3 py-2 text-sm focus:border-[#134E2E] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#525C55] mb-1">Target Beneficiaries</label>
                      <input
                        type="text"
                        value={targetBeneficiaries}
                        onChange={(e) => setTargetBeneficiaries(e.target.value)}
                        placeholder="e.g. 200 youths, 100 women"
                        className="w-full border border-[#D4CFC4] px-3 py-2 text-sm focus:border-[#134E2E] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#525C55] mb-1">Writing Style</label>
                    <select
                      value={tone}
                      onChange={(e) => setTone(e.target.value as 'donor_formal' | 'concise' | 'plain_english')}
                      className="w-full border border-[#D4CFC4] px-3 py-2 text-sm bg-white focus:border-[#134E2E] focus:outline-none"
                    >
                      <option value="donor_formal">Donor-formal (institutional grant standard)</option>
                      <option value="concise">Concise (tight, executive 2-page style)</option>
                      <option value="plain_english">Plain English (grassroots-friendly)</option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="block text-xs font-medium text-[#525C55]">
                  Project or Policy Details
                </label>
                <span className="text-[11px] text-[#758079] tabular-nums">{details.length}/4500</span>
              </div>
              <textarea
                rows={5}
                maxLength={4500}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder={activeTool.placeholder}
                className="w-full border border-[#D4CFC4] px-3 py-2 text-sm leading-relaxed focus:border-[#134E2E] focus:outline-none"
              />
              {/* Starter idea prompts */}
              {activeTool.starters.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-[11px] text-[#525C55]">
                  <span className="font-medium text-[#171C19]">Try example:</span>
                  {activeTool.starters.map((s) => (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => setDetails(s.text)}
                      className="text-[#134E2E] hover:underline underline-offset-2 cursor-pointer"
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {error && (
              <p className="text-xs text-[#991B1B] flex items-start gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{error}</span>
              </p>
            )}

            <div className="space-y-2.5 pt-1">
              <div className="grid grid-cols-2 border border-[#D4CFC4] bg-[#FAF9F6] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setDraftMode('instant')}
                  className={`py-2 font-semibold cursor-pointer transition-colors ${
                    draftMode === 'instant'
                      ? 'bg-[#134E2E] text-white'
                      : 'text-[#525C55] hover:text-[#171C19]'
                  }`}
                >
                  Instant Draft (0 AI credits)
                </button>
                <button
                  type="button"
                  onClick={() => setDraftMode('ai')}
                  className={`py-2 font-semibold cursor-pointer transition-colors ${
                    draftMode === 'ai'
                      ? 'bg-[#134E2E] text-white'
                      : 'text-[#525C55] hover:text-[#171C19]'
                  }`}
                >
                  AI Custom Draft
                </button>
              </div>
              <button
                type="submit"
                disabled={generating || refining}
                className="w-full px-5 py-2.5 text-sm font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] disabled:opacity-60 cursor-pointer transition-colors"
              >
                {generating
                  ? `Drafting ${activeTool.shortLabel}...`
                  : draftMode === 'instant'
                    ? `Create Instant ${activeTool.shortLabel} (Free)`
                    : `Generate ${activeTool.label} with AI`}
              </button>
            </div>
          </form>

          {/* Compact Nigerian Readiness Checklist */}
          <div className="bg-[#FAF9F6] border border-[#E3E0D8] p-4">
            <button
              type="button"
              onClick={() => setShowChecklist((v) => !v)}
              className="flex items-center justify-between w-full text-left cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#171C19]">
                <CheckSquare className="w-3.5 h-3.5 text-[#134E2E]" />
                {activeTool.shortLabel} Readiness Checklist (Nigeria)
              </span>
              {showChecklist ? (
                <ChevronUp className="w-3.5 h-3.5 text-[#525C55]" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-[#525C55]" />
              )}
            </button>
            {showChecklist && (
              <ul className="mt-3 space-y-1.5 text-xs text-[#3F4842] list-disc pl-5">
                {activeTool.checklist.map((item, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {item}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Saved Private Drafts */}
          <div className="bg-white border border-[#E3E0D8] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-semibold text-[#171C19]">My Saved Drafts</h3>
              {user && (
                <span className="text-[11px] text-[#525C55] tabular-nums">
                  {savedDocs.length} saved
                </span>
              )}
            </div>

            {!user ? (
              <p className="text-xs text-[#525C55]">
                <button
                  type="button"
                  disabled={isSigningIn}
                  onClick={() => void signIn()}
                  className="text-[#134E2E] underline disabled:opacity-60 cursor-pointer"
                >
                  {isSigningIn ? 'Signing in...' : 'Sign in'}
                </button>{' '}
                to save and manage private organisational drafts securely across devices.
              </p>
            ) : (
              <>
                {docsError && <p className="text-xs text-[#991B1B]">{docsError}</p>}
                {savedDocs.length > 0 && (
                  <div className="flex gap-2">
                    <div className="flex items-center flex-1 border border-[#E3E0D8] px-2.5 bg-[#FAF9F6]">
                      <Search className="w-3.5 h-3.5 text-[#758079] mr-1.5 shrink-0" />
                      <input
                        type="text"
                        value={docsSearch}
                        onChange={(e) => setDocsSearch(e.target.value)}
                        placeholder="Search drafts..."
                        className="w-full py-1.5 text-xs bg-transparent focus:outline-none"
                      />
                    </div>
                    <select
                      aria-label="Filter saved drafts by tool"
                      value={docsFilter}
                      onChange={(e) => setDocsFilter(e.target.value as 'all' | NGOToolType)}
                      className="border border-[#E3E0D8] px-2 py-1.5 text-[11px] bg-white"
                    >
                      <option value="all">All</option>
                      {STUDIO_TOOLS.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.shortLabel}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {filteredSavedDocs.length === 0 ? (
                  <p className="text-xs text-[#525C55]">
                    {savedDocs.length === 0 ? 'No saved drafts yet.' : 'No drafts match that filter.'}
                  </p>
                ) : (
                  <ul className="divide-y divide-[#ECE9E1] max-h-72 overflow-y-auto">
                    {filteredSavedDocs.map((d) => {
                      const isActive = d.id === activeDocId;
                      return (
                        <li
                          key={d.id}
                          className={`py-2.5 px-2 -mx-2 flex items-center justify-between gap-2 ${
                            isActive ? 'bg-[#F2F5F2]' : ''
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => requestLoadDoc(d)}
                            className="text-left min-w-0 flex-1 cursor-pointer"
                          >
                            <div className="text-xs font-semibold text-[#171C19] truncate hover:text-[#134E2E]">
                              {d.title}
                            </div>
                            <div className="text-[11px] text-[#525C55] capitalize">
                              {d.toolType.replace('_', ' ')}
                              {d.budgetCurrency ? ` · ${d.budgetCurrency}` : ''}
                            </div>
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${d.title}`}
                            onClick={() => setPendingDelete(d)}
                            className="text-[#758079] hover:text-[#991B1B] p-1 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </>
            )}
          </div>
        </div>

        {/* Right: Interactive Budget Calculator + Editable Document Workspace */}
        <div className="lg:col-span-7 space-y-6">
          {toolType === 'budget' && (
            <NGOBudgetCalculator
              currency={currency}
              rows={budgetRows}
              onChangeRows={setBudgetRows}
              onInsertTable={handleInsertBudgetTable}
            />
          )}

          {/* Document Editor */}
          <div className="bg-white border border-[#E3E0D8] flex flex-col min-h-[540px]">
            <div className="p-4 border-b border-[#E3E0D8] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  type="text"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  placeholder="Document title..."
                  className="flex-1 min-w-[180px] text-sm font-semibold text-[#171C19] focus:outline-none border-b border-transparent focus:border-[#134E2E] py-1"
                />
                <div className="flex items-center gap-1 border border-[#E3E0D8] p-0.5 bg-[#FAF9F6]">
                  <button
                    type="button"
                    onClick={() => setPreviewMode('preview')}
                    className={`px-2.5 py-1 text-xs font-medium cursor-pointer ${
                      previewMode === 'preview' ? 'bg-white text-[#134E2E]' : 'text-[#525C55]'
                    }`}
                  >
                    Formatted
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('edit')}
                    className={`px-2.5 py-1 text-xs font-medium cursor-pointer ${
                      previewMode === 'edit' ? 'bg-white text-[#134E2E]' : 'text-[#525C55]'
                    }`}
                  >
                    Edit Text
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('split')}
                    className={`hidden md:inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium cursor-pointer ${
                      previewMode === 'split' ? 'bg-white text-[#134E2E]' : 'text-[#525C55]'
                    }`}
                  >
                    <Columns2 className="w-3 h-3" /> Split
                  </button>
                </div>
              </div>

              {/* Compact meta status bar: words, pages, unsaved state, placeholder tracker */}
              {content && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#525C55]">
                  <div className="flex items-center flex-wrap gap-x-3 gap-y-1 tabular-nums">
                    <span>{wordStats.words.toLocaleString()} words</span>
                    <span aria-hidden="true">·</span>
                    <span>{wordStats.estPages} pages</span>
                    <span aria-hidden="true">·</span>
                    <span className={hasUnsavedChanges ? 'text-[#92400E] font-medium' : 'text-[#134E2E]'}>
                      {hasUnsavedChanges ? 'Unsaved changes' : activeDocId ? 'Saved to account' : 'Draft ready'}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    {placeholders.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowPlaceholders((v) => !v)}
                        className="text-[#92400E] font-medium hover:underline cursor-pointer tabular-nums"
                      >
                        {placeholders.length} {placeholders.length === 1 ? 'placeholder' : 'placeholders'} to fill
                      </button>
                    )}
                    {previousContent !== null && (
                      <button
                        type="button"
                        onClick={() => {
                          setContent(previousContent);
                          setPreviousContent(null);
                          setStatusMsg('Restored previous draft version.');
                        }}
                        className="inline-flex items-center gap-1 text-[#134E2E] font-medium hover:underline cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" /> Undo last change
                      </button>
                    )}
                  </div>
                </div>
              )}

              {showPlaceholders && placeholders.length > 0 && (
                <div className="bg-[#FDF8EC] border border-[#E6D5A8] px-3 py-2.5 text-[11px] text-[#7C5808] space-y-1">
                  <p className="font-semibold">
                    Replace these bracketed fields in Edit Text before submitting:
                  </p>
                  <p className="font-mono leading-relaxed">{placeholders.join(' · ')}</p>
                </div>
              )}
            </div>

            {statusMsg && (
              <div className="bg-[#F2F5F2] border-b border-[#DCE3DD] px-4 py-2 text-xs text-[#134E2E] flex items-center justify-between gap-2">
                <span>{statusMsg}</span>
                <button
                  type="button"
                  aria-label="Dismiss message"
                  onClick={() => setStatusMsg('')}
                  className="text-[#134E2E] hover:opacity-70 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {content && draftSource === 'instant' && (
              <div className="bg-[#FDFBF5] border-b border-[#E6DFC9] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <p className="text-[#525C55]">
                  <span className="font-semibold text-[#171C19]">Zero-credit framework ready.</span>{' '}
                  Happy with the structure? Upgrade the prose for competitive donor submission.
                </p>
                <button
                  type="button"
                  disabled={polishing || refining || generating}
                  onClick={() => void handlePolishWithAI()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] disabled:opacity-60 whitespace-nowrap cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {polishing ? 'Polishing...' : 'Polish with AI'}
                </button>
              </div>
            )}

            <div className="flex-1 p-5 overflow-y-auto max-h-[620px]">
              {!content ? (
                <div className="h-full flex flex-col items-center justify-center text-sm text-[#758079] text-center py-16 space-y-3 max-w-md mx-auto">
                  <ActiveToolIcon className="w-7 h-7 text-[#9EB0A3]" />
                  <p className="font-display text-lg text-[#171C19]">Ready to draft your {activeTool.shortLabel}</p>
                  <p className="text-xs text-[#525C55] leading-relaxed">
                    Fill out the form on the left — or pick one of the example prompts — and click{' '}
                    <strong>Generate {activeTool.label}</strong>. You can then refine, edit, save, and
                    export as formatted PDF or Word (.docx).
                  </p>
                </div>
              ) : previewMode === 'edit' ? (
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full h-[480px] font-mono text-xs leading-relaxed text-[#171C19] focus:outline-none resize-none"
                />
              ) : previewMode === 'split' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 min-h-[480px]">
                  <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    className="w-full h-[480px] font-mono text-xs leading-relaxed text-[#171C19] border border-[#E3E0D8] p-3 focus:border-[#134E2E] focus:outline-none resize-none"
                  />
                  <div className="h-[480px] overflow-y-auto border border-[#ECE9E1] p-4 bg-[#FAF9F6]">
                    <MarkdownView content={content} />
                  </div>
                </div>
              ) : (
                <MarkdownView content={content} />
              )}
            </div>

            {content && (
              <div className="p-4 border-t border-[#E3E0D8] bg-[#FAF9F6] space-y-4">
                {/* Iterative AI Refinement Bar */}
                <div className="space-y-2 pb-3 border-b border-[#E3E0D8]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#134E2E]">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Refine this draft</span>
                    </div>
                    {draftSource !== 'polished' && (
                      <button
                        type="button"
                        disabled={polishing || refining || generating}
                        onClick={() => void handlePolishWithAI()}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#134E2E] hover:underline underline-offset-2 disabled:opacity-50 cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3" />
                        {polishing ? 'Polishing...' : 'Polish with AI (1 credit)'}
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
                    {REFINE_QUICK_ACTIONS.map((action) => (
                      <button
                        key={action.label}
                        type="button"
                        disabled={refining || polishing || generating}
                        onClick={() => void handleRefine(action.instruction)}
                        className="text-[#134E2E] hover:underline underline-offset-2 disabled:opacity-50 cursor-pointer"
                      >
                        {action.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2 pt-0.5">
                    <input
                      type="text"
                      value={refineInstruction}
                      onChange={(e) => setRefineInstruction(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void handleRefine();
                        }
                      }}
                      placeholder="Custom instruction (e.g. shorten to 500 words, adapt for women-led CBO)..."
                      className="flex-1 border border-[#D4CFC4] bg-white px-3 py-1.5 text-xs focus:border-[#134E2E] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={refining || polishing || generating || refineInstruction.trim().length < 4}
                      onClick={() => void handleRefine()}
                      className="px-3.5 py-1.5 text-xs font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] disabled:opacity-50 whitespace-nowrap cursor-pointer"
                    >
                      {refining ? 'Refining...' : 'Apply'}
                    </button>
                  </div>
                </div>

                {/* Next Steps Chaining across all tools */}
                {activeTool.nextSteps.length > 0 && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pb-3 border-b border-[#E3E0D8] text-xs">
                    <span className="text-[#525C55] font-medium">Next step with this draft:</span>
                    {activeTool.nextSteps.map((step) => (
                      <button
                        key={step.tool}
                        type="button"
                        onClick={() => chainDraftTo(step.tool)}
                        className="inline-flex items-center gap-1 font-semibold text-[#134E2E] hover:underline cursor-pointer"
                      >
                        {step.label} <ArrowRight className="w-3 h-3" />
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[11px] text-[#525C55] max-w-xs">
                    AI drafts require team review and are not legal advice or donor approvals.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={generating || refining || details.trim().length < 10}
                      onClick={() => void handleGenerate(undefined, variation + 1)}
                      title={lastAngleLabel ? `Current angle: ${lastAngleLabel}. Click to draft a fresh framing.` : 'Generate a fresh creative framing'}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-[#D4CFC4] bg-white text-[#134E2E] hover:border-[#134E2E] disabled:opacity-50 cursor-pointer"
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                      {generating ? 'Drafting...' : 'Try New Angle'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCopy()}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-[#D4CFC4] bg-white hover:border-[#134E2E] cursor-pointer"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-[#134E2E]" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSaveDraft()}
                      disabled={saving}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-[#134E2E] text-[#134E2E] bg-white hover:bg-[#F2F5F2] disabled:opacity-60 cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : activeDocId ? 'Update Draft' : 'Save Draft'}
                    </button>
                    <button
                      type="button"
                      disabled={exporting !== null}
                      onClick={() => void handleExportPDF()}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] disabled:opacity-60 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" /> {exporting === 'pdf' ? 'Exporting...' : 'PDF'}
                    </button>
                    <button
                      type="button"
                      disabled={exporting !== null}
                      onClick={() => void handleExportDOCX()}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-[#134E2E] bg-white text-[#134E2E] hover:bg-[#F2F5F2] disabled:opacity-60 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" /> {exporting === 'docx' ? 'Exporting...' : 'DOCX'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Confirmation Modals */}
      <ConfirmActionModal
        open={Boolean(pendingDelete)}
        title="Delete saved draft?"
        message={`This will permanently remove "${pendingDelete?.title || ''}" from your account.`}
        confirmLabel="Delete draft"
        busy={deleting}
        onConfirm={confirmDeleteDoc}
        onCancel={() => setPendingDelete(null)}
      />

      <ConfirmActionModal
        open={Boolean(pendingLoad)}
        title="Replace unsaved changes?"
        message={`You have unsaved edits in your current workspace. Loading "${pendingLoad?.title || ''}" will replace them.`}
        confirmLabel="Load draft"
        onConfirm={() => {
          if (pendingLoad) applyLoadDoc(pendingLoad);
        }}
        onCancel={() => setPendingLoad(null)}
      />

      <ConfirmActionModal
        open={pendingReset}
        title="Start a new blank draft?"
        message="You have unsaved edits in your current workspace. Starting fresh will clear the current draft and local backup."
        confirmLabel="Start blank"
        onConfirm={resetToBlankDraft}
        onCancel={() => setPendingReset(false)}
      />
    </div>
  );
}
