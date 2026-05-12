/**
 * Chat view — polished messages with sender labels, timestamps,
 * unified input area, and refined spacing.
 */

import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import React from 'react';
import { ModelCategory } from '@runanywhere/web';
import { TextGeneration } from '@runanywhere/web-llamacpp';
import { useApp } from '@/store/appStore';
import { useModelLoader } from '@/shared/hooks/useModelLoader';
import { ModelBanner } from '@/shared/components/ModelBanner';
import { Markdown } from '@/shared/components/Markdown';
import { 
  getConversations, updateConversationTitle, addMessage, 
  getMessages, createConversation, getDocuments, getWorkspace, getPromptTemplates, addKnowledgeAsset, type DBMessage, type DBPromptTemplate 
} from '@/services/persistence';
import { RetrievalService } from '@/services/retrievalService';
import { embedMessage } from '@/services/memory';
import { Square, Copy, Check, Sparkles, ArrowUp, User, BookOpen, ChevronUp, X, Activity, BookmarkPlus } from 'lucide-react';
import { ContextInspector, type ContextMeta } from './ContextInspector';
import { ChatEmptyState } from './ChatEmptyState';

interface LocalMessage extends DBMessage {
  isStreaming?: boolean;
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function ChatView() {
  const { state, setConversation } = useApp();
  const loader = useModelLoader(ModelCategory.Language);
  const [messages, setMessages] = useState<LocalMessage[]>([]);
  const [input, setInput] = useState('');
  const [generating, setGenerating] = useState(false);
  const [prompts, setPrompts] = useState<DBPromptTemplate[]>([]);
  const [showPromptMenu, setShowPromptMenu] = useState(false);
  const [selectedPrompt, setSelectedPrompt] = useState<DBPromptTemplate | null>(null);
  const [promptVars, setPromptVars] = useState<Record<string, string>>({});

  const cancelRef = useRef<(() => void) | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const streamBufferRef = useRef('');
  const rafRef = useRef<number>(0);

  useEffect(() => { loadMessages(); loadPrompts(); }, [state.activeConversationId]);

  const loadMessages = async () => {
    if (!state.activeConversationId) { setMessages([]); return; }
    const loaded = await getMessages(state.activeConversationId);
    setMessages(loaded.map(m => ({ ...m, isStreaming: false })));
  };

  const loadPrompts = async () => {
    setPrompts(await getPromptTemplates(state.activeWorkspaceId));
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (el) requestAnimationFrame(() => { el.scrollTop = el.scrollHeight; });
  }, [messages]);

  useEffect(() => { inputRef.current?.focus(); }, []);

