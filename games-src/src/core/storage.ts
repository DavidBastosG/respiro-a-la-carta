const PREFIX = 'pwagames:';

export function load<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function save(key: string, value: unknown): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Storage may be unavailable (private mode, quota); the games still work.
  }
}

export function loadRaw(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function remove(key: string): void {
  try {
    localStorage.removeItem(PREFIX + key);
  } catch {
    // Ignore, see save().
  }
}

let asked = false;

/**
 * Asks the browser to keep this site's storage when it runs short of space, instead of treating it as a cache
 * it may clear. Worth asking once there is something to lose (a best time); browsers that ask the player
 * (Firefox) then do so at a moment when the question makes sense.
 */
export function keepStorage(): void {
  if (asked) return;
  asked = true;
  try {
    void navigator.storage
      ?.persisted?.()
      .then((kept) => kept || navigator.storage.persist?.())
      .catch(() => {});
  } catch {
    // No storage manager: nothing to ask.
  }
}
