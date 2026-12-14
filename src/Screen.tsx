import { ActionPill, Button, ButtonBase, Disclosure, ProgressBar, Select, Skeleton } from '@replica/ui';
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
import { DeadlineCalendar } from './DeadlineCalendar';
import demoData from '../fixtures/team_board_sample.json';
import { selectMeetingItems, type DemoPlan } from './demoPlan';
import {
  appHref,
  getFollowup,
  sourcePath,
  taskPath,
  todayIsoDate,
  type MeetingSummary,
  type Question,
  type QuestionStatus,
  type Task,
  type UnconfirmedTaskItem,
} from './followup';
import {
  Badge,
  BadgeGroup,
  BrandLink,
  BrandMark,
  ColumnsGrid,
  ColumnStack,
  ContentWrap,
  ControlHint,
  ControlPanel,
  PlanChooser,
  ScopeField,
  EmptyText,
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
  resolveSourceRef,
  sourceHref,
  type FollowupData,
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
  subscribe?: (entity: 'task' | 'question' | 'run', onChange: () => void) => () => void;
};

export type FollowupContext = {
  auth?: { role: 'owner' | 'lead' | 'member' | 'viewer'; user?: unknown; permissions?: unknown };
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
  };
};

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
          <BrandMark aria-hidden="true">R</BrandMark>
          <span>Реплика</span>
        </NavLink>
      ) : (
        <BrandLink href={intakeHref}>
          <BrandMark aria-hidden="true">R</BrandMark>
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
                  {assignmentState === 'rejected' ? (
                    <Badge $tone="danger">
                      {canReassignRejected ? 'Отказ · переназначить' : 'Отказ'}
                    </Badge>
                  ) : (
                    <Badge $tone="neutral">Ожидает ответа</Badge>
                  )}
                  {urgency === 'overdue' && <Badge $tone="danger">Срок прошёл</Badge>}
                  {urgency === 'soon' && <Badge $tone="wait">Скоро срок</Badge>}
                </UnconfirmedHeading>
                <UnconfirmedMeta>
                  {task.assignee || 'Без исполнителя'} · {formatDate(task.dueDate)} · {meetingLabel}
                </UnconfirmedMeta>
              </UnconfirmedMain>
              <UnconfirmedActions>
                <TaskBoardLink taskId={task.id} context={context} isStand={isStand}>
                  {assignmentState === 'rejected' && canReassignRejected ? 'Переназначить' : 'К задаче'}
                </TaskBoardLink>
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
}: {
  tasks: readonly Task[];
  meetingTitles: Map<string, string>;
  context?: FollowupContext;
  isStand?: boolean;
}) {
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
  explicitUsedRunsCount?: number;
  onRefresh?: () => void;
  onStandQuestionStatus?: (command: SetQuestionStatusCommand) => Promise<Question>;
  onStandQuestionUpdated?: (question: Question) => void;
};

