import { useState, useEffect, useCallback } from 'react';
import { getRegisteredModels, ModelManager } from '@/services/runanywhere';
import { modelRegistry, ModelDirectory } from '@/services/models/localModelRegistry';
import { platform, LocalModel } from '@/platform';
import { Layers, Trash2, DownloadCloud, HardDrive, Cpu, XCircle, FolderPlus, Search, ShieldCheck, AlertTriangle } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export default function ModelsView() {
  const [models, setModels] = useState<any[]>([]);
  const [localModels, setLocalModels] = useState<LocalModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const refreshModels = useCallback(async () => {
    try {
      const registered = getRegisteredModels();
      const enriched = registered.map((model) => ({
        ...model,
        isCached: model.status === 'downloaded' || model.status === 'loaded',
        isLoaded: model.status === 'loaded' || model.status === 'loading',
      }));
      setModels(enriched);

      if (platform.isDesktop()) {
        const local = await modelRegistry.scanAll();
        setLocalModels(local);
      }
    } catch (err) {
      console.error('Failed to load models:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshModels();
    const interval = setInterval(refreshModels, 10000); // Poll less frequently
    return () => clearInterval(interval);
  }, [refreshModels, refreshTrigger]);

  const handleAddDirectory = async () => {
    const path = await platform.fs.selectDirectory();
    if (path) {
      await modelRegistry.addDirectory(path, path.split(/[/\\]/).pop() || 'Models');
      toast.success('Directory added to registry');
      setRefreshTrigger(v => v + 1);
    }
  };

  const formatSize = (bytes?: number) => {
    if (!bytes) return 'Unknown size';
    if (bytes > 1_000_000_000) return (bytes / 1_000_000_000).toFixed(1) + ' GB';
    return (bytes / 1_000_000).toFixed(0) + ' MB';
  };

  return (
    <div className="flex h-full bg-background text-foreground overflow-hidden">
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="flex-none flex items-center justify-between px-8 pb-4 pt-10 border-b border-border bg-background">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Model Station</h1>
            <p className="text-[13px] text-muted-foreground mt-1">
              Manage local libraries, cached models, and hardware acceleration.
            </p>
          </div>
          <div className="flex gap-2">
            {platform.isDesktop() && (
              <button 
                onClick={handleAddDirectory}
                className="flex items-center gap-2 text-[12px] font-medium bg-primary text-primary-foreground px-4 py-2 rounded-lg hover:bg-primary/90 transition-all shadow-sm"
              >
                <FolderPlus className="size-4" /> Add Local Library
              </button>
            )}
          </div>
        </header>

        <ScrollArea className="flex-1 p-8">
          <div className="max-w-5xl space-y-12 pb-20">
            
            {/* Native Local Models (Desktop Only) */}
            {platform.isDesktop() && (
              <section className="space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <HardDrive className="size-4 text-primary" />
                  <h2 className="text-[14px] font-bold uppercase tracking-wider text-muted-foreground">Local Library</h2>
                  <span className="text-[10px] bg-muted px-2 py-0.5 rounded-full font-mono">{localModels.length}</span>
                </div>
                
                {localModels.length === 0 ? (
                  <div className="p-12 border border-dashed border-border rounded-2xl text-center space-y-3 bg-muted/5">
                    <Search className="size-8 text-muted-foreground/30 mx-auto" />
                    <p className="text-[13px] text-muted-foreground">No GGUF models found in your libraries yet.</p>
                    <button onClick={handleAddDirectory} className="text-[12px] text-primary hover:underline">Add a folder to scan</button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {localModels.map((m) => (
                      <div key={m.path} className="group flex flex-col p-4 rounded-xl border border-border bg-card/50 hover:bg-card hover:border-primary/30 transition-all relative overflow-hidden">
                        <div className="flex items-start justify-between mb-2">
                          <div className="min-w-0">
                            <h3 className="text-[13px] font-bold truncate group-hover:text-primary transition-colors" title={m.name}>
                              {m.name}
                            </h3>
                            <div className="text-[10px] text-muted-foreground mt-0.5 font-mono truncate opacity-60">
                              {m.metadata?.architecture || 'Unknown Arch'} • {m.metadata?.params || 'Size?'}
                            </div>
                          </div>
                          <ShieldCheck className="size-4 text-emerald-500 shrink-0" />
                        </div>
                        
                        <div className="flex items-center gap-3 mt-4 text-[11px] text-muted-foreground font-mono">
                          <span className="bg-muted px-1.5 py-0.5 rounded">{m.metadata?.quantization || 'Q_?'}</span>
                          <span>{formatSize(m.size)}</span>
                        </div>

                        <div className="mt-4 pt-4 border-t border-border/50 flex justify-between items-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <button 
                            onClick={() => platform.shell.revealInExplorer(m.path)}
                            className="text-[11px] hover:text-foreground underline decoration-muted-foreground/30 underline-offset-4"
                          >
                            Reveal File
                          </button>
                          <span className="text-[10px] text-muted-foreground italic">Native GGUF</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Managed/Cached Models */}
            <section className="space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <DownloadCloud className="size-4 text-primary" />
                <h2 className="text-[14px] font-bold uppercase tracking-wider text-muted-foreground">Managed Models</h2>
                <span className="text-[10px] bg-muted px-2 py-0.5 rounded-full font-mono">{models.length}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {models.map((model) => (
                  <div 
                    key={model.id} 
                    className={cn(
                      "flex flex-col p-4 rounded-xl border bg-card transition-all relative overflow-hidden",
                      model.isLoaded ? "border-primary/50 ring-1 ring-primary/20 shadow-lg" : "border-border"
                    )}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Layers className={cn("size-4", model.isLoaded ? "text-primary" : "text-muted-foreground")} />
                        <h3 className="text-[13px] font-bold">{model.name}</h3>
                      </div>
                      {model.isLoaded && (
                        <span className="animate-pulse size-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                      )}
                    </div>
                    
                    <p className="text-[11px] text-muted-foreground line-clamp-2 mb-4 h-8 opacity-70">
                      {model.repo ? `@${model.repo}` : 'Embedded internal model'}
                    </p>

                    <div className="flex items-center justify-between text-[11px] font-mono mb-4 bg-muted/30 p-2 rounded-lg">
                      <span className="text-muted-foreground">Disk: {model.isCached ? formatSize(model.memoryRequirement) : 'Cloud'}</span>
                      <span className={cn(model.isLoaded ? "text-emerald-500" : "text-muted-foreground")}>
                        {model.isLoaded ? 'IN-RAM' : 'STANDBY'}
                      </span>
                    </div>

                    <div className="mt-auto flex items-center justify-end gap-2 border-t border-border/30 pt-4">
                      {model.isCached ? (
                        <span className="text-[10px] text-emerald-500 flex items-center gap-1 mr-auto font-medium">
                          <ShieldCheck className="size-3" /> Ready
                        </span>
                      ) : (
                        <span className="text-[10px] text-muted-foreground italic mr-auto">Auto-syncs</span>
                      )}
                      
                      {model.isLoaded && (
                        <button className="text-[11px] text-muted-foreground hover:text-foreground flex items-center gap-1 px-2 py-1">
                          <XCircle className="size-3" /> Unload
                        </button>
                      )}
                      
                      {model.isCached && (
                        <button className="text-[11px] text-destructive hover:bg-destructive/10 px-2 py-1 rounded">
                          <Trash2 className="size-3" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </ScrollArea>
      </div>

      {/* Sidebar for stats */}
      <div className="w-80 border-l border-border bg-card/20 backdrop-blur-xl p-8 hidden xl:block">
        <h2 className="text-[14px] font-bold mb-6 flex items-center gap-2">
          <Cpu className="size-4 text-primary" /> Hardware Status
        </h2>
        
        <div className="space-y-6">
          <div className="space-y-2">
            <div className="flex justify-between text-[11px] font-medium">
              <span className="text-muted-foreground uppercase tracking-wider">Storage Usage</span>
              <span className="text-foreground font-mono">1.2 GB</span>
            </div>
            <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
              <div className="h-full bg-primary w-[30%] shadow-[0_0_8px_rgba(var(--primary),0.5)]" />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-primary/5 border border-primary/10 space-y-3">
            <div className="flex items-center gap-2 text-[12px] font-bold text-primary">
              <ShieldCheck className="size-4" /> System Optimized
            </div>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              GPU acceleration is active via {platform.isDesktop() ? 'Native GGUF/Metal' : 'WebGPU/WASM'}.
            </p>
          </div>

          <div className="space-y-4">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground opacity-50">Local Directories</h3>
            {modelRegistry.getDirectories().map(dir => (
              <div key={dir.path} className="flex flex-col gap-1">
                <div className="flex justify-between items-center group">
                  <span className="text-[11px] font-medium truncate flex-1">{dir.name}</span>
                  <button onClick={() => modelRegistry.removeDirectory(dir.path)} className="opacity-0 group-hover:opacity-100 transition-opacity">
                    <Trash2 className="size-3 text-destructive" />
                  </button>
                </div>
                <div className="text-[9px] font-mono text-muted-foreground truncate opacity-60" title={dir.path}>{dir.path}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
