export type TaskStatus = 'todo' | 'in_progress' | 'done';
export type AssignmentState = 'pending' | 'accepted' | 'rejected';
export type QuestionStatus = 'open' | 'closed';
export type FollowupUrgency = 'overdue' | 'soon' | 'normal';

export type UnconfirmedTaskItem = {
  task: Task;
  assignmentState: 'pending' | 'rejected';
  urgency: FollowupUrgency;
};

export type SourceRef = {
  meetingId: string;
  segmentId: string;
};

export type MeetingSummary = {
  id: string;
  title: string;
};

export type FollowupHorizon = 'today' | '7d' | '14d' | 'all';

export type Task = {
  id: string;
  meetingId: string;
  meetingTitle?: string;
  runId?: string;
  segmentId?: string;
  title: string;
  assignee?: string | null;
  assigneeUserId?: string | null;
  dueDate?: string | null;
  rejectionReason?: string | null;
  archived?: boolean;
  status: TaskStatus;
  assignmentState?: AssignmentState | null;
  revision?: number;
  source?: SourceRef | null;
};

export type Question = {
  id: string;
  meetingId: string;
  meetingTitle?: string;
  runId?: string;
  segmentId?: string;
  text: string;
  status: QuestionStatus;
  answer?: string | null;
  closedAt?: string | null;
  closedBy?: string | null;
  revision?: number;
  source?: SourceRef | null;
};

export type DigestRef = {
  kind: 'task' | 'question';
  id: string;
  meetingId: string;
};

export type DigestBullet = {
  text: string;
  ref?: DigestRef | null;
};

export type DigestMode = 'live' | 'manual' | 'fallback';

export type DigestAgentMeta = {
  model?: string;
  attempts: number;
  repairs: number;
  durationMs: number;
  tokens?: {
    prompt: number;
    completion: number;
    total: number;
  };
};

export type FollowupDigest = {
  scopeTitle: string;
  asOfDate: string;
  headline: string;
  highlights: DigestBullet[];
  risks: DigestBullet[];
  nextSteps: DigestBullet[];
  shareText: string;
  mode: DigestMode;
  fallbackReason?: string;
  savedAt?: string;
  agentMeta?: DigestAgentMeta;
};
