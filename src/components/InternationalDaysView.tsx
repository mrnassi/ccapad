import { useMemo, useState } from 'react';
import { CalendarPlus, Check, Copy, ExternalLink, Search, X } from 'lucide-react';
import {
  INTERNATIONAL_DAY_MONTHS,
  INTERNATIONAL_DAY_THEMES,
  INTERNATIONAL_DAYS,
  getNextObservanceIso,
  type InternationalDayItem,
  type InternationalDayTheme,
} from '../lib/internationalDaysData';
import { downloadDeadlineICS, formatDeadlineDisplay } from '../lib/smartHelpers';

export function InternationalDaysView() {
  const [selectedMonth, setSelectedMonth] = useState<'all' | number>('all');
  const [selectedTheme, setSelectedTheme] = useState<'all' | InternationalDayTheme>('all');
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return INTERNATIONAL_DAYS.filter((item) => {
      if (selectedMonth !== 'all' && item.month !== selectedMonth) return false;
      if (selectedTheme !== 'all' && item.theme !== selectedTheme) return false;
      if (q) {
        const hay = `${item.title} ${item.dateLabel} ${INTERNATIONAL_DAY_MONTHS[item.month - 1]} ${item.organiser} ${item.theme} ${item.brief} ${item.ngoAction}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => a.month - b.month || a.day - b.day || a.title.localeCompare(b.title));
  }, [selectedMonth, selectedTheme, query]);

  const groupedByMonth = useMemo(() => {
    const map = new Map<number, InternationalDayItem[]>();
    for (const item of filtered) {
      const list = map.get(item.month) || [];
      list.push(item);
      map.set(item.month, list);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [filtered]);

  const handleCopy = async (item: InternationalDayItem) => {
    const text = `${item.title} — ${item.dateLabel} (${item.organiser})\n${item.brief}\nNGO idea: ${item.ngoAction}\nOfficial link: ${item.officialUrl}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const monthCounts = useMemo(() => {
    const map: Record<number, number> = {};
    for (const d of INTERNATIONAL_DAYS) {
      map[d.month] = (map[d.month] || 0) + 1;
    }
    return map;
  }, []);

  return (
    <section className="space-y-6">
      <div className="bg-[#FAF9F6] border border-[#E3E0D8] p-5 md:p-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#134E2E]">
            Annual Advocacy &amp; Awareness Calendar · 1 January – 31 December
          </p>
          <h2 className="font-display text-2xl font-semibold text-[#171C19]">
            {INTERNATIONAL_DAYS.length} International Days for NGOs &amp; Civil Society
          </h2>
          <p className="text-xs md:text-sm text-[#525C55] leading-relaxed">
            Plan your campaigns, community dialogues, policy briefs, and donor updates year-round.
            Movable observances (such as World Leprosy Day or Safer Internet Day) show their usual
            date rule — verify exact dates each year on the official link.
          </p>
        </div>
        {(selectedMonth !== 'all' || selectedTheme !== 'all' || query.trim()) && (
          <button
            type="button"
            onClick={() => {
              setSelectedMonth('all');
              setSelectedTheme('all');
              setQuery('');
            }}
            className="self-start md:self-auto text-xs font-semibold text-[#134E2E] hover:underline whitespace-nowrap cursor-pointer"
          >
            Reset calendar filters
          </button>
        )}
      </div>

      {/* Month Strip */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-[#E3E0D8]">
        <button
          type="button"
          onClick={() => setSelectedMonth('all')}
          className={`px-3 py-2.5 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
            selectedMonth === 'all'
              ? 'border-[#134E2E] text-[#134E2E]'
              : 'border-transparent text-[#525C55] hover:text-[#171C19]'
          }`}
        >
          All ({INTERNATIONAL_DAYS.length})
        </button>
        {INTERNATIONAL_DAY_MONTHS.map((name, idx) => {
          const m = idx + 1;
          const active = selectedMonth === m;
          return (
            <button
              key={name}
              type="button"
              onClick={() => setSelectedMonth(m)}
              className={`px-2.5 py-2.5 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                active
                  ? 'border-[#134E2E] text-[#134E2E]'
                  : 'border-transparent text-[#525C55] hover:text-[#171C19]'
              }`}
            >
              {name.slice(0, 3)}{' '}
              <span className="font-mono text-[10px] text-[#758079] tabular-nums">
                {monthCounts[m] || 0}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Theme Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex items-center flex-1 bg-white border border-[#D4CFC4] px-3.5 focus-within:border-[#134E2E]">
          <Search className="w-4 h-4 text-[#758079] mr-2 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by day name, month, theme, or advocacy idea..."
            className="w-full py-2 text-xs md:text-sm focus:outline-none bg-transparent"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear calendar search"
              onClick={() => setQuery('')}
              className="text-[#758079] hover:text-[#171C19] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <select
          aria-label="Filter by theme"
          value={selectedTheme}
          onChange={(e) => setSelectedTheme(e.target.value as 'all' | InternationalDayTheme)}
          className="border border-[#D4CFC4] bg-white px-3 py-2 text-xs md:text-sm text-[#171C19] focus:border-[#134E2E] focus:outline-none sm:w-64"
        >
          <option value="all">All Focus Themes</option>
          {INTERNATIONAL_DAY_THEMES.map((theme) => (
            <option key={theme} value={theme}>
              {theme}
            </option>
          ))}
        </select>
      </div>

      {/* Grouped January – December List */}
      {groupedByMonth.length === 0 ? (
        <div className="bg-white border border-[#E3E0D8] py-12 px-6 text-center space-y-2">
          <p className="font-display text-lg font-semibold text-[#171C19]">
            No international days match your filters
          </p>
          <p className="text-xs text-[#525C55]">
            Try selecting another month, focus theme, or clearing your search text.
          </p>
        </div>
      ) : (
        <div className="space-y-10">
          {groupedByMonth.map(([monthNum, items]) => (
            <div key={monthNum} className="space-y-4">
              <div className="flex items-baseline justify-between border-b border-[#E3E0D8] pb-2">
                <h3 className="font-display text-2xl font-semibold text-[#171C19]">
                  {INTERNATIONAL_DAY_MONTHS[monthNum - 1]}
                </h3>
                <span className="font-mono text-xs text-[#525C55] tabular-nums">
                  {items.length} {items.length === 1 ? 'observance' : 'observances'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {items.map((item) => {
                  const nextIso = getNextObservanceIso(item);
                  const dl = formatDeadlineDisplay(nextIso);
                  return (
                    <article
                      key={item.id}
                      className="bg-white border border-[#E3E0D8] p-5 flex flex-col justify-between gap-4 card-lift hover:border-[#9EB0A3]"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-3 text-xs">
                          <span className="font-mono font-semibold text-[#134E2E] tabular-nums">
                            {item.dateLabel}
                            {item.movable ? ' (Annual rule)' : ''}
                          </span>
                          <span className="text-[11px] text-[#525C55] text-right truncate">
                            {item.theme}
                          </span>
                        </div>

                        <div>
                          <h4 className="font-display text-lg font-semibold text-[#171C19] leading-snug">
                            {item.title}
                          </h4>
                          <p className="text-xs text-[#6A736D] mt-0.5">{item.organiser}</p>
                        </div>

                        <p className="text-sm text-[#3F4842] leading-relaxed">{item.brief}</p>

                        <p className="text-xs text-[#134E2E] bg-[#F2F5F2] px-3 py-2 leading-relaxed">
                          <span className="font-semibold">NGO action idea:</span> {item.ngoAction}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-[#ECE9E1] flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span
                          className={`font-mono text-[11px] tabular-nums ${
                            dl.isUrgent ? 'text-[#92400E] font-semibold' : 'text-[#525C55]'
                          }`}
                        >
                          Next: {dl.text}
                        </span>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => void handleCopy(item)}
                            className="inline-flex items-center gap-1 text-[#525C55] hover:text-[#134E2E] cursor-pointer"
                          >
                            {copiedId === item.id ? (
                              <Check className="w-3.5 h-3.5 text-[#134E2E]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>{copiedId === item.id ? 'Copied' : 'Copy'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              downloadDeadlineICS({
                                title: item.title,
                                organisation: item.organiser,
                                deadline: nextIso,
                                url: item.officialUrl,
                                description: `${item.brief}\n\nNGO action idea: ${item.ngoAction}`,
                              })
                            }
                            className="inline-flex items-center gap-1 text-[#134E2E] font-semibold hover:underline cursor-pointer"
                          >
                            <CalendarPlus className="w-3.5 h-3.5" />
                            <span>Calendar</span>
                          </button>
                          <a
                            href={item.officialUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#134E2E] font-semibold hover:underline"
                          >
                            <span>Official</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
