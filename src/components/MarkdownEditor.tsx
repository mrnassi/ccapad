import { useRef, useState } from 'react';
import {
  Bold,
  Eye,
  Heading2,
  Heading3,
  Link2,
  List,
  ListChecks,
  PenLine,
  Table2,
} from 'lucide-react';
import { MarkdownView } from './MarkdownView';

export interface MarkdownTemplate {
  label: string;
  content: string;
}

interface MarkdownEditorProps {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  rows?: number;
  maxLength?: number;
  label?: string;
  templates?: MarkdownTemplate[];
  compact?: boolean;
}

export function MarkdownEditor({
  value,
  onChange,
  placeholder = 'Write content using Markdown...',
  rows = 8,
  maxLength,
  label,
  templates,
  compact = false,
}: MarkdownEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [mode, setMode] = useState<'write' | 'split' | 'preview'>(compact ? 'write' : 'split');

  const wordCount = value.trim() ? value.trim().split(/\s+/).length : 0;

  const insertSnippet = (before: string, after = '', fallback = 'text') => {
    const el = textareaRef.current;
    if (!el) {
      onChange(`${value}${before}${fallback}${after}`);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.slice(start, end) || fallback;
    const next = value.slice(0, start) + before + selected + after + value.slice(end);
    if (maxLength && next.length > maxLength) return;
    onChange(next);
    window.requestAnimationFrame(() => {
      el.focus();
      const cursorStart = start + before.length;
      const cursorEnd = cursorStart + selected.length;
      el.setSelectionRange(cursorStart, cursorEnd);
    });
  };

  return (
    <div className="border border-[#D4CFC4] bg-white">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#FAF9F6] border-b border-[#E3E0D8]">
        <div className="flex flex-wrap items-center gap-1">
          {label && (
            <span className="text-[11px] font-semibold text-[#525C55] uppercase tracking-wide mr-2">
              {label}
            </span>
          )}
          <button
            type="button"
            title="Section heading (H2)"
            onClick={() => insertSnippet('\n## ', '\n', 'Section Heading')}
            className="p-1.5 text-[#3F4842] hover:bg-[#ECEAE3] hover:text-[#134E2E] cursor-pointer"
          >
            <Heading2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Subheading (H3)"
            onClick={() => insertSnippet('\n### ', '\n', 'Subheading')}
            className="p-1.5 text-[#3F4842] hover:bg-[#ECEAE3] hover:text-[#134E2E] cursor-pointer"
          >
            <Heading3 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Bold"
            onClick={() => insertSnippet('**', '**', 'bold text')}
            className="p-1.5 text-[#3F4842] hover:bg-[#ECEAE3] hover:text-[#134E2E] cursor-pointer"
          >
            <Bold className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Bullet list"
            onClick={() => insertSnippet('\n- ', '\n- Second item\n', 'First item')}
            className="p-1.5 text-[#3F4842] hover:bg-[#ECEAE3] hover:text-[#134E2E] cursor-pointer"
          >
            <List className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Checklist"
            onClick={() =>
              insertSnippet('\n- [ ] ', '\n- [ ] Next required document\n', 'Required item')
            }
            className="p-1.5 text-[#3F4842] hover:bg-[#ECEAE3] hover:text-[#134E2E] cursor-pointer"
          >
            <ListChecks className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Insert link"
            onClick={() => insertSnippet('[', '](https://example.org)', 'Link text')}
            className="p-1.5 text-[#3F4842] hover:bg-[#ECEAE3] hover:text-[#134E2E] cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5" />
          </button>
          {!compact && (
            <button
              type="button"
              title="Insert table"
              onClick={() =>
                insertSnippet(
                  '\n| Item | Description | Status |\n| --- | --- | --- |\n| ',
                  ' | Details | Pending |\n',
                  'Row 1'
                )
              }
              className="p-1.5 text-[#3F4842] hover:bg-[#ECEAE3] hover:text-[#134E2E] cursor-pointer"
            >
              <Table2 className="w-3.5 h-3.5" />
            </button>
          )}
          {templates && templates.length > 0 && (
            <select
              aria-label="Insert starter template"
              defaultValue=""
              onChange={(e) => {
                const tpl = templates.find((t) => t.label === e.target.value);
                if (tpl) {
                  const next = value.trim() ? `${value.trim()}\n\n${tpl.content}` : tpl.content;
                  onChange(maxLength ? next.slice(0, maxLength) : next);
                }
                e.target.value = '';
              }}
              className="ml-1.5 text-[11px] border border-[#D4CFC4] bg-white px-2 py-1 text-[#3F4842] cursor-pointer"
            >
              <option value="">Insert template...</option>
              {templates.map((t) => (
                <option key={t.label} value={t.label}>
                  {t.label}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Mode switcher */}
        <div className="flex items-center border border-[#D4CFC4] bg-white text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => setMode('write')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 cursor-pointer ${
              mode === 'write' ? 'bg-[#134E2E] text-white' : 'text-[#525C55] hover:text-[#171C19]'
            }`}
          >
            <PenLine className="w-3 h-3" /> Write
          </button>
          {!compact && (
            <button
              type="button"
              onClick={() => setMode('split')}
              className={`hidden md:inline-flex items-center gap-1 px-2.5 py-1 border-x border-[#D4CFC4] cursor-pointer ${
                mode === 'split' ? 'bg-[#134E2E] text-white' : 'text-[#525C55] hover:text-[#171C19]'
              }`}
            >
              Split
            </button>
          )}
          <button
            type="button"
            onClick={() => setMode('preview')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 cursor-pointer ${
              mode === 'preview' ? 'bg-[#134E2E] text-white' : 'text-[#525C55] hover:text-[#171C19]'
            }`}
          >
            <Eye className="w-3 h-3" /> Preview
          </button>
        </div>
      </div>

      {/* Body */}
      <div className={mode === 'split' ? 'grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#E3E0D8]' : ''}>
        {(mode === 'write' || mode === 'split') && (
          <textarea
            ref={textareaRef}
            rows={rows}
            maxLength={maxLength}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full px-3.5 py-3 text-xs font-mono text-[#171C19] leading-relaxed focus:outline-none resize-y bg-white"
          />
        )}
        {(mode === 'preview' || mode === 'split') && (
          <div className="px-4 py-3 bg-[#FCFBF8] max-h-[340px] overflow-y-auto">
            {value.trim() ? (
              <MarkdownView content={value} className="text-sm" />
            ) : (
              <p className="text-xs text-[#758079] italic">Live formatted preview appears here...</p>
            )}
          </div>
        )}
      </div>

      {/* Status footer */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-[#FAF9F6] border-t border-[#E3E0D8] text-[11px] text-[#525C55]">
        <span>Supports headings, **bold**, lists, tables, and [links](https://...)</span>
        <span className="font-mono tabular-nums">
          {wordCount} {wordCount === 1 ? 'word' : 'words'}
          {maxLength ? ` · ${value.length}/${maxLength}` : ` · ${value.length} chars`}
        </span>
      </div>
    </div>
  );
}
