/**
 * Tools view — readable trace, visible structure, clear hierarchy.
 */
import { ModelCategory } from '@runanywhere/web';
import { ToolCalling, ToolCallFormat, toToolValue, getStringArg, getNumberArg, type ToolDefinition, type ToolCallingResult, type ToolValue } from '@runanywhere/web-llamacpp';
import { useState, useRef, useEffect, useCallback } from 'react';
import { useModelLoader } from '@/shared/hooks/useModelLoader';
import { ModelBanner } from '@/shared/components/ModelBanner';
import { Switch } from '@/components/ui/switch';
import { Wrench, Loader2, ArrowUp } from 'lucide-react';

const DEMO_TOOLS: { def: ToolDefinition; executor: Parameters<typeof ToolCalling.registerTool>[1] }[] = [
  { def: { name: 'get_weather', description: 'Gets the current weather for a city.', parameters: [{ name: 'location', type: 'string', description: 'City name', required: true }], category: 'Utility' }, executor: async (args) => { const c = getStringArg(args, 'location') ?? 'Unknown'; const conds = ['Sunny','Cloudy','Rainy','Windy']; return { location: toToolValue(c), temperature_f: toToolValue(Math.round(45 + Math.random() * 50)), condition: toToolValue(conds[Math.floor(Math.random() * conds.length)]) }; } },
  { def: { name: 'calculate', description: 'Evaluates a math expression.', parameters: [{ name: 'expression', type: 'string', description: 'Math expression', required: true }], category: 'Math' }, executor: async (args): Promise<Record<string, ToolValue>> => { const e = getStringArg(args, 'expression') ?? '0'; try { const s = e.replace(/[^0-9+\-*/().%\s^]/g, ''); return { result: toToolValue(Number(Function(`"use strict"; return (${s})`)())) }; } catch { return { result: toToolValue('Invalid expression') }; } } },
  { def: { name: 'get_time', description: 'Returns current date and time.', parameters: [{ name: 'timezone', type: 'string', description: 'IANA timezone', required: false }], category: 'Utility' }, executor: async (args) => { const tz = getStringArg(args, 'timezone') ?? 'UTC'; try { return { datetime: toToolValue(new Date().toLocaleString('en-US', { timeZone: tz, dateStyle: 'full', timeStyle: 'long' })) }; } catch { return { datetime: toToolValue(new Date().toISOString()) }; } } },
  { def: { name: 'random_number', description: 'Random integer between min and max.', parameters: [{ name: 'min', type: 'number', description: 'Min', required: true }, { name: 'max', type: 'number', description: 'Max', required: true }], category: 'Math' }, executor: async (args) => { const mn = getNumberArg(args, 'min') ?? 1; const mx = getNumberArg(args, 'max') ?? 100; return { value: toToolValue(Math.floor(Math.random() * (mx - mn + 1)) + mn) }; } },
];

interface TraceStep { type: 'user' | 'tool_call' | 'tool_result' | 'response'; content: string; }

