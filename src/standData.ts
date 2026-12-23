import { requestFollowupDigest as clientRequestFollowupDigest } from './client/digestClient';
import { parseFollowupDigest as clientParseFollowupDigest } from './client/digestParser';
import { createStandClient as clientCreateStandClient } from './client/followupClient';
import {
  calendarDate as clientCalendarDate,
  isBrojsHost as clientIsBrojsHost,
  resolveApiBaseUrl as clientResolveApiBaseUrl,
  resolveSourceRef as clientResolveSourceRef,
  sourceHref as clientSourceHref,
} from './client/sourceLinks';
import {
  DEFAULT_BROJS_API_BASE as CLIENT_DEFAULT_BROJS_API_BASE,
  SESSION_STORAGE_KEY as CLIENT_SESSION_STORAGE_KEY,
  TEAM_TIME_ZONE as CLIENT_TEAM_TIME_ZONE,
} from './client/types';

export type {
  FollowupData,
  RequestFollowupDigestOptions,
  RequestFollowupDigestParams,
  SetQuestionStatusCommand,
  SourceLinkRecord,
  StandClientOptions,
} from './client/types';

export const DEFAULT_BROJS_API_BASE = CLIENT_DEFAULT_BROJS_API_BASE;
export const SESSION_STORAGE_KEY = CLIENT_SESSION_STORAGE_KEY;
export const TEAM_TIME_ZONE = CLIENT_TEAM_TIME_ZONE;
export const calendarDate = clientCalendarDate;
export const isBrojsHost = clientIsBrojsHost;
export const resolveApiBaseUrl = clientResolveApiBaseUrl;
export const resolveSourceRef = clientResolveSourceRef;
export const sourceHref = clientSourceHref;
export const parseFollowupDigest = clientParseFollowupDigest;
export const createStandClient = clientCreateStandClient;
export const requestFollowupDigest = clientRequestFollowupDigest;
