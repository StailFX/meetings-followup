import type { DigestAgentMeta, DigestBullet, DigestRef, FollowupDigest } from '../domain/types';
import { isRecord } from './parsers';

function isDigestRef(value: unknown): value is DigestRef {
  return isRecord(value)
    && (value.kind === 'task' || value.kind === 'question')
    && typeof value.id === 'string'
    && typeof value.meetingId === 'string';
}

function isDigestBullet(value: unknown): value is DigestBullet {
  return isRecord(value)
    && typeof value.text === 'string'
    && (value.ref === undefined || value.ref === null || isDigestRef(value.ref));
}

function isDigestMode(value: unknown): value is FollowupDigest['mode'] {
  return value === 'live' || value === 'manual' || value === 'fallback';
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function parseDigestAgentMeta(value: unknown): DigestAgentMeta | undefined {
  if (
    !isRecord(value)
    || !isFiniteNumber(value.attempts)
    || !isFiniteNumber(value.repairs)
    || !isFiniteNumber(value.durationMs)
  ) {
    return undefined;
  }
  if (value.model !== undefined && typeof value.model !== 'string') {
    return undefined;
  }
  let tokens: DigestAgentMeta['tokens'];
  if (value.tokens !== undefined) {
    if (
      !isRecord(value.tokens)
      || !isFiniteNumber(value.tokens.prompt)
      || !isFiniteNumber(value.tokens.completion)
      || !isFiniteNumber(value.tokens.total)
    ) {
      return undefined;
    }
    tokens = {
      prompt: value.tokens.prompt,
      completion: value.tokens.completion,
      total: value.tokens.total,
    };
  }
  return {
    ...(typeof value.model === 'string' ? { model: value.model } : {}),
    attempts: value.attempts,
    repairs: value.repairs,
    durationMs: value.durationMs,
    ...(tokens ? { tokens } : {}),
  };
}

export function parseFollowupDigest(payload: unknown): FollowupDigest {
  if (
    !isRecord(payload)
    || typeof payload.scopeTitle !== 'string'
    || typeof payload.asOfDate !== 'string'
    || typeof payload.headline !== 'string'
    || typeof payload.shareText !== 'string'
    || !isDigestMode(payload.mode)
    || !Array.isArray(payload.highlights)
    || !Array.isArray(payload.risks)
    || !Array.isArray(payload.nextSteps)
    || !payload.highlights.every(isDigestBullet)
    || !payload.risks.every(isDigestBullet)
    || !payload.nextSteps.every(isDigestBullet)
  ) {
    throw new Error('Некорректный ответ /api/followup/digest.');
  }

  const agentMeta = parseDigestAgentMeta(payload.agentMeta);

  return {
    scopeTitle: payload.scopeTitle,
    asOfDate: payload.asOfDate,
    headline: payload.headline,
    highlights: payload.highlights,
    risks: payload.risks,
    nextSteps: payload.nextSteps,
    shareText: payload.shareText,
    mode: payload.mode,
    ...(typeof payload.fallbackReason === 'string' ? { fallbackReason: payload.fallbackReason } : {}),
    ...(typeof payload.savedAt === 'string' ? { savedAt: payload.savedAt } : {}),
    ...(agentMeta ? { agentMeta } : {}),
  };
}
