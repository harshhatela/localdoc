import { useState, useEffect, useCallback } from 'react';
import { getRegisteredModels, ModelManager } from '@/services/runanywhere';
import { Layers, Trash2, DownloadCloud, CheckCircle2, HardDrive, Cpu, XCircle } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export default function ModelsView() {
  const [models, setModels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const refreshModels = useCallback(async () => {
    try {
      const registered = getRegisteredModels();
      // Resolve status for each model
      const enriched = await Promise.all(
        registered.map(async (model) => {
          return {
            ...model,
            isCached: true, // We assume cached for now if registered in DB
            isLoaded: (model.status as unknown as string) === 'loaded' || (model.status as unknown as string) === 'loading',
          };
        })
      );
      setModels(enriched);
    } catch (err) {
      console.error('Failed to load models:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshModels();
    
    // Poll every 5s just in case models are downloading/loading
    const interval = setInterval(refreshModels, 5000);
    return () => clearInterval(interval);
  }, [refreshModels, refreshTrigger]);

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this model from local cache?')) return;
    
    try {
      await ModelManager.deleteModel(id);
      toast.success('Model deleted from cache');
      setRefreshTrigger(v => v + 1);
    } catch (err) {
      toast.error('Failed to delete model');
      console.error(err);
    }
  };

  const handleUnload = async (id: string) => {
    // Basic unload - RunAnywhere ModelManager doesn't expose a global unload by ID yet, 
    // it usually unloads via the specific engine. 
    // But we can try to unload from ModelManager.
    try {
      // In RunAnywhere web beta 10, unload is handled mostly by the framework loaders.
      // We will add a placeholder toast for now and rely on view unmounts for cleanup.
      toast.info('Model unloading is managed automatically by the views.');
    } catch (err) {
      toast.error('Failed to unload model');
    }
  };

  const formatSize = (bytes?: number) => {
    if (!bytes) return 'Unknown size';
    return (bytes / 1_000_000).toFixed(0) + ' MB';
  };

  return (
    <div className="flex flex-col h-full bg-background text-foreground">
      {/* Header */}
      <header className="flex-none flex flex-col justify-end px-8 pb-4 pt-10 border-b border-border bg-background">
        <h1 className="text-2xl font-semibold tracking-tight">Models</h1>
        <p className="text-[13px] text-muted-foreground mt-1">
          Manage local AI models, memory, and disk usage.
        </p>
      </header>

      {/* Main Content */}
      <ScrollArea className="flex-1 p-8">
        <div className="max-w-4xl space-y-6">
          
          {loading ? (
            <div className="text-[13px] text-muted-foreground animate-pulse">Loading models...</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {models.map((model) => (
                <div 
                  key={model.id} 
                  className={cn(
                    "flex flex-col p-4 rounded-xl border bg-card transition-colors relative overflow-hidden",
                    model.isLoaded ? "border-primary/50 shadow-[0_0_15px_oklch(0.65_0.20_255_/_10%)]" : "border-border"
                  )}
                >
                  {/* Status Indicator Bar */}
                  <div className={cn(
                    "absolute top-0 left-0 w-full h-1",
                    model.isLoaded ? "bg-primary" : "bg-transparent"
                  )} />

                  <div className="flex items-start justify-between mb-2 mt-1">
                    <div className="flex items-center gap-2">
                      <Layers className={cn("size-4", model.isLoaded ? "text-primary" : "text-muted-foreground")} />
                      <h3 className="text-[14px] font-semibold">{model.name}</h3>
                    </div>
                    {model.isLoaded ? (
                      <span className="flex items-center gap-1.5 text-[10px] font-medium text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full uppercase tracking-wider">
                        <Cpu className="size-3" /> In RAM
                      </span>
                    ) : model.isCached ? (
                      <span className="flex items-center gap-1.5 text-[10px] font-medium text-muted-foreground bg-accent px-2 py-0.5 rounded-full uppercase tracking-wider">
                        <HardDrive className="size-3" /> Cached
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5 text-[10px] font-medium text-muted-foreground/50 border border-border px-2 py-0.5 rounded-full uppercase tracking-wider">
                        <DownloadCloud className="size-3" /> Cloud
                      </span>
                    )}
                  </div>
                  
                  <div className="text-[12px] text-muted-foreground mb-4 font-mono">
                    {model.id}
                  </div>

                  <div className="flex items-center gap-4 text-[12px] text-muted-foreground mb-6">
                    <div className="flex items-center gap-1.5">
                      <Cpu className="size-3.5 opacity-70" />
                      Req: {formatSize(model.memoryRequirement)}
                    </div>
                  </div>

                  <div className="mt-auto flex items-center justify-end gap-2 border-t border-border pt-4">
                    {model.isLoaded && (
                      <button 
                        onClick={() => handleUnload(model.id)}
                        className="flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground hover:text-foreground px-3 py-1.5 rounded hover:bg-accent transition-colors"
                      >
                        <XCircle className="size-3.5" />
                        Unload
                      </button>
                    )}
                    {model.isCached && (
                      <button 
                        onClick={() => handleDelete(model.id)}
                        className="flex items-center gap-1.5 text-[12px] font-medium text-destructive hover:text-destructive hover:bg-destructive/10 px-3 py-1.5 rounded transition-colors"
                      >
                        <Trash2 className="size-3.5" />
                        Delete Cache
                      </button>
                    )}
                    {!model.isCached && (
                      <span className="text-[11px] text-muted-foreground/60 italic">
                        Will download automatically when used.
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
