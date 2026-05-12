/**
 * Root application layout — polished transitions and ambient depth.
 */
import React, { useEffect, Suspense, lazy, useState } from 'react';
import { useApp } from '@/store/appStore';
import { initSDK } from '@/services/runanywhere';
import { detectCapabilities } from '@/services/capabilities';
import { ErrorBoundary } from '@/app/ErrorBoundary';
import { Sidebar, SidebarToggle } from '@/shared/components/Sidebar';
import { OfflineWarning } from '@/shared/components/OfflineWarning';
import { Loader2, Zap } from 'lucide-react';
import { Toaster } from '@/components/ui/sonner';
import { CommandPalette } from '@/features/search/CommandPalette';
import { RetrievalService, type UnifiedSearchResult } from '@/services/retrievalService';
import { DiagnosticsPanel } from '@/features/diagnostics/DiagnosticsPanel';
import { OnboardingView } from '@/features/onboarding/OnboardingView';
import { getWorkspaces } from '@/services/persistence';

const ChatView = lazy(() => import('@/features/chat/ChatView'));
const VisionView = lazy(() => import('@/features/vision/VisionView'));
const VoiceView = lazy(() => import('@/features/voice/VoiceView'));
const PromptLibraryView = lazy(() => import('@/features/prompts/PromptLibraryView'));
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
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    getWorkspaces().then(ws => {
      if (ws.length === 0) setShowOnboarding(true);
    });
  }, []);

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
    
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchOpen(prev => !prev);
      }
    };
    
    const handleOpenSearch = () => setIsSearchOpen(true);

    window.addEventListener('keydown', handleGlobalKeyDown);
    window.addEventListener('open-search', handleOpenSearch);
    
    return () => {
      window.removeEventListener('keydown', handleGlobalKeyDown);
      window.removeEventListener('open-search', handleOpenSearch);
    };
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
      case 'tools': return <PromptLibraryView />;
      case 'documents': return <DocumentsView />;
      case 'models': return <ModelsView />;
      case 'settings': return <SettingsView />;
      default: return <ChatView />;
    }
  };

  const handleSearchResultSelect = (result: UnifiedSearchResult) => {
    if (result.type === 'document-chunk') {
      dispatch({ type: 'SET_VIEW', view: 'documents' });
    } else if (result.type === 'prompt-template') {
      dispatch({ type: 'SET_VIEW', view: 'tools' });
    } else {
      dispatch({ type: 'SET_VIEW', view: 'chat' });
    }
    // TODO: Ideally we would also open the specific document/chat based on sourceId
  };

  return (
    <>
      {showOnboarding && <OnboardingView onComplete={() => setShowOnboarding(false)} />}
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
      <CommandPalette 
        workspaceId={state.activeWorkspaceId} 
        isOpen={isSearchOpen} 
        onClose={() => setIsSearchOpen(false)} 
        onSelectResult={handleSearchResultSelect}
      />
      <Toaster position="bottom-right" toastOptions={{ className: 'text-[12px] font-mono' }} />
      {state.settings.developerMode && <DiagnosticsPanel />}
    </>
  );
}
