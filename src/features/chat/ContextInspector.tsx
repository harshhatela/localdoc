import React, { useState } from 'react';
import { ChevronDown, ChevronRight, FileText, Sparkles, History, Activity, Database, Braces } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Markdown } from '@/shared/components/Markdown';

export interface ContextMeta {
  retrievedChunks: { documentId: string; docName: string; text: string; hybridScore: number; semanticScore: number; sparseScore: number }[];
  knowledgeAssets: { assetId: string; title: string; text: string; hybridScore: number; semanticScore: number; sparseScore: number }[];
  memories: { messageId: string; text: string; score: number }[];
  systemPrompt: string;
  diagnostics: {
    retrievalMs: number;
    tokensUsed?: number;
    tokensPerSecond?: number;
    generationMs?: number;
  };
}

interface ContextInspectorProps {
  meta: ContextMeta;
}

type TabId = 'sources' | 'memory' | 'prompt' | 'diagnostics';

function ScorePill({ label, score, color }: { label: string, score: number, color: string }) {
  return (
    <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${color}`}>
      <span className="uppercase tracking-wider opacity-70">{label}</span>
      <span>{score.toFixed(3)}</span>
    </div>
  );
}

export function ContextInspector({ meta }: ContextInspectorProps) {
  const [activeTab, setActiveTab] = useState<TabId>('sources');
  const [expandedChunks, setExpandedChunks] = useState<Record<number, boolean>>({});

  const totalSources = meta.retrievedChunks.length + meta.knowledgeAssets.length;

  return (
    <div className="mt-3 border border-border/50 rounded-lg overflow-hidden bg-background shadow-sm">
      <div className="flex items-center gap-1 bg-muted/50 border-b border-border/50 px-2 h-9 overflow-x-auto no-scrollbar">
        <button
          onClick={() => setActiveTab('sources')}
          className={`flex items-center gap-1.5 px-3 h-7 rounded text-[11px] font-medium transition-colors shrink-0 ${activeTab === 'sources' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'}`}
        >
          <Database className="size-3" /> Sources ({totalSources})
        </button>
        <button
          onClick={() => setActiveTab('memory')}
          className={`flex items-center gap-1.5 px-3 h-7 rounded text-[11px] font-medium transition-colors shrink-0 ${activeTab === 'memory' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'}`}
        >
          <History className="size-3" /> Memory ({meta.memories.length})
        </button>
        <button
          onClick={() => setActiveTab('prompt')}
          className={`flex items-center gap-1.5 px-3 h-7 rounded text-[11px] font-medium transition-colors shrink-0 ${activeTab === 'prompt' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'}`}
        >
          <Braces className="size-3" /> Assembly
        </button>
        <button
          onClick={() => setActiveTab('diagnostics')}
          className={`flex items-center gap-1.5 px-3 h-7 rounded text-[11px] font-medium transition-colors shrink-0 ${activeTab === 'diagnostics' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'}`}
        >
          <Activity className="size-3" /> Diagnostics
        </button>
      </div>

      <div className="p-0 text-left">
        {/* SOURCES TAB */}
        {activeTab === 'sources' && (
          <div className="divide-y divide-border/30">
            {totalSources === 0 && (
              <div className="py-6 text-center text-muted-foreground text-[11px]">No external sources retrieved.</div>
            )}
            
            {meta.knowledgeAssets.map((asset, i) => (
              <div key={`asset-${i}`} className="p-3 bg-primary/5 hover:bg-primary/10 transition-colors">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <Sparkles className="size-3.5 text-primary shrink-0" />
                    <span className="text-[12px] font-semibold text-foreground">{asset.title}</span>
                    <span className="text-[9px] bg-primary/20 text-primary px-1.5 rounded uppercase tracking-wider font-semibold">Insight</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <ScorePill label="HYB" score={asset.hybridScore} color="bg-emerald-500/10 text-emerald-400" />
                  </div>
                </div>
                <div className="mt-2 text-[11px] text-muted-foreground font-mono leading-relaxed bg-background/50 p-2 rounded border border-border/30">
                  {asset.text}
                </div>
              </div>
            ))}

            {meta.retrievedChunks.map((chunk, i) => {
              const isExpanded = !!expandedChunks[i];
              return (
                <div key={`chunk-${i}`} className="p-3 hover:bg-accent/30 transition-colors">
                  <div 
                    className="flex items-center justify-between gap-4 cursor-pointer"
                    onClick={() => setExpandedChunks(prev => ({ ...prev, [i]: !prev[i] }))}
                  >
                    <div className="flex items-center gap-2 overflow-hidden">
                      {isExpanded ? <ChevronDown className="size-3.5 text-muted-foreground shrink-0" /> : <ChevronRight className="size-3.5 text-muted-foreground shrink-0" />}
                      <FileText className="size-3.5 text-muted-foreground shrink-0" />
                      <span className="text-[12px] font-medium text-foreground truncate">{chunk.docName}</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <ScorePill label="HYB" score={chunk.hybridScore} color="bg-emerald-500/10 text-emerald-400" />
                      <div className="hidden sm:flex items-center gap-1.5 opacity-60">
                        <ScorePill label="SEM" score={chunk.semanticScore} color="bg-blue-500/10 text-blue-400" />
                        <ScorePill label="SPR" score={chunk.sparseScore} color="bg-amber-500/10 text-amber-400" />
                      </div>
                    </div>
                  </div>
                  {isExpanded && (
                    <div className="mt-2 text-[11px] text-muted-foreground font-mono leading-relaxed bg-muted/50 p-2 rounded border border-border/50 break-words whitespace-pre-wrap">
                      {chunk.text}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* MEMORY TAB */}
        {activeTab === 'memory' && (
          <div className="divide-y divide-border/30">
            {meta.memories.length === 0 && (
              <div className="py-6 text-center text-muted-foreground text-[11px]">No semantic memory injected.</div>
            )}
            {meta.memories.map((mem, i) => (
              <div key={i} className="p-3 hover:bg-accent/30 transition-colors">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <History className="size-3.5 text-muted-foreground shrink-0" />
                    <span className="text-[12px] font-medium text-foreground">Past Conversation Node</span>
                  </div>
                  <ScorePill label="SIM" score={mem.score} color="bg-blue-500/10 text-blue-400" />
                </div>
                <div className="mt-2 text-[11px] text-muted-foreground leading-relaxed italic border-l-2 border-primary/30 pl-3">
                  "{mem.text}"
                </div>
              </div>
            ))}
          </div>
        )}

        {/* PROMPT ASSEMBLY TAB */}
        {activeTab === 'prompt' && (
          <div className="p-0 bg-[#0d0e12]">
            <ScrollArea className="h-[300px]">
              <div className="p-4 text-[11px] font-mono leading-relaxed text-muted-foreground whitespace-pre-wrap">
                {meta.systemPrompt || 'No system prompt assembled.'}
              </div>
            </ScrollArea>
          </div>
        )}

        {/* DIAGNOSTICS TAB */}
        {activeTab === 'diagnostics' && (
          <div className="p-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-lg bg-muted/50 border border-border/50 text-center">
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">Retrieval Time</div>
              <div className="text-[14px] font-mono text-foreground">{meta.diagnostics.retrievalMs.toFixed(0)} ms</div>
            </div>
            <div className="p-3 rounded-lg bg-muted/50 border border-border/50 text-center">
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">Generation Time</div>
              <div className="text-[14px] font-mono text-foreground">{meta.diagnostics.generationMs ? `${meta.diagnostics.generationMs.toFixed(0)} ms` : '-'}</div>
            </div>
            <div className="p-3 rounded-lg bg-muted/50 border border-border/50 text-center">
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">Tokens Used</div>
              <div className="text-[14px] font-mono text-foreground">{meta.diagnostics.tokensUsed || '-'}</div>
            </div>
            <div className="p-3 rounded-lg bg-muted/50 border border-border/50 text-center">
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">Throughput</div>
              <div className="text-[14px] font-mono text-foreground">{meta.diagnostics.tokensPerSecond ? `${meta.diagnostics.tokensPerSecond.toFixed(1)} t/s` : '-'}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
