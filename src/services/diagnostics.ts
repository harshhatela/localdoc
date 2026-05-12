import { platform } from '@/platform';
import { indexingManager } from '@/services/background/indexingManager';

export interface PerformanceMetrics {
  retrievalLatency: number;
  lastRetrievalType: string;
  indexedCount: number;
  workerActive: boolean;
  dbSize: string;
}

/**
 * Lightweight diagnostics state for developer mode.
 */
class DiagnosticsService {
  private metrics: PerformanceMetrics = {
    retrievalLatency: 0,
    lastRetrievalType: 'none',
    indexedCount: 0,
    workerActive: false,
    dbSize: 'Unknown'
  };

  private listeners = new Set<(metrics: PerformanceMetrics) => void>();

  addListener(cb: (metrics: PerformanceMetrics) => void) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  updateMetrics(updates: Partial<PerformanceMetrics>) {
    this.metrics = { ...this.metrics, ...updates };
    this.listeners.forEach(cb => cb(this.metrics));
  }

  getMetrics() {
    return this.metrics;
  }

  // Instrumentation helpers
  async measureRetrieval<T>(type: string, fn: () => Promise<T>): Promise<T> {
    const start = performance.now();
    try {
      const res = await fn();
      this.updateMetrics({ 
        retrievalLatency: performance.now() - start,
        lastRetrievalType: type
      });
      return res;
    } catch (e) {
      this.updateMetrics({ lastRetrievalType: `${type} (failed)` });
      throw e;
    }
  }
}

export const diagnostics = new DiagnosticsService();
