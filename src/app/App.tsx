/**
 * Root application layout — polished transitions and ambient depth.
 */
import { useEffect, lazy, Suspense } from 'react';
import { useApp } from '@/store/appStore';
import { initSDK } from '@/services/runanywhere';
import { detectCapabilities } from '@/services/capabilities';
import { ErrorBoundary } from '@/app/ErrorBoundary';
import { Sidebar, SidebarToggle } from '@/shared/components/Sidebar';
import { OfflineWarning } from '@/shared/components/OfflineWarning';
import { Loader2, Zap } from 'lucide-react';
import { Toaster } from '@/components/ui/sonner';

const ChatView = lazy(() => import('@/features/chat/ChatView'));
const VisionView = lazy(() => import('@/features/vision/VisionView'));
const VoiceView = lazy(() => import('@/features/voice/VoiceView'));
const ToolsView = lazy(() => import('@/features/tools/ToolsView'));
const DocumentsView = lazy(() => import('@/features/documents/DocumentsView'));
const ModelsView = lazy(() => import('@/features/models/ModelsView'));
const SettingsView = lazy(() => import('@/features/settings/SettingsView'));

function ViewSkeleton() {
  return (
    <div className="flex-1 flex items-center justify-center">
      <Loader2 className="size-4 text-muted-foreground/30 animate-spin" />
    </div>
  );
}

export function App() {
  const { state, dispatch, toggleSidebar } = useApp();

  useEffect(() => {
    if (navigator.storage?.persist) navigator.storage.persist().catch(console.error);

    initSDK()
      .then(() => dispatch({ type: 'SET_SDK_READY' }))
      .catch((err) => dispatch({ type: 'SET_SDK_ERROR', error: err instanceof Error ? err.message : String(err) }));

    detectCapabilities()
      .then((caps) => dispatch({ type: 'SET_CAPABILITIES', capabilities: caps }));

    const onOnline = () => dispatch({ type: 'SET_ONLINE', online: true });
    const onOffline = () => dispatch({ type: 'SET_ONLINE', online: false });
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => { window.removeEventListener('online', onOnline); window.removeEventListener('offline', onOffline); };
  }, [dispatch]);

  useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  // ---- SDK Error ----
  if (state.sdkError) {
    return (
      <div className="flex flex-col items-center justify-center h-dvh gap-4 bg-background text-foreground">
        <div className="size-10 rounded-lg bg-destructive/8 border border-destructive/10 flex items-center justify-center">
          <span className="text-lg">⚠</span>
        </div>
        <div className="text-center space-y-1">
          <h2 className="text-[14px] font-semibold">Initialization Error</h2>
          <p className="text-[12px] text-destructive/70 max-w-sm">{state.sdkError}</p>
        </div>
      </div>
    );
  }

  // ---- Loading ----
  if (!state.sdkReady) {
    return (
      <div className="flex flex-col items-center justify-center h-dvh gap-6 bg-background text-foreground">
        <div className="relative">
          <div className="size-10 rounded-lg bg-primary/8 border border-primary/10 flex items-center justify-center">
            <Zap className="size-4 text-primary/60" />
          </div>
          {/* Ambient glow behind logo */}
          <div className="absolute inset-0 rounded-lg bg-primary/5 blur-xl scale-[2.5] -z-10" />
        </div>
        <div className="text-center space-y-1.5">
          <h2 className="text-[14px] font-semibold tracking-tight">LocalDoc AI</h2>
          <p className="text-[11px] text-muted-foreground/40 tracking-wide">Initializing engine…</p>
        </div>
        <div className="w-12 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
      </div>
    );
  }

  // ---- Main layout ----
  const renderView = () => {
    switch (state.view) {
      case 'chat': return <ChatView />;
      case 'vision': return <VisionView />;
      case 'voice': return <VoiceView />;
      case 'tools': return <ToolsView />;
      case 'documents': return <DocumentsView />;
      case 'models': return <ModelsView />;
      case 'settings': return <SettingsView />;
      default: return <ChatView />;
    }
  };

  return (
    <>
      <div className="flex h-dvh bg-background text-foreground overflow-hidden">
        <Sidebar isOpen={state.sidebarOpen} onToggle={toggleSidebar} />
        {!state.sidebarOpen && <SidebarToggle onClick={toggleSidebar} />}
        <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
          <div className="absolute top-0 left-0 right-0 z-50">
            <OfflineWarning />
          </div>
          <ErrorBoundary>
            <Suspense fallback={<ViewSkeleton />}>
              {renderView()}
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
      <Toaster position="bottom-right" toastOptions={{ className: 'text-[12px] font-mono' }} />
    </>
  );
}
