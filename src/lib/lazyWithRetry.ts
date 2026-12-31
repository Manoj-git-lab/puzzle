import { ComponentType, lazy, LazyExoticComponent } from 'react';

const RELOAD_FLAG_KEY = 'routeriddle_chunk_reload_v1';

export function isChunkLoadError(error: unknown): boolean {
  const message =
    error instanceof Error
      ? `${error.name} ${error.message}`
      : typeof error === 'string'
        ? error
        : '';
  return /Failed to fetch dynamically imported module|Importing a module script failed|Loading chunk \d+ failed|ChunkLoadError/i.test(
    message
  );
}

/**
 * Triggers a single safe page reload when a lazy-loaded module becomes stale
 * (for example after a dev server restart or new deployment).
 * Returns true if a reload was initiated.
 */
export function attemptChunkReloadOnce(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (window.sessionStorage.getItem(RELOAD_FLAG_KEY) === '1') {
      return false;
    }
    window.sessionStorage.setItem(RELOAD_FLAG_KEY, '1');
    window.location.reload();
    return true;
  } catch {
    return false;
  }
}

export function clearChunkReloadFlag(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(RELOAD_FLAG_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function lazyWithRetry<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>
): LazyExoticComponent<T> {
  return lazy(async () => {
    try {
      const mod = await factory();
      clearChunkReloadFlag();
      return mod;
    } catch (firstError) {
      if (!isChunkLoadError(firstError)) {
        throw firstError;
      }
      // Retry once after a short delay for transient network / restart blips
      await new Promise((resolve) => window.setTimeout(resolve, 350));
      try {
        const mod = await factory();
        clearChunkReloadFlag();
        return mod;
      } catch (retryError) {
        if (isChunkLoadError(retryError) && attemptChunkReloadOnce()) {
          // Hold suspense cleanly while the page refreshes
          return new Promise<{ default: T }>(() => {});
        }
        throw retryError;
      }
    }
  });
}
