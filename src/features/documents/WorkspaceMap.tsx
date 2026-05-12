import React, { useMemo } from 'react';
import { Folder, FileCode, Zap, Activity, Info, Network } from 'lucide-react';
import { type DBDocument } from '@/services/persistence';

interface WorkspaceMapProps {
  documents: DBDocument[];
}

export function WorkspaceMap({ documents }: WorkspaceMapProps) {
  // Group documents by folder
  const folders = useMemo(() => {
    const map = new Map<string, DBDocument[]>();
    documents.forEach(doc => {
      const path = doc.path || '';
      const parts = path.split('/');
      const folder = parts.length > 1 ? parts.slice(0, -1).join('/') : 'root';
      if (!map.has(folder)) map.set(folder, []);
      map.get(folder)!.push(doc);
    });
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [documents]);

  // Calculate Hotspots
  const hotspots = useMemo(() => {
    return [...documents]
      .sort((a, b) => (b.sizeBytes || 0) - (a.sizeBytes || 0))
      .slice(0, 5);
  }, [documents]);

  if (documents.length === 0) {
    return (
      <div className="py-20 text-center border-2 border-dashed border-border rounded-xl">
        <Network className="size-10 text-muted-foreground mx-auto mb-4 opacity-20" />
        <p className="text-[13px] text-muted-foreground font-medium">Sync your workspace to generate a Map.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Left Column: Hotspots & High Level Info */}
      <div className="md:col-span-1 space-y-6">
        <div className="bg-primary/5 border border-primary/10 rounded-xl p-4">
          <h3 className="text-[12px] font-bold uppercase tracking-widest text-primary flex items-center gap-2 mb-4">
            <Zap className="size-3.5" /> Architecture Hotspots
          </h3>
          <div className="space-y-3">
            {hotspots.map(doc => (
              <div key={doc.id} className="flex items-start gap-3 p-2 rounded hover:bg-primary/10 transition-colors cursor-default">
                <FileCode className="size-4 text-primary mt-0.5" />
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-foreground truncate">{doc.name}</div>
                  <div className="text-[9px] text-muted-foreground uppercase tracking-tight">
                    {doc.path?.split('/').slice(0, -1).join(' / ') || 'ROOT'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-muted/30 border border-border/50 rounded-xl p-4">
          <h3 className="text-[12px] font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2 mb-4">
            <Activity className="size-3.5" /> Workspace Stats
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-2 bg-background/50 rounded border border-border/30">
              <div className="text-[14px] font-mono font-bold text-foreground">{documents.length}</div>
              <div className="text-[9px] text-muted-foreground uppercase">Files</div>
            </div>
            <div className="p-2 bg-background/50 rounded border border-border/30">
              <div className="text-[14px] font-mono font-bold text-foreground">{folders.length}</div>
              <div className="text-[9px] text-muted-foreground uppercase">Modules</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Column: Folder/Module View */}
      <div className="md:col-span-2 space-y-6">
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="px-4 py-3 bg-muted/30 border-b border-border flex items-center justify-between">
            <h3 className="text-[13px] font-semibold text-foreground">Module Overview</h3>
            <span className="text-[10px] text-muted-foreground italic flex items-center gap-1">
              <Info className="size-3" /> Grouped by directory
            </span>
          </div>
          <div className="p-4 space-y-6 max-h-[600px] overflow-y-auto no-scrollbar">
            {folders.map(([folder, docs]) => (
              <div key={folder} className="space-y-2">
                <div className="flex items-center gap-2 text-[12px] font-semibold text-foreground border-b border-border/30 pb-1">
                  <Folder className="size-3.5 text-primary/70" />
                  {folder}
                  <span className="text-[10px] text-muted-foreground font-normal opacity-50 ml-auto">{docs.length} files</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-4">
                  {docs.map(doc => {
                    const metadata = doc.metadataJson ? JSON.parse(doc.metadataJson) : null;
                    return (
                      <div key={doc.id} className="p-2 rounded-lg border border-border/50 bg-muted/20 hover:bg-muted/40 transition-all group">
                        <div className="text-[11px] font-medium text-foreground group-hover:text-primary transition-colors flex items-center justify-between">
                          {doc.name}
                          {metadata?.exports?.length > 0 && (
                            <span className="text-[8px] bg-primary/10 text-primary px-1 rounded uppercase">
                              {metadata.exports.length} Exp
                            </span>
                          )}
                        </div>
                        {metadata?.imports?.length > 0 && (
                          <div className="mt-1 text-[9px] text-muted-foreground truncate opacity-70">
                            Imports: {metadata.imports.slice(0, 3).join(', ')}{metadata.imports.length > 3 ? '...' : ''}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

    </div>
  );
}
