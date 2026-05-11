/**
 * Chat view — readable messages, visible code blocks, clear input area.
 */

import { useState, useRef, useEffect, useCallback } from 'react';
import React from 'react';
import { ModelCategory } from '@runanywhere/web';
import { TextGeneration } from '@runanywhere/web-llamacpp';
import { useApp } from '@/store/appStore';
import { useModelLoader } from '@/shared/hooks/useModelLoader';
import { ModelBanner } from '@/shared/components/ModelBanner';
import { Markdown } from '@/shared/components/Markdown';
import {
  addMessage, getMessages, createConversation,
  updateConversationTitle, type DBMessage,
} from '@/services/persistence';
import { Send, Square, Copy, Check, Sparkles, ArrowUp } from 'lucide-react';

interface LocalMessage extends DBMessage {
  isStreaming?: boolean;
}

export default function ChatView() {
  const { state, setConversation } = useApp();
  const loader = useModelLoader(ModelCategory.Language);
  const [messages, setMessages] = useState<LocalMessage[]>([]);
  const [input, setInput] = useState('');
  const [generating, setGenerating] = useState(false);
  const cancelRef = useRef<(() => void) | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const streamBufferRef = useRef('');
  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (!state.activeConversationId) { setMessages([]); return; }
    getMessages(state.activeConversationId).then((msgs) => {
      setMessages(msgs.map(m => ({ ...m, isStreaming: false })));
    });
  }, [state.activeConversationId]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) requestAnimationFrame(() => { el.scrollTop = el.scrollHeight; });
  }, [messages]);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const send = useCallback(async () => {
    const text = input.trim();
    if (!text || generating) return;
    if (loader.state !== 'ready') { const ok = await loader.ensure(); if (!ok) return; }
    let convId = state.activeConversationId;
    if (!convId) { convId = await createConversation(text.slice(0, 50)); setConversation(convId); }
    setInput('');
    const userMsgId = crypto.randomUUID();
    const asstMsgId = crypto.randomUUID();
    const now = Date.now();
    const userMsg: LocalMessage = { id: userMsgId, conversationId: convId, role: 'user', text, createdAt: now };
    const asstMsg: LocalMessage = { id: asstMsgId, conversationId: convId, role: 'assistant', text: '', createdAt: now + 1, isStreaming: true };
    setMessages(prev => [...prev, userMsg, asstMsg]);
    setGenerating(true);
    await addMessage({ id: userMsgId, conversationId: convId, role: 'user', text, createdAt: now });
    if (messages.length === 0) {
      updateConversationTitle(convId, text.length > 40 ? text.slice(0, 40) + '…' : text);
    }
    try {
      const { stream, result: resultPromise, cancel } = await TextGeneration.generateStream(text, {
        systemPrompt: "You are LocalDoc AI, an intelligent and helpful assistant. Answer concisely and accurately. Use markdown formatting when appropriate.",
        maxTokens: state.settings.maxTokens,
        temperature: state.settings.temperature,
      });
      cancelRef.current = cancel;
      streamBufferRef.current = '';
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
      const finalText = result.text || streamBufferRef.current;
      setMessages(prev => prev.map(m => m.id === asstMsgId ? { ...m, text: finalText, isStreaming: false, tokensUsed: result.tokensUsed, tokensPerSecond: result.tokensPerSecond, latencyMs: result.latencyMs } : m));
      await addMessage({ id: asstMsgId, conversationId: convId, role: 'assistant', text: finalText, createdAt: now + 1, tokensUsed: result.tokensUsed, tokensPerSecond: result.tokensPerSecond, latencyMs: result.latencyMs });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setMessages(prev => prev.map(m => m.id === asstMsgId ? { ...m, text: `Error: ${msg}`, isStreaming: false } : m));
    } finally {
      cancelRef.current = null;
      setGenerating(false);
      inputRef.current?.focus();
    }
  }, [input, generating, loader, state.activeConversationId, state.settings, messages.length, setConversation]);

  const handleCancel = useCallback(() => { cancelRef.current?.(); }, []);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  }, [send]);

  return (
    <div className="flex flex-col h-full">
      <ModelBanner state={loader.state} progress={loader.progress} error={loader.error} modelName={loader.modelName} onLoad={loader.ensure} label="LLM" />

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        <div className="max-w-[720px] mx-auto px-5 py-8 space-y-6">
          {messages.length === 0 && <EmptyState onSend={(t) => setInput(t)} />}
          {messages.map((msg) => (
            <MessageBubble key={msg.id} message={msg} />
          ))}
        </div>
      </div>

      {/* Input area */}
      <div className="border-t border-border bg-card/50">
        <div className="max-w-[720px] mx-auto px-5 py-4">
          <div className="relative">
            <textarea
              ref={inputRef}
              placeholder="Message LocalDoc AI…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={generating}
              rows={1}
              className="
                w-full min-h-[48px] max-h-[180px] resize-none
                bg-muted border border-border rounded-lg
                pl-4 pr-12 py-3
                text-[13px] leading-relaxed text-foreground
                placeholder:text-muted-foreground
                focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20
                focus:shadow-[0_0_15px_oklch(0.65_0.20_255_/_8%)]
                disabled:opacity-40
                transition-all duration-200
              "
            />
            <div className="absolute right-2.5 bottom-2">
              {generating ? (
                <button
                  onClick={handleCancel}
                  className="size-8 flex items-center justify-center rounded-md bg-destructive/15 text-destructive hover:bg-destructive/25 transition-colors"
                  title="Cancel"
                >
                  <Square className="size-3.5" />
                </button>
              ) : (
                <button
                  onClick={send}
                  disabled={!input.trim()}
                  className="
                    size-8 flex items-center justify-center rounded-md
                    bg-primary text-primary-foreground
                    disabled:opacity-25 disabled:cursor-default
                    hover:brightness-110
                    transition-all duration-150
                  "
                  title="Send (Enter)"
                >
                  <ArrowUp className="size-4" />
                </button>
              )}
            </div>
          </div>
          <p className="text-[10px] text-muted-foreground mt-2 text-center tracking-wide">
            Runs locally on your device · No data leaves your browser
          </p>
        </div>
      </div>
    </div>
  );
}

