/**
 * Dexie-powered persistence layer for LocalDoc AI.
 * Stores chat history, documents, settings, and preferences.
 */

import Dexie, { type EntityTable } from 'dexie';

// ---- Database Schema ----

export interface DBWorkspace {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  retrievalSettings?: {
    semanticWeight: number;
    sparseWeight: number;
    maxChunks: number;
    memoryInfluence: number;
    maxMemories: number;
  };
  fsHandle?: FileSystemDirectoryHandle; // Browser only
  path?: string; // Desktop only: native folder path
}

export interface DBKnowledgeAsset {
  id: string;
  workspaceId: string;
  documentId?: string; // Optional: applies to workspace if null
  type: 'summary' | 'flashcards' | 'notes' | 'report' | 'study_guide' | 'qa' | 'timeline';
  title: string;
  content: string;
  metadataJson?: string; // Any extra parameters
  citationsJson?: string; // Stored source references
  createdAt: number;
  updatedAt: number;
  promptTemplateId?: string;
  embedding?: Float32Array; // Phase 10: Binary storage for scalability
}

export interface DBPromptTemplate {
  id: string;
  workspaceId: string | 'global';
  name: string;
  category: string;
  template: string; // Contains {{variables}}
  createdAt: number;
  updatedAt: number;
}

export interface DBConversation {
  id: string;
  workspaceId: string;
  title: string;
  createdAt: number;
  updatedAt: number;
}

export interface DBMessage {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant' | 'system';
  text: string;
  createdAt: number;
  tokensUsed?: number;
  tokensPerSecond?: number;
  latencyMs?: number;
  embedding?: Float32Array; // Phase 10: Binary storage for scalability
  contextMetaJson?: string; // Phase 6: Observability context metadata
}

export interface DBDocument {
  id: string;
  workspaceId: string;
  name: string;
  type: 'pdf' | 'text' | 'markdown' | 'code' | 'json' | 'yaml' | 'html' | 'css';
  totalPages: number;
  wordCount: number;
  sizeBytes: number;
  createdAt: number;
  path?: string; // Relative path in workspace for filesystem sync
  lastModified?: number; // File timestamp for incremental sync
  metadataJson?: string; // Phase 9: Architecture metadata (imports, exports, etc.)
}

export interface DBDocumentChunk {
  id: string;
  documentId: string;
  index: number;
  text: string;
  embedding?: Float32Array; // Phase 10: Binary storage for scalability
  loc?: { startLine: number; endLine: number }; // For code
  symbolName?: string; // e.g. function/class name
  chunkType?: 'text' | 'function' | 'class' | 'interface' | 'module';
}

export interface DBSetting {
  key: string;
  value: string;
}

// ---- Database Class ----

class LocalDocDB extends Dexie {
  workspaces!: EntityTable<DBWorkspace, 'id'>;
  conversations!: EntityTable<DBConversation, 'id'>;
  messages!: EntityTable<DBMessage, 'id'>;
  documents!: EntityTable<DBDocument, 'id'>;
  documentChunks!: EntityTable<DBDocumentChunk, 'id'>;
  settings!: EntityTable<DBSetting, 'key'>;
  knowledgeAssets!: EntityTable<DBKnowledgeAsset, 'id'>;
  promptTemplates!: EntityTable<DBPromptTemplate, 'id'>;

