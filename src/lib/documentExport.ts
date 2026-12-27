function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function safeFilename(title: string, ext: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `${base || 'ccapad-document'}.${ext}`;
}

function cleanInlineMarkdown(text: string): string {
  return text
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '$1 ($2)');
}

function isSeparatorRow(cells: string[]): boolean {
  return cells.length > 0 && cells.every((c) => /^[-:\s]+$/.test(c.trim()));
}

interface ParsedBlock {
  type: 'h1' | 'h2' | 'h3' | 'bullet' | 'paragraph' | 'table' | 'spacer';
  text?: string;
  rows?: string[][];
}

function parseMarkdownBlocks(content: string): ParsedBlock[] {
  const blocks: ParsedBlock[] = [];
  let tableBuffer: string[][] = [];

  const flushTable = () => {
    if (tableBuffer.length > 0) {
      const cleaned = tableBuffer.filter((r) => !isSeparatorRow(r));
      if (cleaned.length > 0) {
        blocks.push({ type: 'table', rows: cleaned });
      }
      tableBuffer = [];
    }
  };

  for (const rawLine of content.split('\n')) {
    const line = rawLine.trim();
    if (!line) {
      flushTable();
      if (blocks.length > 0 && blocks[blocks.length - 1].type !== 'spacer') {
        blocks.push({ type: 'spacer' });
      }
      continue;
    }

    if (line.startsWith('|') && line.endsWith('|')) {
      const cells = line
        .slice(1, -1)
        .split('|')
        .map((c) => cleanInlineMarkdown(c.trim()));
      tableBuffer.push(cells);
      continue;
    }
    flushTable();

    if (line.startsWith('### ')) {
      blocks.push({ type: 'h3', text: cleanInlineMarkdown(line.slice(4)) });
    } else if (line.startsWith('## ')) {
      blocks.push({ type: 'h2', text: cleanInlineMarkdown(line.slice(3)) });
    } else if (line.startsWith('# ')) {
      blocks.push({ type: 'h1', text: cleanInlineMarkdown(line.slice(2)) });
    } else if (/^[-*]\s+/.test(line)) {
      blocks.push({ type: 'bullet', text: `• ${cleanInlineMarkdown(line.replace(/^[-*]\s+/, ''))}` });
    } else if (/^\d+\.\s+/.test(line)) {
      blocks.push({ type: 'bullet', text: cleanInlineMarkdown(line) });
    } else {
      blocks.push({ type: 'paragraph', text: cleanInlineMarkdown(line) });
    }
  }

  flushTable();
  return blocks;
}

