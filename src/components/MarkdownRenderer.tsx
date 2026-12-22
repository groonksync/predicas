import React from 'react';

interface MarkdownRendererProps {
  content: string;
  className?: string;
  onVerseLinkClick?: (target: string, label: string) => void;
}

const isTableRow = (line: string) => {
  const t = line.trim();
  return t.startsWith('|') && t.endsWith('|') && t.length > 2;
};

const isTableSeparator = (line: string) => {
  const t = line.trim();
  return isTableRow(t) && /^\|[\s:|-]+\|$/.test(t) && t.includes('-');
};

const parseTableCells = (line: string): string[] => {
  const t = line.trim();
  const inner = t.slice(1, -1);
  return inner.split('|').map(cell => cell.trim());
};

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content, className = '', onVerseLinkClick }) => {
  if (!content) return null;

  const lines = content.split('\n');

  const renderFormattedText = (text: string) => {
    // Regex para detectar [[target|Etiqueta de versículo]], **negrita**, *cursiva*, ==resaltado==, `código/léxico`
    const regex = /(\[\[[^\]|]+\|[^\]]+\]\]|\*\*[^*]+\*\*|\*[^*]+\*|==[^=]+==|`[^`]+`)/g;
    const tokens = text.split(regex);

    return tokens.map((token, idx) => {
      if (token.startsWith('[[') && token.endsWith(']]')) {
        const inner = token.slice(2, -2);
        const sep = inner.indexOf('|');
        const target = sep >= 0 ? inner.slice(0, sep).trim() : inner;
        const label = sep >= 0 ? inner.slice(sep + 1).trim() : inner;
        const isMain = target === 'principal';
        return (
          <button
            key={idx}
            type="button"
            onClick={(e) => {
              if (onVerseLinkClick) {
                e.stopPropagation();
                onVerseLinkClick(target, label);
              }
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 mx-0.5 rounded-full text-[0.88em] font-bold align-baseline transition-all ${
              isMain
                ? 'bg-[#2e2459]/10 text-[#2e2459] dark:bg-[#f6d55c]/15 dark:text-[#f6d55c] border border-[#2e2459]/22 dark:border-[#f6d55c]/35 hover:opacity-85'
                : 'bg-[#5b46b8]/12 text-[#49369c] dark:text-[#c4b5fd] border border-[#5b46b8]/28 hover:bg-[#5b46b8]/20'
            } ${onVerseLinkClick ? 'cursor-pointer active:scale-95' : 'cursor-default'}`}
            title={onVerseLinkClick ? 'Toca para abrir este versículo en grande' : label}
          >
            <span className="opacity-80">↗</span>
            <span>{label}</span>
          </button>
        );
      }
      if (token.startsWith('**') && token.endsWith('**')) {
        return (
          <strong key={idx} className="font-extrabold text-current opacity-100">
            {token.slice(2, -2)}
          </strong>
        );
      }
      if (token.startsWith('*') && token.endsWith('*')) {
        return (
          <em key={idx} className="italic text-current opacity-90">
            {token.slice(1, -1)}
          </em>
        );
      }
      if (token.startsWith('==') && token.endsWith('==')) {
        return (
          <mark
            key={idx}
            className="bg-[#f6d55c]/75 text-[#241a05] dark:bg-[#f6d55c]/28 dark:text-[#fef08a] px-1.5 py-0.5 rounded-[5px] font-bold box-decoration-clone"
          >
            {token.slice(2, -2)}
          </mark>
        );
      }
      if (token.startsWith('`') && token.endsWith('`')) {
        return (
          <code key={idx} className="bg-current/10 text-current px-1.5 py-0.5 rounded font-mono text-xs">
            {token.slice(1, -1)}
          </code>
        );
      }
      return token;
    });
  };

  // Agrupar líneas en bloques (permite renderizar tablas Markdown completas)
  const nodes: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      nodes.push(<div key={`sp-${i}`} className="h-1.5" />);
      i++;
      continue;
    }

    // Tablas Markdown: cabecera + separador + filas
    if (isTableRow(trimmed) && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = parseTableCells(trimmed);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && isTableRow(lines[i])) {
        rows.push(parseTableCells(lines[i]));
        i++;
      }

      nodes.push(
        <div key={`tbl-${i}`} className="my-2 overflow-x-auto rounded-xl border border-current/15">
          <table className="w-full text-left border-collapse text-[0.92em]">
            <thead>
              <tr className="bg-current/[0.06] border-b border-current/15">
                {headers.map((h, hIdx) => (
                  <th key={hIdx} className="px-3 py-2 font-extrabold text-current whitespace-nowrap">
                    {renderFormattedText(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rIdx) => (
                <tr key={rIdx} className="border-b last:border-b-0 border-current/10">
                  {headers.map((_, cIdx) => (
                    <td key={cIdx} className="px-3 py-2 text-current opacity-90 align-top">
                      {renderFormattedText(row[cIdx] || '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Separador horizontal
    if (/^---+$/.test(trimmed)) {
      nodes.push(<hr key={`hr-${i}`} className="my-3 border-current/15" />);
      i++;
      continue;
    }

    // Encabezados
    if (trimmed.startsWith('### ')) {
      nodes.push(
        <h4 key={i} className="text-current font-extrabold pt-2.5 pb-1 border-b border-current/10">
          {renderFormattedText(trimmed.slice(4))}
        </h4>
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('## ')) {
      nodes.push(
        <h3 key={i} className="text-current font-black pt-3 pb-1.5 border-b border-current/15">
          {renderFormattedText(trimmed.slice(3))}
        </h3>
      );
      i++;
      continue;
    }

    // Citas tipo Blockquote
    if (trimmed.startsWith('> ')) {
      nodes.push(
        <blockquote key={i} className="border-l-2 border-[#5b46b8] dark:border-[#f6d55c] pl-3.5 py-1.5 my-1.5 text-current italic bg-[#5b46b8]/[0.05] dark:bg-[#f6d55c]/[0.06] rounded-r-lg">
          {renderFormattedText(trimmed.slice(2))}
        </blockquote>
      );
      i++;
      continue;
    }

    // Checklist: - [ ] / - [x]
    const matchCheck = trimmed.match(/^[-*]\s+\[([ xX])\]\s+(.*)/);
    if (matchCheck) {
      const checked = matchCheck[1].toLowerCase() === 'x';
      nodes.push(
        <div key={i} className="flex items-start gap-2.5 pl-1.5">
          <span
            className={`mt-1 w-4 h-4 rounded flex items-center justify-center flex-shrink-0 text-[10px] font-black border ${
              checked
                ? 'bg-[var(--sn-forest)] border-[var(--sn-forest)] text-[var(--sn-forest-ink)]'
                : 'border-current/35 text-transparent'
            }`}
          >
            ✓
          </span>
          <span className={`flex-1 text-current ${checked ? 'line-through opacity-55' : 'opacity-95'}`}>
            {renderFormattedText(matchCheck[2])}
          </span>
        </div>
      );
      i++;
      continue;
    }

    // Listas con viñeta
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      nodes.push(
        <div key={i} className="flex items-start gap-2.5 pl-2">
          <span className="text-current opacity-70 font-bold leading-none mt-1.5 text-base">•</span>
          <span className="flex-1 text-current opacity-95">
            {renderFormattedText(trimmed.slice(2))}
          </span>
        </div>
      );
      i++;
      continue;
    }

    // Listas numeradas (1. 2. ...)
    const matchNumbered = trimmed.match(/^(\d+)\.\s+(.*)/);
    if (matchNumbered) {
      nodes.push(
        <div key={i} className="flex items-start gap-2.5 pl-2">
          <span className="font-bold text-current opacity-70 text-xs mt-1 flex-shrink-0 min-w-[1.2em]">
            {matchNumbered[1]}.
          </span>
          <span className="flex-1 text-current opacity-95">
            {renderFormattedText(matchNumbered[2])}
          </span>
        </div>
      );
      i++;
      continue;
    }

    // Párrafo estándar
    nodes.push(
      <p key={i} className="text-current opacity-95">
        {renderFormattedText(line)}
      </p>
    );
    i++;
  }

  return (
    <div className={`space-y-2.5 leading-relaxed text-current ${className}`}>
      {nodes}
    </div>
  );
};

export default MarkdownRenderer;
