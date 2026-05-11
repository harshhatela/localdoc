/**
 * Vision view — visible camera frame, clear controls, readable results.
 */
import { useState, useRef, useEffect, useCallback } from 'react';
import { ModelCategory, VideoCapture } from '@runanywhere/web';
import { VLMWorkerBridge } from '@runanywhere/web-llamacpp';
import { useModelLoader } from '@/shared/hooks/useModelLoader';
import { ModelBanner } from '@/shared/components/ModelBanner';
import { Camera, Play, Square, Loader2, Eye, Clock } from 'lucide-react';

const LIVE_INTERVAL_MS = 2500;
const LIVE_MAX_TOKENS = 30;
const SINGLE_MAX_TOKENS = 80;
const CAPTURE_DIM = 256;

interface VisionResult { text: string; totalMs: number; }

export default function VisionView() {
  const loader = useModelLoader(ModelCategory.Multimodal);
  const [cameraActive, setCameraActive] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [liveMode, setLiveMode] = useState(false);
  const [result, setResult] = useState<VisionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('Describe what you see briefly.');
  const videoMountRef = useRef<HTMLDivElement>(null);
  const captureRef = useRef<VideoCapture | null>(null);
  const processingRef = useRef(false);
  const liveIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const liveModeRef = useRef(false);
  processingRef.current = processing;
  liveModeRef.current = liveMode;

  const startCamera = useCallback(async () => {
    if (captureRef.current?.isCapturing) return;
    setError(null);
    try {
      const cam = new VideoCapture({ facingMode: 'environment' });
      await cam.start();
      captureRef.current = cam;
      const mount = videoMountRef.current;
      if (mount) { const el = cam.videoElement; el.className = 'w-full h-full object-cover rounded-md'; mount.appendChild(el); }
      setCameraActive(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  useEffect(() => () => {
    if (liveIntervalRef.current) clearInterval(liveIntervalRef.current);
    const cam = captureRef.current;
    if (cam) { cam.stop(); cam.videoElement.parentNode?.removeChild(cam.videoElement); captureRef.current = null; }
  }, []);

  const describeFrame = useCallback(async (maxTokens: number) => {
    if (processingRef.current) return;
    const cam = captureRef.current;
    if (!cam?.isCapturing) return;
    if (loader.state !== 'ready') { const ok = await loader.ensure(); if (!ok) return; }
    const frame = cam.captureFrame(CAPTURE_DIM);
    if (!frame) return;
    setProcessing(true); processingRef.current = true; setError(null);
    const t0 = performance.now();
    try {
      const bridge = VLMWorkerBridge.shared;
      if (!bridge.isModelLoaded) throw new Error('VLM model not loaded');
      const res = await bridge.process(frame.rgbPixels, frame.width, frame.height, prompt, { maxTokens, temperature: 0.6 });
      setResult({ text: res.text, totalMs: performance.now() - t0 });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('memory access')) setResult({ text: 'Recovering…', totalMs: 0 });
      else { setError(msg); if (liveModeRef.current) stopLive(); }
    } finally { setProcessing(false); processingRef.current = false; }
  }, [loader, prompt]);

  const describeSingle = useCallback(async () => {
    if (!captureRef.current?.isCapturing) { await startCamera(); return; }
    await describeFrame(SINGLE_MAX_TOKENS);
  }, [startCamera, describeFrame]);

  const startLive = useCallback(async () => {
    if (!captureRef.current?.isCapturing) await startCamera();
    setLiveMode(true); liveModeRef.current = true;
    describeFrame(LIVE_MAX_TOKENS);
    liveIntervalRef.current = setInterval(() => {
      if (!processingRef.current && liveModeRef.current) describeFrame(LIVE_MAX_TOKENS);
    }, LIVE_INTERVAL_MS);
  }, [startCamera, describeFrame]);

  const stopLive = useCallback(() => {
    setLiveMode(false); liveModeRef.current = false;
    if (liveIntervalRef.current) { clearInterval(liveIntervalRef.current); liveIntervalRef.current = null; }
  }, []);

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <ModelBanner state={loader.state} progress={loader.progress} error={loader.error} modelName={loader.modelName} onLoad={loader.ensure} label="VLM" />

      <div className="max-w-lg mx-auto w-full px-5 py-8 space-y-4">
        {/* Camera frame */}
        <div className="rounded-lg border border-border bg-card overflow-hidden">
          <div className="relative aspect-video flex items-center justify-center bg-[#0a0c10]">
            {!cameraActive && (
              <div className="text-center space-y-2 p-6">
                <Camera className="size-10 text-muted-foreground mx-auto" />
                <p className="text-[12px] text-muted-foreground font-medium">Camera preview</p>
              </div>
            )}
            <div ref={videoMountRef} className="w-full h-full" />
            {liveMode && (
              <div className="absolute top-3 left-3 flex items-center gap-1.5 text-[10px] font-bold text-red-400 bg-red-500/15 border border-red-500/25 rounded px-2 py-1">
                <div className="size-2 rounded-full bg-red-400 animate-pulse" />
                LIVE
              </div>
            )}
            {processing && (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                <Loader2 className="size-6 text-white animate-spin" />
              </div>
            )}
          </div>
        </div>

        {/* Prompt */}
        <input
          placeholder="What do you want to know about the image?"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          disabled={liveMode}
          className="w-full h-10 bg-muted border border-border rounded-md px-3 text-[13px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 disabled:opacity-40 transition-all"
        />

        {/* Actions */}
        <div className="flex justify-center gap-2.5">
          {!cameraActive ? (
            <button onClick={startCamera} className="flex items-center gap-2 text-[12px] font-semibold text-foreground px-4 py-2 rounded-md border border-border bg-card hover:bg-accent transition-colors">
              <Camera className="size-4" /> Start Camera
            </button>
          ) : (
            <>
              <button onClick={describeSingle} disabled={processing || liveMode} className="flex items-center gap-2 text-[12px] font-semibold text-primary px-4 py-2 rounded-md border border-primary/25 bg-primary/10 hover:bg-primary/15 disabled:opacity-30 transition-colors">
                <Eye className="size-4" /> Describe
              </button>
              <button
                onClick={liveMode ? stopLive : startLive}
                disabled={processing && !liveMode}
                className={`flex items-center gap-2 text-[12px] font-semibold px-4 py-2 rounded-md border transition-colors ${
                  liveMode
                    ? 'text-red-400 border-red-500/25 bg-red-500/10 hover:bg-red-500/15'
                    : 'text-foreground border-border bg-card hover:bg-accent'
                }`}
              >
                {liveMode ? <><Square className="size-4" /> Stop</> : <><Play className="size-4" /> Live</>}
              </button>
            </>
          )}
        </div>

        {error && <div className="text-[12px] text-destructive bg-destructive/10 border border-destructive/20 px-4 py-3 rounded-lg">{error}</div>}

        {result && (
          <div className="rounded-lg border border-border bg-card px-4 py-3 space-y-2">
            <p className="text-[13px] leading-relaxed text-foreground">{result.text}</p>
            {result.totalMs > 0 && (
              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground tabular-nums">
                <Clock className="size-3" /> {(result.totalMs / 1000).toFixed(1)}s
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
