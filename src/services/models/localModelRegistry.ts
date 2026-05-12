import { platform, LocalModel } from '@/platform';
import { db } from '@/services/persistence';

export interface ModelDirectory {
  path: string;
  name: string;
  isCustom: boolean;
}

/**
 * Registry for local models found on the filesystem.
 * Persists directory settings and provides a unified view of available models.
 */
class LocalModelRegistry {
  private directories: ModelDirectory[] = [];
  private listeners = new Set<() => void>();

  constructor() {
    this.loadSettings();
  }

  addListener(cb: () => void) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  private notify() {
    this.listeners.forEach(cb => cb());
  }

  private async loadSettings() {
    // We could store these in persistence.ts or a separate config table
    // For now, let's look at the "default" paths based on common tools
    this.directories = [
      { name: 'Ollama', path: this.getOllamaPath(), isCustom: false },
      { name: 'LM Studio', path: this.getLMStudioPath(), isCustom: false }
    ].filter(d => d.path !== '');
    this.notify();
  }

  async addDirectory(path: string, name: string) {
    if (this.directories.find(d => d.path === path)) return;
    this.directories.push({ path, name, isCustom: true });
    this.notify();
    // TODO: Persist to DB
  }

  async removeDirectory(path: string) {
    this.directories = this.directories.filter(d => d.path !== path);
    this.notify();
  }

  async scanAll(): Promise<LocalModel[]> {
    if (!platform.isDesktop()) return [];
    
    const allModels: LocalModel[] = [];
    for (const dir of this.directories) {
      try {
        const exists = await platform.fs.exists(dir.path);
        if (exists) {
          const models = await platform.models.listLocalModels(dir.path);
          allModels.push(...models);
        }
      } catch (err) {
        console.warn(`Registry: Failed to scan ${dir.path}`, err);
      }
    }
    return allModels;
  }

  getDirectories() {
    return this.directories;
  }

  private getOllamaPath(): string {
    if (navigator.platform.includes('Win')) {
      return `${process.env.USERPROFILE}\\.ollama\\models`;
    }
    return '~/.ollama/models';
  }

  private getLMStudioPath(): string {
    if (navigator.platform.includes('Win')) {
      return `${process.env.USERPROFILE}\\.cache\\lm-studio\\models`;
    }
    return '~/.cache/lm-studio/models';
  }
}

export const modelRegistry = new LocalModelRegistry();
