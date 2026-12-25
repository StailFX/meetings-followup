import { isBrojsHost as isUiBrojsHost } from '@replica/ui/runtime';
import { appHref, sourcePath } from '../model/dates';
import type { SourceRef } from '../model/types';
import { DEFAULT_BROJS_API_BASE, TEAM_TIME_ZONE, type SourceLinkRecord } from './types';

export function isBrojsHost(hostname?: string): boolean {
  return isUiBrojsHost(hostname);
}

export function resolveApiBaseUrl(apiBaseUrl?: string, hostname?: string): string {
  const fallback = isBrojsHost(hostname) ? DEFAULT_BROJS_API_BASE : '/api';
  if (!apiBaseUrl || /[\u0000-\u001f\u007f]/.test(apiBaseUrl)) return fallback;
  const trimmed = apiBaseUrl.trim();
  if (
    !trimmed ||
    /\s/.test(trimmed) ||
    trimmed.includes('\\') ||
    /[?#]/.test(trimmed) ||
    trimmed.includes('..') ||
    /%2e%2e/i.test(trimmed)
  ) {
    return fallback;
  }
  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//')) return fallback;
    return trimmed.replace(/\/+$/, '') || '/';
  }
  try {
    const parsed = new URL(trimmed);
    if ((parsed.protocol !== 'https:' && parsed.protocol !== 'http:') || parsed.username || parsed.password) {
      return fallback;
    }
    return `${parsed.origin}${parsed.pathname.replace(/\/+$/, '')}`;
  } catch {
    return fallback;
  }
}

export function isCrossOrigin(apiBase: string): boolean {
  if (!/^https?:\/\//i.test(apiBase)) return false;
  if (typeof window === 'undefined' || !window.location?.origin) return true;
  try {
    return new URL(apiBase, window.location.href).origin !== window.location.origin;
  } catch {
    return true;
  }
}

export function calendarDate(now: Date, timeZone = TEAM_TIME_ZONE): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const part = (type: string) => parts.find((value) => value.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

export function resolveSourceRef(record: SourceLinkRecord): SourceRef | null {
  if (record.source && record.source.meetingId && record.source.segmentId) {
    return record.source;
  }
  if (record.meetingId && record.segmentId && !record.runId) {
    return { meetingId: record.meetingId, segmentId: record.segmentId };
  }
  return null;
}

export function sourceHref(
  record: SourceLinkRecord,
  options?: { basePath?: string; standaloneBrojs?: boolean },
): string | null {
  const ref = resolveSourceRef(record);
  if (ref) {
    const route = sourcePath(ref);
    const standalone = options?.standaloneBrojs ?? isBrojsHost();
    if (standalone) {
      return `/meetings-intake#${route}`;
    }
    return appHref(options?.basePath, route);
  }
  if (record.runId && record.segmentId) {
    return `/?${new URLSearchParams({ runId: record.runId, segmentId: record.segmentId })}`;
  }
  return null;
}
