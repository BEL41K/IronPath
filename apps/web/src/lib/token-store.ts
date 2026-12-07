/**
 * Access token storage. MVP limitation (SPEC §8): the JWT lives in localStorage, so any XSS could
 * read it; production would use an httpOnly cookie set by the gateway.
 */
const KEY = 'ironpath.accessToken';
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

export const tokenStore = {
  get(): string | null {
    return localStorage.getItem(KEY);
  },
  set(token: string): void {
    localStorage.setItem(KEY, token);
    notify();
  },
  clear(): void {
    if (localStorage.getItem(KEY) === null) return;
    localStorage.removeItem(KEY);
    notify();
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    const onStorage = (event: StorageEvent) => {
      if (event.key === KEY) listener();
    };
    window.addEventListener('storage', onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener('storage', onStorage);
    };
  },
};
