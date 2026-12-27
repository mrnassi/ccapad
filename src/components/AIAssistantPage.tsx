import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, ExternalLink, Globe, RotateCcw, Send } from 'lucide-react';
import type { ChatMessage, Opportunity } from '../types';
import { MarkdownView } from './MarkdownView';
import {
  fetchAIConversations,
  recordAnalyticsEvent,
  saveAIConversation,
} from '../lib/firestoreService';
import { useAuth } from '../context/AuthContext';

interface AIAssistantPageProps {
  opportunities: Opportunity[];
  initialPrompt?: string;
  onOpenOpportunityBySlug: (slug: string, category?: string) => void;
}

const SUGGESTED_QUERIES = [
  'Find grants for small NGOs in Nigeria.',
  'I run a CAC-registered youth peacebuilding NGO in Plateau State. What should I look for?',
  'Find fully funded Master’s scholarships for Nigerians.',
  'Find leadership fellowships for young African changemakers.',
  'Find free proposal writing training for NGO staff.',
  'Find funding opportunities for women-led organisations.',
];

const WELCOME_MSG: ChatMessage = {
  role: 'assistant',
  text: `Hello! Welcome to CCAPAD Opportunity Hub.

I can help you discover grants, scholarships, jobs, fellowships, training programmes and development resources relevant to Nigeria.

Tell me about yourself or your organisation (state, CAC status, focus area, or study goals), and I will suggest relevant options and explain what to check next.`,
  timestamp: new Date().toISOString(),
};

