/**
 * Device capability detection for LocalDoc AI.
 * Detects WebGPU, SIMD, WASM threads, OPFS, and system resources.
 */

import type { DeviceCapabilities } from '@/shared/types';

let _cached: DeviceCapabilities | null = null;

export async function detectCapabilities(): Promise<DeviceCapabilities> {
  if (_cached) return _cached;

  const webgpu = await checkWebGPU();
  const simd = checkSIMD();
  const sharedArrayBuffer = typeof SharedArrayBuffer !== 'undefined';
  const opfs = await checkOPFS();
  const threads = navigator.hardwareConcurrency || 4;
  const memory = (navigator as any).deviceMemory ?? 4; // GB, Chrome-only

  _cached = { webgpu, simd, sharedArrayBuffer, opfs, threads, memory };
  return _cached;
}

async function checkWebGPU(): Promise<boolean> {
  try {
    if (!('gpu' in navigator)) return false;
    const adapter = await (navigator as any).gpu.requestAdapter();
    return adapter !== null;
  } catch {
    return false;
  }
}

function checkSIMD(): boolean {
  try {
    return WebAssembly.validate(
      new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11])
    );
  } catch {
    return false;
  }
}

async function checkOPFS(): Promise<boolean> {
  try {
    if (!('storage' in navigator)) return false;
    const root = await navigator.storage.getDirectory();
    return root !== null;
  } catch {
    return false;
  }
}

/** Format bytes to human-readable string. */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(i > 1 ? 1 : 0)} ${sizes[i]}`;
}
