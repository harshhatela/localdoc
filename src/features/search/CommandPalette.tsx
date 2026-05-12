import React, { useEffect, useState, useRef } from 'react';
import { Search, FileText, Sparkles, History, Braces, X } from 'lucide-react';
import { RetrievalService, type UnifiedSearchResult } from '@/services/retrievalService';

interface CommandPaletteProps {
  workspaceId: string;
  isOpen: boolean;
  onClose: () => void;
  onSelectResult?: (result: UnifiedSearchResult) => void;
}

export function CommandPalette({ workspaceId, isOpen, onClose, onSelectResult }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<UnifiedSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 10);
      document.body.style.overflow = 'hidden';
    } else {
      setQuery('');
      setResults([]);
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  // Debounced search
  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    
    setIsSearching(true);
    const debounce = setTimeout(async () => {
      const res = await RetrievalService.search(workspaceId, query, { maxResultsPerType: 5 });
      setResults(res);
      setSelectedIndex(0);
      setIsSearching(false);
    }, 300);

    return () => clearTimeout(debounce);
  }, [query, workspaceId]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => Math.min(prev + 1, results.length - 1));
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => Math.max(prev - 1, 0));
    }
    if (e.key === 'Enter' && results[selectedIndex]) {
      e.preventDefault();
      if (onSelectResult) onSelectResult(results[selectedIndex]);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh] sm:pt-[20vh] px-4">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-background/80 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative w-full max-w-[640px] bg-[#0d0e12] border border-border/50 rounded-xl shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
        
        {/* Input area */}
        <div className="flex items-center px-4 py-3 border-b border-border/50 bg-background/50">
          <Search className="size-5 text-muted-foreground shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search documents, insights, memory..."
            className="flex-1 bg-transparent border-none outline-none text-[15px] px-3 py-1 text-foreground placeholder:text-muted-foreground"
          />
          <button onClick={onClose} className="p-1 hover:bg-accent rounded-md text-muted-foreground shrink-0">
            <X className="size-4" />
          </button>
        </div>

        {/* Results Area */}
        <div className="max-h-[50vh] overflow-y-auto overflow-x-hidden p-2 no-scrollbar">
          {!query.trim() && (
            <div className="py-12 text-center text-[13px] text-muted-foreground">
              Type to search across your workspace...
            </div>
          )}
          
          {query.trim() && isSearching && results.length === 0 && (
            <div className="py-12 text-center text-[13px] text-muted-foreground flex items-center justify-center gap-2">
              <div className="size-4 rounded-full border-2 border-primary border-t-transparent animate-spin" />
              Searching...
            </div>
          )}

          {query.trim() && !isSearching && results.length === 0 && (
            <div className="py-12 text-center text-[13px] text-muted-foreground">
              No results found for "{query}"
            </div>
          )}

          {results.map((r, i) => {
            const isSelected = i === selectedIndex;
            let Icon = FileText;
            let iconColor = "text-muted-foreground";
            if (r.type === 'knowledge-asset') { Icon = Sparkles; iconColor = "text-primary"; }
            if (r.type === 'semantic-memory') { Icon = History; iconColor = "text-blue-400"; }
            if (r.type === 'prompt-template') { Icon = Braces; iconColor = "text-emerald-400"; }

            return (
              <div
                key={r.id}
                onMouseEnter={() => setSelectedIndex(i)}
                onClick={() => {
                  if (onSelectResult) onSelectResult(r);
                  onClose();
                }}
                className={`
                  flex items-start gap-3 p-3 rounded-lg cursor-pointer transition-colors border
                  ${isSelected ? 'bg-accent border-border/50' : 'bg-transparent border-transparent hover:bg-accent/50'}
                `}
              >
                <div className={`mt-0.5 shrink-0 ${iconColor}`}>
                  <Icon className="size-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start gap-2">
                    <div className="text-[13px] font-semibold text-foreground truncate">
                      {r.title}
                      {r.loc && <span className="ml-2 text-muted-foreground font-mono text-[10px] font-normal">L{r.loc.startLine}-{r.loc.endLine}</span>}
                    </div>
                    {r.hybridScore !== undefined ? (
                      <div className="text-[10px] font-mono text-muted-foreground shrink-0 bg-muted px-1.5 rounded">
                        {(r.hybridScore * 100).toFixed(0)}%
                      </div>
                    ) : r.score !== undefined ? (
                      <div className="text-[10px] font-mono text-muted-foreground shrink-0 bg-muted px-1.5 rounded">
                        {(r.score * 100).toFixed(0)}%
                      </div>
                    ) : null}
                  </div>
                  <div className="text-[12px] text-muted-foreground mt-1 line-clamp-2 leading-relaxed opacity-80">
                    {r.previewText}
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-[9px] uppercase tracking-wider font-semibold text-muted-foreground/70">
                      {r.chunkType ? r.chunkType : r.type.replace('-', ' ')}
                    </span>
                    {r.path && (
                      <span className="text-[10px] font-mono text-muted-foreground/70 truncate max-w-[200px]">
                        {r.path}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        
        {/* Footer */}
        <div className="px-4 py-2 border-t border-border/50 bg-background/50 flex items-center justify-between">
          <div className="text-[10px] text-muted-foreground flex items-center gap-4">
            <span className="flex items-center gap-1"><kbd className="bg-muted px-1.5 py-0.5 rounded border border-border/50">↑</kbd><kbd className="bg-muted px-1.5 py-0.5 rounded border border-border/50">↓</kbd> to navigate</span>
            <span className="flex items-center gap-1"><kbd className="bg-muted px-1.5 py-0.5 rounded border border-border/50">↵</kbd> to select</span>
            <span className="flex items-center gap-1"><kbd className="bg-muted px-1.5 py-0.5 rounded border border-border/50">esc</kbd> to close</span>
          </div>
          <div className="text-[10px] font-semibold text-primary uppercase tracking-wider">
            LocalDoc AI Search
          </div>
        </div>
      </div>
    </div>
  );
}
