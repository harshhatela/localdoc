/**
 * Core platform interfaces for LocalDoc AI.
 * Abstracts browser vs desktop (Tauri) differences.
 */

export interface PlatformFS {
  selectDirectory(): Promise<string | null>;
  readFile(path: string): Promise<string>;
  readBinary(path: string): Promise<Uint8Array>;
  readDir(path: string): Promise<FileEntry[]>;
  exists(path: string): Promise<boolean>;
  watch(path: string, callback: (event: WatchEvent) => void): Promise<() => void>;
}

export interface FileEntry {
  name: string;
  path: string;
  isDir: boolean;
  size?: number;
  lastModified?: number;
}

export interface WatchEvent {
  type: 'create' | 'modify' | 'delete' | 'rename';
  path: string;
  oldPath?: string;
}

export interface LocalModel {
  id: string;
  name: string;
  path: string;
  size: number;
  lastModified: number;
  metadata?: ModelMetadata;
}

export interface ModelMetadata {
  architecture?: string;
  quantization?: string;
  params?: string;
  contextLength?: number;
}

export interface PlatformInterface {
  name: 'browser' | 'tauri';
  fs: PlatformFS;
  shell: {
    openExternal(url: string): Promise<void>;
    revealInExplorer(path: string): Promise<void>;
    openPath(path: string): Promise<void>;
    copyToClipboard(text: string): Promise<void>;
    openTerminal(path: string): Promise<void>;
  };
  models: {
    listLocalModels(dirPath: string): Promise<LocalModel[]>;
    validateModel(path: string): Promise<boolean>;
  };
  notifications: {
    send(title: string, body: string): Promise<void>;
  };
  isDesktop(): boolean;
}
