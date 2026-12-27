import { useMemo, useState } from 'react';
import { Download, Plus, Trash2 } from 'lucide-react';
import { exportAsCSV } from '../lib/documentExport';
import { BUDGET_PRESETS, CURRENCY_SYMBOLS, type BudgetLine } from './ngoStudioData';

interface NGOBudgetCalculatorProps {
  currency: 'NGN' | 'USD' | 'GBP' | 'EUR';
  rows: BudgetLine[];
  onChangeRows: (rows: BudgetLine[]) => void;
  onInsertTable: (tableMarkdown: string, total: number) => void;
}

export function NGOBudgetCalculator({
  currency,
  rows,
  onChangeRows,
  onInsertTable,
}: NGOBudgetCalculatorProps) {
  const [overheadPct, setOverheadPct] = useState(10);
  const [contingencyPct, setContingencyPct] = useState(5);
  const symbol = CURRENCY_SYMBOLS[currency];

  const stats = useMemo(() => {
    const subtotals = new Map<string, number>();
    let directTotal = 0;
    for (const r of rows) {
      const cat = r.category.trim() || 'Other';
      const lineTotal = Math.max(0, Number(r.qty) || 0) * Math.max(0, Number(r.unitCost) || 0);
      directTotal += lineTotal;
      subtotals.set(cat, (subtotals.get(cat) || 0) + lineTotal);
    }
    const overheadAmount = Math.round(directTotal * (Math.max(0, overheadPct) / 100));
    const contingencyAmount = Math.round(directTotal * (Math.max(0, contingencyPct) / 100));
    const grandTotal = directTotal + overheadAmount + contingencyAmount;
    return {
      subtotals: Array.from(subtotals.entries()),
      directTotal,
      overheadAmount,
      contingencyAmount,
      grandTotal,
    };
  }, [rows, overheadPct, contingencyPct]);

  const updateRow = (idx: number, patch: Partial<BudgetLine>) => {
    const next = rows.map((r, i) => (i === idx ? { ...r, ...patch } : r));
    onChangeRows(next);
  };

  const handleInsert = () => {
    const lines = [
      `## Preliminary Project Budget (${currency} — Estimate Only)`,
      '| Category | Line Item | Qty | Unit Cost | Total | Justification |',
      '| --- | --- | --- | --- | --- | --- |',
      ...rows.map((r) => {
        const lineTotal = Math.max(0, Number(r.qty) || 0) * Math.max(0, Number(r.unitCost) || 0);
        return `| ${r.category || 'Other'} | ${r.item || 'Line item'} | ${r.qty} | ${symbol}${(Number(r.unitCost) || 0).toLocaleString()} | ${symbol}${lineTotal.toLocaleString()} | ${r.justification || '—'} |`;
      }),
      `| **Direct Subtotal** | | | | **${symbol}${stats.directTotal.toLocaleString()}** | Direct project costs |`,
    ];
    if (overheadPct > 0) {
      lines.push(
        `| Indirect / Admin (${overheadPct}%) | Organisational overhead & bank charges | 1 | ${symbol}${stats.overheadAmount.toLocaleString()} | ${symbol}${stats.overheadAmount.toLocaleString()} | Check donor cap |`
      );
    }
    if (contingencyPct > 0) {
      lines.push(
        `| Contingency (${contingencyPct}%) | Inflation & logistics buffer | 1 | ${symbol}${stats.contingencyAmount.toLocaleString()} | ${symbol}${stats.contingencyAmount.toLocaleString()} | Preliminary buffer |`
      );
    }
    lines.push(
      `| **GRAND TOTAL** | | | | **${currency} ${symbol}${stats.grandTotal.toLocaleString()}** | Preliminary estimate — verify local quotes |`
    );
    onInsertTable(lines.join('\n'), stats.grandTotal);
  };

  const handleExportCSV = () => {
    const csvRows: string[][] = [
      ['Category', 'Line Item', 'Quantity', `Unit Cost (${currency})`, `Total (${currency})`, 'Justification'],
      ...rows.map((r) => {
        const qty = Math.max(0, Number(r.qty) || 0);
        const unit = Math.max(0, Number(r.unitCost) || 0);
        return [r.category, r.item, String(qty), String(unit), String(qty * unit), r.justification];
      }),
      ['Direct Subtotal', '', '', '', String(stats.directTotal), ''],
    ];
    if (overheadPct > 0) {
      csvRows.push([`Indirect/Admin (${overheadPct}%)`, 'Overhead & admin', '1', String(stats.overheadAmount), String(stats.overheadAmount), '']);
    }
    if (contingencyPct > 0) {
      csvRows.push([`Contingency (${contingencyPct}%)`, 'Buffer', '1', String(stats.contingencyAmount), String(stats.contingencyAmount), '']);
    }
    csvRows.push(['GRAND TOTAL', '', '', '', String(stats.grandTotal), 'Preliminary estimate']);
    exportAsCSV(`ngo-budget-${currency.toLowerCase()}`, csvRows);
  };

  return (
    <div className="bg-white border border-[#E3E0D8] p-5 space-y-4">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h3 className="font-display text-lg font-semibold text-[#171C19]">
            Interactive Budget Calculator ({currency} · {symbol})
          </h3>
          <p className="text-xs text-[#525C55] mt-0.5">
            Verify unit costs, add overhead or contingency %, and export as CSV or insert directly into your proposal.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() =>
              onChangeRows([
                ...rows,
                { category: 'Activities', item: 'New line item', qty: 1, unitCost: 0, justification: '' },
              ])
            }
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-[#134E2E] text-[#134E2E] hover:bg-[#F2F5F2] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Row
          </button>
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-[#D4CFC4] text-[#171C19] hover:border-[#134E2E] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
        </div>
      </div>

      {/* Quick Presets */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-[#525C55]">
        <span className="font-medium text-[#171C19]">Load preset:</span>
        {BUDGET_PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => onChangeRows(preset.rows.map((r) => ({ ...r })))}
            className="text-[#134E2E] hover:underline underline-offset-2 cursor-pointer"
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto border border-[#ECE9E1]">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="border-b border-[#E3E0D8] bg-[#F2F5F2]">
              <th className="p-2 text-left font-semibold">Category</th>
              <th className="p-2 text-left font-semibold">Line Item</th>
              <th className="p-2 text-right font-semibold">Qty</th>
              <th className="p-2 text-right font-semibold">Unit Cost ({symbol})</th>
              <th className="p-2 text-left font-semibold">Justification</th>
              <th className="p-2 text-right font-semibold">Total</th>
              <th className="p-2 w-8"></th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-[#758079]">
                  No budget lines yet. Click “Add Row” or choose a preset above.
                </td>
              </tr>
            ) : (
              rows.map((row, idx) => {
                const lineTotal = Math.max(0, Number(row.qty) || 0) * Math.max(0, Number(row.unitCost) || 0);
                return (
                  <tr key={idx} className="border-b border-[#ECE9E1] last:border-b-0">
                    <td className="p-1.5">
                      <input
                        aria-label="Budget category"
                        value={row.category}
                        onChange={(e) => updateRow(idx, { category: e.target.value })}
                        className="w-24 border border-[#E3E0D8] px-1.5 py-1 focus:border-[#134E2E] focus:outline-none"
                      />
                    </td>
                    <td className="p-1.5">
                      <input
                        aria-label="Budget line item"
                        value={row.item}
                        onChange={(e) => updateRow(idx, { item: e.target.value })}
                        className="w-full min-w-[140px] border border-[#E3E0D8] px-1.5 py-1 focus:border-[#134E2E] focus:outline-none"
                      />
                    </td>
                    <td className="p-1.5 text-right">
                      <input
                        aria-label="Quantity"
                        type="number"
                        min={0}
                        value={row.qty}
                        onChange={(e) => updateRow(idx, { qty: Number(e.target.value) })}
                        className="w-14 border border-[#E3E0D8] px-1.5 py-1 text-right tabular-nums focus:border-[#134E2E] focus:outline-none"
                      />
                    </td>
                    <td className="p-1.5 text-right">
                      <input
                        aria-label="Unit cost"
                        type="number"
                        min={0}
                        value={row.unitCost}
                        onChange={(e) => updateRow(idx, { unitCost: Number(e.target.value) })}
                        className="w-24 border border-[#E3E0D8] px-1.5 py-1 text-right tabular-nums focus:border-[#134E2E] focus:outline-none"
                      />
                    </td>
                    <td className="p-1.5">
                      <input
                        aria-label="Justification"
                        value={row.justification}
                        onChange={(e) => updateRow(idx, { justification: e.target.value })}
                        placeholder="Basis / note"
                        className="w-full min-w-[120px] border border-[#E3E0D8] px-1.5 py-1 focus:border-[#134E2E] focus:outline-none"
                      />
                    </td>
                    <td className="p-1.5 text-right font-mono tabular-nums whitespace-nowrap">
                      {symbol}
                      {lineTotal.toLocaleString()}
                    </td>
                    <td className="p-1.5 text-center">
                      <button
                        type="button"
                        aria-label="Remove budget row"
                        onClick={() => onChangeRows(rows.filter((_, i) => i !== idx))}
                        className="text-[#758079] hover:text-[#991B1B] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Overhead / Contingency & Subtotals */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
        <div className="bg-[#FAF9F6] border border-[#ECE9E1] p-3.5 space-y-2 text-xs">
          <p className="font-semibold text-[#171C19]">Subtotals by Category</p>
          {stats.subtotals.length === 0 ? (
            <p className="text-[#758079]">No categories yet.</p>
          ) : (
            <div className="space-y-1">
              {stats.subtotals.map(([cat, amt]) => (
                <div key={cat} className="flex items-center justify-between gap-2 text-[#3F4842]">
                  <span>{cat}</span>
                  <span className="font-mono tabular-nums">
                    {symbol}
                    {amt.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[#FAF9F6] border border-[#ECE9E1] p-3.5 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#525C55]">Direct Subtotal</span>
            <span className="font-mono tabular-nums font-medium">
              {symbol}
              {stats.directTotal.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <label className="text-[#525C55] flex items-center gap-1.5">
              Indirect / Admin %
              <input
                type="number"
                min={0}
                max={30}
                value={overheadPct}
                onChange={(e) => setOverheadPct(Math.max(0, Math.min(30, Number(e.target.value) || 0)))}
                className="w-12 border border-[#D4CFC4] bg-white px-1.5 py-0.5 text-right tabular-nums"
              />
            </label>
            <span className="font-mono tabular-nums">
              {symbol}
              {stats.overheadAmount.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <label className="text-[#525C55] flex items-center gap-1.5">
              Contingency %
              <input
                type="number"
                min={0}
                max={20}
                value={contingencyPct}
                onChange={(e) => setContingencyPct(Math.max(0, Math.min(20, Number(e.target.value) || 0)))}
                className="w-12 border border-[#D4CFC4] bg-white px-1.5 py-0.5 text-right tabular-nums"
              />
            </label>
            <span className="font-mono tabular-nums">
              {symbol}
              {stats.contingencyAmount.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#DEDAD0] text-sm font-semibold text-[#134E2E]">
            <span>Grand Total</span>
            <span className="font-mono tabular-nums">
              {currency} {symbol}
              {stats.grandTotal.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={handleInsert}
        className="px-4 py-2 text-xs font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] cursor-pointer"
      >
        Insert Full Budget Table into Draft Editor
      </button>
    </div>
  );
}