// ---- Message Bubble ----

const MessageBubble = React.memo(function MessageBubble({ message }: { message: LocalMessage }) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(message.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [message.text]);

  if (isUser) {
    return (
      <div className="flex justify-end" style={{ animation: 'fade-in-up 0.2s ease-out' }}>
        <div className="max-w-[85%] bg-primary/15 border border-primary/20 rounded-lg rounded-br-sm px-4 py-3">
          <p className="text-[13px] leading-relaxed text-foreground whitespace-pre-wrap">{message.text}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-3" style={{ animation: 'fade-in-up 0.25s ease-out' }}>
      <div className="size-7 rounded-md bg-primary/15 border border-primary/20 flex items-center justify-center shrink-0 mt-0.5">
        <Sparkles className="size-3.5 text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-[13px] leading-[1.7]">
          {message.text ? (
            <Markdown text={message.text} />
          ) : (
            <div className="flex gap-1.5 py-2">
              <div className="size-1.5 rounded-full bg-primary/40 animate-bounce [animation-delay:0ms]" />
              <div className="size-1.5 rounded-full bg-primary/40 animate-bounce [animation-delay:150ms]" />
              <div className="size-1.5 rounded-full bg-primary/40 animate-bounce [animation-delay:300ms]" />
            </div>
          )}
        </div>

        {/* Actions */}
        {message.text && !message.isStreaming && (
          <div className="flex items-center gap-3 mt-2">
            <button
              onClick={handleCopy}
              className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded hover:bg-accent"
              title="Copy"
            >
              {copied ? <Check className="size-3.5 text-emerald-400" /> : <Copy className="size-3.5" />}
            </button>
            {message.tokensPerSecond != null && (
              <span className="text-[10px] text-muted-foreground tabular-nums tracking-wide">
                {message.tokensUsed} tok · {message.tokensPerSecond.toFixed(1)} t/s · {message.latencyMs?.toFixed(0)}ms
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
});

// ---- Empty State ----

const SUGGESTIONS = [
  'Explain quantum computing in simple terms',
  'Write a Python function to find prime numbers',
  'What are the key principles of clean code?',
  'Summarize the benefits of local AI inference',
];

function EmptyState({ onSend }: { onSend: (text: string) => void }) {
  return (
    <div className="flex flex-col items-center justify-center h-full min-h-[400px] gap-8 text-center py-16">
      <div className="space-y-3">
        <div className="size-12 rounded-xl bg-primary/15 border border-primary/20 flex items-center justify-center mx-auto">
          <Sparkles className="size-6 text-primary" />
        </div>
        <div>
          <h2 className="text-[16px] font-semibold tracking-tight text-foreground">LocalDoc AI</h2>
          <p className="text-[12px] text-muted-foreground mt-1 tracking-wide">
            On-device AI. Private. Offline. Yours.
          </p>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full max-w-lg">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            onClick={() => onSend(s)}
            className="
              text-left px-4 py-3 rounded-lg
              border border-border bg-card
              text-[12px] leading-relaxed text-muted-foreground
              hover:bg-accent hover:text-foreground hover:border-primary/20
              transition-all duration-200
            "
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}