export async function exportAsPDF(title: string, content: string, subtitle?: string) {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  const bottomLimit = pageHeight - 46;
  let y = 52;

  const ensureSpace = (needed: number) => {
    if (y + needed > bottomLimit) {
      pdf.addPage();
      y = 48;
    }
  };

  // Header strip
  pdf.setFillColor(19, 78, 46);
  pdf.rect(0, 0, pageWidth, 8, 'F');

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9);
  pdf.setTextColor(19, 78, 46);
  pdf.text('CCAPAD OPPORTUNITY HUB', margin, y);
  y += 20;

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(17);
  pdf.setTextColor(23, 28, 25);
  const titleLines = pdf.splitTextToSize(title, maxWidth);
  pdf.text(titleLines, margin, y);
  y += titleLines.length * 21 + 4;

  if (subtitle) {
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9.5);
    pdf.setTextColor(82, 92, 85);
    const subLines = pdf.splitTextToSize(subtitle, maxWidth);
    pdf.text(subLines, margin, y);
    y += subLines.length * 14 + 4;
  }

  pdf.setDrawColor(215, 211, 200);
  pdf.line(margin, y, pageWidth - margin, y);
  y += 18;

  const blocks = parseMarkdownBlocks(content);

  for (const block of blocks) {
    if (block.type === 'spacer') {
      y += 6;
      continue;
    }

    if (block.type === 'table' && block.rows && block.rows.length > 0) {
      const colCount = Math.max(...block.rows.map((r) => r.length));
      const colWidth = maxWidth / Math.max(1, colCount);
      const cellPad = 5;
      const fontSize = colCount >= 5 ? 7.8 : 8.5;
      const lineHeight = fontSize + 2.8;

      pdf.setFontSize(fontSize);
      y += 4;

      block.rows.forEach((row, rowIdx) => {
        const isHeader = rowIdx === 0;
        const wrappedCells = Array.from({ length: colCount }, (_, ci) =>
          pdf.splitTextToSize(row[ci] ?? '', Math.max(20, colWidth - cellPad * 2))
        );
        const maxLines = Math.max(1, ...wrappedCells.map((lines) => lines.length));
        const rowHeight = maxLines * lineHeight + cellPad * 2;

        if (y + rowHeight > bottomLimit) {
          pdf.addPage();
          y = 48;
        }

        // Row background
        if (isHeader) {
          pdf.setFillColor(242, 245, 242);
          pdf.rect(margin, y, maxWidth, rowHeight, 'F');
        } else if (rowIdx % 2 === 0) {
          pdf.setFillColor(250, 249, 246);
          pdf.rect(margin, y, maxWidth, rowHeight, 'F');
        }

        pdf.setDrawColor(214, 210, 200);
        pdf.setFont('helvetica', isHeader ? 'bold' : 'normal');
        pdf.setTextColor(isHeader ? 19 : 23, isHeader ? 78 : 28, isHeader ? 46 : 25);

        wrappedCells.forEach((cellLines, ci) => {
          const x = margin + ci * colWidth;
          pdf.rect(x, y, colWidth, rowHeight, 'S');
          pdf.text(cellLines, x + cellPad, y + cellPad + fontSize);
        });

        y += rowHeight;
      });
      y += 10;
      continue;
    }

    const text = block.text || '';
    if (block.type === 'h1') {
      ensureSpace(26);
      y += 6;
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(14);
      pdf.setTextColor(23, 28, 25);
      const wrapped = pdf.splitTextToSize(text, maxWidth);
      pdf.text(wrapped, margin, y);
      y += wrapped.length * 18 + 3;
    } else if (block.type === 'h2') {
      ensureSpace(22);
      y += 6;
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(12);
      pdf.setTextColor(19, 78, 46);
      const wrapped = pdf.splitTextToSize(text, maxWidth);
      pdf.text(wrapped, margin, y);
      y += wrapped.length * 16 + 2;
    } else if (block.type === 'h3') {
      ensureSpace(18);
      y += 3;
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(10.5);
      pdf.setTextColor(23, 28, 25);
      const wrapped = pdf.splitTextToSize(text, maxWidth);
      pdf.text(wrapped, margin, y);
      y += wrapped.length * 14 + 2;
    } else if (block.type === 'bullet') {
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9.8);
      pdf.setTextColor(40, 48, 43);
      const wrapped = pdf.splitTextToSize(text, maxWidth - 12);
      ensureSpace(wrapped.length * 13.5);
      pdf.text(wrapped, margin + 10, y);
      y += wrapped.length * 13.5 + 1.5;
    } else {
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9.8);
      pdf.setTextColor(40, 48, 43);
      const wrapped = pdf.splitTextToSize(text, maxWidth);
      ensureSpace(wrapped.length * 13.8);
      pdf.text(wrapped, margin, y);
      y += wrapped.length * 13.8 + 2.5;
    }
  }

  // Footer note on every page
  const totalPages = pdf.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    pdf.setPage(i);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(120, 128, 122);
    pdf.text(
      `CCAPAD Opportunity Hub · Draft requires organisational review · Page ${i} of ${totalPages}`,
      margin,
      pageHeight - 22
    );
  }

  pdf.save(safeFilename(title, 'pdf'));
}

