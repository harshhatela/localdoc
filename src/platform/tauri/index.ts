import { PlatformInterface, PlatformFS, LocalModel } from '../types';

export class TauriPlatform implements PlatformInterface {
  readonly name = 'tauri';

  readonly fs: PlatformFS = {
    selectDirectory: async () => {
      try {
        const { open } = await import('@tauri-apps/plugin-dialog');
        const selected = await open({
          directory: true,
          multiple: false,
          title: 'Select Folder'
        });
        return selected as string | null;
      } catch (err) {
        console.error('Tauri selectDirectory error:', err);
        return null;
      }
    },

    readFile: async (path: string) => {
      const { readTextFile } = await import('@tauri-apps/plugin-fs');
      return await readTextFile(path);
    },

    readBinary: async (path: string) => {
      const { readFile } = await import('@tauri-apps/plugin-fs');
      return await readFile(path);
    },

    readDir: async (path: string) => {
      const { readDir } = await import('@tauri-apps/plugin-fs');
      const entries = await readDir(path);
      
      const mapEntries = (tauriEntries: any[], parentPath: string): any[] => {
        return tauriEntries.map(e => ({
          name: e.name,
          path: `${parentPath}/${e.name}`,
          isDir: e.isDirectory
        }));
      };

      return mapEntries(entries, path);
    },

    exists: async (path: string) => {
      const { exists } = await import('@tauri-apps/plugin-fs');
      return await exists(path);
    },

    watch: async (path: string, callback: any) => {
      const { watch } = await import('@tauri-apps/plugin-fs');
      const unwatch = await watch(path, (event: any) => {
        callback({
          type: event.type,
          path: event.paths[0],
          oldPath: event.type === 'rename' ? event.paths[1] : undefined
        });
      }, { recursive: true });
      return unwatch;
    }
  };

  readonly shell = {
    openExternal: async (url: string) => {
      const { openUrl } = await import('@tauri-apps/plugin-opener');
      await openUrl(url);
    },
    revealInExplorer: async (path: string) => {
      const { Command } = await import('@tauri-apps/plugin-shell');
      if (navigator.platform.includes('Win')) {
        await Command.create('explorer', [`/select,${path}`]).spawn();
      } else {
        const { openPath } = await import('@tauri-apps/plugin-opener');
        await openPath(path);
      }
    },
    openPath: async (path: string) => {
      const { openPath } = await import('@tauri-apps/plugin-opener');
      await openPath(path);
    },
    copyToClipboard: async (text: string) => {
      const { writeText } = await import('@tauri-apps/plugin-clipboard-manager');
      await writeText(text);
    },
    openTerminal: async (path: string) => {
      const { Command } = await import('@tauri-apps/plugin-shell');
      if (navigator.platform.includes('Win')) {
        await Command.create('cmd', ['/c', 'start', 'cmd.exe', '/k', `cd /d ${path}`]).spawn();
      } else if (navigator.platform.includes('Mac')) {
        await Command.create('open', ['-a', 'Terminal', path]).spawn();
      } else {
        await Command.create('x-terminal-emulator', ['--working-directory', path]).spawn();
      }
    }
  };

  readonly models = {
    listLocalModels: async (dirPath: string): Promise<LocalModel[]> => {
      const entries = await this.fs.readDir(dirPath);
      const models: LocalModel[] = [];
      
      for (const entry of entries) {
        if (!entry.isDir && entry.name.toLowerCase().endsWith('.gguf')) {
          const { stat } = await import('@tauri-apps/plugin-fs');
          const s = await stat(entry.path);
          
          models.push({
            id: crypto.randomUUID(),
            name: entry.name,
            path: entry.path,
            size: s.size,
            lastModified: s.mtime?.getTime() || Date.now(),
            metadata: this.parseGGUFName(entry.name)
          });
        }
      }
      return models;
    },
    validateModel: async (path: string) => {
      return await this.fs.exists(path);
    }
  };

  private parseGGUFName(name: string) {
    // Simple heuristic for common GGUF naming patterns
    // e.g. Llama-3-8B-Instruct-Q4_K_M.gguf
    const parts = name.replace('.gguf', '').split(/[-_.]/);
    const quant = parts.find(p => p.startsWith('Q') && p.length >= 2);
    const arch = parts[0];
    
    return {
      architecture: arch,
      quantization: quant,
      params: parts.find(p => p.endsWith('B') || p.endsWith('M'))
    };
  }

  readonly notifications = {
    send: async (title: string, body: string) => {
      const { isPermissionGranted, requestPermission, sendNotification } = await import('@tauri-apps/plugin-notification');
      let permissionGranted = await isPermissionGranted();
      if (!permissionGranted) {
        const permission = await requestPermission();
        permissionGranted = permission === 'granted';
      }
      if (permissionGranted) {
        sendNotification({ title, body });
      }
    }
  };

  isDesktop() { return true; }
}
