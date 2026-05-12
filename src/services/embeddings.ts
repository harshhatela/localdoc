/**
 * Embeddings abstraction layer using ONNX / @xenova/transformers via WebWorker.
 */

export interface EmbeddingProvider {
  embed(text: string): Promise<Float32Array>;
  embedBatch(texts: string[]): Promise<Float32Array[]>;
  similarity(a: Float32Array | number[], b: Float32Array | number[]): number;
}

export class WorkerEmbeddingProvider implements EmbeddingProvider {
  private worker: Worker | null = null;
  private isInitializing = false;
  private pendingRequests: Map<string, { resolve: (val: any) => void, reject: (err: any) => void }> = new Map();

  private initWorker(): Promise<void> {
    if (this.worker) return Promise.resolve();
    if (this.isInitializing) return new Promise((resolve) => setTimeout(resolve, 100)); // wait loop hack

    this.isInitializing = true;
    
    return new Promise((resolve, reject) => {
      this.worker = new Worker(new URL('../workers/embedding-worker.ts', import.meta.url), {
        type: 'module'
      });

      this.worker.onmessage = (e) => {
        const { id, type, data, error } = e.data;
        
        if (type === 'ready') {
          this.isInitializing = false;
          import('./diagnostics').then(d => d.diagnostics.updateMetrics({ workerActive: true }));
          resolve();
          return;
        }

        if (id && this.pendingRequests.has(id)) {
          const { resolve: res, reject: rej } = this.pendingRequests.get(id)!;
          this.pendingRequests.delete(id);
          
          if (type === 'error') {
            rej(new Error(error));
          } else if (type === 'result') {
            res(new Float32Array(data));
          }
        }
      };

      this.worker.onerror = (err) => {
        this.isInitializing = false;
        reject(err);
      };

      this.worker.postMessage({ id: 'init-0', type: 'init' });
    });
  }

  async embed(text: string): Promise<Float32Array> {
    await this.initWorker();
    
    return new Promise((resolve, reject) => {
      const id = crypto.randomUUID();
      this.pendingRequests.set(id, { resolve, reject });
      this.worker!.postMessage({ id, type: 'embed', data: { text } });
    });
  }

  async embedBatch(texts: string[]): Promise<Float32Array[]> {
    // Basic sequential batching for now to avoid OOM
    // @xenova/transformers supports true batching if sent as array, but simple loop is safer for UI
    const results = [];
    for (const text of texts) {
      results.push(await this.embed(text));
    }
    return results;
  }

  similarity(a: Float32Array | number[], b: Float32Array | number[]): number {
    let dot = 0;
    for (let i = 0; i < Math.min(a.length, b.length); i++) dot += a[i] * b[i];
    return dot;
  }
}

// Singleton instance
let _provider: EmbeddingProvider | null = null;

export function getEmbeddingProvider(): EmbeddingProvider {
  if (!_provider) _provider = new WorkerEmbeddingProvider();
  return _provider;
}
