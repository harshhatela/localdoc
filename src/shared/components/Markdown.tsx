/**
 * Markdown renderer — visible code blocks, readable text, proper contrast.
 */

import React from 'react';

interface MarkdownProps {
  text: string;
  className?: string;
}

export const Markdown = React.memo(function Markdown({ text, className = '' }: MarkdownProps) {
  const blocks = parseBlocks(text);
  return (
    <div className={className}>
      {blocks.map((block, i) => renderBlock(block, i))}
    </div>
  );
});

type Block =
  | { type: 'code'; lang: string; content: string }
  | { type: 'paragraph'; content: string }
  | { type: 'list'; items: string[]; ordered: boolean };

function parseBlocks(text: string): Block[] {
  const lines = text.split('\n');
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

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

    if (/^\s*[-*]\s/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ''));
        i++;
      }
      blocks.push({ type: 'list', items, ordered: false });
      continue;
    }

    if (/^\s*\d+\.\s/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
        i++;
      }
      blocks.push({ type: 'list', items, ordered: true });
      continue;
    }

    if (line.trim() === '') { i++; continue; }

    const paraLines: string[] = [];
    while (i < lines.length && lines[i].trim() !== '' && !lines[i].trimStart().startsWith('```') && !/^\s*[-*]\s/.test(lines[i]) && !/^\s*\d+\.\s/.test(lines[i])) {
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
    case 'paragraph':
      return (
        <p key={key} className="text-[13px] leading-[1.75] text-foreground mb-3 last:mb-0">
          {renderInline(block.content)}
        </p>
      );
    case 'list': {
      const Tag = block.ordered ? 'ol' : 'ul';
      return (
        <Tag key={key} className={`text-[13px] leading-[1.75] mb-3 last:mb-0 space-y-1.5 ${block.ordered ? 'list-decimal' : 'list-disc'} pl-5 text-foreground`}>
          {block.items.map((item, j) => <li key={j}>{renderInline(item)}</li>)}
        </Tag>
      );
    }
  }
}

function renderInline(text: string): React.ReactNode {
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={i} className="px-1.5 py-0.5 rounded bg-muted border border-border text-[12px] font-mono text-primary">
          {part.slice(1, -1)}
        </code>
      );
    }
    let processed: React.ReactNode = part;
    const boldParts = part.split(/(\*\*[^*]+\*\*)/g);
    if (boldParts.length > 1) {
      processed = boldParts.map((bp, j) => {
        if (bp.startsWith('**') && bp.endsWith('**')) {
          return <strong key={j} className="font-semibold text-foreground">{bp.slice(2, -2)}</strong>;
        }
        return bp;
      });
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

  return (
    <div className="rounded-lg border border-border bg-muted overflow-hidden mb-4 last:mb-0">
      <div className="flex items-center justify-between px-4 py-2 bg-accent border-b border-border">
        <span className="text-[11px] uppercase tracking-[0.06em] text-muted-foreground font-semibold">
          {lang || 'code'}
        </span>
        <button
          onClick={handleCopy}
          className="text-[11px] text-muted-foreground hover:text-foreground transition-colors px-2 py-0.5 rounded hover:bg-muted"
        >
          {copied ? '✓ Copied' : 'Copy'}
        </button>
      </div>
      <pre className="px-4 py-3 overflow-x-auto text-[12px] leading-[1.7]">
        <code className="font-mono text-foreground">{code}</code>
      </pre>
    </div>
  );
}
