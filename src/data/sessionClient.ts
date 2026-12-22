import { isRecord } from './parsers';
import { isCrossOrigin, resolveApiBaseUrl } from './sourceLinks';
import { SESSION_STORAGE_KEY, type StandClientOptions } from './types';

export class SessionExpired extends Error {}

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

export function createSessionTransport(options: StandClientOptions) {
  const fetcher: typeof fetch = options.fetcher ?? ((...args) => fetch(...args));
  const apiBase = resolveApiBaseUrl(options.apiBaseUrl);
  const crossOrigin = isCrossOrigin(apiBase);

  let unauthorized = false;
  let session: Promise<void> | undefined;
  let memorySessionToken: string | null = null;
  let tokenPersistedInStorage = false;

  function getSessionToken(): string | null {
    const { available, token: stored } = readStoredToken();
    if (stored) {
      if (stored !== memorySessionToken) unauthorized = false;
      memorySessionToken = stored;
      tokenPersistedInStorage = true;
      return stored;
    }
    if (available && tokenPersistedInStorage) {
      memorySessionToken = null;
      tokenPersistedInStorage = false;
    }
    return memorySessionToken;
  }

  function saveSessionToken(token: string): void {
    memorySessionToken = token;
    tokenPersistedInStorage = writeStoredToken(token);
  }

  function resetUnauthorized(): void {
    unauthorized = false;
  }

  async function request(
    subpath: string,
    params: { signal?: AbortSignal; body?: object } = {},
  ): Promise<unknown> {
    const url = `${apiBase}${subpath}`;
    const token = getSessionToken();
    const headers: Record<string, string> = {};
    if (token) headers['X-Replica-Session'] = token;
    if (params.body !== undefined) headers['Content-Type'] = 'application/json';

    const init: RequestInit = {
      credentials: crossOrigin ? 'include' : 'same-origin',
      cache: 'no-store',
      signal: params.signal,
    };
    if (Object.keys(headers).length > 0) init.headers = headers;
    if (params.body !== undefined) {
      init.method = 'POST';
      init.body = JSON.stringify(params.body);
    }

    const response = await fetcher(url, init);
    if (response.status === 401) {
      if (!options.hostSession) session = undefined;
      if (!unauthorized && !params.signal?.aborted) {
        unauthorized = true;
        options.onUnauthorized?.();
      }
      throw new SessionExpired('Сессия истекла. Войдите снова.');
    }
    if (!response.ok) {
      let detail = '';
      try {
        const errPayload = await response.json();
        if (isRecord(errPayload) && typeof errPayload.detail === 'string') {
          detail = errPayload.detail;
        }
      } catch {
        // Ignore non-JSON error body.
      }
      throw new Error(
        detail
          ? `${detail} (HTTP ${response.status})`
          : `Не удалось загрузить ${url} (HTTP ${response.status}).`,
      );
    }
    try {
      return await response.json();
    } catch {
      throw new Error(`Сервер вернул не JSON для ${url}. Проверьте настройку /api.`);
    }
  }

  function ensureSession(): Promise<void> {
    if (options.hostSession) return Promise.resolve();
    if (!session) {
      session = request('/session')
        .then((value) => {
          if (!isRecord(value) || value.ok !== true) {
            throw new Error('Не удалось создать сессию.');
          }
          if (typeof value.sessionToken === 'string' && value.sessionToken.length > 0) {
            saveSessionToken(value.sessionToken);
          }
          resetUnauthorized();
        })
        .catch((error: unknown) => {
          session = undefined;
          throw error;
        });
    }
    return session;
  }

  function resetSession(): void {
    unauthorized = false;
    session = undefined;
  }

  return { apiBase, request, ensureSession, resetUnauthorized, resetSession };
}