export function AIAssistantPage({
  opportunities,
  initialPrompt = '',
  onOpenOpportunityBySlug,
}: AIAssistantPageProps) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MSG]);
  const [input, setInput] = useState(initialPrompt);
  const [useWebSearch, setUseWebSearch] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);
  const [savedHistory, setSavedHistory] = useState<{ id: string; title: string; messages: ChatMessage[] }[]>([]);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (user?.uid) {
      fetchAIConversations(user.uid)
        .then((items) => setSavedHistory(items))
        .catch(() => {});
    }
  }, [user?.uid]);

  useEffect(() => {
    if (messages.length > 1 || loading) {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages.length, loading]);

  const handleCopyReply = async (text: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      window.setTimeout(() => setCopiedIdx(null), 1800);
    } catch {
      // ignore clipboard restriction
    }
  };

  const sendMessage = async (textToSend?: string) => {
    const queryText = (textToSend ?? input).trim();
    if (!queryText || loading) return;

    setError('');
    const userMsg: ChatMessage = {
      role: 'user',
      text: queryText,
      timestamp: new Date().toISOString(),
    };
    const nextMsgs = [...messages, userMsg];
    setMessages(nextMsgs);
    setInput('');
    setLoading(true);
    recordAnalyticsEvent('ai_query', 'assistant', '', queryText.slice(0, 120));

    try {
      const stopWords = new Set(['find', 'for', 'the', 'and', 'with', 'that', 'from', 'into', 'are', 'open', 'in', 'to', 'of', 'a', 'an', 'me', 'my', 'i', 'what', 'should', 'look']);
      const queryTokens = queryText
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((t) => t.length > 2 && !stopWords.has(t));

      const rankedContext = [...opportunities]
        .map((o) => {
          const hay = `${o.title} ${o.organisation} ${o.category} ${o.shortDescription} ${(o.tags || []).join(' ')} ${o.nigeriaEligibility}`.toLowerCase();
          let score = 0;
          for (const tok of queryTokens) {
            if (o.title.toLowerCase().includes(tok)) score += 4;
            else if (o.category.toLowerCase().includes(tok)) score += 3;
            else if (hay.includes(tok)) score += 1;
          }
          if (o.nigeriaEligibility === 'Eligible') score += 1;
          if (o.status === 'Expired') score -= 5;
          return { o, score };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, 10)
        .map(({ o }) => ({
          slug: o.slug,
          title: o.title,
          organisation: o.organisation,
          category: o.category,
          nigeriaEligibility: o.nigeriaEligibility,
          deadline: o.deadline || 'Not specified by the source',
          verificationStatus: o.verificationStatus,
          shortDescription: (o.shortDescription || '').slice(0, 220),
          sourceUrl: o.sourceUrl || '',
          applicationUrl: o.applicationUrl || '',
          isDemo: o.isDemo,
        }));

      const response = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: queryText,
          useWebSearch,
          history: messages.slice(-4).map((m) => ({
            role: m.role,
            text: (m.text || '').slice(0, 500),
          })),
          publishedContext: rankedContext,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not reach the AI assistant.');
      }

      const assistantMsg: ChatMessage = {
        role: 'assistant',
        text: data.reply,
        sources: data.sources || [],
        matchedOpportunities: data.matchedOpportunities || [],
        timestamp: new Date().toISOString(),
      };
      const finalMsgs = [...nextMsgs, assistantMsg];
      setMessages(finalMsgs);

      if (user?.uid) {
        const title = conversationId ? savedHistory.find((c) => c.id === conversationId)?.title || queryText.slice(0, 60) : queryText.slice(0, 60);
        const savedId = await saveAIConversation(user.uid, title, finalMsgs, conversationId);
        setConversationId(savedId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage();
  };

  return (
    <div className="max-w-6xl mx-auto px-5 md:px-8 py-10">
      <div className="pb-6 border-b border-[#E3E0D8] mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#134E2E] mb-1">
            CCAPAD AI Opportunity Assistant
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#171C19]">
            Personalised Opportunity Guidance
          </h1>
          <p className="text-sm text-[#525C55] mt-1.5 max-w-2xl">
            Ask in plain English. Matches saved opportunities and Nigerian NGO guidance (CAC, SCUML,
            NDPA 2023) instantly using zero AI credits, and only calls AI when live web search or
            deeper reasoning is needed.
          </p>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-[#171C19] bg-white border border-[#D4CFC4] px-3.5 py-2 cursor-pointer self-start">
          <input
            type="checkbox"
            checked={useWebSearch}
            onChange={(e) => setUseWebSearch(e.target.checked)}
            className="accent-[#134E2E]"
          />
          <Globe className="w-3.5 h-3.5 text-[#134E2E]" />
          Search live web too (uses AI)
        </label>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar: Prompts & History */}
        <aside className="lg:col-span-4 space-y-6 order-2 lg:order-1">
          <div className="bg-white border border-[#E3E0D8] p-5 space-y-3">
            <h2 className="font-display text-base font-semibold text-[#171C19]">Suggested Questions</h2>
            <div className="space-y-1">
              {SUGGESTED_QUERIES.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={loading}
                  onClick={() => sendMessage(q)}
                  className="block w-full text-left text-xs text-[#3F4842] py-2.5 px-2 -mx-2 border-b border-[#ECE9E1] last:border-b-0 hover:text-[#134E2E] hover:bg-[#FAF9F6] transition-colors cursor-pointer disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {user && savedHistory.length > 0 && (
            <div className="bg-white border border-[#E3E0D8] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[#171C19]">
                  Recent Conversations
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setConversationId(undefined);
                    setMessages([WELCOME_MSG]);
                  }}
                  className="text-[11px] font-semibold text-[#134E2E] hover:underline cursor-pointer"
                >
                  New chat
                </button>
              </div>
              <div className="space-y-2">
                {savedHistory.slice(0, 6).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setConversationId(c.id);
                      setMessages(c.messages.length ? c.messages : [WELCOME_MSG]);
                    }}
                    className="block w-full text-left text-xs text-[#525C55] truncate py-1.5 hover:text-[#134E2E] cursor-pointer"
                  >
                    {c.title}
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* Main Chat Pane */}
        <section className="lg:col-span-8 flex flex-col bg-white border border-[#E3E0D8] min-h-[540px] order-1 lg:order-2">
          <div className="px-5 py-3 border-b border-[#ECE9E1] flex items-center justify-between gap-2 bg-[#FAF9F6]">
            <span className="text-xs font-medium text-[#525C55]">
              {useWebSearch ? 'Hub database + live web search enabled' : 'Grounded in CCAPAD Hub database'}
            </span>
            {messages.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  setConversationId(undefined);
                  setMessages([WELCOME_MSG]);
                  setError('');
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#134E2E] hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> New chat
              </button>
            )}
          </div>
          <div className="flex-1 p-5 md:p-6 space-y-6 overflow-y-auto max-h-[600px]">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`chat-bubble-in ${msg.role === 'user' ? 'flex justify-end' : 'space-y-4'}`}
              >
                {msg.role === 'user' ? (
                  <div className="max-w-[85%] bg-[#134E2E] text-white px-4 py-3 text-sm leading-relaxed">
                    {msg.text}
                  </div>
                ) : (
                  <div className="bg-[#FAF9F6] border border-[#E3E0D8] p-4 md:p-5 space-y-4">
                    <MarkdownView content={msg.text} />

                    {idx > 0 && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => void handleCopyReply(msg.text, idx)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#525C55] hover:text-[#134E2E] cursor-pointer"
                        >
                          {copiedIdx === idx ? (
                            <>
                              <Check className="w-3 h-3 text-[#134E2E]" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" /> Copy answer
                            </>
                          )}
                        </button>
                      </div>
                    )}

                    {/* Inline matched opportunity cards */}
                    {msg.matchedOpportunities && msg.matchedOpportunities.length > 0 && (
                      <div className="pt-3 border-t border-[#E3E0D8] space-y-2.5">
                        <p className="text-xs font-semibold text-[#134E2E]">
                          Referenced CCAPAD Hub Listings
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {msg.matchedOpportunities.map((m, mi) => (
                            <div
                              key={mi}
                              className="bg-white border border-[#E3E0D8] p-3 text-xs space-y-1 card-lift hover:border-[#9EB0A3]"
                            >
                              <div className="font-semibold text-[#171C19] leading-snug">{m.title}</div>
                              <div className="text-[#525C55]">{m.organisation}</div>
                              <div className="text-[#525C55]">
                                {m.eligibility} · {m.deadline}
                              </div>
                              <div className="pt-1 flex items-center gap-3">
                                {m.slug && (
                                  <button
                                    type="button"
                                    onClick={() => onOpenOpportunityBySlug(m.slug!, m.category)}
                                    className="font-semibold text-[#134E2E] underline cursor-pointer"
                                  >
                                    Open details
                                  </button>
                                )}
                                {m.applicationUrl && (
                                  <a
                                    href={m.applicationUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[#525C55] hover:text-[#134E2E] inline-flex items-center gap-1"
                                  >
                                    Source <ExternalLink className="w-3 h-3" />
                                  </a>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Grounding web citations */}
                    {msg.sources && msg.sources.length > 0 && (
                      <div className="pt-3 border-t border-[#E3E0D8]">
                        <p className="text-xs font-semibold text-[#525C55] mb-2">Web Sources Cited</p>
                        <ul className="space-y-1">
                          {msg.sources.map((src, si) => (
                            <li key={si}>
                              <a
                                href={src.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs text-[#134E2E] hover:underline break-all"
                              >
                                <ExternalLink className="w-3 h-3 shrink-0" />
                                {src.title || src.url}
                              </a>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="inline-flex items-center gap-3 text-xs text-[#525C55] bg-[#FAF9F6] border border-[#E3E0D8] px-4 py-3 chat-bubble-in">
                <span className="inline-flex items-end gap-1 h-3" aria-hidden="true">
                  <span className="typing-bar" />
                  <span className="typing-bar typing-bar-2" />
                  <span className="typing-bar typing-bar-3" />
                </span>
                <span>
                  Reviewing opportunities{useWebSearch ? ' and searching official web sources' : ''}...
                </span>
              </div>
            )}

            {error && (
              <div className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#F5C6CB] px-4 py-3 chat-bubble-in">
                {error}
              </div>
            )}
            <div ref={chatBottomRef} />
          </div>

          <form onSubmit={handleSubmit} className="border-t border-[#E3E0D8] p-4 flex gap-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about grants, scholarships, jobs, or NGO eligibility..."
              className="flex-1 border border-[#D4CFC4] px-3.5 py-2.5 text-sm focus:border-[#134E2E] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] disabled:opacity-50 cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" /> Send
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
