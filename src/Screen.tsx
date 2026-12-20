import { ActionPill, Button, ButtonBase, Disclosure, ProgressBar, ReplicaMark, Select, Skeleton, TextArea, TextField } from '@replica/ui';
import { Global } from '@emotion/react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { Provider, useStore } from 'react-redux';
import { resolveBooleanFeature } from './brojsRuntime';
import { DeadlineCalendar } from './DeadlineCalendar';
import demoData from '../fixtures/team_board_sample.json';
import { selectMeetingItems, type DemoPlan } from './demoPlan';
import {
  appHref,
  buildLocalDigest,
  getFollowup,
  sourcePath,
  taskPath,
  todayIsoDate,
  type DigestBullet,
  type FollowupDigest,
  type FollowupHorizon,
  type MeetingSummary,
  type Question,
  type QuestionStatus,
  type Task,
  type UnconfirmedTaskItem,
} from './followup';
import {
  AnswerForm,
  AnswerFormActions,
  AnswerNote,
  Badge,
  BadgeGroup,
  BrandLink,
  ColumnsGrid,
  ColumnStack,
  ContentWrap,
  ControlHint,
  ControlPanel,
  DigestActions,
  DigestBody,
  DigestBulletItem,
  DigestBulletList,
  DigestBulletText,
  DigestCard,
  DigestError,
  DigestFoot,
  DigestGroup,
  DigestGroups,
  DigestGroupTitle,
  DigestHead,
  DigestHeadline,
  DigestHint,
  DigestStatus,
  DigestTitleGroup,
  FilterPillsRow,
  PlanChooser,
  PlanUpgradeBanner,
  RejectionNote,
  ScopeField,
  EmptyText,
  ErrorActions,
  ErrorCard,
  Eyebrow,
  FollowupRoot,
  followupGlobalStyles,
  FooterNote,
  ItemFoot,
  ItemHeading,
  ItemList,
  ItemTitle,
  KpiCard,
  KpiGrid,
  MetaText,
  ModeBadge,
  QuestionItem,
  QuotaLine,
  QuotaMessage,
  ScreenHeader,
  ScreenTitle,
  SectionCard,
  SectionHead,
  SectionTitle,
  SkeletonGrid,
  SkeletonItem,
  SkeletonLabel,
  SkeletonLine,
  SkeletonNum,
  SkeletonTitle,
  SrOnly,
  StandaloneNav,
  StatusPill,
  Subtitle,
  TariffCard,
  TariffPrice,
  TaskItem,
  TopNavActive,
  TopNavGroup,
  TopNavLink,
  UnconfirmedActions,
  UnconfirmedHead,
  UnconfirmedHeading,
  UnconfirmedList,
  UnconfirmedMain,
  UnconfirmedMeta,
  UnconfirmedNote,
  UnconfirmedRow,
  UnconfirmedSection,
  UnconfirmedTitle,
  WarningBanner,
} from './Screen.styles';
import {
  createStandClient,
  isBrojsHost,
  requestFollowupDigest,
  resolveSourceRef,
  sourceHref,
  type FollowupData,
  type RequestFollowupDigestParams,
  type SetQuestionStatusCommand,
  type SourceLinkRecord,
} from './standData';
import {
  clearError,
  createFollowupStore,
  selectBusyQuestionId,
  selectEntitlements,
  selectError,
  selectMeetingSelectionValue,
  selectMeetingScope,
  selectMonetizationEnabled,
  selectPlanId,
  setBusyQuestionId,
  setError,
  setMonetizationEnabled,
  setPlanId,
  setUsedRunsCount,
  type RootState,
  useFollowupDispatch,
  useFollowupSelector,
} from './store';
import { FollowupEmotionProvider } from './theme';

export type FollowupServices = {
  listMeetings?: () => Promise<readonly MeetingSummary[]>;
  listTasks: () => Promise<readonly Task[]>;
  listQuestions: () => Promise<readonly Question[]>;
  setQuestionStatus: (command: SetQuestionStatusCommand) => Promise<Question>;
  getLatestDigest?: (meetingId: string | null) => Promise<FollowupDigest | null>;
  subscribe?: (entity: 'task' | 'question' | 'run', onChange: () => void) => () => void;
};

export type FollowupBilling = {
  plan: DemoPlan;
  monthlyRunsUsed: number;
  monthlyRunsLimit: number;
};

export type FollowupContext = {
  auth?: { role: 'owner' | 'lead' | 'member' | 'viewer'; user?: { id?: string; name?: string } | unknown; permissions?: unknown };
  billing?: FollowupBilling;
  route?: string;
  actor?: string;
  onUnauthorized?: () => void;
  basePath?: string;
  asOfDate?: string;
  navigate?: (path: string) => void;
  embedded?: boolean;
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
  };
};

function readQuestionIdParam(route?: string): string | null {
  const sources = [
    route && route.includes('?') ? route.slice(route.indexOf('?')) : '',
    typeof window !== 'undefined' ? window.location.search : '',
    typeof window !== 'undefined' && window.location.hash.includes('?')
      ? window.location.hash.slice(window.location.hash.indexOf('?'))
      : '',
  ];
  for (const qs of sources) {
    if (!qs) continue;
    const id = new URLSearchParams(qs).get('questionId')?.trim();
    if (id) return id;
  }
  return null;
}

function normalizePerson(value?: string | null): string {
  return typeof value === 'string' ? value.trim().toLocaleLowerCase('ru') : '';
}

function isUnauthorized(error: unknown) {
  return typeof error === 'object' && error !== null && 'status' in error && error.status === 401;
}

const STORAGE_KEY = `replica:demo:${demoData.teamId}:followup:questions:v1`;
const formatDate = (date?: string | null) =>
  date ? date.split('-').reverse().join('.') : 'Срок не указан';
const newRequestId = () =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

// Временное хранилище автономного демо. При интеграции заменяется services оболочки.
function loadDemoQuestions(): Question[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) {
      return demoData.questions.map((question) => ({ ...question }));
    }
    const statuses = saved as Record<string, unknown>;
    return demoData.questions.map((question) => {
      const status = statuses[question.id];
      return {
        ...question,
        status: status === 'open' || status === 'closed' ? status : question.status,
      };
    });
  } catch {
    return demoData.questions.map((question) => ({ ...question }));
  }
}

