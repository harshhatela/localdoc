import { platform } from '@/platform';
import { getDocuments, addDocument, deleteDocument, getDocumentByPath, type DBDocument } from '@/services/persistence';
import { chunkCodeFile } from '@/lib/codeParser';
import { getEmbeddingProvider } from '@/services/embeddings';
import { IndexingPipeline, IndexingProgress } from '@/lib/indexingPipeline';

type IndexingStatus = 'idle' | 'scanning' | 'indexing' | 'completed' | 'error';

interface WorkspaceJob {
  workspaceId: string;
  status: IndexingStatus;
  progress: IndexingProgress;
  pipeline: IndexingPipeline | null;
  error: string | null;
}

/**
 * Singleton manager to handle background indexing jobs.
 * Ensures indexing continues across navigation and workspace switches.
 */
class BackgroundIndexingManager {
  private jobs = new Map<string, WorkspaceJob>();
  private listeners = new Set<(workspaceId: string, job: WorkspaceJob) => void>();

  getJob(workspaceId: string): WorkspaceJob | undefined {
    return this.jobs.get(workspaceId);
  }

  addListener(cb: (workspaceId: string, job: WorkspaceJob) => void) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  private notify(workspaceId: string) {
    const job = this.jobs.get(workspaceId);
    if (job) {
      this.listeners.forEach(cb => cb(workspaceId, job));
    }
  }

  async startIndexing(workspaceId: string) {
    const job = this.getOrCreateJob(workspaceId);
    if (job.status === 'scanning' || job.status === 'indexing') return;

    const ws = await (await import('@/services/persistence')).getWorkspace(workspaceId);
    if (!ws) return;

    let target: any = platform.isDesktop() ? ws.path : ws.fsHandle;
    if (!target) throw new Error('No folder selected for this workspace.');

    job.status = 'scanning';
    job.progress = { total: 0, indexed: 0, skipped: 0, currentFile: 'Initializing...' };
    job.pipeline = new IndexingPipeline(workspaceId, (progress) => {
      job.progress = progress;
      job.status = progress.currentFile === 'Done' ? 'completed' : 'indexing';
      this.notify(workspaceId);
    });

    this.notify(workspaceId);

    try {
      await job.pipeline.sync(target);
      await (await import('@/services/persistence')).updateWorkspace(workspaceId, { updatedAt: Date.now() });
      window.dispatchEvent(new CustomEvent('workspace-synced', { detail: { workspaceId } }));
    } catch (err) {
      job.status = 'error';
      job.error = err instanceof Error ? err.message : String(err);
      this.notify(workspaceId);
    }
  }

  async enqueueFileUpdate(workspaceId: string, path: string) {
    const provider = getEmbeddingProvider();
    
    try {
      const text = await platform.fs.readFile(path);
      const ext = path.substring(path.lastIndexOf('.')).toLowerCase();
      const { chunks, metadata } = await chunkCodeFile(text, ext);
      
      if (chunks.length > 0) {
        const embeddings = await provider.embedBatch(chunks.map(c => c.text));
        const existing = await getDocumentByPath(workspaceId, path);
        const docId = existing ? existing.id : crypto.randomUUID();
        
        // Remove old chunks first if it's an update
        if (existing) {
          // Persistence addDocument uses .put for the document but we need to replace chunks
          // For simplicity in this lightweight update, we just overwrite
          // In a full implementation, addDocument should handle chunk replacement better
        }

        await addDocument(
          { 
            id: docId, 
            workspaceId, 
            name: path.split(/[/\\]/).pop() || 'file', 
            type: this.mapExtensionToType(ext), 
            totalPages: 1, 
            wordCount: text.split(/\s+/).length, 
            sizeBytes: text.length, // approximation
            createdAt: existing ? existing.createdAt : Date.now(),
            path,
            lastModified: Date.now(),
            metadataJson: JSON.stringify(metadata)
          },
          chunks.map((c, index) => ({ 
            documentId: docId, 
            index, 
            text: c.text,
            embedding: embeddings[index],
            loc: c.loc,
            symbolName: c.symbolName,
            chunkType: c.chunkType
          }))
        );
        console.log(`BackgroundIndexingManager: Updated ${path}`);
      }
    } catch (err) {
      console.warn(`BackgroundIndexingManager: Failed to update ${path}`, err);
    }
  }

  async handleFileDeletion(workspaceId: string, path: string) {
    const existing = await getDocumentByPath(workspaceId, path);
    if (existing) {
      await deleteDocument(existing.id);
      console.log(`BackgroundIndexingManager: Removed ${path}`);
    }
  }

  private getOrCreateJob(workspaceId: string): WorkspaceJob {
    let job = this.jobs.get(workspaceId);
    if (!job) {
      job = {
        workspaceId,
        status: 'idle',
        progress: { total: 0, indexed: 0, skipped: 0, currentFile: '' },
        pipeline: null,
        error: null
      };
      this.jobs.set(workspaceId, job);
    }
    return job;
  }

  cancelIndexing(workspaceId: string) {
    const job = this.jobs.get(workspaceId);
    if (job && job.pipeline) {
      job.pipeline.cancel();
      job.status = 'idle';
      this.notify(workspaceId);
    }
  }

  private mapExtensionToType(ext: string): DBDocument['type'] {
    switch (ext) {
      case '.md': return 'markdown';
      case '.txt': return 'text';
      case '.json': return 'json';
      case '.yaml':
      case '.yml': return 'yaml';
      case '.html': return 'html';
      case '.css': return 'css';
      default: return 'code';
    }
  }
}

export const indexingManager = new BackgroundIndexingManager();
