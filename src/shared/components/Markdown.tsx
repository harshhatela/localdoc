/**
 * Markdown renderer — polished code blocks, refined spacing, heading support.
 */

import React from 'react';

interface MarkdownProps {
  text: string;
  className?: string;
}

export const Markdown = React.memo(function Markdown({ text, className = '' }: MarkdownProps) {
  const blocks = parseBlocks(text);
  return (
    <div className={`space-y-3 ${className}`}>
      {blocks.map((block, i) => renderBlock(block, i))}
    </div>
  );
});

type Block =
  | { type: 'code'; lang: string; content: string }
  | { type: 'heading'; level: number; content: string }
  | { type: 'paragraph'; content: string }
  | { type: 'list'; items: string[]; ordered: boolean };

function parseBlocks(text: string): Block[] {
  const lines = text.split('\n');
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code blocks
    if (line.trimStart().startsWith('```')) {
      const lang = line.trimStart().slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trimStart().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      blocks.push({ type: 'code', lang, content: codeLines.join('\n') });
      i++;
      continue;
    }

    // Headings
    const headingMatch = line.match(/^(#{1,4})\s+(.+)/);
    if (headingMatch) {
      blocks.push({ type: 'heading', level: headingMatch[1].length, content: headingMatch[2] });
      i++;
      continue;
    }

    // Unordered list
    if (/^\s*[-*]\s/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ''));
        i++;
      }
      blocks.push({ type: 'list', items, ordered: false });
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
        i++;
      }
      blocks.push({ type: 'list', items, ordered: true });
      continue;
    }

    // Blank line
    if (line.trim() === '') { i++; continue; }

    // Paragraph
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trimStart().startsWith('```') &&
      !lines[i].match(/^#{1,4}\s/) &&
      !/^\s*[-*]\s/.test(lines[i]) &&
      !/^\s*\d+\.\s/.test(lines[i])
    ) {
      paraLines.push(lines[i]);
      i++;
    }
    blocks.push({ type: 'paragraph', content: paraLines.join('\n') });
  }

  return blocks;
}

function renderBlock(block: Block, key: number): React.ReactNode {
  switch (block.type) {
    case 'code':
      return <CodeBlock key={key} lang={block.lang} code={block.content} />;
    case 'heading': {
      const sizes: Record<number, string> = {
        1: 'text-[15px] font-bold',
        2: 'text-[14px] font-semibold',
        3: 'text-[13px] font-semibold',
        4: 'text-[13px] font-medium',
      };
      return (
        <div key={key} className={`${sizes[block.level] || sizes[3]} text-foreground leading-snug`}>
          {renderInline(block.content)}
        </div>
      );
    }
    case 'paragraph':
      return (
        <p key={key} className="text-[13px] leading-[1.75] text-foreground">
          {renderInline(block.content)}
        </p>
      );
    case 'list': {
      const Tag = block.ordered ? 'ol' : 'ul';
      return (
        <Tag key={key} className={`text-[13px] leading-[1.75] space-y-1 ${block.ordered ? 'list-decimal' : 'list-disc'} pl-5 text-foreground marker:text-muted-foreground`}>
          {block.items.map((item, j) => <li key={j} className="pl-1">{renderInline(item)}</li>)}
        </Tag>
      );
    }
  }
}

function renderInline(text: string): React.ReactNode {
  // Split on inline code first
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={i} className="px-1.5 py-0.5 rounded bg-muted border border-border text-[12px] font-mono text-primary">
          {part.slice(1, -1)}
        </code>
      );
    }
    // Handle citations [Doc X]
    let processed: React.ReactNode = part;
    const citeParts = part.split(/(\[Doc \d+\])/g);
    if (citeParts.length > 1) {
      processed = citeParts.map((cp, k) => {
        if (cp.match(/^\[Doc \d+\]$/)) {
          return (
            <span key={k} className="inline-flex items-center justify-center px-1.5 py-0.5 ml-1 rounded-sm bg-primary/10 text-primary border border-primary/20 text-[9px] font-bold uppercase tracking-wider cursor-pointer hover:bg-primary/20 transition-colors" title="View Source">
              {cp.slice(1, -1)}
            </span>
          );
        }
        return cp;
      });
    }

    // Handle bold inside processed parts
    if (Array.isArray(processed)) {
      processed = processed.map((p, k) => {
        if (typeof p === 'string') {
          const boldParts = p.split(/(\*\*[^*]+\*\*)/g);
          if (boldParts.length > 1) {
            return boldParts.map((bp, j) => {
              if (bp.startsWith('**') && bp.endsWith('**')) {
                return <strong key={`${k}-${j}`} className="font-semibold text-foreground">{bp.slice(2, -2)}</strong>;
              }
              return bp;
            });
          }
        }
        return p;
      });
    } else if (typeof processed === 'string') {
      const boldParts = processed.split(/(\*\*[^*]+\*\*)/g);
      if (boldParts.length > 1) {
        processed = boldParts.map((bp, j) => {
          if (bp.startsWith('**') && bp.endsWith('**')) {
            return <strong key={j} className="font-semibold text-foreground">{bp.slice(2, -2)}</strong>;
          }
          return bp;
        });
      }
    }

    return <React.Fragment key={i}>{processed}</React.Fragment>;
  });
}

function CodeBlock({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const lineCount = code.split('\n').length;

  return (
    <div className="rounded-lg border border-border bg-[#0c0e13] overflow-hidden group">
      {/* Header */}
      <div className="flex items-center justify-between px-4 h-9 bg-[#10131a] border-b border-border">
        <div className="flex items-center gap-2">
          <div className="flex gap-1">
            <div className="size-2 rounded-full bg-muted-foreground/20" />
            <div className="size-2 rounded-full bg-muted-foreground/20" />
            <div className="size-2 rounded-full bg-muted-foreground/20" />
          </div>
          <span className="text-[10px] uppercase tracking-[0.08em] text-muted-foreground font-semibold ml-1">
            {lang || 'code'}
          </span>
        </div>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded hover:bg-white/5 opacity-0 group-hover:opacity-100 focus:opacity-100"
        >
          {copied
            ? <><span className="text-emerald-400">✓ Copied</span></>
            : <><span>Copy</span></>
          }
        </button>
      </div>
      {/* Code body */}
      <div className="overflow-x-auto">
        <pre className="px-4 py-3 text-[12px] leading-[1.7]">
          <code className="font-mono text-foreground/90">{code}</code>
        </pre>
      </div>
      {/* Footer — line count */}
      {lineCount > 3 && (
        <div className="px-4 py-1 text-[9px] text-muted-foreground/50 border-t border-border/50 tabular-nums">
          {lineCount} lines
        </div>
      )}
    </div>
  );
}