function NavLink({
  path,
  context,
  variant = 'inline',
  children,
}: {
  path: string;
  context?: FollowupContext;
  variant?: 'inline' | 'brand' | 'topnav';
  children: ReactNode;
}) {
  function onClick(event: MouseEvent<HTMLAnchorElement>) {
    if (
      !context?.navigate ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    context.navigate(path);
  }

  const href = appHref(context?.basePath, path);
  if (variant === 'brand') {
    return (
      <BrandLink href={href} onClick={onClick}>
        {children}
      </BrandLink>
    );
  }
  if (variant === 'topnav') {
    return (
      <TopNavLink href={href} onClick={onClick}>
        {children}
      </TopNavLink>
    );
  }
  return (
    <ActionPill href={href} onClick={onClick}>
      {children}
    </ActionPill>
  );
}

function StandaloneTopBar({ context }: { context?: FollowupContext }) {
  if (context?.embedded) return null;
  const brojs = !context?.navigate && isBrojsHost();
  const intakeHref =
    context?.protocolHref ?? (brojs ? '/meetings-intake' : appHref(context?.basePath, '/'));
  const boardHref =
    context?.boardHref ?? (brojs ? '/meetings-intake#/board' : appHref(context?.basePath, '/board'));

  return (
    <StandaloneNav aria-label="Навигация Реплики">
      {context?.navigate ? (
        <NavLink path="/" context={context} variant="brand">
          <ReplicaMark size={24} />
          <span>Реплика</span>
        </NavLink>
      ) : (
        <BrandLink href={intakeHref}>
          <ReplicaMark size={24} />
          <span>Реплика</span>
        </BrandLink>
      )}
      <TopNavGroup>
        {context?.navigate ? (
          <>
            <NavLink path="/" context={context} variant="topnav">
              Разбор встреч
            </NavLink>
            <NavLink path="/board" context={context} variant="topnav">
              Доска задач
            </NavLink>
          </>
        ) : (
          <>
            <TopNavLink href={intakeHref}>Разбор встреч</TopNavLink>
            <TopNavLink href={boardHref}>Доска задач</TopNavLink>
          </>
        )}
        <TopNavActive aria-current="page">Сводка</TopNavActive>
      </TopNavGroup>
    </StandaloneNav>
  );
}

function FollowupSkeleton() {
  return (
    <SkeletonGrid role="status" aria-busy="true">
      <SrOnly>Загружаем сводку…</SrOnly>
      <KpiGrid aria-hidden="true">
        {[0, 1, 2].map((index) => (
          <KpiCard key={index} className="rf-metric">
            <SkeletonNum />
            <SkeletonLabel />
          </KpiCard>
        ))}
      </KpiGrid>
      <ColumnsGrid aria-hidden="true">
        <ColumnStack>
          {[0, 1].map((panel) => (
            <SectionCard key={panel} as="div">
              <SkeletonTitle />
              {[0, 1].map((item) => (
                <SkeletonItem key={item}>
                  <SkeletonLine $size="lg" />
                  <SkeletonLine $size="md" />
                  <SkeletonLine $size="sm" />
                </SkeletonItem>
              ))}
            </SectionCard>
          ))}
        </ColumnStack>
        <ColumnStack>
          <SectionCard as="div">
            <SkeletonTitle />
            {[0, 1].map((item) => (
              <SkeletonItem key={item}>
                <SkeletonLine $size="sm" />
                <SkeletonLine $size="lg" />
                <SkeletonLine $size="md" />
              </SkeletonItem>
            ))}
          </SectionCard>
        </ColumnStack>
      </ColumnsGrid>
    </SkeletonGrid>
  );
}

function SourceLink({
  record,
  context,
}: {
  record: SourceLinkRecord;
  context?: FollowupContext;
}) {
  const ref = resolveSourceRef(record);
  if (ref) {
    if (context?.navigate) {
      return (
        <NavLink path={sourcePath(ref)} context={context}>
          К цитате ↗
        </NavLink>
      );
    }
    const href = sourceHref(record, { basePath: context?.basePath });
    return href ? <ActionPill href={href}>К цитате ↗</ActionPill> : null;
  }
  const legacyHref = sourceHref(record);
  return legacyHref ? <ActionPill href={legacyHref}>К исходной реплике</ActionPill> : null;
}

function TaskBoardLink({
  taskId,
  context,
  isStand,
  children,
}: {
  taskId: string;
  context?: FollowupContext;
  isStand?: boolean;
  children: ReactNode;
}) {
  const boardHref =
    isStand && !context?.navigate && isBrojsHost()
      ? `/meetings-intake#${taskPath(taskId)}`
      : null;
  if (boardHref) {
    return <ActionPill href={boardHref}>{children}</ActionPill>;
  }
  return (
    <NavLink path={taskPath(taskId)} context={context}>
      {children}
    </NavLink>
  );
}

function scrollToScreenSection(origin: Element, sectionId: string) {
  const section = origin.closest('.rf-screen')?.querySelector<HTMLElement>(`#${sectionId}`);
  if (!section) return false;
  section.focus({ preventScroll: true });
  section.scrollIntoView?.({
    block: 'start',
    behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      ? 'instant'
      : 'smooth',
  });
  return true;
}

const DIGEST_MODE_META: Record<
  FollowupDigest['mode'],
  { label: string; tone: 'done' | 'neutral' | 'wait' }
> = {
  live: { label: 'Автосводка', tone: 'done' },
  manual: { label: 'По данным команды', tone: 'neutral' },
  fallback: { label: 'Резервный режим', tone: 'wait' },
};

function DigestBulletLink({
  bullet,
  questionsById,
  context,
  isStand,
}: {
  bullet: DigestBullet;
  questionsById: ReadonlyMap<string, Question>;
  context?: FollowupContext;
  isStand?: boolean;
}) {
  const ref = bullet.ref;
  if (!ref) return null;
  if (ref.kind === 'task') {
    return (
      <TaskBoardLink taskId={ref.id} context={context} isStand={isStand}>
        К задаче
      </TaskBoardLink>
    );
  }
  const matchedQuestion = questionsById.get(ref.id);
  const hasSource =
    matchedQuestion !== undefined
    && sourceHref(matchedQuestion, { basePath: context?.basePath }) !== null;
  if (matchedQuestion && hasSource) {
    return <SourceLink record={matchedQuestion} context={context} />;
  }
  return (
    <ActionPill
      href="#rf-questions"
      onClick={(event) => {
        if (scrollToScreenSection(event.currentTarget, 'rf-questions')) {
          event.preventDefault();
        }
      }}
    >
      К вопросам
    </ActionPill>
  );
}

function UnconfirmedGroup({
  items,
  pendingCount,
  rejectedCount,
  meetingTitles,
  context,
  isStand,
}: {
  items: readonly UnconfirmedTaskItem[];
  pendingCount: number;
  rejectedCount: number;
  meetingTitles: Map<string, string>;
  context?: FollowupContext;
  isStand?: boolean;
}) {
  if (items.length === 0) return null;
  const canReassignRejected =
    context?.auth?.role === 'owner' || context?.auth?.role === 'lead';
  return (
    <UnconfirmedSection id="rf-unconfirmed" tabIndex={-1} aria-labelledby="rf-unconfirmed-title">
      <UnconfirmedHead>
        <div>
          <SectionTitle id="rf-unconfirmed-title">Без подтверждения</SectionTitle>
          <UnconfirmedNote>Эти поручения ещё не приняты. Их сроки показаны отдельно.</UnconfirmedNote>
        </div>
        <BadgeGroup>
          {rejectedCount > 0 && <Badge $tone="danger">Отказ: {rejectedCount}</Badge>}
          {pendingCount > 0 && <Badge $tone="wait">Ожидают ответа: {pendingCount}</Badge>}
        </BadgeGroup>
      </UnconfirmedHead>
      <UnconfirmedList>
        {items.map(({ task, assignmentState, urgency }) => {
          const priority =
            urgency === 'overdue' || assignmentState === 'rejected'
              ? 'critical'
              : urgency === 'soon'
                ? 'high'
                : 'normal';
          const meetingLabel =
            task.meetingTitle || meetingTitles.get(task.meetingId) || task.meetingId;
          return (
            <UnconfirmedRow key={task.id} $priority={priority}>
              <UnconfirmedMain>
                <UnconfirmedHeading>
                  <UnconfirmedTitle>{task.title}</UnconfirmedTitle>
                  <BadgeGroup>
                    {assignmentState === 'rejected' ? (
                      <Badge $tone="danger">
                        {canReassignRejected ? 'Отказ · переназначить' : 'Отказ'}
                      </Badge>
                    ) : (
                      <Badge $tone="neutral">Ожидает ответа</Badge>
                    )}
                    {urgency === 'overdue' && <Badge $tone="danger">Срок прошёл</Badge>}
                    {urgency === 'soon' && <Badge $tone="wait">Скоро срок</Badge>}
                  </BadgeGroup>
                </UnconfirmedHeading>
                <UnconfirmedMeta>
                  {task.assignee || 'Без исполнителя'} · {formatDate(task.dueDate)} · {meetingLabel}
                </UnconfirmedMeta>
                {assignmentState === 'rejected' && task.rejectionReason && (
                  <RejectionNote>Причина отказа: {task.rejectionReason}</RejectionNote>
                )}
              </UnconfirmedMain>
              <UnconfirmedActions>
                <TaskBoardLink taskId={task.id} context={context} isStand={isStand}>
                  {assignmentState === 'rejected' && canReassignRejected ? 'Переназначить' : 'К задаче'}
                </TaskBoardLink>
                {assignmentState === 'rejected' && canReassignRejected && context?.flags?.agenda !== false && context?.navigate && (
                  <NavLink path={`/agendas/new?taskId=${encodeURIComponent(task.id)}`} context={context}>
                    Вынести в повестку
                  </NavLink>
                )}
                <SourceLink record={task} context={context} />
              </UnconfirmedActions>
            </UnconfirmedRow>
          );
        })}
      </UnconfirmedList>
    </UnconfirmedSection>
  );
}

function TaskList({
  tasks,
  meetingTitles,
  context,
  isStand,
  showAddToAgenda = false,
}: {
  tasks: readonly Task[];
  meetingTitles: Map<string, string>;
  context?: FollowupContext;
  isStand?: boolean;
  showAddToAgenda?: boolean;
}) {
  const canPlanAgenda = !context?.auth || context.auth.role === 'owner' || context.auth.role === 'lead';
  if (tasks.length === 0) return <EmptyText>Принятых поручений на эти даты нет.</EmptyText>;
  return (
    <ItemList>
      {tasks.map((task) => (
        <TaskItem key={task.id}>
          <ItemHeading>
            <ItemTitle>{task.title}</ItemTitle>
            <StatusPill>{task.status === 'in_progress' ? 'В работе' : 'К работе'}</StatusPill>
          </ItemHeading>
          <MetaText>
            {task.assignee || 'Без исполнителя'} · {formatDate(task.dueDate)}
          </MetaText>
          <MetaText>
            Встреча: {task.meetingTitle || meetingTitles.get(task.meetingId) || task.meetingId}
          </MetaText>
          <ItemFoot>
            <TaskBoardLink taskId={task.id} context={context} isStand={isStand}>
              Карточка на доске
            </TaskBoardLink>
            {showAddToAgenda && canPlanAgenda && context?.flags?.agenda !== false && context?.navigate && (
              <NavLink path={`/agendas/new?taskId=${encodeURIComponent(task.id)}`} context={context}>
                Вынести в повестку
              </NavLink>
            )}
            <SourceLink record={task} context={context} />
          </ItemFoot>
        </TaskItem>
      ))}
    </ItemList>
  );
}

type FollowupViewProps = {
  context?: FollowupContext;
  standData?: FollowupData;
  isStand?: boolean;
  aiParseEnabled?: boolean;
  explicitUsedRunsCount?: number;
  onRefresh?: () => void;
  onStandQuestionStatus?: (command: SetQuestionStatusCommand) => Promise<Question>;
  onStandQuestionUpdated?: (question: Question) => void;
  onStandDigest?: (params: RequestFollowupDigestParams) => Promise<FollowupDigest>;
};

function FollowupView({
  context,
  standData,
  isStand = false,
  aiParseEnabled = true,
  explicitUsedRunsCount,
  onRefresh,
  onStandQuestionStatus,
  onStandQuestionUpdated,
  onStandDigest,
}: FollowupViewProps) {
  const dispatch = useFollowupDispatch();
  const services = context?.services;
  const onUnauthorized = context?.onUnauthorized;
  const sandbox = Boolean(context?.sandbox);
  const canManagePlan = !context?.auth || context.auth.role === 'owner';
  const agendaEnabled = context?.flags?.agenda !== false;
  const canUseAgenda = agendaEnabled && (!context?.auth || context.auth.role === 'owner' || context.auth.role === 'lead');
  const canEditQuestions = canManagePlan || context?.auth?.role === 'lead';
  const live = Boolean(services) || isStand;

  const serverBilling = context?.embedded && context?.billing ? context.billing : null;
  const plan = useFollowupSelector(selectPlanId);
  const meetingSelection = useFollowupSelector(selectMeetingSelectionValue);
  const monetizationEnabled = useFollowupSelector(selectMonetizationEnabled);
  const busyQuestionId = useFollowupSelector(selectBusyQuestionId);
  const storageWarning = useFollowupSelector(selectError);
  // Neither /runs nor listMeetings is a monthly usage counter.
  const hasUsage = explicitUsedRunsCount !== undefined
    && Number.isSafeInteger(explicitUsedRunsCount) && explicitUsedRunsCount >= 0;
  const storeAccess = useFollowupSelector((state) => selectEntitlements(state, isStand));
  const access = serverBilling
    ? {
        limit: serverBilling.monthlyRunsLimit,
        used: serverBilling.monthlyRunsUsed,
        remaining: Math.max(0, serverBilling.monthlyRunsLimit - serverBilling.monthlyRunsUsed),
        teamOverview: serverBilling.plan === 'team',
      }
    : storeAccess;

  const [assigneeFilter, setAssigneeFilter] = useState<'all' | 'mine' | string>('all');
  const [horizon, setHorizon] = useState<FollowupHorizon>('7d');
  const [answeringQuestionId, setAnsweringQuestionId] = useState<string | null>(null);
  const [answerDraft, setAnswerDraft] = useState('');
  const focusedQuestionId = readQuestionIdParam(context?.route);
  const focusedQuestionRef = useRef<HTMLLIElement | null>(null);

  const [tasks, setTasks] = useState<readonly Task[]>(() =>
    services ? [] : standData ? standData.tasks : demoData.tasks,
  );
  const [meetings, setMeetings] = useState<readonly MeetingSummary[]>(() =>
    services ? [] : standData ? standData.meetings : demoData.meetings,
  );
  const [questions, setQuestions] = useState<Question[]>(() =>
    services ? [] : standData ? [...standData.questions] : loadDemoQuestions(),
  );
  const [loading, setLoading] = useState(Boolean(services));
  const loadSeq = useRef(0);
  const liveActive = useRef(false);
  const savingQuestion = useRef(false);
  const pendingRefresh = useRef(false);

  useEffect(() => {
    if (!isStand || !standData) return;
    setTasks(standData.tasks);
    setMeetings(standData.meetings);
    setQuestions([...standData.questions]);
  }, [isStand, standData]);

  const reloadLive = useCallback(async () => {
    if (!services) return;
    const seq = ++loadSeq.current;
    try {
      const [loadedTasks, loadedQuestions, loadedMeetings] = await Promise.all([
        services.listTasks(),
        services.listQuestions(),
        services.listMeetings ? services.listMeetings().catch((error: unknown) => {
          if (isUnauthorized(error)) throw error;
          return [];
        }) : Promise.resolve([]),
      ]);
      if (loadSeq.current !== seq) return;
      setTasks(loadedTasks);
      setQuestions([...loadedQuestions]);
      const meetingMap = new Map<string, string>();
      for (const m of loadedMeetings) meetingMap.set(m.id, m.title);
      for (const t of loadedTasks) {
        if (!meetingMap.has(t.meetingId)) meetingMap.set(t.meetingId, t.meetingTitle || t.meetingId);
      }
      for (const q of loadedQuestions) {
        if (!meetingMap.has(q.meetingId)) meetingMap.set(q.meetingId, q.meetingTitle || q.meetingId);
      }
      setMeetings(Array.from(meetingMap, ([id, title]) => ({ id, title })));
      dispatch(clearError());
    } catch (error) {
      if (loadSeq.current === seq) {
        if (isUnauthorized(error)) {
          onUnauthorized?.();
          dispatch(setError('Сессия истекла. Войдите снова.'));
          return;
        }
        dispatch(
          setError(
            error instanceof Error ? error.message : 'Не удалось загрузить данные сводки.',
          ),
        );
      }
    } finally {
      if (loadSeq.current === seq) setLoading(false);
    }
  }, [dispatch, services, onUnauthorized]);

  useEffect(() => {
    if (!services) return;
    liveActive.current = true;
    let foregroundRead: { seq: number; promise: Promise<void> } | undefined;
    const startForeground = () => {
      const promise = reloadLive();
      const current = { seq: loadSeq.current, promise };
      foregroundRead = current;
      void promise.finally(() => {
        if (foregroundRead === current) foregroundRead = undefined;
      });
    };
    const scheduleRefresh = () => {
      if (savingQuestion.current) {
        pendingRefresh.current = true;
        return;
      }
      void reloadLive();
    };
    setLoading(true);
    startForeground();
    const unsubTask = services.subscribe?.('task', scheduleRefresh);
    const unsubQ = services.subscribe?.('question', scheduleRefresh);
    const unsubRun = services.subscribe?.('run', scheduleRefresh);
    // Coalesce paired foreground events only. Entity changes always supersede reads.
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      if (savingQuestion.current) {
        pendingRefresh.current = true;
        return;
      }
      if (foregroundRead && foregroundRead.seq === loadSeq.current) return;
      startForeground();
    };
    window.addEventListener('focus', onVisible);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      liveActive.current = false;
      pendingRefresh.current = false;
      loadSeq.current++;
      unsubTask?.();
      unsubQ?.();
      unsubRun?.();
      window.removeEventListener('focus', onVisible);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [services, reloadLive]);

  useEffect(() => {
    if (live) return;
    try {
      const statuses = Object.fromEntries(questions.map((q) => [q.id, q.status]));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(statuses));
      dispatch(clearError());
    } catch {
      dispatch(
        setError(
          'Не удалось сохранить изменения в браузере. После обновления страницы они могут потеряться.',
        ),
      );
    }
  }, [dispatch, questions, live]);

  const asOfDate =
    context?.asOfDate ?? (standData ? standData.asOfDate : live ? todayIsoDate() : demoData.asOfDate);
  const timeZone = standData?.timeZone ?? demoData.timeZone;
  const meetingTitles = new Map(meetings.map((meeting) => [meeting.id, meeting.title]));

  // Free всегда ограничен одной встречей (или пустым списком, если встреч ещё нет).
  const hasSelectedMeeting = meetings.some((m) => m.id === meetingSelection);
  const effectiveSelection =
    !access.teamOverview && (meetingSelection === 'all' || !hasSelectedMeeting)
      ? (meetings[0]?.id ?? '')
      : meetingSelection === 'all' || hasSelectedMeeting
        ? meetingSelection
        : 'all';
  const meetingId =
    effectiveSelection === 'all'
      ? null
      : effectiveSelection === ''
        ? '__empty__'
        : effectiveSelection;

  const authUser = context?.auth?.user as { id?: string; name?: string } | undefined;
  const currentUserId = typeof authUser?.id === 'string' ? authUser.id : undefined;
  const currentUserName = (typeof authUser?.name === 'string' ? authUser.name : context?.actor) || undefined;

  const assigneeChoices = useMemo(() => {
    const map = new Map<string, string>();
    for (const task of tasks) {
      if (task.archived) continue;
      const name = task.assignee?.trim();
      if (!name) continue;
      const key = normalizePerson(name);
      if (key && !map.has(key)) map.set(key, name);
    }
    return [...map.values()];
  }, [tasks]);

  const scopedTasksRaw = selectMeetingItems(tasks, meetingId);
  const scopedTasks = useMemo(() => {
    if (assigneeFilter === 'all') return scopedTasksRaw;
    if (assigneeFilter === 'mine') {
      return scopedTasksRaw.filter((t) =>
        currentUserId
          ? t.assigneeUserId === currentUserId || (Boolean(currentUserName) && normalizePerson(t.assignee) === normalizePerson(currentUserName))
          : Boolean(currentUserName) && normalizePerson(t.assignee) === normalizePerson(currentUserName),
      );
    }
    const target = normalizePerson(assigneeFilter);
    return scopedTasksRaw.filter((t) => normalizePerson(t.assignee) === target);
  }, [assigneeFilter, currentUserId, currentUserName, scopedTasksRaw]);

  const scopedQuestions = selectMeetingItems(questions, meetingId);
  const followupSummary = getFollowup(scopedTasks, scopedQuestions, asOfDate, horizon);
  const { overdue, upcoming, openQuestions, unconfirmed, pending, rejected } = followupSummary;
  const closedQuestions = scopedQuestions.filter((question) => question.status === 'closed');

  const isOfflineLocal = !live || sandbox;
  const hostSession = Boolean(context?.auth) || Boolean(context?.onUnauthorized);
  const embeddedDigestClient = useMemo(
    () =>
      services && !sandbox
        ? createStandClient({
            apiBaseUrl: context?.apiBaseUrl,
            hostSession,
            onUnauthorized: context?.onUnauthorized,
          })
        : null,
    [services, sandbox, context?.apiBaseUrl, hostSession, context?.onUnauthorized],
  );

  const scopeTitle =
    meetingId === null
      ? 'Все встречи команды'
      : meetingId === '__empty__'
        ? 'Нет встреч'
        : meetingTitles.get(meetingId) || meetingId;
  const scopeKey = `${effectiveSelection}|${asOfDate}|${live ? 'live' : 'local'}|${sandbox ? '1' : '0'}`;

  const [digestEntry, setDigestEntry] = useState<{ scopeKey: string; digest: FollowupDigest } | null>(null);
  const [digestLoading, setDigestLoading] = useState(false);
  const [digestError, setDigestError] = useState('');
  const [copyStatus, setCopyStatus] = useState('');
  const [manualCopy, setManualCopy] = useState(false);
  const digestSeq = useRef(0);
  const copyTimer = useRef<number | undefined>(undefined);
  const prevScopeKey = useRef(scopeKey);

  useEffect(() => {
    if (prevScopeKey.current === scopeKey) return;
    prevScopeKey.current = scopeKey;
    digestSeq.current += 1;
    window.clearTimeout(copyTimer.current);
    copyTimer.current = undefined;
    setDigestEntry(null);
    setDigestLoading(false);
    setDigestError('');
    setCopyStatus('');
    setManualCopy(false);
  }, [scopeKey]);

  useEffect(() => {
    return () => {
      digestSeq.current += 1;
      window.clearTimeout(copyTimer.current);
      copyTimer.current = undefined;
    };
  }, []);

  useEffect(() => {
    if (!services?.getLatestDigest || isOfflineLocal || effectiveSelection === '') return;
    let cancelled = false;
    const reqScopeKey = scopeKey;
    const reqMeetingId = effectiveSelection === 'all' ? null : effectiveSelection;
    void services
      .getLatestDigest(reqMeetingId)
      .then((saved) => {
        if (!cancelled && saved) {
          setDigestEntry((prev) => (prev?.scopeKey === reqScopeKey ? prev : { scopeKey: reqScopeKey, digest: saved }));
        }
      })
      .catch(() => {
        // Restoring cached digest is optional; manual generation remains available.
      });
    return () => {
      cancelled = true;
    };
  }, [effectiveSelection, isOfflineLocal, scopeKey, services]);

  useEffect(() => {
    if (!focusedQuestionId || loading) return;
    const node = focusedQuestionRef.current;
    if (!node) return;
    node.scrollIntoView?.({
      block: 'center',
      behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }, [focusedQuestionId, loading, openQuestions.length]);

  const visibleDigest = digestEntry?.scopeKey === scopeKey ? digestEntry.digest : null;
  const questionsById = useMemo(
    () => new Map(questions.map((question) => [question.id, question])),
    [questions],
  );

  async function handleGenerateDigest() {
    const seq = ++digestSeq.current;
    const requestScopeKey = scopeKey;
    setDigestError('');
    setCopyStatus('');
    setManualCopy(false);

    if (isOfflineLocal || effectiveSelection === '') {
      const localDigest = buildLocalDigest(followupSummary, scopeTitle, asOfDate);
      setDigestEntry({ scopeKey: requestScopeKey, digest: localDigest });
      return;
    }

    const digestRunner =
      onStandDigest
      ?? (services && !sandbox
        ? hostSession
          ? (params: RequestFollowupDigestParams) =>
              requestFollowupDigest({
                apiBaseUrl: context?.apiBaseUrl,
                hostSession: true,
                onUnauthorized: context?.onUnauthorized,
                ...params,
              })
          : (params: RequestFollowupDigestParams) => embeddedDigestClient!.generateDigest(params)
        : null);
    if (!digestRunner) {
      const localDigest = buildLocalDigest(followupSummary, scopeTitle, asOfDate);
      setDigestEntry({ scopeKey: requestScopeKey, digest: localDigest });
      return;
    }

    setDigestLoading(true);
    try {
      const result = await digestRunner({
        meetingId: effectiveSelection === 'all' ? null : effectiveSelection,
        asOfDate,
        mode: aiParseEnabled ? 'live' : 'manual',
      });
      if (digestSeq.current !== seq) return;
      setDigestEntry({ scopeKey: requestScopeKey, digest: result });
    } catch (error) {
      if (digestSeq.current !== seq) return;
      setDigestError(
        error instanceof Error ? error.message : 'Не удалось собрать дайджест.',
      );
    } finally {
      if (digestSeq.current === seq) {
        setDigestLoading(false);
      }
    }
  }

  async function handleCopyDigest() {
    if (!visibleDigest) return;
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard unavailable');
      }
      await navigator.clipboard.writeText(visibleDigest.shareText);
      setManualCopy(false);
      setCopyStatus('Дайджест скопирован.');
      window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopyStatus(''), 2500);
    } catch {
      window.clearTimeout(copyTimer.current);
      copyTimer.current = undefined;
      setManualCopy(true);
      setCopyStatus('Не удалось скопировать автоматически — выделите текст ниже.');
    }
  }

  const digestModeMeta = visibleDigest ? DIGEST_MODE_META[visibleDigest.mode] : null;
  const digestGroups = visibleDigest
    ? ([
        { key: 'risks', title: 'Риски', items: visibleDigest.risks },
        { key: 'nextSteps', title: 'Ближайшие шаги', items: visibleDigest.nextSteps },
        { key: 'highlights', title: 'Открытые вопросы', items: visibleDigest.highlights },
      ] as const).filter((group) => group.items.length > 0)
    : [];

  const canToggleQuestion = (question: Question) => {
    if (!canEditQuestions) return false;
    if (!isStand) return true;
    return Boolean(onStandQuestionStatus && typeof question.revision === 'number');
  };

  async function changeQuestionStatus(question: Question, status: QuestionStatus, answer?: string) {
    if (!canToggleQuestion(question)) return;
    const trimmedAnswer = answer?.trim();
    if (!live) {
      setQuestions((current) =>
        current.map((item) =>
          item.id === question.id
            ? {
                ...item,
                status,
                ...(status === 'closed' && trimmedAnswer ? { answer: trimmedAnswer } : status === 'open' ? { answer: undefined } : {}),
              }
            : item,
        ),
      );
      setAnsweringQuestionId(null);
      setAnswerDraft('');
      return;
    }
    const writer = services ? services.setQuestionStatus : onStandQuestionStatus;
    if (!writer || busyQuestionId || savingQuestion.current) return;
    savingQuestion.current = true;
    pendingRefresh.current = false;
    dispatch(setBusyQuestionId(question.id));
    dispatch(clearError());
    try {
      const updated = await writer({
        questionId: question.id,
        expectedRevision: question.revision ?? 1,
        requestId: newRequestId(),
        status,
        ...(status === 'closed' && trimmedAnswer ? { answer: trimmedAnswer } : {}),
      });
      if (services && !liveActive.current) return;
      if (services) loadSeq.current++;
      setQuestions((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setAnsweringQuestionId(null);
      setAnswerDraft('');
      onStandQuestionUpdated?.(updated);
    } catch (error) {
      if (services && !liveActive.current) return;
      if (services && isUnauthorized(error)) {
        onUnauthorized?.();
        dispatch(setError('Сессия истекла. Войдите снова.'));
        return;
      }
      dispatch(
        setError(error instanceof Error ? error.message : 'Не удалось обновить статус вопроса.'),
      );
      if (services) {
        pendingRefresh.current = false;
        await reloadLive();
      }
    } finally {
      savingQuestion.current = false;
      dispatch(setBusyQuestionId(null));
      if (services && liveActive.current && pendingRefresh.current) {
        pendingRefresh.current = false;
        void reloadLive();
      }
    }
  }

  const badgeText =
    context?.badgeLabel ?? (sandbox ? 'Песочница' : live ? 'Команда' : 'Демо');

  const badgeTone: 'team' | 'sandbox' | 'demo' = sandbox
    ? 'sandbox'
    : !live
      ? 'demo'
      : 'team';

  const footerText = sandbox
    ? 'Локальная песочница · Изменения сохраняются только в этом браузере и не синхронизируются с сервером.'
    : live
      ? null
      : `Тестовые данные · ${timeZone} · Статусы вопросов сохраняются в этом браузере для этого адреса. После обновления тариф возвращается к Team, область — ко всем встречам.`;

  const showPlanChooser = !serverBilling && monetizationEnabled && !isStand && canManagePlan;
  const showDemoTariffCard = !serverBilling && monetizationEnabled;
  const effectivePlan: DemoPlan = serverBilling
    ? serverBilling.plan
    : !monetizationEnabled || isStand
      ? 'team'
      : plan;
  const horizonKpiLabel =
    horizon === 'today'
      ? 'На сегодня'
      : horizon === '14d'
        ? 'Ближайшие 14\u00a0дней'
        : horizon === 'all'
          ? 'Все предстоящие'
          : 'Ближайшие 7\u00a0дней';
  return (
    <FollowupRoot
      as={context?.embedded ? 'section' : 'main'}
      $embedded={Boolean(context?.embedded)}
      className={`rf-screen${context?.embedded ? ' rf-embedded' : ''}`}
      aria-label="Сводка поручений и вопросов"
    >
      <Global styles={followupGlobalStyles(context?.embedded)} />
      <ContentWrap $embedded={Boolean(context?.embedded)}>
        <StandaloneTopBar context={context} />
        <ScreenHeader>
          <div>
            <Eyebrow><span>Реплика / </span>Контроль поручений</Eyebrow>
            <ScreenTitle>{meetingId === null ? 'Сводка команды' : 'Сводка встречи'}</ScreenTitle>
            <Subtitle>
              Поручения и открытые вопросы на {formatDate(asOfDate)}
              {services ? '' : ', Москва'}
            </Subtitle>
          </div>
          <ModeBadge $tone={badgeTone}>{badgeText}</ModeBadge>
        </ScreenHeader>
        {storageWarning && (
          <WarningBanner role="alert">
            {storageWarning}
            {services && (
              <Button
                type="button"
                className="rf-button"
                variant="secondary"
                onClick={() => void reloadLive()}
              >
                Повторить
              </Button>
            )}
          </WarningBanner>
        )}
        <ControlPanel>
          {showPlanChooser && (
            <PlanChooser role="group" aria-label="Предпросмотр тарифа">
              Предпросмотр тарифа
              <div>
                {(['free', 'team'] as const).map((id) => (
                  <ButtonBase
                    key={id}
                    type="button"
                    aria-pressed={id === plan}
                    onClick={() => dispatch(setPlanId(id))}
                  >
                    <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18">
                      <circle cx="10" cy="8" r="3.5" />
                      <path d="M3 20v-1a7 5 0 0 1 14 0v1" />
                      {id === 'team' && <path d="M16 5a3 3 0 0 1 0 6m2 3q4 1 4 6" />}
                    </svg>
                    {id === 'team' ? 'Team' : 'Free'}
                  </ButtonBase>
                ))}
              </div>
            </PlanChooser>
          )}
          <ScopeField data-full-width={!showPlanChooser && !(isStand && onRefresh)}>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18">
              <path d="M3 7l9-4 9 4-9 4zM3 12l9 4 9-4M3 17l9 4 9-4" />
            </svg>
            <Select
              label="Область сводки"
              value={effectiveSelection}
              onChange={(value) => dispatch(selectMeetingScope(value))}
              disabled={!access.teamOverview && meetings.length === 0}
              options={[
                ...(access.teamOverview ? [{ value: 'all', label: 'Все встречи команды' }] : []),
                ...(!access.teamOverview && !meetings.length ? [{ value: '', label: 'Нет встреч' }] : []),
                ...meetings.map(({ id, title }) => ({ value: id, label: title })),
              ]}
            />
          </ScopeField>
          {isStand && onRefresh ? (
            <Button
              type="button"
              className="rf-button"
              variant="secondary"
              onClick={onRefresh}
            >
              Обновить сводку
            </Button>
          ) : serverBilling && serverBilling.plan === 'free' ? (
            <PlanUpgradeBanner role="note">
              <span>
                Тариф Free: обзор одной встречи. Общая сводка по всем встречам команды доступна на тарифе Team.
              </span>
              {canManagePlan && context?.navigate && (
                <Button type="button" variant="secondary" size="sm" onClick={() => context.navigate?.('/team')}>
                  Настроить тариф
                </Button>
              )}
            </PlanUpgradeBanner>
          ) : !serverBilling && monetizationEnabled ? (
            <ControlHint>
              {access.teamOverview
                ? 'Демонстрация Team: общий обзор сроков, ожидающих ответа и вопросов по всем встречам.'
                : 'Демонстрация Free: обзор одной выбранной встречи. Общий список сроков и ожидающих ответа доступен в Team.'}
            </ControlHint>
          ) : null}
          {assigneeChoices.length > 0 && (
            <FilterPillsRow role="group" aria-label="Фильтр по исполнителю" style={{ gridColumn: '1 / -1' }}>
              <ButtonBase
                type="button"
                aria-pressed={assigneeFilter === 'all'}
                onClick={() => setAssigneeFilter('all')}
              >
                Все исполнители
              </ButtonBase>
              {(currentUserId || currentUserName) && (
                <ButtonBase
                  type="button"
                  aria-pressed={assigneeFilter === 'mine'}
                  onClick={() => setAssigneeFilter('mine')}
                >
                  Мои
                </ButtonBase>
              )}
              {assigneeChoices.map((name) => (
                <ButtonBase
                  key={name}
                  type="button"
                  aria-pressed={assigneeFilter === name}
                  onClick={() => setAssigneeFilter(name)}
                >
                  {name}
                </ButtonBase>
              ))}
            </FilterPillsRow>
          )}
        </ControlPanel>
        {loading ? (
          <FollowupSkeleton />
        ) : (
          <>
            <KpiGrid aria-label="Показатели сводки">
              {([
                { id: 'overdue', label: 'Просрочено', count: overdue.length,
                  tone: overdue.length ? 'danger' : 'default',
                  icon: 'M12 3a9 9 0 1 0 .01 0M12 7v5l3 2M4 3l-2 2M20 3l2 2' },
                { id: 'upcoming', label: horizonKpiLabel, count: upcoming.length,
                  tone: 'pine', icon: 'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16M8 15l3 3 5-5' },
                { id: 'questions', label: 'Открытые вопросы', count: openQuestions.length,
                  tone: openQuestions.length ? 'warn' : 'default',
                  icon: 'M3 4h18v14H9l-5 4v-4H3zM10 9a2 2 0 1 1 3 2l-1 1M12 15h.01' },
              ] as const).map(({ id, label, count, tone, icon }) => (
                <KpiCard key={id} className="rf-metric" $tone={tone}>
                  <ButtonBase
                    type="button"
                    aria-controls={`rf-${id}`}
                    onClick={(event) => {
                      scrollToScreenSection(event.currentTarget, `rf-${id}`);
                    }}
                  >
                    <span>
                      <strong aria-live="polite">{count}</strong>
                      <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24">
                        <path d={icon} />
                      </svg>
                    </span>
                    <span>{label}</span>
                  </ButtonBase>
                </KpiCard>
              ))}
            </KpiGrid>
            <DigestCard id="rf-digest" aria-labelledby="rf-digest-title">
              <DigestHead>
                <DigestTitleGroup>
                  <SectionTitle id="rf-digest-title">Дайджест для отправки</SectionTitle>
                  {digestModeMeta && (
                    <Badge $tone={digestModeMeta.tone}>{digestModeMeta.label}</Badge>
                  )}
                </DigestTitleGroup>
                <DigestActions>
                  <Button
                    type="button"
                    className="rf-button"
                    variant="secondary"
                    loading={digestLoading}
                    loadingLabel="Собираем дайджест…"
                    disabled={digestLoading}
                    onClick={() => void handleGenerateDigest()}
                  >
                    {visibleDigest ? 'Обновить дайджест' : 'Собрать дайджест'}
                  </Button>
                </DigestActions>
              </DigestHead>
              {!aiParseEnabled ? (
                <DigestHint>
                  Авторазбор отключён — дайджест собирается по данным команды.
                </DigestHint>
              ) : !visibleDigest && !digestError ? (
                <DigestHint>
                  {isOfflineLocal
                    ? 'Краткая сводка по задачам и открытым вопросам выбранной области.'
                    : 'Соберите краткую сводку по задачам и вопросам выбранной области для отправки в чат.'}
                </DigestHint>
              ) : null}
              {digestError && <DigestError role="alert">{digestError}</DigestError>}
              {visibleDigest && (
                <DigestBody>
                  {visibleDigest.mode === 'fallback' && visibleDigest.fallbackReason && (
                    <DigestHint>{visibleDigest.fallbackReason}</DigestHint>
                  )}
                  <DigestHeadline>{visibleDigest.headline}</DigestHeadline>
                  {digestGroups.length > 0 && (
                    <DigestGroups>
                      {digestGroups.map((group) => (
                        <DigestGroup key={group.key}>
                          <DigestGroupTitle>{group.title}</DigestGroupTitle>
                          <DigestBulletList>
                            {group.items.map((bullet, index) => (
                              <DigestBulletItem key={`${group.key}-${bullet.ref?.id ?? 'item'}-${index}`}>
                                <DigestBulletText>{bullet.text}</DigestBulletText>
                                <DigestBulletLink
                                  bullet={bullet}
                                  questionsById={questionsById}
                                  context={context}
                                  isStand={isStand}
                                />
                              </DigestBulletItem>
                            ))}
                          </DigestBulletList>
                        </DigestGroup>
                      ))}
                    </DigestGroups>
                  )}
                  <DigestFoot>
                    <Button
                      type="button"
                      className="rf-button"
                      variant="secondary"
                      onClick={() => void handleCopyDigest()}
                    >
                      Скопировать для чата
                    </Button>
                    {copyStatus && <DigestStatus role="status">{copyStatus}</DigestStatus>}
                  </DigestFoot>
                  {manualCopy && (
                    <TextArea
                      label="Текст дайджеста для копирования"
                      readOnly
                      value={visibleDigest.shareText}
                    />
                  )}
                </DigestBody>
              )}
            </DigestCard>
            <UnconfirmedGroup
              items={unconfirmed}
              pendingCount={pending.length}
              rejectedCount={rejected.length}
              meetingTitles={meetingTitles}
              context={context}
              isStand={isStand}
            />
            <ColumnsGrid>
              <ColumnStack>
                <SectionCard id="rf-overdue" tabIndex={-1} aria-labelledby="rf-overdue-title">
                  <SectionHead>
                    <SectionTitle id="rf-overdue-title">Просрочено</SectionTitle>
                    {overdue.length > 0 && <Badge $tone="danger">Требует внимания</Badge>}
                  </SectionHead>
                  <TaskList
                    tasks={overdue}
                    meetingTitles={meetingTitles}
                    context={context}
                    isStand={isStand}
                    showAddToAgenda
                  />
                </SectionCard>
                <SectionCard id="rf-upcoming" tabIndex={-1} aria-labelledby="rf-upcoming-title">
                  <SectionHead>
                    <SectionTitle id="rf-upcoming-title">Ближайшие сроки</SectionTitle>
                    <FilterPillsRow role="group" aria-label="Горизонт сроков">
                      {([
                        ['today', 'Сегодня'],
                        ['7d', '7 дней'],
                        ['14d', '14 дней'],
                        ['all', 'Все'],
                      ] as const).map(([key, label]) => (
                        <ButtonBase
                          key={key}
                          type="button"
                          aria-pressed={horizon === key}
                          onClick={() => setHorizon(key)}
                        >
                          {label}
                        </ButtonBase>
                      ))}
                    </FilterPillsRow>
                  </SectionHead>
                  <DeadlineCalendar
                    key={`${asOfDate}/${effectivePlan}/${effectiveSelection}/${horizon}`}
                    asOfDate={asOfDate}
                    tasks={upcoming}
                  >
                    {(filtered) => (
                      <TaskList
                        tasks={filtered}
                        meetingTitles={meetingTitles}
                        context={context}
                        isStand={isStand}
                      />
                    )}
                  </DeadlineCalendar>
                </SectionCard>
              </ColumnStack>
              <ColumnStack>
                <SectionCard id="rf-questions" tabIndex={-1} aria-labelledby="rf-questions-title">
                  <SectionHead>
                    <SectionTitle id="rf-questions-title">Вопросы встреч</SectionTitle>
                  </SectionHead>
                  {openQuestions.length === 0 && (
                    <EmptyText>Открытых вопросов в выбранной области нет.</EmptyText>
                  )}
                  <ItemList>
                    {openQuestions.map((question) => {
                      const isFocused = focusedQuestionId === question.id;
                      const isAnswering = answeringQuestionId === question.id;
                      return (
                        <QuestionItem
                          key={question.id}
                          ref={isFocused ? focusedQuestionRef : undefined}
                          data-focused={isFocused ? 'true' : undefined}
                          style={isFocused ? { borderColor: '#2b7548', boxShadow: '0 0 0 2px rgba(43, 117, 72, 0.22)' } : undefined}
                        >
                          <ItemHeading>
                            <ItemTitle>{question.text}</ItemTitle>
                            <Badge $tone="wait">Открыт</Badge>
                          </ItemHeading>
                          <MetaText>
                            Встреча:{' '}
                            {question.meetingTitle ||
                              meetingTitles.get(question.meetingId) ||
                              question.meetingId}
                          </MetaText>
                          {isAnswering && (
                            <AnswerForm
                              onSubmit={(event) => {
                                event.preventDefault();
                                void changeQuestionStatus(question, 'closed', answerDraft);
                              }}
                            >
                              <TextField
                                label="Ответ или итог решения"
                                placeholder="Например, перенесли запуск на 25 декабря"
                                maxLength={2000}
                                disabled={busyQuestionId === question.id}
                                value={answerDraft}
                                onValueChange={setAnswerDraft}
                              />
                              <AnswerFormActions>
                                <Button
                                  type="submit"
                                  className="rf-button"
                                  size="sm"
                                  disabled={busyQuestionId === question.id}
                                >
                                  Сохранить и закрыть
                                </Button>
                                <Button
                                  type="button"
                                  className="rf-button"
                                  variant="secondary"
                                  size="sm"
                                  disabled={busyQuestionId === question.id}
                                  onClick={() => {
                                    setAnsweringQuestionId(null);
                                    setAnswerDraft('');
                                  }}
                                >
                                  Отмена
                                </Button>
                              </AnswerFormActions>
                            </AnswerForm>
                          )}
                          <ItemFoot>
                            {canToggleQuestion(question) && (
                              <>
                                {!isAnswering && <Button
                                  type="button"
                                  className="rf-button"
                                  disabled={busyQuestionId === question.id}
                                  aria-label={`Закрыть вопрос: ${question.text}`}
                                  onClick={() => void changeQuestionStatus(question, 'closed')}
                                >
                                  Закрыть
                                </Button>}
                                {!isAnswering && (
                                  <Button
                                    type="button"
                                    className="rf-button"
                                    variant="ghost"
                                    size="sm"
                                    disabled={busyQuestionId === question.id}
                                    onClick={() => {
                                      setAnsweringQuestionId(question.id);
                                      setAnswerDraft('');
                                    }}
                                  >
                                    С ответом
                                  </Button>
                                )}
                              </>
                            )}
                            <SourceLink record={question} context={context} />
                            {canUseAgenda && context?.navigate && (
                              <NavLink path={`/agendas/new?questionId=${encodeURIComponent(question.id)}`} context={context}>
                                В повестку
                              </NavLink>
                            )}
                          </ItemFoot>
                        </QuestionItem>
                      );
                    })}
                  </ItemList>
                  {closedQuestions.length > 0 && (
                    <Disclosure className="rf-closed" summary={`Закрытые вопросы (${closedQuestions.length})`}>
                      <ItemList>
                        {closedQuestions.map((question) => (
                          <QuestionItem key={question.id}>
                            <ItemHeading>
                              <ItemTitle>{question.text}</ItemTitle>
                              <Badge $tone="done">Закрыт</Badge>
                            </ItemHeading>
                            <MetaText>
                              Встреча:{' '}
                              {question.meetingTitle ||
                                meetingTitles.get(question.meetingId) ||
                                question.meetingId}
                            </MetaText>
                            {question.answer && (
                              <AnswerNote>
                                <strong>Ответ:</strong> {question.answer}
                              </AnswerNote>
                            )}
                            <ItemFoot>
                              {canToggleQuestion(question) && (
                                <Button
                                  type="button"
                                  className="rf-button"
                                  variant="secondary"
                                  disabled={busyQuestionId === question.id}
                                  aria-label={`Открыть снова вопрос: ${question.text}`}
                                  onClick={() => void changeQuestionStatus(question, 'open')}
                                >
                                  Открыть снова
                                </Button>
                              )}
                              <SourceLink record={question} context={context} />
                            </ItemFoot>
                          </QuestionItem>
                        ))}
                      </ItemList>
                    </Disclosure>
                  )}
                </SectionCard>
                {showDemoTariffCard && (
                  <TariffCard aria-labelledby="rf-plan-title">
                    <SectionHead>
                      <SectionTitle id="rf-plan-title">
                        {effectivePlan === 'team' ? 'Командный тариф' : 'Бесплатный тариф'}
                      </SectionTitle>
                      <BadgeGroup>
                        <Badge $tone="neutral">Демонстрация</Badge>
                        <Badge $tone="done">{effectivePlan === 'team' ? 'Team' : 'Free'}</Badge>
                      </BadgeGroup>
                    </SectionHead>
                    <TariffPrice>
                      {effectivePlan === 'team' ? '1 490 ₽ / месяц за команду' : '0 ₽'}
                    </TariffPrice>
                    <MetaText>{access.limit} успешных разборов текста в месяц</MetaText>
                    {hasUsage && (
                      <>
                        <QuotaLine aria-live="polite">
                          Осталось разборов: <strong>{access.remaining}</strong> из {access.limit}
                        </QuotaLine>
                        <ProgressBar
                          className="rf-quota-progress"
                          label="Использовано"
                          valueText={`${access.used} из ${access.limit} · ${Math.round(100 * access.used / Math.max(1, access.limit))}%`}
                          aria-label="Использованные разборы"
                          value={access.used}
                          max={access.limit}
                          height={14}
                          tone="auto"
                        />
                        {access.remaining === 0 && (
                          <QuotaMessage role="status">
                            Лимит разборов исчерпан. Просмотр материалов и работа с вопросами остаются
                            доступны.
                          </QuotaMessage>
                        )}
                      </>
                    )}
                    <MetaText>
                      {canManagePlan && !isStand
                        ? 'Предпросмотр тарифа: переключатель меняет вид сводки и не оформляет подписку.'
                        : 'Демонстрация условий тарифа · оплата и подписка здесь не оформляются.'}
                    </MetaText>
                  </TariffCard>
                )}
              </ColumnStack>
            </ColumnsGrid>
          </>
        )}
        {footerText && <FooterNote>{footerText}</FooterNote>}
      </ContentWrap>
    </FollowupRoot>
  );
}

function StandScreen({
  context,
  aiParseEnabled = true,
  explicitUsedRunsCount,
}: {
  context?: FollowupContext;
  aiParseEnabled?: boolean;
  explicitUsedRunsCount?: number;
}) {
  const dispatch = useFollowupDispatch();
  const { getState } = useStore<RootState>();
  const hostSession = Boolean(context?.auth) || Boolean(context?.onUnauthorized);
  const client = useMemo(
    () => createStandClient({
      includeRuns: true,
      apiBaseUrl: context?.apiBaseUrl,
      hostSession,
      onUnauthorized: context?.onUnauthorized,
    }),
    [context?.apiBaseUrl, context?.onUnauthorized, hostSession],
  );
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<
    | { kind: 'loading' }
    | { kind: 'error'; message: string; unauthorized: boolean }
    | { kind: 'ready'; data: FollowupData }
  >({ kind: 'loading' });

  useEffect(() => {
    const controller = new AbortController();
    setState({ kind: 'loading' });
    client
      .load(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          const selection = selectMeetingSelectionValue(getState());
          if (selection !== 'all' && !data.meetings.some(({ id }) => id === selection)) {
            dispatch(selectMeetingScope('all'));
          }
          setState({ kind: 'ready', data });
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          const message = error instanceof Error ? error.message : 'Не удалось загрузить сводку.';
          setState({
            kind: 'error',
            message,
            unauthorized: /сессия истекла|войдите/i.test(message),
          });
        }
      });
    return () => controller.abort();
  }, [client, dispatch, getState, revision]);

  const refresh = () => setRevision((value) => value + 1);
  const onStandQuestionUpdated = (updated: Question) => {
    setState((current) =>
      current.kind === 'ready'
        ? {
            kind: 'ready',
            data: {
              ...current.data,
              questions: current.data.questions.map((item) =>
                item.id === updated.id ? updated : item,
              ),
            },
          }
        : current,
    );
  };

  if (state.kind === 'ready') {
    return (
      <FollowupView
        key={revision}
        context={context}
        standData={state.data}
        isStand
        aiParseEnabled={aiParseEnabled}
        explicitUsedRunsCount={explicitUsedRunsCount}
        onRefresh={refresh}
        onStandQuestionStatus={(command) => client.setQuestionStatus(command)}
        onStandQuestionUpdated={onStandQuestionUpdated}
        onStandDigest={(params) => client.generateDigest(params)}
      />
    );
  }

  return (
    <FollowupRoot
      as={context?.embedded ? 'section' : 'main'}
      $embedded={Boolean(context?.embedded)}
      className={`rf-screen${context?.embedded ? ' rf-embedded' : ''}`}
      aria-label="Сводка поручений и вопросов"
    >
      <Global styles={followupGlobalStyles(context?.embedded)} />
      <ContentWrap $embedded={Boolean(context?.embedded)}>
        <StandaloneTopBar context={context} />
        <ScreenHeader>
          <div>
            <Eyebrow><span>Реплика / </span>Контроль поручений</Eyebrow>
            <ScreenTitle>Сводка команды</ScreenTitle>
            {state.kind === 'loading' && (
              <Subtitle><Skeleton height={21} width="100%" /></Subtitle>
            )}
          </div>
          <ModeBadge $tone="team">{context?.badgeLabel ?? 'Команда'}</ModeBadge>
        </ScreenHeader>
        {state.kind === 'loading' ? (
          <>
            <ControlPanel aria-hidden="true">
              <Skeleton height={68} />
              <Skeleton height={44} />
            </ControlPanel>
            <FollowupSkeleton />
          </>
        ) : (
          <ErrorCard>
            <p role="alert">{state.message}</p>
            <ErrorActions>
              {state.unauthorized && !context?.embedded && (
                <Button
                  as="a"
                  className="rf-button"
                  variant="primary"
                  href={isBrojsHost() ? '/les#/login' : appHref(context?.basePath, '/login')}
                >
                  Войти
                </Button>
              )}
              <Button
                className="rf-button"
                variant={state.unauthorized && !context?.embedded ? 'secondary' : 'primary'}
                type="button"
                onClick={refresh}
              >
                Повторить загрузку
              </Button>
            </ErrorActions>
          </ErrorCard>
        )}
      </ContentWrap>
    </FollowupRoot>
  );
}

