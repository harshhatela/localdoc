import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShieldCheck, 
  Cpu, 
  FolderSearch, 
  Sparkles, 
  ArrowRight, 
  ChevronRight,
  Database,
  Lock,
  WifiOff,
  Zap,
  CheckCircle2,
  HardDrive
} from 'lucide-react';
import { platform, LocalModel } from '@/platform';
import { createWorkspace, updateWorkspace } from '@/services/persistence';
import { modelRegistry } from '@/services/models/localModelRegistry';
import { indexingManager } from '@/services/background/indexingManager';
import { useApp } from '@/store/appStore';
import { cn } from '@/lib/utils';

type Step = 'welcome' | 'folder' | 'models' | 'indexing' | 'success';

export function OnboardingView({ onComplete }: { onComplete: () => void }) {
  const [step, setStep] = useState<Step>('welcome');
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [localModels, setLocalModels] = useState<LocalModel[]>([]);
  const { setWorkspace } = useApp();

  const handleSelectFolder = async () => {
    const path = await platform.fs.selectDirectory();
    if (path) {
      setSelectedPath(path);
      const id = await createWorkspace(path.split(/[/\\]/).pop() || 'My Workspace');
      await updateWorkspace(id, { path });
      setWorkspaceId(id);
      setStep('models');
    }
  };

  const handleModelNext = async () => {
    setStep('indexing');
    if (workspaceId) {
      // Start initial indexing
      indexingManager.startIndexing(workspaceId);
      // Auto-switch to this workspace in app store
      setWorkspace(workspaceId);
    }
  };

  useEffect(() => {
    if (step === 'models' && platform.isDesktop()) {
      modelRegistry.scanAll().then(setLocalModels);
    }
  }, [step]);

  return (
    <div className="fixed inset-0 z-[100] bg-background flex items-center justify-center overflow-hidden">
      {/* Animated Background Gradients */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] bg-primary/10 blur-[120px] rounded-full animate-pulse" />
        <div className="absolute -bottom-[20%] -right-[10%] w-[50%] h-[50%] bg-blue-500/10 blur-[120px] rounded-full animate-pulse delay-1000" />
      </div>

      <AnimatePresence mode="wait">
        {step === 'welcome' && (
          <motion.div 
            key="welcome"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="max-w-2xl w-full px-8 text-center space-y-12"
          >
            <div className="space-y-4">
              <motion.div 
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="size-20 bg-primary/10 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-inner"
              >
                <Sparkles className="size-10 text-primary" />
              </motion.div>
              <h1 className="text-5xl font-bold tracking-tight">LocalDoc AI</h1>
              <p className="text-xl text-muted-foreground leading-relaxed">
                Your private, professional AI workstation. Built for developers, researchers, and creators who value their data.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-6 py-8 border-y border-border/50">
              <WelcomeFeature icon={<Lock className="size-5" />} title="100% Private" desc="No data ever leaves your device." />
              <WelcomeFeature icon={<WifiOff className="size-5" />} title="Offline Ready" desc="Works without an internet connection." />
              <WelcomeFeature icon={<Cpu className="size-5" />} title="Native GGUF" desc="Run local models with hardware acceleration." />
            </div>

            <button 
              onClick={() => setStep('folder')}
              className="group flex items-center gap-3 bg-primary text-primary-foreground px-8 py-4 rounded-2xl font-bold text-lg hover:bg-primary/90 transition-all shadow-2xl hover:shadow-primary/20 active:scale-95 mx-auto"
            >
              Get Started <ArrowRight className="size-5 group-hover:translate-x-1 transition-transform" />
            </button>
          </motion.div>
        )}

        {step === 'folder' && (
          <motion.div 
            key="folder"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="max-w-xl w-full px-8 space-y-8"
          >
            <div className="space-y-3">
              <h2 className="text-3xl font-bold tracking-tight">Build your first Workspace</h2>
              <p className="text-muted-foreground">
                Select a folder on your computer. LocalDoc will create a semantic map of your files for instant retrieval and code reasoning.
              </p>
            </div>

            <div className="p-8 border-2 border-dashed border-border rounded-3xl bg-muted/5 space-y-6 flex flex-col items-center justify-center text-center">
              <div className="size-16 bg-muted rounded-2xl flex items-center justify-center">
                <FolderSearch className="size-8 text-muted-foreground" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium">Local Project or Documents</p>
                <p className="text-[12px] text-muted-foreground">Select a code repository or a folder with markdown/text files.</p>
              </div>
              <button 
                onClick={handleSelectFolder}
                className="bg-foreground text-background px-6 py-3 rounded-xl font-bold hover:opacity-90 transition-opacity"
              >
                Choose Folder
              </button>
            </div>
          </motion.div>
        )}

        {step === 'models' && (
          <motion.div 
            key="models"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="max-w-xl w-full px-8 space-y-8"
          >
            <div className="space-y-3">
              <h2 className="text-3xl font-bold tracking-tight">Power your Workstation</h2>
              <p className="text-muted-foreground">
                LocalDoc runs best with local GGUF models. We've detected these models on your system:
              </p>
            </div>

            <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2">
              {localModels.length > 0 ? (
                localModels.map(m => (
                  <div key={m.path} className="flex items-center justify-between p-4 bg-muted/20 border border-border rounded-xl">
                    <div className="flex items-center gap-3">
                      <Cpu className="size-4 text-primary" />
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate max-w-[200px]">{m.name}</p>
                        <p className="text-[10px] text-muted-foreground">{m.metadata?.architecture || 'GGUF'} • {m.metadata?.quantization || 'Q4'}</p>
                      </div>
                    </div>
                    <CheckCircle2 className="size-4 text-emerald-500" />
                  </div>
                ))
              ) : (
                <div className="p-4 bg-amber-500/5 border border-amber-500/20 rounded-xl text-[13px] text-amber-600 leading-relaxed">
                  No local GGUF models found. Don't worry! You can add them later or use our embedded lightweight models for now.
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-border flex justify-between items-center">
              <p className="text-[11px] text-muted-foreground max-w-[200px]">
                Hardware acceleration will be enabled automatically for your GPU.
              </p>
              <button 
                onClick={handleModelNext}
                className="bg-primary text-primary-foreground px-6 py-3 rounded-xl font-bold flex items-center gap-2"
              >
                Continue <ChevronRight className="size-4" />
              </button>
            </div>
          </motion.div>
        )}

        {step === 'indexing' && (
          <motion.div 
            key="indexing"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-w-xl w-full px-8 space-y-12 text-center"
          >
            <div className="space-y-4">
              <div className="size-24 bg-primary/10 rounded-full flex items-center justify-center mx-auto relative">
                <div className="absolute inset-0 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
                <Database className="size-10 text-primary" />
              </div>
              <h2 className="text-3xl font-bold tracking-tight">Creating Semantic Memory</h2>
              <p className="text-muted-foreground leading-relaxed">
                We're analyzing your project architecture and indexing your files. This happens entirely on your device.
              </p>
            </div>

            <div className="p-6 bg-muted/20 border border-border rounded-2xl space-y-4">
              <div className="flex justify-between text-[11px] font-mono text-muted-foreground">
                <span>Building Retrieval Engine</span>
                <span className="text-primary animate-pulse">Running...</span>
              </div>
              <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: '100%' }}
                  transition={{ duration: 5 }}
                  onAnimationComplete={() => setStep('success')}
                  className="h-full bg-primary shadow-[0_0_12px_rgba(var(--primary),0.5)]" 
                />
              </div>
              <p className="text-[10px] text-muted-foreground opacity-60">
                Large codebases may take a few moments. Subsequent updates will be instant.
              </p>
            </div>
          </motion.div>
        )}

        {step === 'success' && (
          <motion.div 
            key="success"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-xl w-full px-8 text-center space-y-8"
          >
            <div className="size-20 bg-emerald-500/10 rounded-3xl flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="size-10 text-emerald-500" />
            </div>
            <div className="space-y-3">
              <h2 className="text-4xl font-bold tracking-tight">Your Workstation is Ready</h2>
              <p className="text-muted-foreground">
                LocalDoc has indexed your files and mapped your project architecture. You can now chat with your local knowledge.
              </p>
            </div>

            <div className="p-4 bg-muted/10 border border-border rounded-2xl flex items-center gap-4 text-left">
              <div className="size-10 bg-primary/10 rounded-xl flex items-center justify-center shrink-0">
                <Zap className="size-5 text-primary" />
              </div>
              <div>
                <p className="text-sm font-bold italic">Pro Tip: Use Ctrl+K</p>
                <p className="text-[11px] text-muted-foreground">Universal search is always one shortcut away.</p>
              </div>
            </div>

            <button 
              onClick={onComplete}
              className="w-full bg-primary text-primary-foreground py-4 rounded-2xl font-bold text-lg hover:shadow-xl transition-all"
            >
              Start Chatting
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function WelcomeFeature({ icon, title, desc }: { icon: React.ReactNode, title: string, desc: string }) {
  return (
    <div className="space-y-2">
      <div className="size-10 bg-muted rounded-xl flex items-center justify-center mx-auto mb-1">
        {icon}
      </div>
      <p className="text-[13px] font-bold">{title}</p>
      <p className="text-[11px] text-muted-foreground">{desc}</p>
    </div>
  );
}
