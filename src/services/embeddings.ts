/**
 * Embeddings abstraction layer for future semantic search.
 * Currently provides a TF-IDF-like keyword matching fallback.
 * Designed to be replaced with ONNX embeddings when available.
 */

export interface EmbeddingProvider {
  embed(text: string): Promise<Float32Array>;
  embedBatch(texts: string[]): Promise<Float32Array[]>;
  similarity(a: Float32Array, b: Float32Array): number;
}

/**
 * Keyword-based similarity — serves as a fallback until
 * a real embedding model is integrated.
 */
export class KeywordEmbeddingProvider implements EmbeddingProvider {
  private vocabulary: Map<string, number> = new Map();
  private nextId = 0;

  async embed(text: string): Promise<Float32Array> {
    const words = this.tokenize(text);
    const vec = new Float32Array(1000); // Fixed sparse vector
    for (const word of words) {
      if (!this.vocabulary.has(word)) {
        this.vocabulary.set(word, this.nextId++ % 1000);
      }
      const idx = this.vocabulary.get(word)!;
      vec[idx] += 1;
    }
    // Normalize
    const norm = Math.sqrt(vec.reduce((s, v) => s + v * v, 0));
    if (norm > 0) for (let i = 0; i < vec.length; i++) vec[i] /= norm;
    return vec;
  }

  async embedBatch(texts: string[]): Promise<Float32Array[]> {
    return Promise.all(texts.map(t => this.embed(t)));
  }

  similarity(a: Float32Array, b: Float32Array): number {
    let dot = 0;
    for (let i = 0; i < Math.min(a.length, b.length); i++) dot += a[i] * b[i];
    return dot;
  }

  private tokenize(text: string): string[] {
    return text.toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 2);
  }
}

// Singleton instance
let _provider: EmbeddingProvider | null = null;

export function getEmbeddingProvider(): EmbeddingProvider {
  if (!_provider) _provider = new KeywordEmbeddingProvider();
  return _provider;
}
