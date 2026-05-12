import { TextGeneration } from '@runanywhere/web-llamacpp';
import { addKnowledgeAsset, getDocumentChunks, type DBKnowledgeAsset } from './persistence';
import { getEmbeddingProvider } from './embeddings';

export type ActionType = 'summary' | 'flashcards' | 'notes' | 'study_guide' | 'qa' | 'timeline';

export async function generateKnowledgeAsset(
  workspaceId: string,
  documentId: string,
  documentName: string,
  actionType: ActionType,
  onProgress?: (text: string) => void
): Promise<void> {
  const chunks = await getDocumentChunks(documentId);
  if (chunks.length === 0) throw new Error('Document has no content');
  
  // Truncate to a reasonable amount of text to fit in context window (e.g. 12k chars ~ 3k tokens)
  const fullText = chunks.map(c => c.text).join('\n\n').slice(0, 15000);
  
  let prompt = '';
  let title = '';
  switch (actionType) {
    case 'summary':
      prompt = `Summarize the following document into a concise executive summary.\n\nDocument:\n${fullText}`;
      title = `Summary: ${documentName}`;
      break;
    case 'notes':
      prompt = `Extract key notes and important concepts from the following document. Use clear bullet points.\n\nDocument:\n${fullText}`;
      title = `Study Notes: ${documentName}`;
      break;
    case 'flashcards':
      prompt = `Create 5 highly important flashcards based on the following document. Format clearly as Q: [Question] and A: [Answer].\n\nDocument:\n${fullText}`;
      title = `Flashcards: ${documentName}`;
      break;
    case 'qa':
      prompt = `Generate 5 important questions and their detailed answers from the document.\n\nDocument:\n${fullText}`;
      title = `Q&A: ${documentName}`;
      break;
    default:
      prompt = `Analyze the document.\n\nDocument:\n${fullText}`;
      title = `Analysis: ${documentName}`;
  }

  const { stream, result } = await TextGeneration.generateStream(prompt, {
    systemPrompt: 'You are an expert AI knowledge synthesis assistant. Complete the user\'s request accurately based ONLY on the provided document. Always format your output cleanly using Markdown.',
    maxTokens: 1024,
    temperature: 0.3
  });

  let generatedText = '';
  for await (const token of stream) {
    generatedText += token;
    if (onProgress) onProgress(generatedText);
  }

  const finalResult = await result;
  const content = finalResult.text || generatedText;

  // Embed the generated asset so it becomes searchable in RAG
  let embedding = undefined;
  try {
    const provider = getEmbeddingProvider();
    embedding = await provider.embed(content);
  } catch (err) {
    console.warn('Failed to embed knowledge asset:', err);
  }

  const asset: DBKnowledgeAsset = {
    id: crypto.randomUUID(),
    workspaceId,
    documentId,
    type: actionType,
    title,
    content,
    embedding,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };

  await addKnowledgeAsset(asset);
}