export default function ToolsView() {
  const loader = useModelLoader(ModelCategory.Language);
  const [input, setInput] = useState('');
  const [generating, setGenerating] = useState(false);
  const [autoExecute, setAutoExecute] = useState(true);
  const [trace, setTrace] = useState<TraceStep[]>([]);
  const [registeredTools, setRegisteredTools] = useState<ToolDefinition[]>([]);
  const traceRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ToolCalling.clearTools();
    for (const { def, executor } of DEMO_TOOLS) ToolCalling.registerTool(def, executor);
    setRegisteredTools(ToolCalling.getRegisteredTools());
    return () => { ToolCalling.clearTools(); };
  }, []);

  useEffect(() => { traceRef.current?.scrollTo({ top: traceRef.current.scrollHeight, behavior: 'smooth' }); }, [trace]);

  const send = useCallback(async () => {
    const text = input.trim(); if (!text || generating) return;
    if (loader.state !== 'ready') { const ok = await loader.ensure(); if (!ok) return; }
    setInput(''); setGenerating(true); setTrace([{ type: 'user', content: text }]);
    try {
      const result: ToolCallingResult = await ToolCalling.generateWithTools(text, { autoExecute, maxToolCalls: 5, temperature: 0.3, maxTokens: 512, format: ToolCallFormat.Default });
      const steps: TraceStep[] = [{ type: 'user', content: text }];
      for (let i = 0; i < result.toolCalls.length; i++) {
        const call = result.toolCalls[i];
        const argStr = Object.entries(call.arguments).map(([k, v]) => `${k}=${JSON.stringify('value' in v ? v.value : v)}`).join(', ');
        steps.push({ type: 'tool_call', content: `${call.toolName}(${argStr})` });
        if (result.toolResults[i]) {
          const res = result.toolResults[i];
          const s = res.success && res.result ? JSON.stringify(Object.fromEntries(Object.entries(res.result).map(([k, v]) => [k, 'value' in v ? v.value : v])), null, 2) : res.error ?? 'Error';
          steps.push({ type: 'tool_result', content: res.success ? s : `Error: ${s}` });
        }
      }
      if (result.text) steps.push({ type: 'response', content: result.text });
      setTrace(steps);
    } catch (err) { setTrace(p => [...p, { type: 'response', content: `Error: ${err instanceof Error ? err.message : String(err)}` }]); }
    finally { setGenerating(false); }
  }, [input, generating, autoExecute, loader]);

  const examples = [
    { label: '🌤️ Weather', text: 'What is the weather in San Francisco?' },
    { label: '🧮 Calculate', text: 'What is 123 * 456 + 789?' },
    { label: '🕐 Time', text: 'What time is it in Tokyo?' },
    { label: '🎲 Random', text: 'Give me a random number between 1 and 1000' },
  ];

  const stepStyles: Record<string, { card: string; label: string; labelText: string }> = {
    user:        { card: 'border-primary/20 bg-primary/5',        label: 'bg-primary/15',      labelText: 'text-primary' },
    tool_call:   { card: 'border-blue-500/20 bg-blue-500/5',      label: 'bg-blue-500/15',     labelText: 'text-blue-400' },
    tool_result: { card: 'border-emerald-500/20 bg-emerald-500/5', label: 'bg-emerald-500/15',  labelText: 'text-emerald-400' },
    response:    { card: 'border-border bg-card',                  label: 'bg-muted',           labelText: 'text-muted-foreground' },
  };

  return (
    <div className="flex flex-col h-full">
      <ModelBanner state={loader.state} progress={loader.progress} error={loader.error} modelName={loader.modelName} onLoad={loader.ensure} label="LLM" />

      {/* Toolbar */}
      <div className="flex items-center gap-3 px-4 h-10 border-b border-border bg-card shrink-0">
        <div className="flex items-center gap-2 text-[12px] text-foreground font-medium">
          <Wrench className="size-3.5 text-muted-foreground" />
          <span>{registeredTools.length} tools registered</span>
        </div>
        <div className="flex items-center gap-2 ml-auto text-[12px] text-muted-foreground">
          <span>Auto-execute</span>
          <Switch checked={autoExecute} onCheckedChange={setAutoExecute} className="scale-75" />
        </div>
      </div>

      {/* Trace */}
      <div ref={traceRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {trace.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full gap-5 text-center py-12">
            <div className="size-14 rounded-xl bg-card border border-border flex items-center justify-center">
              <Wrench className="size-6 text-muted-foreground" />
            </div>
            <div>
              <h3 className="text-[15px] font-semibold text-foreground">Tool Calling</h3>
              <p className="text-[12px] text-muted-foreground mt-1">Ask questions that require tools</p>
            </div>
            <div className="flex flex-wrap gap-2 justify-center">
              {examples.map(e => (
                <button key={e.text} onClick={() => setInput(e.text)}
                  className="text-[12px] px-3 py-1.5 rounded-md border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                >
                  {e.label}
                </button>
              ))}
            </div>
          </div>
        )}
        {trace.map((step, i) => {
          const s = stepStyles[step.type] || stepStyles.response;
          return (
            <div key={i} className={`rounded-lg border overflow-hidden ${s.card}`} style={{ animation: 'fade-in-up 0.15s ease-out' }}>
              <div className={`text-[10px] uppercase tracking-[0.08em] font-bold px-4 py-1.5 ${s.label} ${s.labelText}`}>
                {step.type === 'user' ? '→ User' : step.type === 'tool_call' ? '⚡ Tool Call' : step.type === 'tool_result' ? '← Result' : '◆ Response'}
              </div>
              <pre className="px-4 py-3 text-[12px] font-mono whitespace-pre-wrap overflow-x-auto text-foreground leading-relaxed">{step.content}</pre>
            </div>
          );
        })}
        {generating && (
          <div className="flex items-center gap-2 text-[12px] text-primary py-2">
            <Loader2 className="size-3.5 animate-spin" /> Processing…
          </div>
        )}
      </div>

      {/* Input */}
      <form className="border-t border-border bg-card/50 px-4 py-3" onSubmit={e => { e.preventDefault(); send(); }}>
        <div className="flex gap-2 max-w-3xl mx-auto">
          <input
            placeholder="Ask something that needs tools…"
            value={input}
            onChange={e => setInput(e.target.value)}
            disabled={generating}
            className="
              flex-1 h-10 bg-muted border border-border rounded-md px-3
              text-[13px] text-foreground placeholder:text-muted-foreground
              focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20
              disabled:opacity-40 transition-all duration-200
            "
          />
          <button
            type="submit"
            disabled={!input.trim() || generating}
            className="size-10 flex items-center justify-center rounded-md bg-primary text-primary-foreground disabled:opacity-25 hover:brightness-110 transition-all shrink-0"
          >
            <ArrowUp className="size-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