export async function exportAsDOCX(title: string, content: string, subtitle?: string) {
  const {
    BorderStyle,
    Document,
    HeadingLevel,
    Packer,
    Paragraph,
    ShadingType,
    Table,
    TableCell,
    TableRow,
    TextRun,
    WidthType,
  } = await import('docx');

  const children: Array<InstanceType<typeof Paragraph> | InstanceType<typeof Table>> = [
    new Paragraph({
      children: [new TextRun({ text: 'CCAPAD OPPORTUNITY HUB', bold: true, color: '134E2E', size: 18 })],
      spacing: { after: 100 },
    }),
    new Paragraph({
      text: title,
      heading: HeadingLevel.TITLE,
      spacing: { after: subtitle ? 80 : 180 },
    }),
  ];

  if (subtitle) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: subtitle, italics: true, color: '525C55', size: 20 })],
        spacing: { after: 200 },
      })
    );
  }

  const thinBorder = { style: BorderStyle.SINGLE, size: 4, color: 'D4CFC4' };
  const blocks = parseMarkdownBlocks(content);

  for (const block of blocks) {
    if (block.type === 'spacer') {
      children.push(new Paragraph({ text: '', spacing: { after: 60 } }));
      continue;
    }

    if (block.type === 'table' && block.rows && block.rows.length > 0) {
      const colCount = Math.max(...block.rows.map((r) => r.length));
      const pctWidth = Math.floor(100 / Math.max(1, colCount));

      const tableRows = block.rows.map((row, rowIdx) => {
        const isHeader = rowIdx === 0;
        const cells = Array.from({ length: colCount }, (_, ci) =>
          new TableCell({
            width: { size: pctWidth, type: WidthType.PERCENTAGE },
            shading: isHeader
              ? { fill: 'F2F5F2', type: ShadingType.CLEAR, color: 'auto' }
              : rowIdx % 2 === 0
                ? { fill: 'FAF9F6', type: ShadingType.CLEAR, color: 'auto' }
                : undefined,
            borders: {
              top: thinBorder,
              bottom: thinBorder,
              left: thinBorder,
              right: thinBorder,
            },
            margins: { top: 80, bottom: 80, left: 100, right: 100 },
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: row[ci] ?? '',
                    bold: isHeader,
                    color: isHeader ? '134E2E' : '171C19',
                    size: colCount >= 5 ? 18 : 20,
                  }),
                ],
              }),
            ],
          })
        );
        return new TableRow({ tableHeader: isHeader, children: cells });
      });

      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: tableRows,
        })
      );
      children.push(new Paragraph({ text: '', spacing: { after: 100 } }));
      continue;
    }

    const text = block.text || '';
    if (block.type === 'h1' || block.type === 'h2') {
      children.push(
        new Paragraph({
          text,
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 180, after: 70 },
        })
      );
    } else if (block.type === 'h3') {
      children.push(
        new Paragraph({
          text,
          heading: HeadingLevel.HEADING_3,
          spacing: { before: 130, after: 50 },
        })
      );
    } else if (block.type === 'bullet') {
      children.push(
        new Paragraph({
          children: [new TextRun({ text, size: 21 })],
          indent: { left: 260 },
          spacing: { after: 60 },
        })
      );
    } else {
      children.push(
        new Paragraph({
          children: [new TextRun({ text, size: 21 })],
          spacing: { after: 85 },
        })
      );
    }
  }

  children.push(
    new Paragraph({
      children: [
        new TextRun({
          text: 'Notice: Draft generated via CCAPAD Opportunity Hub. Please review, complete all [bracketed placeholders], and adapt for your organisation before official submission or policy adoption.',
          italics: true,
          color: '666666',
          size: 18,
        }),
      ],
      spacing: { before: 280 },
    })
  );

  const doc = new Document({
    sections: [{ properties: {}, children }],
  });

  const blob = await Packer.toBlob(doc);
  triggerDownload(blob, safeFilename(title, 'docx'));
}

export function exportAsCSV(title: string, rows: string[][]) {
  const csv = rows
    .map((r) => r.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, safeFilename(title, 'csv'));
}
