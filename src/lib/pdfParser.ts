// All PDF parsing runs in-browser using pdfjs-dist — no server, no upload
import * as pdfjsLib from 'pdfjs-dist';
import workerSrc from 'pdfjs-dist/build/pdf.worker.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;

export interface ParsedDocument {
  name: string;
  totalPages: number;
  wordCount: number;
  text: string;
  chunks: string[];
}

export async function parsePDF(file: File): Promise<ParsedDocument> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

  let fullText = '';
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items
  .filter((item) => 'str' in item)
  .map((item) => (item as { str: string }).str)
  .join(' ');
    fullText += `\n[Page ${i}]\n${pageText}`;
  }

  const chunks = chunkText(fullText, 800, 100);
  const wordCount = fullText.split(/\s+/).filter(Boolean).length;

  return {
    name: file.name,
    totalPages: pdf.numPages,
    wordCount,
    text: fullText,
    chunks,
  };
}

export async function parseTextFile(file: File): Promise<ParsedDocument> {
  const text = await file.text();
  const chunks = chunkText(text, 800, 100);
  const wordCount = text.split(/\s+/).filter(Boolean).length;
  return {
    name: file.name,
    totalPages: 1,
    wordCount,
    text,
    chunks,
  };
}

function chunkText(text: string, chunkSize: number, overlap: number): string[] {
  const words = text.split(/\s+/);
  const chunks: string[] = [];
  for (let i = 0; i < words.length; i += chunkSize - overlap) {
    chunks.push(words.slice(i, i + chunkSize).join(' '));
    if (i + chunkSize >= words.length) break;
  }
  return chunks;
}

export function findRelevantChunks(chunks: string[], query: string, topK = 4): string[] {
  const queryWords = new Set(
    query.toLowerCase().split(/\s+/).filter((w) => w.length > 3)
  );

  const scored = chunks.map((chunk) => {
    const chunkLower = chunk.toLowerCase();
    let score = 0;
    queryWords.forEach((word) => {
      const matches = (chunkLower.match(new RegExp(word, 'g')) || []).length;
      score += matches;
    });
    return { chunk, score };
  });

  const relevant = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
    .filter((item) => item.score > 0)
    .map((item) => item.chunk);

  // Fallback to first chunks if no keyword matches
  return relevant.length > 0 ? relevant : chunks.slice(0, 3);
}