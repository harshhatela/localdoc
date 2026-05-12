import { PlatformInterface, PlatformFS, FileEntry, LocalModel } from '../types';

/**
 * Browser implementation using File System Access API.
 * Note: Limited persistence (requires re-authorization).
 */
export class BrowserPlatform implements PlatformInterface {
  readonly name = 'browser';

  readonly fs: PlatformFS = {
    selectDirectory: async () => {
      if (!('showDirectoryPicker' in window)) return null;
      try {
        // @ts-ignore
        const handle = await window.showDirectoryPicker();
        return handle.name; 
      } catch {
        return null;
      }
    },

    readFile: async () => {
      throw new Error('Direct path read not supported in browser.');
    },

    readBinary: async () => {
      throw new Error('Direct path read not supported in browser.');
    },

    readDir: async () => {
      throw new Error('Direct path read not supported in browser.');
    },

    exists: async () => {
      return false;
    },

    watch: async () => {
      console.warn('Filesystem watching not supported in browser.');
      return () => {};
    }
  };

  readonly shell = {
    openExternal: async (url: string) => {
      window.open(url, '_blank');
    },
    revealInExplorer: async () => {
      console.warn('Reveal in Explorer not supported in browser.');
    },
    openPath: async () => {
      console.warn('Open Path not supported in browser.');
    },
    copyToClipboard: async (text: string) => {
      await navigator.clipboard.writeText(text);
    },
    openTerminal: async () => {
      console.warn('Open Terminal not supported in browser.');
    }
  };

  readonly models = {
    listLocalModels: async (): Promise<LocalModel[]> => [],
    validateModel: async () => false
  };

  readonly notifications = {
    send: async (title: string, body: string) => {
      if (Notification.permission === 'granted') {
        new Notification(title, { body });
      } else if (Notification.permission !== 'denied') {
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
          new Notification(title, { body });
        }
      }
    }
  };

  isDesktop() { return false; }
}
