/**
 * Settings — visible cards, readable controls, clear hierarchy.
 */
import { useTheme } from '@/shared/hooks/useTheme';
import { useApp } from '@/store/appStore';
import { detectCapabilities } from '@/services/capabilities';
import { getAccelerationMode } from '@/services/runanywhere';
import { Sun, Moon, Monitor, Cpu, Gauge, Info, Zap, CheckCircle2, XCircle, SlidersHorizontal, History, Code2 } from 'lucide-react';
import { useState, useEffect } from 'react';
import type { DeviceCapabilities } from '@/shared/types';
import { RetrievalControls } from './RetrievalControls';
import { MemoryInspector } from '@/features/memory/MemoryInspector';

export default function SettingsView() {
  const { theme, setTheme } = useTheme();
  const { state, updateSettings } = useApp();
  const [caps, setCaps] = useState<DeviceCapabilities | null>(null);
  const accel = getAccelerationMode();

  useEffect(() => { detectCapabilities().then(setCaps); }, []);

  const themeOptions = [
    { value: 'light' as const, label: 'Light', icon: Sun },
    { value: 'dark' as const, label: 'Dark', icon: Moon },
    { value: 'system' as const, label: 'System', icon: Monitor },
  ];

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <div className="max-w-lg mx-auto w-full px-5 py-8 space-y-5">

        <div>
          <h2 className="text-[16px] font-semibold tracking-tight text-foreground">Settings</h2>
          <p className="text-[12px] text-muted-foreground mt-1">Configure your workspace and app preferences</p>
        </div>

        {/* Workspace Retrieval */}
        <Section icon={SlidersHorizontal} title="Workspace Retrieval">
          <RetrievalControls workspaceId={state.activeWorkspaceId} />
        </Section>

        {/* Semantic Memory Inspector - Only in Developer Mode */}
        {state.settings.developerMode && (
          <Section icon={History} title="Semantic Memory">
            <MemoryInspector workspaceId={state.activeWorkspaceId} />
          </Section>
        )}

        {/* Appearance & Developer */}
        <Section icon={Sun} title="Preferences">
          <div className="space-y-4">
            <div className="flex gap-2">
              {themeOptions.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => setTheme(opt.value)}
                  className={`
                    flex items-center gap-2 px-4 py-2 rounded-md text-[12px] font-medium flex-1 justify-center
                    border transition-colors duration-150
                    ${theme === opt.value
                      ? 'bg-primary/15 text-primary border-primary/30'
                      : 'text-muted-foreground border-border bg-muted hover:bg-accent hover:text-foreground'
                    }
                  `}
                >
                  <opt.icon className="size-3.5" />
                  {opt.label}
                </button>
              ))}
            </div>
            
            <div className="border-t border-border" />
            
            <SettingRow label="Developer Mode" description="Show granular AI context, retrieval traces, and embeddings.">
              <button
                onClick={() => updateSettings({ developerMode: !state.settings.developerMode })}
                className={`w-10 h-5 rounded-full p-0.5 transition-colors ${state.settings.developerMode ? 'bg-primary' : 'bg-muted border border-border/50'}`}
              >
                <div className={`size-4 rounded-full bg-foreground shadow-sm transition-transform ${state.settings.developerMode ? 'translate-x-5' : 'translate-x-0'}`} />
              </button>
            </SettingRow>
          </div>
        </Section>

        {/* Generation */}
        <Section icon={Gauge} title="Generation">
          <div className="space-y-4">
            <SettingRow label="Max Tokens" description="Maximum response length">
              <select value={state.settings.maxTokens} onChange={e => updateSettings({ maxTokens: Number(e.target.value) })}
                className="bg-muted text-foreground rounded-md px-3 py-1.5 text-[12px] border border-border focus:border-primary/40 focus:outline-none"
              >
                <option value={128}>128</option><option value={256}>256</option><option value={512}>512</option><option value={1024}>1024</option>
              </select>
            </SettingRow>
            <div className="border-t border-border" />
            <SettingRow label="Temperature" description="0 = focused, 1 = creative">
              <select value={state.settings.temperature} onChange={e => updateSettings({ temperature: Number(e.target.value) })}
                className="bg-muted text-foreground rounded-md px-3 py-1.5 text-[12px] border border-border focus:border-primary/40 focus:outline-none"
              >
                <option value={0}>0.0</option><option value={0.1}>0.1</option><option value={0.3}>0.3</option><option value={0.5}>0.5</option><option value={0.7}>0.7</option><option value={1.0}>1.0</option>
              </select>
            </SettingRow>
          </div>
        </Section>

        {/* Capabilities */}
        <Section icon={Cpu} title="Device">
          {caps && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-x-8 gap-y-2">
                <CapItem label="WebGPU" ok={caps.webgpu} />
                <CapItem label="WASM SIMD" ok={caps.simd} />
                <CapItem label="SharedArrayBuffer" ok={caps.sharedArrayBuffer} />
                <CapItem label="OPFS" ok={caps.opfs} />
              </div>
              <div className="border-t border-border pt-2 space-y-2">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="text-muted-foreground">Threads</span>
                  <span className="text-foreground font-medium tabular-nums">{caps.threads}</span>
                </div>
                <div className="flex items-center justify-between text-[12px]">
                  <span className="text-muted-foreground">Acceleration</span>
                  <div className="flex items-center gap-1.5 text-foreground font-medium">
                    <Zap className="size-3 text-primary" />
                    <span>{accel === 'webgpu' ? 'WebGPU' : 'CPU (WASM)'}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </Section>

        {/* About */}
        <Section icon={Info} title="About">
          <div className="text-[12px] text-muted-foreground space-y-1.5 leading-relaxed">
            <p className="text-foreground font-medium">LocalDoc AI — 100% on-device, private AI workspace</p>
            <p>Powered by RunAnywhere SDK + llama.cpp + sherpa-onnx</p>
            <p>All inference runs locally. No data leaves your device.</p>
          </div>
        </Section>
      </div>
    </div>
  );
}

function Section({ icon: Icon, title, children }: { icon: React.ElementType; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border bg-muted/50">
        <Icon className="size-4 text-muted-foreground" />
        <span className="text-[13px] font-semibold text-foreground">{title}</span>
      </div>
      <div className="px-4 py-4">{children}</div>
    </div>
  );
}

function SettingRow({ label, description, children }: { label: string; description: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="text-[13px] text-foreground font-medium">{label}</p>
        <p className="text-[11px] text-muted-foreground">{description}</p>
      </div>
      {children}
    </div>
  );
}

function CapItem({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between text-[12px]">
      <span className="text-muted-foreground">{label}</span>
      {ok
        ? <CheckCircle2 className="size-3.5 text-emerald-400" />
        : <XCircle className="size-3.5 text-muted-foreground" />
      }
    </div>
  );
}
