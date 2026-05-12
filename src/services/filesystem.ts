import { db, updateWorkspace } from './persistence';

const IGNORED_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', 'coverage', '.next', 'vendor', '.cache', 'out'
]);

const IGNORED_FILES = new Set([
  'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml', '.DS_Store'
]);

const SUPPORTED_EXTS = new Set([
  '.md', '.txt', '.ts', '.tsx', '.js', '.jsx', '.json', '.yaml', '.yml', '.html', '.css', '.py'
]);

// 1MB limit for text indexing
const MAX_FILE_SIZE = 1024 * 1024;

export async function requestDirectoryAccess(): Promise<FileSystemDirectoryHandle | null> {
  try {
    if (!('showDirectoryPicker' in window)) {
      throw new Error("File System Access API is not supported in this browser.");
    }
    // @ts-ignore
    const handle = await window.showDirectoryPicker({ mode: 'read' });
    return handle;
  } catch (err) {
    console.error("Directory access denied or cancelled", err);
    return null;
  }
}

export async function verifyDirectoryAccess(handle: FileSystemDirectoryHandle): Promise<boolean> {
  try {
    // @ts-ignore
    const permission = await handle.queryPermission({ mode: 'read' });
    if (permission === 'granted') return true;
    
    // @ts-ignore
    const request = await handle.requestPermission({ mode: 'read' });
    return request === 'granted';
  } catch (err) {
    console.error("Failed to verify directory access", err);
    return false;
  }
}

function getExtension(filename: string) {
  const lastDot = filename.lastIndexOf('.');
  return lastDot !== -1 ? filename.slice(lastDot).toLowerCase() : '';
}

function shouldIgnore(name: string, isDir: boolean): boolean {
  if (name.startsWith('.') && name !== '.git' && name !== '.next') {
    // Ignore hidden files/dirs by default except specific ones if needed, but usually we ignore them all
    return true; 
  }
  if (isDir) {
    return IGNORED_DIRS.has(name);
  } else {
    if (IGNORED_FILES.has(name)) return true;
    const ext = getExtension(name);
    // Ignore if not supported extension
    if (!SUPPORTED_EXTS.has(ext)) return true;
    return false;
  }
}

export interface SyncProgress {
  totalFiles: number;
  indexedCount: number;
  skippedCount: number;
  currentFile: string;
}

export async function* walkDirectory(
  dirHandle: FileSystemDirectoryHandle, 
  path = ''
): AsyncGenerator<{ file: File; path: string }> {
  // @ts-ignore
  for await (const entry of dirHandle.values()) {
    if (shouldIgnore(entry.name, entry.kind === 'directory')) {
      continue;
    }
    
    const entryPath = path ? `${path}/${entry.name}` : entry.name;
    
    if (entry.kind === 'directory') {
      yield* walkDirectory(entry as FileSystemDirectoryHandle, entryPath);
    } else if (entry.kind === 'file') {
      const fileHandle = entry as FileSystemFileHandle;
      const file = await fileHandle.getFile();
      if (file.size <= MAX_FILE_SIZE) {
        yield { file, path: entryPath };
      }
    }
  }
}
