/**
 * Voice view — visible orb, readable status, clear cards.
 */
import { useState, useRef, useCallback, useEffect } from 'react';
import { VoicePipeline, ModelCategory, ModelManager, AudioCapture, AudioPlayback, SpeechActivity } from '@runanywhere/web';
import { VAD } from '@runanywhere/web-onnx';
import { useModelLoader } from '@/shared/hooks/useModelLoader';
import { ModelBanner } from '@/shared/components/ModelBanner';
import { Mic, MicOff, Loader2 } from 'lucide-react';

type VoiceState = 'idle' | 'loading-models' | 'listening' | 'processing' | 'speaking';

export default function VoiceView() {
  const llmLoader = useModelLoader(ModelCategory.Language, true);
  const sttLoader = useModelLoader(ModelCategory.SpeechRecognition, true);
  const ttsLoader = useModelLoader(ModelCategory.SpeechSynthesis, true);
  const vadLoader = useModelLoader(ModelCategory.Audio, true);
  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
  const [transcript, setTranscript] = useState('');
  const [response, setResponse] = useState('');
  const [audioLevel, setAudioLevel] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const micRef = useRef<AudioCapture | null>(null);
  const pipelineRef = useRef<VoicePipeline | null>(null);
  const vadUnsub = useRef<(() => void) | null>(null);

  useEffect(() => () => { micRef.current?.stop(); vadUnsub.current?.(); }, []);

  const ensureModels = useCallback(async () => {
    setVoiceState('loading-models'); setError(null);
    const r = await Promise.all([vadLoader.ensure(), sttLoader.ensure(), llmLoader.ensure(), ttsLoader.ensure()]);
    if (r.every(Boolean)) { setVoiceState('idle'); return true; }
    setError('Failed to load voice models'); setVoiceState('idle'); return false;
  }, [vadLoader, sttLoader, llmLoader, ttsLoader]);

  const processSpeech = useCallback(async (audioData: Float32Array) => {
    const pipeline = pipelineRef.current; if (!pipeline) return;
    micRef.current?.stop(); vadUnsub.current?.(); setVoiceState('processing');
    try {
      const result = await pipeline.processTurn(audioData, {
        maxTokens: 60, temperature: 0.7,
        systemPrompt: 'You are a helpful voice assistant. Keep responses concise — 1-2 sentences max.',
      }, {
        onTranscription: (t) => setTranscript(t),
        onResponseToken: (_, a) => setResponse(a),
        onResponseComplete: (t) => setResponse(t),
        onSynthesisComplete: async (audio, sr) => {
          setVoiceState('speaking');
          const p = new AudioPlayback({ sampleRate: sr }); await p.play(audio, sr); p.dispose();
        },
        onStateChange: (s) => {
          if (s === 'processingSTT' || s === 'generatingResponse') setVoiceState('processing');
          if (s === 'playingTTS') setVoiceState('speaking');
        },
      });
      if (result) { setTranscript(result.transcription); setResponse(result.response); }
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    setVoiceState('idle'); setAudioLevel(0);
  }, []);

  const startListening = useCallback(async () => {
    setTranscript(''); setResponse(''); setError(null);
    const missing = !ModelManager.getLoadedModel(ModelCategory.Audio) || !ModelManager.getLoadedModel(ModelCategory.SpeechRecognition) || !ModelManager.getLoadedModel(ModelCategory.Language) || !ModelManager.getLoadedModel(ModelCategory.SpeechSynthesis);
    if (missing) { const ok = await ensureModels(); if (!ok) return; }
    setVoiceState('listening');
    const mic = new AudioCapture({ sampleRate: 16000 }); micRef.current = mic;
    if (!pipelineRef.current) pipelineRef.current = new VoicePipeline();
    VAD.reset();
    vadUnsub.current = VAD.onSpeechActivity((a) => {
      if (a === SpeechActivity.Ended) { const s = VAD.popSpeechSegment(); if (s && s.samples.length > 1600) processSpeech(s.samples); }
    });
    await mic.start((c) => VAD.processSamples(c), (l) => setAudioLevel(l));
  }, [ensureModels, processSpeech]);

  const stopListening = useCallback(() => { micRef.current?.stop(); vadUnsub.current?.(); setVoiceState('idle'); setAudioLevel(0); }, []);

  const pendingLoaders = [{ label: 'VAD', loader: vadLoader }, { label: 'STT', loader: sttLoader }, { label: 'LLM', loader: llmLoader }, { label: 'TTS', loader: ttsLoader }].filter(l => l.loader.state !== 'ready');
  const orbScale = 1 + audioLevel * 0.25;

  const orbBg = voiceState === 'listening' ? 'bg-primary/20' : voiceState === 'processing' ? 'bg-amber-500/15' : voiceState === 'speaking' ? 'bg-emerald-500/15' : 'bg-card';
  const innerBg = voiceState === 'listening' ? 'bg-primary' : voiceState === 'processing' ? 'bg-amber-500' : voiceState === 'speaking' ? 'bg-emerald-500' : 'bg-muted';
  const statusText = voiceState === 'idle' ? 'Ready' : voiceState === 'loading-models' ? 'Loading models…' : voiceState === 'listening' ? 'Listening…' : voiceState === 'processing' ? 'Processing…' : 'Speaking…';

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      {pendingLoaders.length > 0 && voiceState === 'idle' && (
        <ModelBanner state={pendingLoaders[0].loader.state} progress={pendingLoaders[0].loader.progress} error={pendingLoaders[0].loader.error} onLoad={ensureModels} label={`Voice (${pendingLoaders.map(l => l.label).join(', ')})`} />
      )}
      {error && <div className="px-4 py-2.5 text-[12px] text-destructive bg-destructive/10 border-b border-destructive/20">{error}</div>}

      <div className="flex-1 flex flex-col items-center justify-center gap-10 p-8">
        {/* Orb */}
        <div className="relative flex items-center justify-center">
          {/* Ambient glow */}
          {voiceState !== 'idle' && (
            <div
              className={`absolute rounded-full blur-2xl opacity-30 ${
                voiceState === 'listening' ? 'bg-primary' : voiceState === 'processing' ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
              style={{ width: 180, height: 180 }}
            />
          )}
          <div
            className={`rounded-full transition-all duration-300 ease-out flex items-center justify-center border border-border ${orbBg}`}
            style={{ width: 140, height: 140, transform: `scale(${orbScale})` }}
          >
            <button
              onClick={voiceState === 'listening' ? stopListening : startListening}
              disabled={voiceState === 'processing' || voiceState === 'speaking' || voiceState === 'loading-models'}
              className={`size-16 rounded-full flex items-center justify-center transition-all duration-200 ${innerBg} text-white disabled:opacity-30`}
            >
              {voiceState === 'processing' || voiceState === 'loading-models'
                ? <Loader2 className="size-6 animate-spin" />
                : voiceState === 'listening'
                  ? <MicOff className="size-6" />
                  : <Mic className="size-6" />
              }
            </button>
          </div>
        </div>

        {/* Status */}
        <div className="text-center space-y-1.5">
          <p className="text-[12px] font-semibold text-foreground uppercase tracking-[0.1em]">{statusText}</p>
          {voiceState === 'idle' && !transcript && (
            <p className="text-[11px] text-muted-foreground">Tap the orb to begin</p>
          )}
        </div>

        {/* Transcript / Response */}
        <div className="w-full max-w-md space-y-3">
          {transcript && (
            <div className="rounded-lg border border-border bg-card px-4 py-3">
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">You said</p>
              <p className="text-[13px] text-foreground leading-relaxed">{transcript}</p>
            </div>
          )}
          {response && (
            <div className="rounded-lg border border-primary/20 bg-primary/5 px-4 py-3">
              <p className="text-[11px] font-semibold text-primary uppercase tracking-wider mb-1.5">Response</p>
              <p className="text-[13px] text-foreground leading-relaxed">{response}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
