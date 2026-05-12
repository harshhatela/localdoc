import React from 'react';
import { 
  Sparkles, 
  Search, 
  MessageSquare, 
  ArrowRight, 
  Cpu, 
  ShieldCheck, 
  Zap, 
  FileText,
  FileCode,
  BookOpen
} from 'lucide-react';
import { cn } from '@/lib/utils';

export const QUICK_ACTIONS = [
  { 
    id: 'arch', 
    label: 'Explain Architecture', 
    desc: 'Summarize the project structure and patterns.', 
    icon: <FileCode className="size-4 text-blue-400" />,
    prompt: 'Analyze the workspace and explain the overall project architecture, key modules, and design patterns used.'
  },
  { 
    id: 'auth', 
    label: 'Authentication Flow', 
    desc: 'Find where auth logic lives.', 
    icon: <ShieldCheck className="size-4 text-emerald-400" />,
    prompt: 'Where is the authentication and authorization logic located in this project? Explain how it works.'
  },
  { 
    id: 'summary', 
    label: 'Summarize Files', 
    desc: 'Brief overview of current files.', 
    icon: <FileText className="size-4 text-amber-400" />,
    prompt: 'Provide a concise summary of the main files in this workspace and their primary responsibilities.'
  },
  { 
    id: 'hotspots', 
    label: 'Semantic Hotspots', 
    desc: 'Identify core business logic.', 
    icon: <Zap className="size-4 text-purple-400" />,
    prompt: 'Based on the semantic index, what are the most important business logic files or components in this project?'
  }
];

export function ChatEmptyState({ onSend }: { onSend: (text: string) => void }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[500px] py-12 text-center animate-in fade-in zoom-in duration-700">
      <div className="mb-12 space-y-4">
        <div className="relative size-16 mx-auto">
          <div className="absolute inset-0 bg-primary/20 blur-2xl rounded-full animate-pulse" />
          <div className="relative size-full bg-primary/10 border border-primary/20 rounded-2xl flex items-center justify-center shadow-inner">
            <Sparkles className="size-8 text-primary" />
          </div>
        </div>
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Workspace Intelligence</h2>
          <p className="text-[13px] text-muted-foreground mt-1 max-w-md mx-auto leading-relaxed">
            LocalDoc has indexed your files into a private semantic memory. Ask anything about your code, documentation, or past decisions.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-2xl">
        {QUICK_ACTIONS.map((action) => (
          <button
            key={action.id}
            onClick={() => onSend(action.prompt)}
            className="group text-left p-4 rounded-2xl border border-border bg-card/50 hover:bg-card hover:border-primary/30 transition-all active:scale-[0.98] relative overflow-hidden"
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 rounded-lg bg-muted group-hover:bg-primary/10 transition-colors">
                {action.icon}
              </div>
              <span className="text-[13px] font-bold group-hover:text-primary transition-colors">{action.label}</span>
            </div>
            <p className="text-[11px] text-muted-foreground leading-relaxed pl-11">
              {action.desc}
            </p>
            <ArrowRight className="absolute bottom-4 right-4 size-3 text-muted-foreground/30 group-hover:text-primary group-hover:translate-x-1 transition-all" />
          </button>
        ))}
      </div>

      <div className="mt-12 flex items-center gap-8 py-6 border-t border-border/50 w-full max-w-2xl justify-center">
        <FeatureBadge icon={<ShieldCheck className="size-3.5" />} text="Local Processing" />
        <FeatureBadge icon={<Cpu className="size-3.5" />} text="Hardware Accelerated" />
        <FeatureBadge icon={<Search className="size-3.5" />} text="Semantic Retrieval" />
      </div>
    </div>
  );
}

function FeatureBadge({ icon, text }: { icon: React.ReactNode, text: string }) {
  return (
    <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground/50">
      {icon}
      {text}
    </div>
  );
}
