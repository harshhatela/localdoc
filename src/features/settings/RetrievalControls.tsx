import React, { useState, useEffect } from 'react';
import { SlidersHorizontal, Search, Settings2, Activity, Save } from 'lucide-react';
import { getWorkspace, updateWorkspace, type DBWorkspace } from '@/services/persistence';

interface RetrievalControlsProps {
  workspaceId: string;
}

const PRESETS = [
  { name: 'Balanced', sem: 0.72, spa: 0.28, thresh: 0.15, max: 3, mem: 0.5 },
  { name: 'Research', sem: 0.85, spa: 0.15, thresh: 0.10, max: 5, mem: 0.3 },
  { name: 'Coding', sem: 0.40, spa: 0.60, thresh: 0.20, max: 2, mem: 0.2 },
  { name: 'Study', sem: 0.60, spa: 0.40, thresh: 0.15, max: 4, mem: 0.8 },
];

export function RetrievalControls({ workspaceId }: RetrievalControlsProps) {
  const [workspace, setWorkspace] = useState<DBWorkspace | null>(null);
  const [isAdvanced, setIsAdvanced] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getWorkspace(workspaceId).then(w => {
      if (w) {
        if (!w.retrievalSettings) {
          w.retrievalSettings = { semanticWeight: 0.72, sparseWeight: 0.28, maxChunks: 3, memoryInfluence: 0.5, maxMemories: 3 };
        }
        setWorkspace(w);
      }
    });
  }, [workspaceId]);

  const handleSave = async (updates: any) => {
    if (!workspace) return;
    const newWorkspace = {
      ...workspace,
      retrievalSettings: { ...workspace.retrievalSettings, ...updates } as any
    };
    setWorkspace(newWorkspace);
    await updateWorkspace(workspaceId, { retrievalSettings: newWorkspace.retrievalSettings });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const applyPreset = (preset: typeof PRESETS[0]) => {
    handleSave({
      semanticWeight: preset.sem,
      sparseWeight: preset.spa,
      threshold: preset.thresh,
      maxChunks: preset.max,
      memoryInfluence: preset.mem,
    });
  };

  if (!workspace?.retrievalSettings) return null;
  const rs = workspace.retrievalSettings;

  return (
    <div className="space-y-6">
      {/* Presets */}
      <div className="space-y-2">
        <p className="text-[12px] font-semibold text-foreground flex items-center gap-2">
          <Activity className="size-3.5 text-primary" /> Retrieval Presets
        </p>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map(p => (
            <button
              key={p.name}
              onClick={() => applyPreset(p)}
              className="px-3 py-1.5 rounded bg-muted hover:bg-accent border border-border/50 text-[11px] font-medium transition-colors text-foreground"
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-border/50" />

      {/* Core Sliders */}
      <div className="space-y-5">
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-[12px] font-semibold text-foreground">Semantic vs Keyword Weight</label>
            <span className="text-[10px] text-muted-foreground tabular-nums bg-muted px-1.5 rounded">
              {(rs.semanticWeight * 100).toFixed(0)}% / {(rs.sparseWeight * 100).toFixed(0)}%
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-[10px] text-muted-foreground uppercase tracking-wider">Semantic</span>
            <input 
              type="range" min="0" max="1" step="0.05" 
              value={rs.semanticWeight} 
              onChange={e => {
                const val = parseFloat(e.target.value);
                handleSave({ semanticWeight: val, sparseWeight: 1 - val });
              }}
              className="flex-1 accent-primary" 
            />
            <span className="text-[10px] text-muted-foreground uppercase tracking-wider">Keyword</span>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-[12px] font-semibold text-foreground">Max Chunks</label>
            <span className="text-[10px] text-muted-foreground tabular-nums bg-muted px-1.5 rounded">{rs.maxChunks} chunks</span>
          </div>
          <input 
            type="range" min="1" max="10" step="1" 
            value={rs.maxChunks} 
            onChange={e => handleSave({ maxChunks: parseInt(e.target.value) })}
            className="w-full accent-primary" 
          />
        </div>
      </div>

      <div className="border-t border-border/50" />

      {/* Advanced Toggle */}
      <button 
        onClick={() => setIsAdvanced(!isAdvanced)}
        className="text-[11px] text-muted-foreground hover:text-foreground flex items-center gap-1.5 transition-colors"
      >
        <Settings2 className="size-3.5" />
        {isAdvanced ? 'Hide Advanced' : 'Show Advanced Settings'}
      </button>

      {/* Advanced Sliders */}
      {isAdvanced && (
        <div className="space-y-5 p-4 rounded-lg bg-muted/30 border border-border/50 mt-2">
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-[11px] font-semibold text-foreground">Memory Influence</label>
              <span className="text-[10px] text-muted-foreground tabular-nums">{rs.memoryInfluence}</span>
            </div>
            <input 
              type="range" min="0" max="1" step="0.1" 
              value={rs.memoryInfluence} 
              onChange={e => handleSave({ memoryInfluence: parseFloat(e.target.value) })}
              className="w-full accent-blue-500" 
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-[11px] font-semibold text-foreground">Max Memories</label>
              <span className="text-[10px] text-muted-foreground tabular-nums">{rs.maxMemories}</span>
            </div>
            <input 
              type="range" min="0" max="10" step="1" 
              value={rs.maxMemories} 
              onChange={e => handleSave({ maxMemories: parseInt(e.target.value) })}
              className="w-full accent-blue-500" 
            />
          </div>
        </div>
      )}

      {saved && (
        <div className="text-[11px] text-emerald-400 flex items-center gap-1 animate-in fade-in slide-in-from-bottom-1">
          <Save className="size-3" /> Saved to workspace
        </div>
      )}
    </div>
  );
}
