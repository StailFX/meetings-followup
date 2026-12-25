import { isRecord } from './parsers';
import { createSessionTokenStore } from './sessionToken';
import { isCrossOrigin, resolveApiBaseUrl } from './sourceLinks';
import type { StandClientOptions } from './types';

export class SessionExpired extends Error {}

async function readErrorMessage(response: Response, url: string): Promise<string> {
  try {
    const errPayload = await response.json();
    if (isRecord(errPayload) && typeof errPayload.detail === 'string' && errPayload.detail) {
      return `${errPayload.detail} (HTTP ${response.status})`;
    }
  } catch {
    // Ignore non-JSON error body.
  }
  return `Не удалось загрузить ${url} (HTTP ${response.status}).`;
}

export function createSessionTransport(options: StandClientOptions) {
  const fetcher: typeof fetch = options.fetcher ?? ((...args) => fetch(...args));
  const apiBase = resolveApiBaseUrl(options.apiBaseUrl);
  const crossOrigin = isCrossOrigin(apiBase);

  let unauthorized = false;
  let session: Promise<void> | undefined;
  const resetUnauthorized = () => { unauthorized = false; };
  const tokenStore = createSessionTokenStore(resetUnauthorized);

  const notifyUnauthorized = () => {
    if (unauthorized) return;
    unauthorized = true;
    options.onUnauthorized?.();
  };

  async function request(
    subpath: string,
    params: { signal?: AbortSignal; body?: object } = {},
  ): Promise<unknown> {
    const url = `${apiBase}${subpath}`;
    const token = tokenStore.get();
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
      if (!options.hostSession) { session = undefined; tokenStore.clear(); }
      if (!params.signal?.aborted) notifyUnauthorized();
      throw new SessionExpired('Сессия истекла. Войдите снова.');
    }
    if (!response.ok) throw new Error(await readErrorMessage(response, url));
    try { return await response.json(); }
    catch { throw new Error(`Сервер вернул не JSON для ${url}. Проверьте настройку /api.`); }
  }

  function ensureSession(): Promise<void> {
    if (options.hostSession) return Promise.resolve();
    if (!session) {
      session = request('/session')
        .then((value) => {
          if (!isRecord(value) || value.ok !== true) throw new Error('Не удалось создать сессию.');
          if (value.authenticated === false) {
            tokenStore.clear();
            notifyUnauthorized();
            throw new SessionExpired('Сессия истекла. Войдите снова.');
          }
          if (typeof value.sessionToken === 'string' && value.sessionToken.length > 0) tokenStore.save(value.sessionToken);
          resetUnauthorized();
        })
        .catch((error: unknown) => { session = undefined; throw error; });
    }
    return session;
  }

  function resetSession(): void {
    unauthorized = false;
    session = undefined;
    if (!options.hostSession) tokenStore.clear();
  }

  return { apiBase, request, ensureSession, resetUnauthorized, resetSession };
}

export type SessionTransport = ReturnType<typeof createSessionTransport>;
