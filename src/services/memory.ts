import { db, updateMessage, type DBMessage } from './persistence';
import { getEmbeddingProvider } from './embeddings';

/**
 * Generates an embedding for a specific message and stores it.
 * Designed to be called asynchronously after a message is sent or received.
 */
export async function embedMessage(message: DBMessage): Promise<void> {
  if (message.embedding) return; // Already embedded
  if (!message.text || message.text.trim().length === 0) return;

  try {
    const provider = getEmbeddingProvider();
    const vec = await provider.embed(message.text);
    await updateMessage(message.id, {
      embedding: vec,
    });
  } catch (err) {
    console.error('Failed to embed message:', err);
  }
}

export interface MemoryResult {
  message: DBMessage;
  score: number;
}

/**
 * Searches across all conversations in a workspace for semantically similar past messages.
 * Excludes the current conversation to avoid redundant immediate context.
 */
export async function searchWorkspaceMemory(
  workspaceId: string,
  currentConversationId: string | null,
  query: string,
  topK = 3,
  options?: { threshold?: number }
): Promise<MemoryResult[]> {
  if (!query.trim()) return [];

  const provider = getEmbeddingProvider();
  
  // 1. Get all conversations in the workspace EXCEPT the current one
  const convos = await db.conversations
    .where('workspaceId')
    .equals(workspaceId)
    .toArray();
    
  let targetConvoIds: string[];
  
  if (currentConversationId) {
    targetConvoIds = convos
      .filter(c => c.id !== currentConversationId)
      .map(c => c.id);
  } else {
    targetConvoIds = convos.map(c => c.id);
  }

  if (targetConvoIds.length === 0) return [];

  // 2. Get all embedded messages from those conversations
  const messages = await db.messages
    .where('conversationId')
    .anyOf(targetConvoIds)
    .toArray();

  const embedMessages = messages.filter(m => m.embedding);
  if (embedMessages.length === 0) return [];

  // 3. Generate query embedding
  const queryEmbedding = await provider.embed(query);

  // 4. Score and sort
  const scored: MemoryResult[] = [];
  
  for (const msg of embedMessages) {
    const msgVec = msg.embedding;
    if (!msgVec) continue;

    const score = provider.similarity(queryEmbedding, msgVec);
    
    const threshold = options?.threshold ?? 0.4;
    // Threshold to ensure we only pull relevant memories
    if (score > threshold) {
      scored.push({ message: msg, score });
    }
  }

  return scored.sort((a, b) => b.score - a.score).slice(0, topK);
}
