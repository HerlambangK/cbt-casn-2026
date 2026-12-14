import type { ReactNode } from "react";

function renderInlineFormatting(text: string): ReactNode[] {
  // Support **bold** and `code` cleanly without dangerouslySetInnerHTML
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith("**") && token.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith("`") && token.endsWith("`")) {
      return (
        <code
          key={idx}
          className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-blue-900"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{token}</span>;
  });
}

export function RichContentRenderer({ content }: { content: string }) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = (lines[i] ?? "").trim();

    if (!line) {
      i += 1;
      continue;
    }

    // Markdown table
    if (line.startsWith("|") && line.endsWith("|")) {
      const tableLines: string[] = [];
      while (i < lines.length && (lines[i] ?? "").trim().startsWith("|")) {
        tableLines.push((lines[i] ?? "").trim());
        i += 1;
      }
      const parsedRows = tableLines
        .filter((tl) => !/^\|[\s:-|]+\|$/.test(tl))
        .map((tl) =>
          tl
            .slice(1, -1)
            .split("|")
            .map((cell) => cell.trim()),
        );
      const headerRow = parsedRows[0];
      const bodyRows = parsedRows.slice(1);
      if (headerRow) {
        blocks.push(
          <div key={`tbl-${i}`} className="my-3 overflow-x-auto rounded-md border border-slate-200">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-700">
                <tr>
                  {headerRow.map((cell, ci) => (
                    <th key={ci} scope="col" className="border-b border-slate-200 px-3 py-2">
                      {renderInlineFormatting(cell)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {bodyRows.map((row, ri) => (
                  <tr key={ri}>
                    {row.map((cell, ci) => (
                      <td key={ci} className="px-3 py-2 text-slate-700">
                        {renderInlineFormatting(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>,
        );
      }
      continue;
    }

    // Subheadings
    if (line.startsWith("### ")) {
      blocks.push(
        <h3 key={`h3-${i}`} className="pt-2 text-base font-semibold text-slate-900">
          {renderInlineFormatting(line.slice(4))}
        </h3>,
      );
      i += 1;
      continue;
    }
    if (line.startsWith("## ")) {
      blocks.push(
        <h2 key={`h2-${i}`} className="pt-3 text-lg font-bold text-slate-900">
          {renderInlineFormatting(line.slice(3))}
        </h2>,
      );
      i += 1;
      continue;
    }

    // Callout blockquote
    if (line.startsWith("> ")) {
      const quoteLines: string[] = [];
      while (i < lines.length && (lines[i] ?? "").trim().startsWith("> ")) {
        quoteLines.push((lines[i] ?? "").trim().slice(2));
        i += 1;
      }
      blocks.push(
        <blockquote
          key={`bq-${i}`}
          className="rounded-md border-l-4 border-blue-800 bg-blue-50/70 px-4 py-3 text-sm text-blue-950"
        >
          {quoteLines.map((ql, qi) => (
            <p key={qi} className="leading-relaxed">
              {renderInlineFormatting(ql)}
            </p>
          ))}
        </blockquote>,
      );
      continue;
    }

    // Bullet list
    if (line.startsWith("- ") || line.startsWith("* ")) {
      const items: string[] = [];
      while (
        i < lines.length &&
        ((lines[i] ?? "").trim().startsWith("- ") ||
          (lines[i] ?? "").trim().startsWith("* "))
      ) {
        items.push((lines[i] ?? "").trim().slice(2));
        i += 1;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700">
          {items.map((item, li) => (
            <li key={li}>{renderInlineFormatting(item)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    // Numbered list
    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test((lines[i] ?? "").trim())) {
        items.push((lines[i] ?? "").trim().replace(/^\d+\.\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ol key={`ol-${i}`} className="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700">
          {items.map((item, li) => (
            <li key={li}>{renderInlineFormatting(item)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    // Paragraph
    blocks.push(
      <p key={`p-${i}`} className="text-base leading-relaxed text-slate-700">
        {renderInlineFormatting(line)}
      </p>,
    );
    i += 1;
  }

  return <div className="space-y-3">{blocks}</div>;
}
