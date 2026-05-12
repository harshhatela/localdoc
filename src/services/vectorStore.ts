/**
 * Vector storage abstraction for semantic search.
 * Uses IndexedDB-backed storage with in-memory search.
 * Designed to be replaced with LanceDB or similar when needed.
 */

import { getDocumentChunks, getWorkspaceKnowledgeAssets, type DBDocumentChunk } from '@/services/persistence';
import { getEmbeddingProvider } from '@/services/embeddings';

// @ts-ignore
import RetrievalWorker from '@/workers/retrieval-worker?worker';

let retrievalWorker: Worker | null = null;

function getWorker(): Worker {
  if (!retrievalWorker) {
    retrievalWorker = new RetrievalWorker();
  }
  return retrievalWorker;
}

export interface SearchResult {
  chunkId: string;
  documentId: string; // Or 'knowledge-asset'
  text: string;
  score: number; // Hybrid score
  semanticScore: number;
  sparseScore: number;
  index: number;
  isKnowledgeAsset?: boolean;
  assetTitle?: string;
  path?: string;
  loc?: { startLine: number; endLine: number };
  symbolName?: string;
  chunkType?: string;
}

export interface RetrievalOptions {
  semanticWeight?: number;
  sparseWeight?: number;
  threshold?: number;
}

// ---- Lightweight Sparse Retrieval (TF-IDF lite) ----

function tokenize(text: string): string[] {
  return text.toLowerCase().match(/\b\w+\b/g) || [];
}

function computeSparseScore(queryTokens: string[], chunkText: string): number {
  if (queryTokens.length === 0) return 0;
  const chunkTokens = tokenize(chunkText);
  if (chunkTokens.length === 0) return 0;

  // Build chunk term frequency map
  const tfMap = new Map<string, number>();
  for (const token of chunkTokens) {
    tfMap.set(token, (tfMap.get(token) || 0) + 1);
  }

  // Calculate matching score
  let matchScore = 0;
  for (const token of queryTokens) {
    const tf = tfMap.get(token) || 0;
    // Simple BM25-like sublinear scaling for term frequency
    if (tf > 0) {
      matchScore += (tf * 1.5) / (tf + 0.5);
    }
  }

  // Normalize between 0 and 1 (roughly) based on query length
  // We divide by queryTokens.length because each query token can contribute up to ~1.5
  const maxPossible = queryTokens.length * 1.5;
  return Math.min(1.0, matchScore / maxPossible);
}

// ---- Semantic Search ----

/**
 * Search across all chunks of a document using hybrid search.
 */
export async function searchDocument(
  documentId: string,
  query: string,
  topK = 10,
  options?: RetrievalOptions
): Promise<SearchResult[]> {
  const provider = getEmbeddingProvider();
  const chunks = await getDocumentChunks(documentId);

  if (chunks.length === 0) return [];

  // Generate embedding for the query ONLY
  const queryEmbedding = await provider.embed(query);
  const queryTokens = tokenize(query);

  const scored: SearchResult[] = [];

  // ---- Worker-based Similarity Computation ----
  const worker = getWorker();
  const workerPromise = new Promise<{ chunkId: string; score: number }[]>((resolve) => {
    const handler = (e: MessageEvent) => {
      worker.removeEventListener('message', handler);
      resolve(e.data.results);
    };
    worker.addEventListener('message', handler);
    worker.postMessage({
      type: 'compute-similarity',
      queryEmbedding,
      chunks: chunks.map(c => ({ id: c.id, embedding: c.embedding })),
      threshold: options?.threshold ?? 0.1
    });
  });

  const workerResults = await workerPromise;
  
  for (const res of workerResults) {
    const chunk = chunks.find(c => c.id === res.chunkId);
    if (!chunk) continue;

    const semanticScore = res.score;
    const sparseScore = computeSparseScore(queryTokens, chunk.text);
    
    const semWeight = options?.semanticWeight ?? 0.72;
    const spaWeight = options?.sparseWeight ?? 0.28;

    // Hybrid Ranking Formula
    const hybridScore = (semanticScore * semWeight) + (sparseScore * spaWeight);
    
    scored.push({
      chunkId: chunk.id,
      documentId: chunk.documentId,
      text: chunk.text,
      score: hybridScore,
      semanticScore,
      sparseScore,
      index: chunk.index,
      loc: chunk.loc,
      symbolName: chunk.symbolName,
      chunkType: chunk.chunkType,
    });
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

/**
 * Search across all documents, with cross-document deduplication.
 */
export async function searchAllDocuments(
  documentIds: string[],
  query: string,
  topK = 5,
  options?: RetrievalOptions
): Promise<SearchResult[]> {
  const allResults: SearchResult[] = [];

  for (const docId of documentIds) {
    const results = await searchDocument(docId, query, 10, options);
    allResults.push(...results);
  }

  // Sort all results globally by hybrid score
  allResults.sort((a, b) => b.score - a.score);

  // ---- Context Deduplication & Overlap Suppression ----
  const finalResults: SearchResult[] = [];
  const MAX_RESULTS = topK;
  
  for (const result of allResults) {
    if (finalResults.length >= MAX_RESULTS) break;

    // Check if we already have a very similar chunk (overlap suppression)
    const isDuplicate = finalResults.some(existing => {
      // If it's the exact same document and adjacent chunk index, it might be an overlap
      if (existing.documentId === result.documentId && Math.abs(existing.index - result.index) <= 1) {
        return true; 
      }
      return false;
    });

    if (!isDuplicate) {
      finalResults.push(result);
    }
  }

  return finalResults;
}

/**
 * Search across generated Knowledge Assets in the workspace.
 */
export async function searchKnowledgeAssets(
  workspaceId: string,
  query: string,
  topK = 3,
  options?: RetrievalOptions
): Promise<SearchResult[]> {
  const provider = getEmbeddingProvider();
  const assets = await getWorkspaceKnowledgeAssets(workspaceId);
  const embedAssets = assets.filter(a => a.embedding);

  if (embedAssets.length === 0) return [];

  const queryEmbedding = await provider.embed(query);
  const queryTokens = tokenize(query);

  const scored: SearchResult[] = [];

  for (const asset of embedAssets) {
    const assetVec = asset.embedding;
    if (!assetVec) continue;

    const semanticScore = provider.similarity(queryEmbedding, assetVec);
    const sparseScore = computeSparseScore(queryTokens, asset.content);
    
    const semWeight = options?.semanticWeight ?? 0.72;
    const spaWeight = options?.sparseWeight ?? 0.28;
    const threshold = options?.threshold ?? 0.2;

    const hybridScore = (semanticScore * semWeight) + (sparseScore * spaWeight);
    
    if (hybridScore > threshold) {
      scored.push({
        chunkId: asset.id,
        documentId: asset.documentId || 'workspace',
        text: asset.content,
        score: hybridScore,
        semanticScore,
        sparseScore,
        index: 0,
        isKnowledgeAsset: true,
        assetTitle: asset.title,
      });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}
