import { searchAllDocuments, searchKnowledgeAssets, type SearchResult, type RetrievalOptions } from './vectorStore';
import { searchWorkspaceMemory, type MemoryResult } from './memory';
import { db, getDocuments, type DBDocument } from './persistence';
import { diagnostics } from './diagnostics';

export type UnifiedResultType = 'document-chunk' | 'knowledge-asset' | 'semantic-memory' | 'prompt-template';

export interface UnifiedSearchResult {
  id: string;
  type: UnifiedResultType;
  title: string;
  previewText: string;
  score: number;
  hybridScore?: number;
  semanticScore?: number;
  sparseScore?: number;
  sourceId?: string;
  date?: number;
  path?: string;
  loc?: { startLine: number; endLine: number };
  symbolName?: string;
  chunkType?: string;
}

/**
 * Unified service for all workspace retrieval operations.
 * Handles hybrid ranking, cross-domain boosting, and result orchestration.
 */
export class RetrievalService {
  /**
   * Performs a global search across all workspace entities.
   */
  static async search(
    workspaceId: string,
    query: string,
    options?: RetrievalOptions & { 
      maxResultsPerType?: number,
      signal?: AbortSignal 
    }
  ): Promise<UnifiedSearchResult[]> {
    if (!query.trim()) return [];
    if (options?.signal?.aborted) return [];

    const maxResults = options?.maxResultsPerType ?? 5;
    const unifiedResults: UnifiedSearchResult[] = [];

    return diagnostics.measureRetrieval('global-search', async () => {
      const docs = await getDocuments(workspaceId);
      if (options?.signal?.aborted) return [];

      // 1. Concurrent fetching of all relevant vectors
      const [docResults, assetResults, memoryResults, promptResults] = await Promise.all([
        docs.length > 0 ? searchAllDocuments(docs.map(d => d.id), query, maxResults, options) : Promise.resolve([]),
        searchKnowledgeAssets(workspaceId, query, maxResults, options),
        searchWorkspaceMemory(workspaceId, null, query, maxResults, { threshold: options?.threshold ?? 0.2 }),
        this.searchPromptTemplates(workspaceId, query)
      ]);

      if (options?.signal?.aborted) return [];

      // 2. Normalize and Boost Document Chunks
      docResults.forEach((r, idx) => {
        const doc = docs.find(d => d.id === r.documentId);
        const score = this.calculateBoostedScore(r, query, doc);
        
        unifiedResults.push({
          id: `chunk-${r.documentId}-${idx}`,
          type: 'document-chunk',
          title: r.symbolName ? `${r.symbolName} (${doc?.name || 'Document'})` : (doc?.name || 'Document'),
          previewText: r.text,
          score,
          hybridScore: r.score,
          semanticScore: r.semanticScore,
          sparseScore: r.sparseScore,
          sourceId: r.documentId,
          path: doc?.path,
          loc: r.loc,
          symbolName: r.symbolName,
          chunkType: r.chunkType
        });
      });

      // 3. Normalize Assets
      assetResults.forEach((a, idx) => {
        unifiedResults.push({
          id: `asset-${a.chunkId}-${idx}`,
          type: 'knowledge-asset',
          title: a.assetTitle || 'Generated Insight',
          previewText: a.text,
          score: a.score + 0.05, // Slight priority boost for curated knowledge
          hybridScore: a.score,
          semanticScore: a.semanticScore,
          sparseScore: a.sparseScore,
          sourceId: a.chunkId
        });
      });

      // 4. Normalize Memories
      memoryResults.forEach(m => {
        unifiedResults.push({
          id: `mem-${m.message.id}`,
          type: 'semantic-memory',
          title: 'Past Conversation',
          previewText: m.message.text,
          score: m.score,
          semanticScore: m.score,
          sourceId: m.message.id,
          date: m.message.createdAt
        });
      });

      // 5. Normalize Prompts
      promptResults.forEach(p => {
        unifiedResults.push({
          id: `prompt-${p.id}`,
          type: 'prompt-template',
          title: p.name,
          previewText: p.template,
          score: 1.0, // High priority for template matches
          sourceId: p.id
        });
      });

      // Final Global Ranking
      return unifiedResults.sort((a, b) => b.score - a.score);
    });
  }

  /**
   * High-level context retrieval for LLM RAG pipelines.
   * Fetches docs, assets, and memory, then returns structured context.
   */
  static async getContext(
    workspaceId: string,
    query: string,
    options: RetrievalOptions & { maxChunks: number; maxMemories: number; memoryInfluence: number; currentConversationId?: string }
  ) {
    const [docResults, assetResults, memoryResults] = await Promise.all([
      searchAllDocuments(await getDocuments(workspaceId).then(docs => docs.map(d => d.id)), query, options.maxChunks, options),
      searchKnowledgeAssets(workspaceId, query, Math.ceil(options.maxChunks / 2), options),
      searchWorkspaceMemory(workspaceId, options.currentConversationId || null, query, options.maxMemories, { threshold: options.memoryInfluence })
    ]);

    return { docResults, assetResults, memoryResults };
  }

  private static calculateBoostedScore(result: SearchResult, query: string, doc?: DBDocument): number {
    let score = result.score;
    const queryLower = query.toLowerCase();

    // Symbol Match Boost (Phase 9 legacy)
    if (result.symbolName) {
      const symLower = result.symbolName.toLowerCase();
      if (symLower === queryLower) score += 0.5;
      else if (symLower.includes(queryLower)) score += 0.2;
    }

    // Path Match Boost
    if (doc?.path && doc.path.toLowerCase().includes(queryLower)) {
      score += 0.15;
    }

    return score;
  }

  private static async searchPromptTemplates(workspaceId: string, query: string): Promise<any[]> {
    const lowerQ = query.toLowerCase();
    const prompts = await db.promptTemplates.where('workspaceId').anyOf(['global', workspaceId]).toArray();
    return prompts.filter(p => 
      p.name.toLowerCase().includes(lowerQ) || 
      p.template.toLowerCase().includes(lowerQ)
    );
  }
}
