/**
 * Dexie-powered persistence layer for LocalDoc AI.
 * Stores chat history, documents, settings, and preferences.
 */

import Dexie, { type EntityTable } from 'dexie';

// ---- Database Schema ----

export interface DBConversation {
  id: string;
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
}

export interface DBDocument {
  id: string;
  name: string;
  type: 'pdf' | 'text' | 'markdown';
  totalPages: number;
  wordCount: number;
  sizeBytes: number;
  createdAt: number;
}

export interface DBDocumentChunk {
  id: string;
  documentId: string;
  index: number;
  text: string;
  embeddingJson?: string; // Serialized Float32Array
}

export interface DBSetting {
  key: string;
  value: string;
}

// ---- Database Class ----

class LocalDocDB extends Dexie {
  conversations!: EntityTable<DBConversation, 'id'>;
  messages!: EntityTable<DBMessage, 'id'>;
  documents!: EntityTable<DBDocument, 'id'>;
  documentChunks!: EntityTable<DBDocumentChunk, 'id'>;
  settings!: EntityTable<DBSetting, 'key'>;

  constructor() {
    super('localdoc-ai');

    this.version(1).stores({
      conversations: 'id, updatedAt',
      messages: 'id, conversationId, createdAt',
      documents: 'id, createdAt',
      documentChunks: 'id, documentId, index',
      settings: 'key',
    });
  }
}

export const db = new LocalDocDB();

// ---- Conversation Helpers ----

export async function createConversation(title = 'New Chat'): Promise<string> {
  const id = crypto.randomUUID();
  const now = Date.now();
  await db.conversations.add({ id, title, createdAt: now, updatedAt: now });
  return id;
}

export async function getConversations(): Promise<DBConversation[]> {
  return db.conversations.orderBy('updatedAt').reverse().toArray();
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

// ---- Message Helpers ----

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

// ---- Settings Helpers ----

export async function getSetting(key: string): Promise<string | undefined> {
  const row = await db.settings.get(key);
  return row?.value;
}

export async function setSetting(key: string, value: string): Promise<void> {
  await db.settings.put({ key, value });
}

// ---- Document Helpers ----

export async function addDocument(doc: DBDocument, chunks: Omit<DBDocumentChunk, 'id'>[]): Promise<void> {
  await db.transaction('rw', [db.documents, db.documentChunks], async () => {
    await db.documents.add(doc);
    const chunksWithIds = chunks.map((c) => ({ ...c, id: crypto.randomUUID() }));
    await db.documentChunks.bulkAdd(chunksWithIds);
  });
}

export async function getDocuments(): Promise<DBDocument[]> {
  return db.documents.orderBy('createdAt').reverse().toArray();
}

export async function getDocumentChunks(documentId: string): Promise<DBDocumentChunk[]> {
  return db.documentChunks.where('documentId').equals(documentId).sortBy('index');
}

export async function deleteDocument(id: string): Promise<void> {
  await db.transaction('rw', [db.documents, db.documentChunks], async () => {
    await db.documentChunks.where('documentId').equals(id).delete();
    await db.documents.delete(id);
  });
}