export default function Screen({
  mode,
  context,
  monetizationEnabled,
  aiParseEnabled,
  usedRunsCount,
}: {
  mode?: 'demo' | 'stand';
  context?: FollowupContext;
  monetizationEnabled?: boolean;
  aiParseEnabled?: boolean;
  usedRunsCount?: number;
} = {}) {
  const effectiveMonetization =
    monetizationEnabled ?? context?.flags?.monetization ?? true;
  const effectiveAiParse =
    aiParseEnabled !== undefined
      ? aiParseEnabled
      : resolveBooleanFeature(
          'aiParse',
          context?.flags?.aiParse,
          typeof window !== 'undefined' ? window.location.search : '',
          true,
        );
  const [store] = useState(() =>
    createFollowupStore({
      monetizationEnabled: effectiveMonetization,
      usedRunsCount: usedRunsCount ?? 0,
    }),
  );

  useEffect(() => {
    store.dispatch(setMonetizationEnabled(effectiveMonetization));
  }, [store, effectiveMonetization]);

  useEffect(() => {
    store.dispatch(setUsedRunsCount(usedRunsCount ?? 0));
  }, [store, usedRunsCount]);

  const effectiveMode = context?.services ? 'demo' : (mode ?? context?.mode ?? 'demo');

  return (
    <FollowupEmotionProvider>
      <Provider store={store}>
        {effectiveMode === 'stand' ? (
          <StandScreen
            context={context}
            aiParseEnabled={effectiveAiParse}
            explicitUsedRunsCount={usedRunsCount}
          />
        ) : (
          <FollowupView
            context={context}
            aiParseEnabled={effectiveAiParse}
            explicitUsedRunsCount={usedRunsCount}
          />
        )}
      </Provider>
    </FollowupEmotionProvider>
  );
}
