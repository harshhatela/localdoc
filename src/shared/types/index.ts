/** Shared TypeScript types for LocalDoc AI */

// ---- Chat ----
export interface ChatMessage {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant' | 'system';
  text: string;
  createdAt: number;
  stats?: TokenStats;
}

export interface TokenStats {
  tokens: number;
  tokPerSec: number;
  latencyMs: number;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messageCount: number;
}

// ---- Models ----
export type ModelLoadState = 'idle' | 'downloading' | 'loading' | 'ready' | 'error';

export interface ModelInfo {
  id: string;
  name: string;
  category: string;
  memoryRequirement: number;
  status: string;
  isLoaded: boolean;
}

// ---- Documents (RAG Foundation) ----
export interface StoredDocument {
  id: string;
  name: string;
  type: 'pdf' | 'text' | 'markdown';
  totalPages: number;
  wordCount: number;
  chunkCount: number;
  createdAt: number;
  sizeBytes: number;
}

export interface DocumentChunk {
  id: string;
  documentId: string;
  index: number;
  text: string;
  embedding?: Float32Array;
}

// ---- Settings ----
export interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  maxTokens: number;
  temperature: number;
  streamingSpeed: 'normal' | 'fast' | 'instant';
  voiceAutoListen: boolean;
  contextSize: number;
  developerMode: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  maxTokens: 256,
  temperature: 0.1,
  streamingSpeed: 'normal',
  voiceAutoListen: false,
  contextSize: 512,
  developerMode: false,
};

// ---- Capabilities ----
export interface DeviceCapabilities {
  webgpu: boolean;
  simd: boolean;
  sharedArrayBuffer: boolean;
  opfs: boolean;
  threads: number;
  memory: number;
}

// ---- Navigation ----
export type AppView = 'chat' | 'vision' | 'voice' | 'tools' | 'documents' | 'models' | 'settings';