function FollowupView({
  context,
  standData,
  isStand = false,
  explicitUsedRunsCount,
  onRefresh,
  onStandQuestionStatus,
  onStandQuestionUpdated,
}: FollowupViewProps) {
  const dispatch = useFollowupDispatch();
  const services = context?.services;
  const onUnauthorized = context?.onUnauthorized;
  const sandbox = Boolean(context?.sandbox);
  const canManagePlan = !context?.auth || context.auth.role === 'owner';
  const canEditQuestions = canManagePlan || context?.auth?.role === 'lead';
  const live = Boolean(services) || isStand;

  const plan = useFollowupSelector(selectPlanId);
  const meetingSelection = useFollowupSelector(selectMeetingSelectionValue);
  const monetizationEnabled = useFollowupSelector(selectMonetizationEnabled);
  const busyQuestionId = useFollowupSelector(selectBusyQuestionId);
  const storageWarning = useFollowupSelector(selectError);
  // Neither /runs nor listMeetings is a monthly usage counter.
  const hasUsage = explicitUsedRunsCount !== undefined
    && Number.isSafeInteger(explicitUsedRunsCount) && explicitUsedRunsCount >= 0;
  const access = useFollowupSelector((state) => selectEntitlements(state, isStand));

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
    setLoading(true);
    void reloadLive();
    const unsubTask = services.subscribe?.('task', () => void reloadLive());
    const unsubQ = services.subscribe?.('question', () => void reloadLive());
    const unsubRun = services.subscribe?.('run', () => void reloadLive());
    const onVisible = () => {
      if (document.visibilityState === 'visible') void reloadLive();
    };
    const onFocus = () => void reloadLive();
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      loadSeq.current++;
      unsubTask?.();
      unsubQ?.();
      unsubRun?.();
      window.removeEventListener('focus', onFocus);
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

  const scopedTasks = selectMeetingItems(tasks, meetingId);
  const scopedQuestions = selectMeetingItems(questions, meetingId);
  const { overdue, upcoming, openQuestions, unconfirmed, pending, rejected } = getFollowup(
    scopedTasks,
    scopedQuestions,
    asOfDate,
  );
  const closedQuestions = scopedQuestions.filter((question) => question.status === 'closed');

  const canToggleQuestion = (question: Question) => {
    if (!canEditQuestions) return false;
    if (!isStand) return true;
    return Boolean(onStandQuestionStatus && typeof question.revision === 'number');
  };

  async function changeQuestionStatus(question: Question, status: QuestionStatus) {
    if (!canToggleQuestion(question)) return;
    if (!live) {
      setQuestions((current) =>
        current.map((item) => (item.id === question.id ? { ...item, status } : item)),
      );
      return;
    }
    const writer = services ? services.setQuestionStatus : onStandQuestionStatus;
    if (!writer || busyQuestionId) return;
    dispatch(setBusyQuestionId(question.id));
    dispatch(clearError());
    try {
      const updated = await writer({
        questionId: question.id,
        expectedRevision: question.revision ?? 1,
        requestId: newRequestId(),
        status,
      });
      setQuestions((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      onStandQuestionUpdated?.(updated);
    } catch (error) {
      if (services && isUnauthorized(error)) {
        onUnauthorized?.();
        dispatch(setError('Сессия истекла. Войдите снова.'));
        return;
      }
      dispatch(
        setError(error instanceof Error ? error.message : 'Не удалось обновить статус вопроса.'),
      );
      if (services) {
        await reloadLive();
      }
    } finally {
      dispatch(setBusyQuestionId(null));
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

  const showPlanChooser = monetizationEnabled && !isStand && canManagePlan;
  const effectivePlan: DemoPlan = !monetizationEnabled || isStand ? 'team' : plan;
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
          ) : monetizationEnabled ? (
            <ControlHint>
              {access.teamOverview
                ? 'Демонстрация Team: общий обзор сроков, ожидающих ответа и вопросов по всем встречам.'
                : 'Демонстрация Free: обзор одной выбранной встречи. Общий список сроков и ожидающих ответа доступен в Team.'}
            </ControlHint>
          ) : null}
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
                { id: 'upcoming', label: 'Ближайшие 7 дней', count: upcoming.length,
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
                      const section = event.currentTarget.closest('.rf-screen')?.querySelector<HTMLElement>(`#rf-${id}`);
                      section?.focus({ preventScroll: true });
                      section?.scrollIntoView?.({
                        block: 'start',
                        behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
                      });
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
                  />
                </SectionCard>
                <SectionCard id="rf-upcoming" tabIndex={-1} aria-labelledby="rf-upcoming-title">
                  <SectionHead>
                    <SectionTitle id="rf-upcoming-title">Ближайшие сроки</SectionTitle>
                  </SectionHead>
                  <DeadlineCalendar
                    key={`${asOfDate}/${effectivePlan}/${effectiveSelection}`}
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
                    {openQuestions.map((question) => (
                      <QuestionItem key={question.id}>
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
                        <ItemFoot>
                          {canToggleQuestion(question) && (
                            <Button
                              type="button"
                              className="rf-button"
                              disabled={busyQuestionId === question.id}
                              aria-label={`Закрыть вопрос: ${question.text}`}
                              onClick={() => void changeQuestionStatus(question, 'closed')}
                            >
                              Закрыть
                            </Button>
                          )}
                          <SourceLink record={question} context={context} />
                          {canEditQuestions && context?.navigate && (
                            <NavLink path={`/agendas/new?questionId=${encodeURIComponent(question.id)}`} context={context}>
                              В повестку
                            </NavLink>
                          )}
                        </ItemFoot>
                      </QuestionItem>
                    ))}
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
                {monetizationEnabled && (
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
  explicitUsedRunsCount,
}: {
  context?: FollowupContext;
  explicitUsedRunsCount?: number;
}) {
  const dispatch = useFollowupDispatch();
  const { getState } = useStore<RootState>();
  const hostSession = Boolean(context?.auth);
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
    { kind: 'loading' } | { kind: 'error'; message: string } | { kind: 'ready'; data: FollowupData }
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
          setState({
            kind: 'error',
            message: error instanceof Error ? error.message : 'Не удалось загрузить сводку.',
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
        explicitUsedRunsCount={explicitUsedRunsCount}
        onRefresh={refresh}
        onStandQuestionStatus={(command) => client.setQuestionStatus(command)}
        onStandQuestionUpdated={onStandQuestionUpdated}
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
            <Subtitle><Skeleton height={21} width="100%" /></Subtitle>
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
            <Button className="rf-button" type="button" onClick={refresh}>
              Повторить загрузку
            </Button>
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
  usedRunsCount,
}: {
  mode?: 'demo' | 'stand';
  context?: FollowupContext;
  monetizationEnabled?: boolean;
  usedRunsCount?: number;
} = {}) {
  const effectiveMonetization =
    monetizationEnabled ?? context?.flags?.monetization ?? true;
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
          <StandScreen context={context} explicitUsedRunsCount={usedRunsCount} />
        ) : (
          <FollowupView context={context} explicitUsedRunsCount={usedRunsCount} />
        )}
      </Provider>
    </FollowupEmotionProvider>
  );
}
