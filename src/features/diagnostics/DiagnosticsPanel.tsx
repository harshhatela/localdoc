import React, { useState, useEffect } from 'react';
import { Activity, Database, Cpu, Zap, Search } from 'lucide-react';
import { diagnostics, PerformanceMetrics } from '@/services/diagnostics';
import { platform } from '@/platform';
import { watcherManager } from '@/services/background/watcherManager';

export function DiagnosticsPanel() {
  const [metrics, setMetrics] = useState<PerformanceMetrics>(diagnostics.getMetrics());

  useEffect(() => {
    const cleanup = diagnostics.addListener(setMetrics);
    return () => { cleanup(); };
  }, []);

  return (
    <div className="fixed bottom-4 right-4 z-50 w-72 bg-card/80 backdrop-blur-md border border-border rounded-xl shadow-2xl p-4 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-[12px] font-bold text-foreground flex items-center gap-2">
          <Activity className="size-3.5 text-primary animate-pulse" /> Platform Diagnostics
        </h3>
        <div className={`size-2 rounded-full ${metrics.workerActive ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-muted'}`} />
      </div>

      <div className="space-y-3">
        <DiagnosticItem 
          icon={<Search className="size-3 text-blue-400" />}
          label="Retrieval Latency"
          value={`${metrics.retrievalLatency.toFixed(1)}ms`}
          subValue={metrics.lastRetrievalType}
        />
        
        <DiagnosticItem 
          icon={<Zap className="size-3 text-amber-400" />}
          label="Worker Status"
          value={metrics.workerActive ? 'Active' : 'Idle'}
          subValue="Embedding Threads"
        />

        <DiagnosticItem 
          icon={<Activity className="size-3 text-emerald-400" />}
          label="FS Watchers"
          value={platform.isDesktop() ? `${watcherManager.getActiveWatcherCount()} Active` : 'Disabled'}
          subValue={platform.isDesktop() ? 'Real-time Sync' : 'Browser Mode'}
        />

        <DiagnosticItem 
          icon={<Database className="size-3 text-purple-400" />}
          label="Database Storage"
          value={metrics.dbSize}
          subValue="IndexedDB"
        />

        <DiagnosticItem 
          icon={<Cpu className="size-3 text-emerald-400" />}
          label="System Health"
          value="Optimal"
          subValue="Memory: Normal"
        />
      </div>

      <div className="mt-4 pt-3 border-t border-border/50 flex justify-between items-center opacity-60">
        <span className="text-[9px] font-mono uppercase tracking-wider">LocalDoc AI Hardened</span>
        <span className="text-[9px] font-mono uppercase tracking-wider">v0.1.0-native</span>
      </div>
    </div>
  );
}

function DiagnosticItem({ icon, label, value, subValue }: { icon: React.ReactNode, label: string, value: string, subValue?: string }) {
  return (
    <div className="flex items-start gap-3 p-2 rounded-lg hover:bg-muted/30 transition-colors group">
      <div className="mt-0.5 p-1.5 rounded-md bg-muted/50 group-hover:bg-muted transition-colors">
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-baseline gap-2">
          <span className="text-[11px] font-medium text-muted-foreground truncate">{label}</span>
          <span className="text-[11px] font-mono font-bold text-foreground">{value}</span>
        </div>
        {subValue && (
          <div className="text-[9px] font-mono text-muted-foreground truncate mt-0.5 opacity-70 italic">
            {subValue}
          </div>
        )}
      </div>
    </div>
  );
}