  // Auto-resize textarea
  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    const el = e.target;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 180) + 'px';
  }, []);

  const send = useCallback(async () => {
    const text = input.trim();
    if (!text || generating) return;
    if (loader.state !== 'ready') { const ok = await loader.ensure(); if (!ok) return; }
    let convId = state.activeConversationId;
    if (!convId) { convId = await createConversation(state.activeWorkspaceId, text.slice(0, 50)); setConversation(convId); }
    setInput('');
    // Reset textarea height
    if (inputRef.current) inputRef.current.style.height = '';
    const userMsgId = crypto.randomUUID();
    const asstMsgId = crypto.randomUUID();
    const now = Date.now();
    const userMsg: LocalMessage = { id: userMsgId, conversationId: convId, role: 'user', text, createdAt: now };
    const asstMsg: LocalMessage = { id: asstMsgId, conversationId: convId, role: 'assistant', text: '', createdAt: now + 1, isStreaming: true };
    setMessages(prev => [...prev, userMsg, asstMsg]);
    setGenerating(true);
    const userDbMsg: DBMessage = { id: userMsgId, conversationId: convId, role: 'user', text, createdAt: now };
    await addMessage(userDbMsg);
    // Asynchronously embed the user message for semantic memory
    embedMessage(userDbMsg).catch(console.error);

    if (messages.length === 0) {
      updateConversationTitle(convId, text.length > 40 ? text.slice(0, 40) + '…' : text);
    }
    try {
      let systemPrompt = "You are LocalDoc AI, an intelligent and helpful assistant. Answer concisely and accurately. Use markdown formatting when appropriate.";
      
      const docs = await getDocuments(state.activeWorkspaceId);
      const workspace = await getWorkspace(state.activeWorkspaceId);
      const rs = workspace?.retrievalSettings || { semanticWeight: 0.72, sparseWeight: 0.28, threshold: 0.15, maxChunks: 3, memoryInfluence: 0.5, maxMemories: 3 };

      let contextUsed = false;
      let memoryUsed = false;
      
      const t0 = performance.now();
      const { docResults: results, assetResults, memoryResults: memories } = await RetrievalService.getContext(state.activeWorkspaceId, text, {
        ...rs,
        currentConversationId: convId || undefined
      });
      const retrievalMs = performance.now() - t0;

      let contextMeta: ContextMeta | undefined = undefined;
      const metaChunks: ContextMeta['retrievedChunks'] = [];
      const metaAssets: ContextMeta['knowledgeAssets'] = [];
      const metaMemories: ContextMeta['memories'] = [];

      if (results.length > 0 || assetResults.length > 0) {
        contextUsed = true;
        systemPrompt += "\n\nContext information from your workspace is below.\n--------------------\n";
        
        // Map to unique documents for citations
        const uniqueDocs = Array.from(new Set(results.map(r => r.documentId)));
        const docMap = new Map(uniqueDocs.map((id, index) => [id, `[Doc ${index + 1}]`]));

        results.forEach((r) => {
          const docName = docs.find(d => d.id === r.documentId)?.name || 'Unknown Document';
          const cite = docMap.get(r.documentId);
          systemPrompt += `Source: ${docName} ${cite}\nChunk: ${r.text}\n\n`;
          metaChunks.push({ documentId: r.documentId, docName, text: r.text, hybridScore: r.score, semanticScore: r.semanticScore, sparseScore: r.sparseScore });
        });

        assetResults.forEach((a, i) => {
          systemPrompt += `Generated Insight: ${a.assetTitle} [Insight ${i + 1}]\nContent: ${a.text}\n\n`;
          metaAssets.push({ assetId: a.chunkId, title: a.assetTitle || 'Insight', text: a.text, hybridScore: a.score, semanticScore: a.semanticScore, sparseScore: a.sparseScore });
        });
        
        systemPrompt += "--------------------\nGiven the context information and not prior knowledge, answer the user's question. YOU MUST CITE YOUR SOURCES inline using the provided citation tags (e.g., 'According to the report [Doc 1] or [Insight 1]...'). If the answer is not in the context, say you don't know based on the workspace.";
        
        // Append a small indicator to the user message locally (not stored) to show it used RAG
        setMessages(prev => prev.map(m => m.id === asstMsgId ? { ...m, text: '> *Searching workspace context...*\n\n' } : m));
      }

      // 2. Map Semantic Memory from past conversations (Already fetched in getContext)
      if (memories.length > 0) {
        memoryUsed = true;
        systemPrompt += "\n\nRelevant past conversations from your workspace are below. Use them if applicable to the user's question.\n--------------------\n";
        memories.forEach((m) => {
          systemPrompt += `Past Message (${m.message.role === 'user' ? 'User' : 'You'}): ${m.message.text}\n\n`;
          metaMemories.push({ messageId: m.message.id, text: m.message.text, score: m.score });
        });
        systemPrompt += "--------------------\n";
      }

      if (contextUsed || memoryUsed) {
        contextMeta = {
          retrievedChunks: metaChunks,
          knowledgeAssets: metaAssets,
          memories: metaMemories,
          systemPrompt,
          diagnostics: { retrievalMs }
        };
      }

      const { stream, result: resultPromise, cancel } = await TextGeneration.generateStream(text, {
        systemPrompt,
        maxTokens: state.settings.maxTokens,
        temperature: state.settings.temperature,
      });
      cancelRef.current = cancel;
      
      let indicator = '';
      if (contextUsed && memoryUsed) indicator = '> *Context retrieved from documents and past memory.*\n\n';
      else if (contextUsed) indicator = '> *Context retrieved from local documents.*\n\n';
      else if (memoryUsed) indicator = '> *Context retrieved from past memory.*\n\n';

      streamBufferRef.current = indicator;
      for await (const token of stream) {
        streamBufferRef.current += token;
        if (!rafRef.current) {
          rafRef.current = requestAnimationFrame(() => {
            const current = streamBufferRef.current;
            setMessages(prev => prev.map(m => m.id === asstMsgId ? { ...m, text: current } : m));
            rafRef.current = 0;
          });
        }
      }
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      const result = await resultPromise;
      const finalText = result.text || streamBufferRef.current.replace(indicator, ''); // strip indicator for final DB storage if needed, but we can just store the full text
      const fullFinalText = result.text || streamBufferRef.current;
      
      if (contextMeta) {
        contextMeta.diagnostics.tokensUsed = result.tokensUsed;
        contextMeta.diagnostics.tokensPerSecond = result.tokensPerSecond;
        contextMeta.diagnostics.generationMs = result.latencyMs;
      }
      const contextMetaJson = contextMeta ? JSON.stringify(contextMeta) : undefined;

      setMessages(prev => prev.map(m => m.id === asstMsgId ? { ...m, text: fullFinalText, isStreaming: false, tokensUsed: result.tokensUsed, tokensPerSecond: result.tokensPerSecond, latencyMs: result.latencyMs, contextMetaJson } : m));
      
      const asstDbMsg: DBMessage = { id: asstMsgId, conversationId: convId, role: 'assistant', text: fullFinalText, createdAt: now + 1, tokensUsed: result.tokensUsed, tokensPerSecond: result.tokensPerSecond, latencyMs: result.latencyMs, contextMetaJson };
      await addMessage(asstDbMsg);
      // Asynchronously embed the assistant response
      embedMessage(asstDbMsg).catch(console.error);
      
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setMessages(prev => prev.map(m => m.id === asstMsgId ? { ...m, text: `Error: ${msg}`, isStreaming: false } : m));
    } finally {
      cancelRef.current = null;
      setGenerating(false);
      inputRef.current?.focus();
    }
  }, [input, generating, loader, state.activeConversationId, state.settings, messages.length, setConversation]);

  // For quick actions from empty state
  const sendManual = async (text: string) => {
    // We need to wait for state to update or just pass text directly to a modified send
    // For simplicity, let's just trigger a small delay so input state can catch up, 
    // or better, implement a version of send that takes text as param.
    // I will refactor send slightly to allow this.
    setInput(text);
    setTimeout(() => {
      const btn = document.querySelector('button[title="Send (Enter)"]') as HTMLButtonElement;
      btn?.click();
    }, 50);
  };

  const handleCancel = useCallback(() => { cancelRef.current?.(); }, []);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  }, [send]);

  const handlePromptSelect = (prompt: DBPromptTemplate) => {
    const matches = prompt.template.match(/{{([^}]+)}}/g);
    const vars = matches ? Array.from(new Set(matches.map(m => m.slice(2, -2).trim()))) : [];
    if (vars.length > 0) {
      setSelectedPrompt(prompt);
      setPromptVars({});
    } else {
      setInput(prompt.template);
      setShowPromptMenu(false);
      inputRef.current?.focus();
    }
  };

  const handlePromptInsert = () => {
    if (!selectedPrompt) return;
    let text = selectedPrompt.template;
    Object.entries(promptVars).forEach(([k, v]) => {
      text = text.replaceAll(`{{${k}}}`, v);
    });
    setInput(text);
    setSelectedPrompt(null);
    setShowPromptMenu(false);
    inputRef.current?.focus();
  };

  return (
    <div className="flex flex-col h-full">
      <ModelBanner state={loader.state} progress={loader.progress} error={loader.error} modelName={loader.modelName} onLoad={loader.ensure} label="LLM" />

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        <div className="max-w-[720px] mx-auto px-6 py-6">
          {messages.length === 0 && <ChatEmptyState onSend={(t) => { setInput(t); sendManual(t); }} />}
          <div className="space-y-1">
            {messages.map((msg) => (
              <MessageBubble key={msg.id} message={msg} />
            ))}
          </div>
        </div>
      </div>

      {/* ---- Input area ---- */}
      <div className="border-t border-border bg-card/40 relative">
        {/* Prompt Menu Overlay */}
        {showPromptMenu && (
          <div className="absolute bottom-full left-0 right-0 p-4 pb-2 z-10 flex justify-center">
            <div className="w-full max-w-[720px] bg-[#101218] border border-border rounded-xl shadow-[0_0_40px_rgba(0,0,0,0.5)] overflow-hidden animate-in slide-in-from-bottom-2 duration-200">
              <div className="flex items-center justify-between px-4 py-2.5 border-b border-border bg-card">
                <span className="text-[12px] font-semibold text-foreground flex items-center gap-2">
                  <Sparkles className="size-3.5 text-primary" /> Prompt Library
                </span>
                <button onClick={() => { setShowPromptMenu(false); setSelectedPrompt(null); }} className="text-muted-foreground hover:text-foreground">
                  <X className="size-4" />
                </button>
              </div>
              
              {!selectedPrompt ? (
                <div className="max-h-[300px] overflow-y-auto p-2 space-y-1">
                  {prompts.length === 0 && (
                    <p className="text-[12px] text-muted-foreground text-center py-4">No prompts found. Add some in the Prompts tab.</p>
                  )}
                  {prompts.map(p => (
                    <button key={p.id} onClick={() => handlePromptSelect(p)} className="w-full text-left px-3 py-2 rounded-md hover:bg-accent transition-colors">
                      <div className="text-[12px] font-semibold text-foreground">{p.name}</div>
                      <div className="text-[11px] text-muted-foreground line-clamp-1">{p.template}</div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="p-4 space-y-4 bg-card/50">
                  <div className="text-[12px] text-muted-foreground">Fill in the variables for <strong className="text-foreground">{selectedPrompt.name}</strong></div>
                  {Array.from(new Set(selectedPrompt.template.match(/{{([^}]+)}}/g)?.map(m => m.slice(2, -2).trim()))).map(v => (
                    <div key={v} className="space-y-1.5">
                      <label className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">{v}</label>
                      <input
                        value={promptVars[v] || ''}
                        onChange={e => setPromptVars({ ...promptVars, [v]: e.target.value })}
                        className="w-full text-[13px] bg-muted border border-border rounded-md px-3 py-2 focus:outline-none focus:border-primary/50"
                        placeholder={`Enter ${v}...`}
                      />
                    </div>
                  ))}
                  <div className="flex justify-end pt-2">
                    <button onClick={handlePromptInsert} className="text-[12px] font-semibold bg-primary text-primary-foreground px-4 py-1.5 rounded-md hover:brightness-110">
                      Insert
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="max-w-[720px] mx-auto px-6 py-3">
          <div className="flex items-end gap-2">
            <button
              onClick={() => setShowPromptMenu(!showPromptMenu)}
              className="size-[44px] shrink-0 flex items-center justify-center rounded-lg border border-border bg-muted hover:bg-accent hover:text-foreground text-muted-foreground transition-colors"
              title="Prompt Library"
            >
              <Sparkles className="size-4" />
            </button>
            <textarea
              ref={inputRef}
              placeholder="Message LocalDoc AI…"
              value={input}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              disabled={generating}
              rows={1}
              className="
                flex-1 min-h-[44px] max-h-[180px] resize-none
                bg-muted border border-border rounded-lg
                px-4 py-2.5
                text-[13px] leading-relaxed text-foreground
                placeholder:text-muted-foreground
                focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20
                focus:shadow-[0_0_12px_oklch(0.65_0.20_255_/_6%)]
                disabled:opacity-40
                transition-all duration-200
              "
            />
            {generating ? (
              <button
                onClick={handleCancel}
                className="size-[44px] shrink-0 flex items-center justify-center rounded-lg bg-destructive/15 text-destructive hover:bg-destructive/25 transition-colors"
                title="Cancel"
              >
                <Square className="size-4" />
              </button>
            ) : (
              <button
                onClick={send}
                disabled={!input.trim()}
                className="
                  size-[44px] shrink-0 flex items-center justify-center rounded-lg
                  bg-primary text-primary-foreground
                  disabled:opacity-20 disabled:cursor-default
                  hover:brightness-110 active:scale-95
                  transition-all duration-150
                "
                title="Send (Enter)"
              >
                <ArrowUp className="size-[18px]" />
              </button>
            )}
          </div>
          <p className="text-[10px] text-muted-foreground mt-2.5 text-center tracking-wide">
            Runs locally on your device · No data leaves your browser
          </p>
        </div>
      </div>
    </div>
  );
}

// ---- Message Bubble ----

const MessageBubble = React.memo(function MessageBubble({ message }: { message: LocalMessage }) {
  const { state } = useApp();
  const [copied, setCopied] = useState(false);
  const [savedAsInsight, setSavedAsInsight] = useState(false);
  const [showInspector, setShowInspector] = useState(false);
  const isUser = message.role === 'user';

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(message.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [message.text]);

  const timeStr = useMemo(() => formatTime(message.createdAt), [message.createdAt]);

  const handleSaveInsight = async () => {
    if (savedAsInsight) return;
    try {
      await addKnowledgeAsset({
        id: crypto.randomUUID(),
        workspaceId: state.activeWorkspaceId,
        type: 'report', // Architecture insight
        title: `Architecture Note: ${message.text.slice(0, 30)}...`,
        content: message.text,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
      setSavedAsInsight(true);
    } catch (err) {
      console.error("Failed to save insight", err);
    }
  };

  const isHighSignal = useMemo(() => {
    const text = message.text.toLowerCase();
    const keywords = ['architecture', 'design', 'refactor', 'decision', 'pattern', 'component', 'module', 'system'];
    return keywords.some(k => text.includes(k)) && text.length > 100;
  }, [message.text]);

  // ---- User message ----
  if (isUser) {
    return (
      <div className="py-4 animate-msg-in">
        {/* Header */}
        <div className="flex items-center gap-2 mb-2">
          <div className="size-6 rounded-md bg-accent border border-border flex items-center justify-center">
            <User className="size-3 text-muted-foreground" />
          </div>
          <span className="text-[12px] font-semibold text-foreground">You</span>
          <span className="text-[10px] text-muted-foreground tabular-nums">{timeStr}</span>
        </div>
        {/* Body */}
        <div className="pl-8">
          <p className="text-[13px] leading-[1.75] text-foreground whitespace-pre-wrap">{message.text}</p>
        </div>
      </div>
    );
  }

  // ---- Assistant message ----
  return (
    <div className="py-4 animate-msg-in">
      {/* Header */}
      <div className="flex items-center gap-2 mb-2">
        <div className="size-6 rounded-md bg-primary/15 border border-primary/20 flex items-center justify-center">
          <Sparkles className="size-3 text-primary" />
        </div>
        <span className="text-[12px] font-semibold text-foreground">LocalDoc AI</span>
        <span className="text-[10px] text-muted-foreground tabular-nums">{timeStr}</span>
        {message.isStreaming && (
          <span className="text-[9px] text-primary font-semibold uppercase tracking-wider ml-1">Generating</span>
        )}
      </div>
      {/* Body */}
      <div className="pl-8">
        <div className="text-[13px] leading-[1.75]">
          {message.text ? (
            <Markdown text={message.text} />
          ) : (
            <div className="flex gap-1.5 py-2">
              <div className="size-1.5 rounded-full bg-primary/50 animate-bounce [animation-delay:0ms]" />
              <div className="size-1.5 rounded-full bg-primary/50 animate-bounce [animation-delay:150ms]" />
              <div className="size-1.5 rounded-full bg-primary/50 animate-bounce [animation-delay:300ms]" />
            </div>
          )}
        </div>

        {/* Actions row */}
        {message.text && !message.isStreaming && (
          <div className="flex items-center gap-3 mt-2 pt-1 border-t border-border/50">
            <button
              onClick={handleCopy}
              className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground transition-colors py-1 px-1.5 rounded hover:bg-accent"
              title="Copy"
            >
              {copied
                ? <><Check className="size-3" /><span className="text-emerald-400">Copied</span></>
                : <><Copy className="size-3" /><span>Copy</span></>
              }
            </button>
            {state.settings.developerMode && message.contextMetaJson && (
              <button
                onClick={() => setShowInspector(!showInspector)}
                className={`flex items-center gap-1 text-[11px] transition-colors py-1 px-1.5 rounded ${showInspector ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground hover:bg-accent'}`}
                title="Context Inspector"
              >
                <Activity className="size-3" />
                <span>Inspector</span>
              </button>
            )}
            {!isUser && isHighSignal && !message.isStreaming && (
              <button
                onClick={handleSaveInsight}
                className={`flex items-center gap-1 text-[11px] transition-colors py-1 px-1.5 rounded ${savedAsInsight ? 'text-emerald-400 bg-emerald-400/10' : 'text-muted-foreground hover:text-foreground hover:bg-accent'}`}
                title="Save as Architecture Insight"
              >
                <Sparkles className="size-3" />
                <span>{savedAsInsight ? 'Saved' : 'Save Insight'}</span>
              </button>
            )}
            {message.tokensPerSecond != null && (
              <span className="text-[10px] text-muted-foreground tabular-nums tracking-wide ml-auto">
                {message.tokensUsed} tok · {message.tokensPerSecond.toFixed(1)} t/s · {message.latencyMs?.toFixed(0)}ms
              </span>
            )}
          </div>
        )}
        
        {showInspector && message.contextMetaJson && (
          <ContextInspector meta={JSON.parse(message.contextMetaJson)} />
        )}
      </div>
    </div>
  );
});
