import { BrowserPlatform } from './browser';
import { TauriPlatform } from './tauri';
import { PlatformInterface } from './types';

let _platform: PlatformInterface | null = null;

/**
 * Get the current platform implementation.
 * Detects Tauri environment automatically.
 */
export function getPlatform(): PlatformInterface {
  if (_platform) return _platform;

  // @ts-ignore - Tauri injects __TAURI_INTERNALS__ or similar
  const isTauri = !!(window as any).__TAURI_INTERNALS__ || !!(window as any).__TAURI__;

  if (isTauri) {
    _platform = new TauriPlatform();
  } else {
    _platform = new BrowserPlatform();
  }

  return _platform;
}

export const platform = getPlatform();
export * from './types';
