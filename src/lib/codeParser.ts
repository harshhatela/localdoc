import type { DBDocumentChunk } from '@/services/persistence';

export interface CodeChunk {
  text: string;
  loc: { startLine: number; endLine: number };
  symbolName?: string;
  chunkType: 'text' | 'function' | 'class' | 'interface' | 'module';
  dependencies?: string[]; // Extracted imports/calls
}

export interface CodeMetadata {
  imports: string[];
  exports: string[];
}

/**
 * Lightweight regex-based code chunker.
 * Identifies functions, classes, and top-level exports to preserve semantic boundaries.
 */
export async function chunkCodeFile(code: string, ext: string): Promise<{ chunks: CodeChunk[], metadata: CodeMetadata }> {
  const lines = code.split('\n');
  const chunks: CodeChunk[] = [];
  const metadata: CodeMetadata = { imports: [], exports: [] };
  
  if (lines.length === 0) return { chunks, metadata };

  // Extraction of imports/exports
  if (ext === '.ts' || ext === '.tsx' || ext === '.js' || ext === '.jsx') {
    metadata.imports = [...code.matchAll(/import\s+(?:(?:[\w\s{},*]+)\s+from\s+)?['"]([^'"]+)['"]/g)].map(m => m[1]);
    metadata.exports = [...code.matchAll(/export\s+(?:default\s+)?(?:const|function|class|interface|type)\s+([a-zA-Z0-9_]+)/g)].map(m => m[1]);
  } else if (ext === '.py') {
    metadata.imports = [...code.matchAll(/(?:from\s+([\w.]+)\s+)?import\s+([\w, ]+)/g)].map(m => m[1] || m[2]);
  }

  // For Markdown or plain text, fallback to semantic text chunking
  if (ext === '.md' || ext === '.txt') {
    return { chunks: chunkText(code), metadata };
  }

  // Very naive lightweight regex chunker for TS/JS/Python
  let currentChunkLines: string[] = [];
  let currentStart = 1;
  let currentSymbol: string | undefined;
  let currentType: CodeChunk['chunkType'] = 'text';

  // State
  let inBlock = false;
  let blockBraceCount = 0;
  
  const flushChunk = (endLine: number) => {
    if (currentChunkLines.length > 0) {
      const text = currentChunkLines.join('\n').trim();
      if (text.length > 20) { // Ignore tiny empty chunks
        chunks.push({
          text,
          loc: { startLine: currentStart, endLine },
          symbolName: currentSymbol,
          chunkType: currentType
        });
      }
      currentChunkLines = [];
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineNum = i + 1;
    
    // Check for block boundaries
    if (ext === '.ts' || ext === '.tsx' || ext === '.js' || ext === '.jsx') {
      // Very basic TS/JS heuristic
      const functionMatch = line.match(/(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s+([a-zA-Z0-9_]+)\s*\(/);
      const arrowMatch = line.match(/(?:export\s+)?const\s+([a-zA-Z0-9_]+)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[a-zA-Z0-9_]+)\s*=>/);
      const classMatch = line.match(/(?:export\s+)?class\s+([a-zA-Z0-9_]+)/);
      const interfaceMatch = line.match(/(?:export\s+)?interface\s+([a-zA-Z0-9_]+)/);

      const symbolMatch = functionMatch || arrowMatch || classMatch || interfaceMatch;

      if (!inBlock && symbolMatch) {
        flushChunk(lineNum - 1);
        currentStart = lineNum;
        currentSymbol = symbolMatch[1];
        if (classMatch) currentType = 'class';
        else if (interfaceMatch) currentType = 'interface';
        else currentType = 'function';
        inBlock = true;
      }

      currentChunkLines.push(line);
      
      if (inBlock) {
        blockBraceCount += (line.match(/\{/g) || []).length;
        blockBraceCount -= (line.match(/\}/g) || []).length;
        if (blockBraceCount <= 0) {
          flushChunk(lineNum);
          inBlock = false;
          currentStart = lineNum + 1;
          currentSymbol = undefined;
          currentType = 'text';
          blockBraceCount = 0;
        }
      }
    } else if (ext === '.py') {
      // Basic Python heuristic
      const defMatch = line.match(/^(\s*)(?:async\s+)?def\s+([a-zA-Z0-9_]+)\s*\(/);
      const classMatch = line.match(/^(\s*)class\s+([a-zA-Z0-9_]+)/);
      
      const symbolMatch = defMatch || classMatch;

      if (symbolMatch && symbolMatch[1] === '') { // Top level
        flushChunk(lineNum - 1);
        currentStart = lineNum;
        currentSymbol = symbolMatch[2];
        currentType = classMatch ? 'class' : 'function';
      }
      
      currentChunkLines.push(line);
      
      // If we encounter another top-level symbol or end of file, we flush
      if (i < lines.length - 1) {
        const nextLine = lines[i+1];
        if (nextLine.match(/^(?:async\s+)?def\s+|^class\s+/) && currentChunkLines.length > 0) {
          flushChunk(lineNum);
          currentStart = lineNum + 1;
          currentSymbol = undefined;
          currentType = 'text';
        }
      }
    } else {
      // Fallback: chunk by lines (e.g. 50 lines)
      currentChunkLines.push(line);
      if (currentChunkLines.length >= 50) {
        flushChunk(lineNum);
        currentStart = lineNum + 1;
      }
    }
  }

  flushChunk(lines.length);
  return { chunks, metadata };
}

// Fallback chunker for markdown/text
function chunkText(text: string): CodeChunk[] {
  // Simple token-based splitting (roughly)
  const paragraphs = text.split(/\n\s*\n/);
  const chunks: CodeChunk[] = [];
  let currentStart = 1;

  for (const para of paragraphs) {
    const linesCount = para.split('\n').length;
    chunks.push({
      text: para,
      loc: { startLine: currentStart, endLine: currentStart + linesCount - 1 },
      chunkType: 'text'
    });
    currentStart += linesCount + 1;
  }
  return chunks;
}
