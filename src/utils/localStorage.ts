/**
 * Typed wrappers around window.localStorage with JSON serialization.
 * Returns null on missing keys or parse errors instead of throwing.
 */

export function getItem<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function setItem<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage may be full (QuotaExceededError) or unavailable in private mode
  }
}

export function removeItem(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Unavailable in some sandboxed contexts
  }
}

export function clearStorage(): void {
  try {
    window.localStorage.clear();
  } catch {
    // Unavailable in some sandboxed contexts
  }
}