  constructor() {
    super('localdoc-ai');

    this.version(1).stores({
      conversations: 'id, updatedAt',
      messages: 'id, conversationId, createdAt',
      documents: 'id, createdAt',
      documentChunks: 'id, documentId, index',
      settings: 'key',
    });

    this.version(2).stores({
      workspaces: 'id, updatedAt',
      conversations: 'id, workspaceId, updatedAt',
      messages: 'id, conversationId, createdAt',
      documents: 'id, workspaceId, createdAt',
      documentChunks: 'id, documentId, index',
      settings: 'key',
    }).upgrade(async (trans) => {
      // Migration: Create "General" workspace and assign all existing items to it
      const defaultWorkspaceId = 'default';
      await trans.table('workspaces').add({
        id: defaultWorkspaceId,
        name: 'General',
        createdAt: Date.now(),
        updatedAt: Date.now()
      });

      // Update conversations
      await trans.table('conversations').toCollection().modify((conv) => {
        conv.workspaceId = defaultWorkspaceId;
      });

      // Update documents
      await trans.table('documents').toCollection().modify((doc) => {
        doc.workspaceId = defaultWorkspaceId;
      });
    });

    this.version(3).stores({
      knowledgeAssets: 'id, workspaceId, documentId, type, createdAt',
      promptTemplates: 'id, workspaceId, category, createdAt'
    });

    this.version(4).stores({
      // We just need to bump the version to safely allow the new optional contextMetaJson field on messages.
      // No schema index changes required for messages as we don't query by contextMetaJson.
    });

    this.version(5).stores({
      documents: 'id, workspaceId, createdAt, path'
    }).upgrade(async (trans) => {
      // Just a schema update to allow path indexing
    });

    this.version(6).stores({
      documentChunks: 'id, documentId, index', // No change in indexes
      messages: 'id, conversationId, createdAt'
    }).upgrade(async (trans) => {
      console.log("Starting Migration v6: Converting JSON embeddings to Binary...");
      
      // 1. Convert Document Chunks
      const chunksTable = trans.table('documentChunks');
      await chunksTable.toCollection().modify((chunk: any) => {
        if (chunk.embeddingJson) {
          try {
            const arr = JSON.parse(chunk.embeddingJson);
            chunk.embedding = new Float32Array(arr);
            delete chunk.embeddingJson;
          } catch (e) {
            console.error("Failed to migrate chunk embedding", chunk.id, e);
          }
        }
      });

      // 2. Convert Messages (Memory)
      const messagesTable = trans.table('messages');
      await messagesTable.toCollection().modify((msg: any) => {
        if (msg.embeddingJson) {
          try {
            const arr = JSON.parse(msg.embeddingJson);
            msg.embedding = new Float32Array(arr);
            delete msg.embeddingJson;
          } catch (e) {
            console.error("Failed to migrate message embedding", msg.id, e);
          }
        }
      });

      // 3. Convert Knowledge Assets
      const assetsTable = trans.table('knowledgeAssets');
      await assetsTable.toCollection().modify((asset: any) => {
        if (asset.embeddingJson) {
          try {
            const arr = JSON.parse(asset.embeddingJson);
            asset.embedding = new Float32Array(arr);
            delete asset.embeddingJson;
          } catch (e) {
            console.error("Failed to migrate asset embedding", asset.id, e);
          }
        }
      });
      console.log("Migration v6 complete.");
    });
  }
}

export const db = new LocalDocDB();

// ===========================================================================
// SECTION: Workspaces
// ===========================================================================

export async function createWorkspace(name: string): Promise<string> {
  const id = crypto.randomUUID();
  const now = Date.now();
  await db.workspaces.add({ id, name, createdAt: now, updatedAt: now });
  return id;
}

export async function getWorkspaces(): Promise<DBWorkspace[]> {
  return db.workspaces.orderBy('createdAt').reverse().toArray();
}

export async function getWorkspace(id: string): Promise<DBWorkspace | undefined> {
  return db.workspaces.get(id);
}

export async function updateWorkspace(id: string, updates: Partial<DBWorkspace>): Promise<void> {
  await db.workspaces.update(id, { ...updates, updatedAt: Date.now() });
}

export async function deleteWorkspace(id: string): Promise<void> {
  await db.transaction('rw', [db.workspaces, db.conversations, db.messages, db.documents, db.documentChunks], async () => {
    // Cascade delete
    const convs = await db.conversations.where('workspaceId').equals(id).toArray();
    for (const c of convs) {
      await db.messages.where('conversationId').equals(c.id).delete();
    }
    await db.conversations.where('workspaceId').equals(id).delete();

    const docs = await db.documents.where('workspaceId').equals(id).toArray();
    for (const d of docs) {
      await db.documentChunks.where('documentId').equals(d.id).delete();
    }
    await db.documents.where('workspaceId').equals(id).delete();

    await db.workspaces.delete(id);
  });
}

// ===========================================================================
// SECTION: Conversations
// ===========================================================================

export async function createConversation(workspaceId: string, title = 'New Chat'): Promise<string> {
  const id = crypto.randomUUID();
  const now = Date.now();
  await db.conversations.add({ id, workspaceId, title, createdAt: now, updatedAt: now });
  return id;
}

export async function getConversations(workspaceId: string): Promise<DBConversation[]> {
  return db.conversations.where('workspaceId').equals(workspaceId).reverse().sortBy('updatedAt');
}

export async function getConversation(id: string): Promise<DBConversation | undefined> {
  return db.conversations.get(id);
}

