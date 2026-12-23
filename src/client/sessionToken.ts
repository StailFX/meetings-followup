import { SESSION_STORAGE_KEY } from './types';

function readStoredToken(): { available: boolean; token: string | null } {
  try {
    if (typeof sessionStorage === 'undefined') {
      return { available: false, token: null };
    }
    return { available: true, token: sessionStorage.getItem(SESSION_STORAGE_KEY) };
  } catch {
    return { available: false, token: null };
  }
}

function writeStoredToken(token: string): boolean {
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(SESSION_STORAGE_KEY, token);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function createSessionTokenStore(onTokenChanged: () => void) {
  let memoryToken: string | null = null;
  let persistedInStorage = false;

  return {
    get(): string | null {
      const { available, token: stored } = readStoredToken();
      if (stored) {
        if (stored !== memoryToken) onTokenChanged();
        memoryToken = stored;
        persistedInStorage = true;
        return stored;
      }
      if (available && persistedInStorage) {
        memoryToken = null;
        persistedInStorage = false;
      }
      return memoryToken;
    },
    save(token: string): void {
      memoryToken = token;
      persistedInStorage = writeStoredToken(token);
    },
    clear(): void {
      memoryToken = null;
      persistedInStorage = false;
      try {
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.removeItem(SESSION_STORAGE_KEY);
        }
      } catch {
        // Ignore restricted storage.
      }
    },
  };
}
