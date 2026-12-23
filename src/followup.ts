import { getFollowup as modelGetFollowup } from './model/classify';
import {
  appHref as modelAppHref,
  isIsoDate as modelIsIsoDate,
  sourcePath as modelSourcePath,
  taskPath as modelTaskPath,
  todayIsoDate as modelTodayIsoDate,
} from './model/dates';
import { buildLocalDigest as modelBuildLocalDigest } from './model/localDigest';

export type { FollowupSummary } from './model/classify';
export type {
  AssignmentState,
  DigestAgentMeta,
  DigestBullet,
  DigestMode,
  DigestRef,
  FollowupDigest,
  FollowupHorizon,
  FollowupUrgency,
  MeetingSummary,
  Question,
  QuestionStatus,
  SourceRef,
  Task,
  TaskStatus,
  UnconfirmedTaskItem,
} from './model/types';

export const appHref = modelAppHref;
export const isIsoDate = modelIsIsoDate;
export const sourcePath = modelSourcePath;
export const taskPath = modelTaskPath;
export const todayIsoDate = modelTodayIsoDate;
export const getFollowup = modelGetFollowup;
export const buildLocalDigest = modelBuildLocalDigest;
