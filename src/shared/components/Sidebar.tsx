/**
 * Sidebar — readable navigation with clear active states and proper contrast.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '@/store/appStore';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { getConversations, createConversation, deleteConversation, getWorkspaces, createWorkspace, type DBConversation, type DBWorkspace } from '@/services/persistence';
import { getAccelerationMode } from '@/services/runanywhere';
import {
  MessageSquare, Eye, Mic, Wrench, FileText, Settings, Layers,
  Plus, Trash2, PanelLeftClose, PanelLeft, Wifi, WifiOff,
  Cpu, Zap, FolderDot, Sparkles, Search
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import type { AppView } from '@/shared/types';

const NAV_ITEMS: { view: AppView; label: string; icon: React.ElementType }[] = [
  { view: 'chat', label: 'Chat', icon: MessageSquare },
  { view: 'vision', label: 'Vision', icon: Eye },
  { view: 'voice', label: 'Voice', icon: Mic },
  { view: 'documents', label: 'Documents', icon: FileText },
  { view: 'models', label: 'Models', icon: Layers },
  { view: 'tools', label: 'Prompts', icon: Sparkles },
  { view: 'settings', label: 'Settings', icon: Settings },
];

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
}

export const Sidebar = React.memo(function Sidebar({ isOpen, onToggle }: SidebarProps) {
  const { state, setView, setConversation, setWorkspace } = useApp();
  const online = useOnlineStatus();
  const [conversations, setConversations] = useState<DBConversation[]>([]);
  const [workspaces, setWorkspaces] = useState<DBWorkspace[]>([]);
  const accel = getAccelerationMode();

  const refreshConversations = useCallback(async () => {
    const convos = await getConversations(state.activeWorkspaceId);
    setConversations(convos);
  }, [state.activeWorkspaceId]);

  const refreshWorkspaces = useCallback(async () => {
    const ws = await getWorkspaces();
    setWorkspaces(ws);
  }, []);

  useEffect(() => { 
    refreshWorkspaces(); 
  }, [refreshWorkspaces]);

  useEffect(() => { 
    refreshConversations(); 
  }, [refreshConversations, state.activeConversationId]);

  const handleNewWorkspace = useCallback(async () => {
    const name = prompt('Enter workspace name:');
    if (!name?.trim()) return;
    const id = await createWorkspace(name.trim());
    await refreshWorkspaces();
    setWorkspace(id);
  }, [setWorkspace, refreshWorkspaces]);

  const handleNewChat = useCallback(async () => {
    const id = await createConversation(state.activeWorkspaceId);
    setConversation(id);
    setView('chat');
    refreshConversations();
  }, [setConversation, setView, refreshConversations, state.activeWorkspaceId]);

  const handleDeleteChat = useCallback(async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    await deleteConversation(id);
    if (state.activeConversationId === id) setConversation(null);
    refreshConversations();
  }, [state.activeConversationId, setConversation, refreshConversations]);

  const handleSelectConversation = useCallback((id: string) => {
    setConversation(id);
    setView('chat');
  }, [setConversation, setView]);

  return (
    <AnimatePresence mode="wait">
      {isOpen && (
        <motion.aside
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 260, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
          className="h-full bg-sidebar border-r border-sidebar-border flex flex-col overflow-hidden shrink-0"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 h-12 border-b border-sidebar-border shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="size-6 rounded-md bg-primary/20 flex items-center justify-center shrink-0">
                <Zap className="size-3.5 text-primary" />
              </div>
              <span className="text-[13px] font-semibold tracking-tight text-foreground truncate">
                LocalDoc AI
              </span>
            </div>
            <button
              onClick={onToggle}
              className="size-7 flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-accent"
            >
              <PanelLeftClose className="size-3.5" />
            </button>
          </div>

          {/* Workspace Switcher */}
          <div className="px-3 pt-3 pb-2 border-b border-sidebar-border">
            <div className="flex items-center gap-2 mb-2">
              <FolderDot className="size-3.5 text-muted-foreground" />
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-[0.1em]">
                Workspace
              </span>
            </div>
            <select
              value={state.activeWorkspaceId}
              onChange={(e) => {
                if (e.target.value === 'new') handleNewWorkspace();
                else setWorkspace(e.target.value);
              }}
              className="w-full h-8 px-2 text-[12px] bg-accent/50 border border-border rounded-md text-foreground focus:outline-none focus:border-primary/50"
            >
              {workspaces.map(w => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
              <option value="new">+ Create Workspace...</option>
            </select>
          </div>

          {/* New Chat & Search */}
          <div className="px-3 pt-3 pb-1 flex gap-2">
            <button
              onClick={handleNewChat}
              className="flex-1 flex items-center justify-center gap-2 px-3 h-9 rounded-md text-[12px] font-medium text-muted-foreground border border-border hover:border-primary/30 hover:text-foreground hover:bg-accent transition-colors"
            >
              <Plus className="size-3.5" />
              New chat
            </button>
            <button
              onClick={() => window.dispatchEvent(new CustomEvent('open-search'))}
              className="w-9 h-9 flex shrink-0 items-center justify-center rounded-md text-[12px] font-medium text-muted-foreground border border-border hover:border-primary/30 hover:text-foreground hover:bg-accent transition-colors"
              title="Search (Ctrl+K)"
            >
              <Search className="size-3.5" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="px-2 pt-3 pb-1">
            <div className="space-y-0.5">
              {NAV_ITEMS.map(({ view, label, icon: Icon }) => {
                const isActive = state.view === view;
                return (
                  <button
                    key={view}
                    onClick={() => setView(view)}
                    className={`
                      relative w-full flex items-center gap-2.5 pl-3 pr-2 h-9 rounded-md text-[13px] font-medium
                      transition-colors duration-150
                      ${isActive
                        ? 'text-foreground bg-accent'
                        : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'
                      }
                    `}
                  >
                    {isActive && (
                      <div className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-full bg-primary shadow-[0_0_8px_oklch(0.65_0.20_255_/_50%)]" />
                    )}
                    <Icon className={`size-4 shrink-0 ${isActive ? 'text-primary' : ''}`} />
                    {label}
                  </button>
                );
              })}
            </div>
          </nav>

          {/* History label */}
          <div className="px-4 pt-5 pb-2">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-[0.1em]">
              History
            </span>
          </div>

          {/* Conversations */}
          <ScrollArea className="flex-1 px-2">
            <div className="space-y-0.5 pb-4">
              {conversations.length === 0 && (
                <p className="text-[11px] text-muted-foreground py-6 text-center">
                  No conversations yet
                </p>
              )}
              {conversations.slice(0, 50).map((c) => {
                const isActive = state.activeConversationId === c.id;
                return (
                  <div
                    key={c.id}
                    onClick={() => handleSelectConversation(c.id)}
                    className={`
                      group relative flex items-center gap-2 pl-3 pr-2 h-8 rounded-md cursor-pointer
                      transition-colors duration-150
                      ${isActive
                        ? 'text-foreground bg-accent'
                        : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'
                      }
                    `}
                  >
                    {isActive && (
                      <div className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-full bg-primary/60" />
                    )}
                    <MessageSquare className="size-3.5 shrink-0 opacity-50" />
                    <span className="truncate flex-1 text-[12px]">{c.title}</span>
                    <button
                      onClick={(e) => handleDeleteChat(e, c.id)}
                      className="opacity-0 group-hover:opacity-70 hover:!opacity-100 transition-opacity"
                    >
                      <Trash2 className="size-3 hover:text-destructive" />
                    </button>
                  </div>
                );
              })}
            </div>
          </ScrollArea>

          {/* Footer */}
          <div className="px-3 py-2.5 border-t border-sidebar-border flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              {online
                ? <><Wifi className="size-3 text-emerald-400" /><span>Online</span></>
                : <><WifiOff className="size-3 text-destructive" /><span>Offline</span></>
              }
            </div>
            {accel && (
              <div className="ml-auto flex items-center gap-1 text-[10px] text-muted-foreground bg-accent rounded px-1.5 py-0.5 border border-border">
                <Cpu className="size-2.5" />
                <span>{accel === 'webgpu' ? 'WebGPU' : 'CPU'}</span>
              </div>
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
});

export function SidebarToggle({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="fixed top-3 left-3 z-50 size-8 flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-accent border border-border transition-colors"
    >
      <PanelLeft className="size-4" />
    </button>
  );
}
