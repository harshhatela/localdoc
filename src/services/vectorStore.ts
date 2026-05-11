/**
 * Vector storage abstraction for semantic search.
 * Uses IndexedDB-backed storage with in-memory search.
 * Designed to be replaced with LanceDB or similar when needed.
 */

import { getDocumentChunks, type DBDocumentChunk } from '@/services/persistence';
import { getEmbeddingProvider } from '@/services/embeddings';

export interface SearchResult {
  chunkId: string;
  documentId: string;
  text: string;
  score: number;
  index: number;
}

/**
 * Search across all chunks of a document using the embedding provider.
 */
export async function searchDocument(
  documentId: string,
  query: string,
  topK = 5,
): Promise<SearchResult[]> {
  const provider = getEmbeddingProvider();
  const chunks = await getDocumentChunks(documentId);

  if (chunks.length === 0) return [];

  const queryEmbedding = await provider.embed(query);
  const chunkEmbeddings = await provider.embedBatch(chunks.map(c => c.text));

  const scored = chunks.map((chunk, i) => ({
    chunkId: chunk.id,
    documentId: chunk.documentId,
    text: chunk.text,
    score: provider.similarity(queryEmbedding, chunkEmbeddings[i]),
    index: chunk.index,
  }));

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
    .filter(r => r.score > 0);
}

/**
 * Search across all documents.
 */
export async function searchAllDocuments(
  documentIds: string[],
  query: string,
  topK = 5,
): Promise<SearchResult[]> {
  const allResults: SearchResult[] = [];

  for (const docId of documentIds) {
    const results = await searchDocument(docId, query, topK);
    allResults.push(...results);
  }

  return allResults
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}