export async function updateConversationTitle(id: string, title: string): Promise<void> {
  await db.conversations.update(id, { title, updatedAt: Date.now() });
}

export async function deleteConversation(id: string): Promise<void> {
  await db.transaction('rw', [db.conversations, db.messages], async () => {
    await db.messages.where('conversationId').equals(id).delete();
    await db.conversations.delete(id);
  });
}

// ===========================================================================
// SECTION: Messages
// ===========================================================================

export async function addMessage(msg: DBMessage): Promise<void> {
  await db.messages.add(msg);
  await db.conversations.update(msg.conversationId, { updatedAt: Date.now() });
}

export async function updateMessage(id: string, updates: Partial<DBMessage>): Promise<void> {
  await db.messages.update(id, updates);
}

export async function getMessages(conversationId: string): Promise<DBMessage[]> {
  return db.messages.where('conversationId').equals(conversationId).sortBy('createdAt');
}

// ===========================================================================
// SECTION: Settings & Templates
// ===========================================================================

export async function getSetting(key: string): Promise<string | undefined> {
  const row = await db.settings.get(key);
  return row?.value;
}

export async function setSetting(key: string, value: string): Promise<void> {
  await db.settings.put({ key, value });
}

// ===========================================================================
// SECTION: Documents & Chunks
// ===========================================================================

export async function addDocument(doc: DBDocument, chunks: Omit<DBDocumentChunk, 'id'>[]): Promise<void> {
  await db.transaction('rw', [db.documents, db.documentChunks], async () => {
    await db.documents.put(doc);
    const chunksWithIds = chunks.map((c) => ({ ...c, id: crypto.randomUUID() }));
    await db.documentChunks.bulkAdd(chunksWithIds);
  });
}

export async function getDocuments(workspaceId: string): Promise<DBDocument[]> {
  return db.documents.where('workspaceId').equals(workspaceId).reverse().sortBy('createdAt');
}

export async function getDocumentChunks(documentId: string): Promise<DBDocumentChunk[]> {
  return db.documentChunks.where('documentId').equals(documentId).sortBy('index');
}

export async function deleteDocument(id: string): Promise<void> {
  await db.transaction('rw', [db.documents, db.documentChunks, db.knowledgeAssets], async () => {
    await db.documentChunks.where('documentId').equals(id).delete();
    await db.knowledgeAssets.where('documentId').equals(id).delete();
    await db.documents.delete(id);
  });
}

export async function getDocumentByPath(workspaceId: string, path: string): Promise<DBDocument | undefined> {
  return db.documents.where({ workspaceId, path }).first();
}

// ===========================================================================
// SECTION: Knowledge Assets
// ===========================================================================

export async function addKnowledgeAsset(asset: DBKnowledgeAsset): Promise<void> {
  await db.knowledgeAssets.add(asset);
}

export async function updateKnowledgeAsset(id: string, updates: Partial<DBKnowledgeAsset>): Promise<void> {
  await db.knowledgeAssets.update(id, { ...updates, updatedAt: Date.now() });
}

export async function getKnowledgeAssetsByDocument(documentId: string): Promise<DBKnowledgeAsset[]> {
  return db.knowledgeAssets.where('documentId').equals(documentId).reverse().sortBy('createdAt');
}

export async function getWorkspaceKnowledgeAssets(workspaceId: string): Promise<DBKnowledgeAsset[]> {
  return db.knowledgeAssets.where('workspaceId').equals(workspaceId).reverse().sortBy('createdAt');
}

export async function deleteKnowledgeAsset(id: string): Promise<void> {
  await db.knowledgeAssets.delete(id);
}

// ---- Prompt Template Helpers ----

export async function addPromptTemplate(template: DBPromptTemplate): Promise<void> {
  await db.promptTemplates.add(template);
}

export async function updatePromptTemplate(id: string, updates: Partial<DBPromptTemplate>): Promise<void> {
  await db.promptTemplates.update(id, { ...updates, updatedAt: Date.now() });
}

export async function getPromptTemplates(workspaceId: string): Promise<DBPromptTemplate[]> {
  // Return global templates + workspace specific templates
  return db.promptTemplates
    .where('workspaceId').anyOf(['global', workspaceId])
    .reverse().sortBy('createdAt');
}

export async function deletePromptTemplate(id: string): Promise<void> {
  await db.promptTemplates.delete(id);
}

