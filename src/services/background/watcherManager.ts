import { platform, WatchEvent } from '@/platform';
import { indexingManager } from './indexingManager';
import { diagnostics } from '@/services/diagnostics';

/**
 * Manager for real-time filesystem watchers.
 * Enqueues incremental indexing jobs based on file events.
 */
class WatcherManager {
  private activeWatchers = new Map<string, () => void>(); // workspaceId -> unwatch function
  private eventQueue = new Map<string, NodeJS.Timeout>(); // path -> timeout (for debouncing)

  async startWatching(workspaceId: string, path: string) {
    if (!platform.isDesktop()) return;
    if (this.activeWatchers.has(workspaceId)) return;

    try {
      const unwatch = await platform.fs.watch(path, (event) => {
        this.handleEvent(workspaceId, event);
      });
      
      this.activeWatchers.set(workspaceId, unwatch);
      console.log(`Watcher started for workspace ${workspaceId} at ${path}`);
    } catch (err) {
      console.error(`Failed to start watcher for ${workspaceId}:`, err);
    }
  }

  stopWatching(workspaceId: string) {
    const unwatch = this.activeWatchers.get(workspaceId);
    if (unwatch) {
      unwatch();
      this.activeWatchers.delete(workspaceId);
    }
  }

  private handleEvent(workspaceId: string, event: WatchEvent) {
    // Skip noisy directories (heuristic)
    if (event.path.includes('node_modules') || event.path.includes('.git') || event.path.includes('dist') || event.path.includes('build')) {
      return;
    }

    // Debounce multiple events for the same file (e.g. rapid saves)
    const debounceKey = `${workspaceId}:${event.path}`;
    if (this.eventQueue.has(debounceKey)) {
      clearTimeout(this.eventQueue.get(debounceKey)!);
    }

    const timeout = setTimeout(() => {
      this.processEvent(workspaceId, event);
      this.eventQueue.delete(debounceKey);
    }, 500); // 500ms debounce

    this.eventQueue.set(debounceKey, timeout);
  }

  private async processEvent(workspaceId: string, event: WatchEvent) {
    console.log(`Watcher Event: ${event.type} on ${event.path}`);
    
    // Enqueue job into IndexingManager
    // Note: We need to implement enqueueUpdate in IndexingManager
    try {
      if (event.type === 'create' || event.type === 'modify' || event.type === 'rename') {
        // @ts-ignore (we'll implement this next)
        await indexingManager.enqueueFileUpdate(workspaceId, event.path);
      } else if (event.type === 'delete') {
        // @ts-ignore
        await indexingManager.handleFileDeletion(workspaceId, event.path);
      }
    } catch (err) {
      console.warn(`Watcher: Failed to process event for ${event.path}`, err);
    }
  }

  getActiveWatcherCount() {
    return this.activeWatchers.size;
  }
}

export const watcherManager = new WatcherManager();
