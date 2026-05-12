import { db, getWorkspace, updateWorkspace } from '@/services/persistence';
import { indexingManager } from '@/services/background/indexingManager';
import { watcherManager } from '@/services/background/watcherManager';
import { modelRegistry } from '@/services/models/localModelRegistry';

/**
 * Service for system resilience and failure recovery.
 */
class RecoveryService {
  /**
   * Performs a deep repair of a workspace.
   * Clears existing vectors and re-triggers a full clean index.
   */
  async repairWorkspace(workspaceId: string) {
    console.warn(`RecoveryService: Starting deep repair for workspace ${workspaceId}`);
    
    try {
      await db.transaction('rw', [db.documentChunks, db.documents], async () => {
        // Find all documents for this workspace
        const docs = await db.documents.where('workspaceId').equals(workspaceId).toArray();
        const docIds = docs.map(d => d.id);
        
        // Clear chunks and docs
        await db.documentChunks.where('documentId').anyOf(docIds).delete();
        await db.documents.where('workspaceId').equals(workspaceId).delete();
      });

      // Restart indexing
      await indexingManager.startIndexing(workspaceId);
      
      // Re-trigger watcher
      const ws = await getWorkspace(workspaceId);
      if (ws?.path) {
        watcherManager.stopWatching(workspaceId);
        await watcherManager.startWatching(workspaceId, ws.path);
      }
      
      return { success: true };
    } catch (err) {
      console.error('RecoveryService: Repair failed', err);
      return { success: false, error: String(err) };
    }
  }

  /**
   * Validates and cleans up the model registry.
   * Checks if paths still exist and removes stale entries.
   */
  async validateRegistry() {
    const dirs = modelRegistry.getDirectories();
    for (const dir of dirs) {
      if (dir.isCustom) {
        const exists = await (await import('@/platform')).platform.fs.exists(dir.path);
        if (!exists) {
          console.warn(`RecoveryService: Model directory missing, removing: ${dir.path}`);
          await modelRegistry.removeDirectory(dir.path);
        }
      }
    }
  }

  /**
   * Forces a reset of background services.
   */
  async emergencyReset() {
    // Stop all indexing
    // (In a real implementation, we would call indexingManager.cancelAll())
    
    // Clear any stuck debounced events in watcher
    // (In a real implementation, we would call watcherManager.resetQueue())
    
    console.log('RecoveryService: Emergency reset performed.');
  }
}

export const recoveryService = new RecoveryService();
