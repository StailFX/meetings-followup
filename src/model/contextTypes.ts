import type {
  FollowupData,
  RequestFollowupDigestParams,
  SetQuestionStatusCommand,
} from '../client/types';
import type { DemoPlan } from './demoPlan';
import type { FollowupDigest, MeetingSummary, Question, Task } from './types';

export type FollowupServices = {
  listMeetings?: (signal?: AbortSignal) => Promise<readonly MeetingSummary[]>;
  listTasks: (signal?: AbortSignal) => Promise<readonly Task[]>;
  listQuestions: (signal?: AbortSignal) => Promise<readonly Question[]>;
  setQuestionStatus: (command: SetQuestionStatusCommand) => Promise<Question>;
  getLatestDigest?: (meetingId: string | null) => Promise<FollowupDigest | null>;
  generateDigest?: (params: RequestFollowupDigestParams) => Promise<FollowupDigest>;
  subscribe?: (entity: 'task' | 'question' | 'run', onChange: () => void) => () => void;
};

export type FollowupAuthUser = {
  id?: string;
  name?: string;
  email?: string;
};

export type FollowupAuth = {
  role: 'owner' | 'lead' | 'member' | 'viewer';
  user?: FollowupAuthUser;
  team?: { id: string };
  permissions?: readonly string[];
};

export type FollowupAppConfig = {
  workspaceName?: string;
  defaultTimezone?: string;
  defaultProvider?: 'deterministic' | 'gigachat';
  freeLimit?: number;
  teamLimit?: number;
  teamPrice?: number;
  upcomingDays?: number;
};

export type FollowupBilling = {
  plan: DemoPlan;
  monthlyRunsUsed: number;
  monthlyRunsLimit: number;
};

export type FollowupContext = {
  auth?: FollowupAuth;
  appConfig?: FollowupAppConfig;
  billing?: FollowupBilling;
  route?: string;
  actor?: string;
  onUnauthorized?: () => void;
  basePath?: string;
  asOfDate?: string;
  navigate?: (path: string) => void;
  embedded?: boolean;
  signal?: AbortSignal;
  services?: FollowupServices;
  mode?: 'demo' | 'stand';
  sandbox?: boolean;
  badgeLabel?: string;
  apiBaseUrl?: string;
  protocolHref?: string;
  boardHref?: string;
  flags?: {
    monetization?: boolean;
    aiParse?: boolean;
    agenda?: boolean;
    auth?: boolean;
  };
};

export type FollowupViewProps = {
  context?: FollowupContext;
  standData?: FollowupData;
  standRefreshing?: boolean;
  isStand?: boolean;
  aiParseEnabled?: boolean;
  explicitUsedRunsCount?: number;
  onRefresh?: () => void;
  onStandQuestionStatus?: (command: SetQuestionStatusCommand) => Promise<Question>;
  onStandQuestionUpdated?: (question: Question) => void;
  onStandDigest?: (params: RequestFollowupDigestParams) => Promise<FollowupDigest>;
};

export type ScreenProps = {
  mode?: 'demo' | 'stand';
  context?: FollowupContext;
  monetizationEnabled?: boolean;
  aiParseEnabled?: boolean;
  usedRunsCount?: number;
};
