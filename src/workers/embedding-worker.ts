import { pipeline, env } from '@xenova/transformers';

// Configure transformers.js for local/offline usage
env.allowLocalModels = false; // We don't have local filesystem access in browser
env.useBrowserCache = true;   // Use browser Cache API (Cache Storage)

let extractor: any = null;
let isReady = false;

// Listen for messages from the main thread
self.addEventListener('message', async (e) => {
  const { id, type, data } = e.data;

  try {
    if (type === 'init') {
      if (!isReady) {
        // We use all-MiniLM-L6-v2, which is small (~22MB) and excellent for RAG
        self.postMessage({ id, type: 'progress', status: 'loading' });
        
        extractor = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2', {
          progress_callback: (progress: any) => {
            self.postMessage({ id, type: 'progress', data: progress });
          }
        });
        isReady = true;
      }
      self.postMessage({ id, type: 'ready' });
    } 
    
    else if (type === 'embed') {
      if (!isReady || !extractor) {
        throw new Error('Embedding model not initialized');
      }
      
      const { text } = data;
      // Generate embeddings
      const output = await extractor(text, { pooling: 'mean', normalize: true });
      
      // The output is a Tensor. We want the Float32Array
      // output.data is the raw typed array
      const vector = Array.from(output.data); 
      
      self.postMessage({ id, type: 'result', data: vector });
    }
  } catch (error: any) {
    self.postMessage({ id, type: 'error', error: error.message });
  }
});
