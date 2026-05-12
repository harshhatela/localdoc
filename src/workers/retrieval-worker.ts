/**
 * Worker for off-main-thread vector retrieval (cosine similarity).
 * Avoids freezing the UI during large codebase searches.
 */

self.onmessage = async (e: MessageEvent) => {
  const { type, queryEmbedding, chunks, threshold = 0.0 } = e.data;

  if (type === 'compute-similarity') {
    const results = [];
    
    for (const chunk of chunks) {
      if (!chunk.embedding) continue;
      
      const score = cosineSimilarity(queryEmbedding, chunk.embedding);
      if (score >= threshold) {
        results.push({
          chunkId: chunk.id,
          score,
          // We return minimal data to avoid cloning overhead
        });
      }
    }

    // Sort and return top 100 to avoid huge transfers
    results.sort((a, b) => b.score - a.score);
    self.postMessage({ results: results.slice(0, 100) });
  }
};

function cosineSimilarity(a: Float32Array, b: Float32Array): number {
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}
