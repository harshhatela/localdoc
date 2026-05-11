import { WifiOff } from 'lucide-react';
import { useApp } from '@/store/appStore';

export function OfflineWarning() {
  const { state } = useApp();

  if (state.online) return null;

  return (
    <div className="flex items-center justify-center gap-2 bg-yellow-500/10 border-b border-yellow-500/20 px-4 py-2 text-[11px] font-medium text-yellow-600/90 dark:text-yellow-500/90 tracking-wide animate-in fade-in slide-in-from-top-2">
      <WifiOff className="size-3.5" />
      <span>You are offline. LocalDoc AI is running locally on your device.</span>
    </div>
  );
}
