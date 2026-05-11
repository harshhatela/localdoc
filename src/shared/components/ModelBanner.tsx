/**
 * Model banner — visible, clear status with proper contrast.
 */

import React from 'react';
import { Progress } from '@/components/ui/progress';
import type { LoaderState } from '@/shared/hooks/useModelLoader';
import { Download, Loader2, AlertCircle } from 'lucide-react';

interface Props {
  state: LoaderState;
  progress: number;
  error: string | null;
  modelName?: string | null;
  onLoad: () => void;
  label: string;
}

export const ModelBanner = React.memo(function ModelBanner({
  state, progress, error, modelName, onLoad, label,
}: Props) {
  if (state === 'ready') return null;

  return (
    <div className="flex items-center gap-3 px-4 h-11 bg-card border-b border-border text-[12px] shrink-0"
         style={{ animation: 'fade-in-up 0.15s ease-out' }}
    >
      {state === 'idle' && (
        <>
          <Download className="size-4 text-muted-foreground shrink-0" />
          <span className="text-muted-foreground flex-1">
            {label} model required
            {modelName && <span className="text-foreground font-medium ml-1">— {modelName}</span>}
          </span>
          <button
            onClick={onLoad}
            className="text-[11px] font-semibold text-primary hover:text-primary/80 px-3 py-1.5 rounded-md bg-primary/10 border border-primary/20 hover:bg-primary/15 transition-colors"
          >
            Download & Load
          </button>
        </>
      )}

      {state === 'downloading' && (
        <>
          <Loader2 className="size-4 text-primary animate-spin shrink-0" />
          <span className="text-muted-foreground shrink-0 tabular-nums">
            Downloading {label}… {(progress * 100).toFixed(0)}%
          </span>
          <Progress value={progress * 100} className="flex-1 h-1.5" />
        </>
      )}

      {state === 'loading' && (
        <>
          <Loader2 className="size-4 text-primary animate-spin shrink-0" />
          <span className="text-muted-foreground">Loading {label} into engine…</span>
        </>
      )}

      {state === 'error' && (
        <>
          <AlertCircle className="size-4 text-destructive shrink-0" />
          <span className="text-destructive flex-1 truncate">{error}</span>
          <button
            onClick={onLoad}
            className="text-[11px] font-semibold text-foreground px-3 py-1.5 rounded-md bg-accent border border-border hover:bg-muted transition-colors"
          >
            Retry
          </button>
        </>
      )}
    </div>
  );
});
