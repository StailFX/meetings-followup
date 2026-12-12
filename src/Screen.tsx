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
} from './followup';
import {
  ActionButton,
  ActionLink,
  Badge,
  BrandLink,
  BrandMark,
  ClosedDetails,
  ColumnsGrid,
  ColumnStack,
  ContentWrap,
  ControlField,
  ControlHint,
  ControlPanel,
  DemoNote,
  EmptyText,
  ErrorCard,
  Eyebrow,
  FollowupRoot,
  followupGlobalStyles,
  FooterNote,
  ItemFoot,
  ItemList,
  ItemTitle,
  KpiCard,
  KpiGrid,
  MetaText,
  ModeBadge,
  ProgressFill,
  ProgressTrack,
  QuestionItem,
  QuestionMeetingText,
  QuotaLine,
  QuotaMessage,
  QuotaToggle,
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
  StyledSelect,
  Subtitle,
  TariffCard,
  TariffPrice,
  TaskItem,
  TopNavActive,
  TopNavGroup,
  TopNavLink,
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
  selectSimulateExhausted,
  setBusyQuestionId,
  setError,
  setMonetizationEnabled,
  setPlanId,
  setSimulateExhausted,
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
    <ActionLink href={href} onClick={onClick}>
      {children}
    </ActionLink>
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
    return href ? <ActionLink href={href}>К цитате ↗</ActionLink> : null;
  }
  const legacyHref = sourceHref(record);
  return legacyHref ? <ActionLink href={legacyHref}>К исходной реплике</ActionLink> : null;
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
  if (tasks.length === 0) return <EmptyText>Поручений на эти даты нет.</EmptyText>;
  return (
    <ItemList>
      {tasks.map((task) => {
        const boardHref =
          isStand && !context?.navigate && isBrojsHost()
            ? `/meetings-intake#${taskPath(task.id)}`
            : null;
        return (
          <TaskItem key={task.id}>
            <ItemTitle>{task.title}</ItemTitle>
            <MetaText>
              {task.assignee || 'Без исполнителя'} · {formatDate(task.dueDate)}
            </MetaText>
            <MetaText>
              Встреча: {task.meetingTitle || meetingTitles.get(task.meetingId) || task.meetingId}
            </MetaText>
            <ItemFoot>
              <StatusPill>{task.status === 'in_progress' ? 'В работе' : 'К работе'}</StatusPill>
              {boardHref ? (
                <ActionLink href={boardHref}>Карточка на доске</ActionLink>
              ) : (
                <NavLink path={taskPath(task.id)} context={context}>
                  Карточка на доске
                </NavLink>
              )}
              <SourceLink record={task} context={context} />
            </ItemFoot>
          </TaskItem>
        );
      })}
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
  const sandbox = Boolean(context?.sandbox);
  const live = Boolean(services) || isStand;

  const plan = useFollowupSelector(selectPlanId);
  const meetingSelection = useFollowupSelector(selectMeetingSelectionValue);
  const exhausted = useFollowupSelector(selectSimulateExhausted);
  const monetizationEnabled = useFollowupSelector(selectMonetizationEnabled);
  const busyQuestionId = useFollowupSelector(selectBusyQuestionId);
  const storageWarning = useFollowupSelector(selectError);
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
    if (explicitUsedRunsCount === undefined) {
      dispatch(setUsedRunsCount(standData.usedRunsCount ?? 0));
    }
  }, [dispatch, explicitUsedRunsCount, isStand, standData]);

  const reloadLive = useCallback(async () => {
    if (!services) return;
    const seq = ++loadSeq.current;
    try {
      const [loadedTasks, loadedQuestions, loadedMeetings] = await Promise.all([
        services.listTasks(),
        services.listQuestions(),
        services.listMeetings ? services.listMeetings().catch(() => []) : Promise.resolve([]),
      ]);
      if (loadSeq.current !== seq) return;
      setTasks(loadedTasks);
      setQuestions([...loadedQuestions]);
      if (explicitUsedRunsCount === undefined) {
        dispatch(setUsedRunsCount(loadedMeetings.length));
      }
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
        dispatch(
          setError(
            error instanceof Error ? error.message : 'Не удалось загрузить данные сводки.',
          ),
        );
      }
    } finally {
      if (loadSeq.current === seq) setLoading(false);
    }
  }, [dispatch, explicitUsedRunsCount, services]);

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
  const { overdue, upcoming, openQuestions } = getFollowup(scopedTasks, scopedQuestions, asOfDate);
  const closedQuestions = scopedQuestions.filter((question) => question.status === 'closed');

  const canToggleQuestion = (question: Question) => {
    if (!isStand) return true;
    return Boolean(onStandQuestionStatus && typeof question.revision === 'number');
  };

  async function changeQuestionStatus(question: Question, status: QuestionStatus) {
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
    : isStand
      ? `Данные стенда · ${timeZone} · Для новых данных нажмите «Обновить сводку».`
      : live
        ? 'Общее пространство команды · изменения обновляются автоматически.'
        : `Тестовые данные · ${timeZone} · Статусы вопросов сохраняются в этом браузере для этого адреса. После обновления тариф возвращается к Team, область — ко всем встречам.`;

  const effectivePlan: DemoPlan = !monetizationEnabled || isStand ? 'team' : plan;
  const progressPercent =
    access.limit > 0 ? Math.min(100, Math.round((access.used / access.limit) * 100)) : 0;

  return (
    <FollowupRoot
      as={context?.embedded ? 'section' : 'main'}
      $embedded={Boolean(context?.embedded)}
      className={`rf-screen${context?.embedded ? ' rf-embedded' : ''}`}
      aria-label="Сводка поручений и вопросов"
    >
      <Global styles={followupGlobalStyles} />
      <ContentWrap $embedded={Boolean(context?.embedded)}>
        <StandaloneTopBar context={context} />
        <ScreenHeader>
          <div>
            <Eyebrow>Реплика / Контроль поручений</Eyebrow>
            <ScreenTitle>{meetingId === null ? 'Сводка команды' : 'Сводка встречи'}</ScreenTitle>
            <Subtitle>
              Поручения и открытые вопросы · на {formatDate(asOfDate)}
              {services ? '' : ', Москва'}
            </Subtitle>
          </div>
          <ModeBadge $tone={badgeTone}>{badgeText}</ModeBadge>
        </ScreenHeader>
        {storageWarning && (
          <WarningBanner role="alert">
            {storageWarning}
            {services && (
              <ActionButton
                type="button"
                className="rf-button"
                $variant="secondary"
                onClick={() => void reloadLive()}
              >
                Повторить
              </ActionButton>
            )}
          </WarningBanner>
        )}
        <ControlPanel>
          {monetizationEnabled && !isStand && (
            <ControlField>
              Тариф
              <StyledSelect
                value={plan}
                onChange={(event) => dispatch(setPlanId(event.target.value as DemoPlan))}
              >
                <option value="free">Free</option>
                <option value="team">Team</option>
              </StyledSelect>
            </ControlField>
          )}
          <ControlField>
            Область сводки
            <StyledSelect
              value={effectiveSelection}
              onChange={(event) => dispatch(selectMeetingScope(event.target.value))}
              disabled={!access.teamOverview && meetings.length === 0}
            >
              {access.teamOverview && <option value="all">Все встречи команды</option>}
              {!access.teamOverview && meetings.length === 0 && (
                <option value="">Нет встреч</option>
              )}
              {meetings.map((meeting) => (
                <option key={meeting.id} value={meeting.id}>
                  {meeting.title}
                </option>
              ))}
            </StyledSelect>
          </ControlField>
          {isStand && onRefresh ? (
            <ActionButton
              type="button"
              className="rf-button"
              $variant="secondary"
              onClick={onRefresh}
            >
              Обновить сводку
            </ActionButton>
          ) : monetizationEnabled ? (
            <ControlHint>
              {access.teamOverview
                ? 'Team объединяет поручения и вопросы нескольких встреч.'
                : 'Free показывает выбранную встречу. Общий обзор доступен в Team.'}
            </ControlHint>
          ) : null}
        </ControlPanel>
        {loading ? (
          <FollowupSkeleton />
        ) : (
          <>
            <KpiGrid aria-label="Показатели сводки">
              <KpiCard className="rf-metric" $tone={overdue.length > 0 ? 'danger' : 'default'}>
                <strong>{overdue.length}</strong>
                <span>Просрочено</span>
              </KpiCard>
              <KpiCard className="rf-metric" $tone="pine">
                <strong>{upcoming.length}</strong>
                <span>В ближайшие 7 дней</span>
              </KpiCard>
              <KpiCard
                className="rf-metric"
                $tone={openQuestions.length > 0 ? 'warn' : 'default'}
                aria-live="polite"
                aria-atomic="true"
              >
                <strong>{openQuestions.length}</strong>
                <span>Открытые вопросы</span>
              </KpiCard>
            </KpiGrid>
            <ColumnsGrid>
              <ColumnStack>
                <SectionCard aria-labelledby="rf-overdue-title">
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
                <SectionCard aria-labelledby="rf-upcoming-title">
                  <SectionHead>
                    <SectionTitle id="rf-upcoming-title">Ближайшие сроки</SectionTitle>
                  </SectionHead>
                  <TaskList
                    tasks={upcoming}
                    meetingTitles={meetingTitles}
                    context={context}
                    isStand={isStand}
                  />
                </SectionCard>
              </ColumnStack>
              <ColumnStack>
                <SectionCard aria-labelledby="rf-questions-title">
                  <SectionHead>
                    <SectionTitle id="rf-questions-title">Вопросы встреч</SectionTitle>
                  </SectionHead>
                  {openQuestions.length === 0 && (
                    <EmptyText>Открытых вопросов в выбранной области нет.</EmptyText>
                  )}
                  <ItemList>
                    {openQuestions.map((question) => (
                      <QuestionItem key={question.id}>
                        <Badge $tone="wait">Открыт</Badge>
                        <ItemTitle $question>{question.text}</ItemTitle>
                        <QuestionMeetingText>
                          Встреча:{' '}
                          {question.meetingTitle ||
                            meetingTitles.get(question.meetingId) ||
                            question.meetingId}
                        </QuestionMeetingText>
                        <ItemFoot>
                          {canToggleQuestion(question) && (
                            <ActionButton
                              type="button"
                              className="rf-button"
                              disabled={busyQuestionId === question.id}
                              aria-label={`Закрыть вопрос: ${question.text}`}
                              onClick={() => void changeQuestionStatus(question, 'closed')}
                            >
                              Закрыть
                            </ActionButton>
                          )}
                          <SourceLink record={question} context={context} />
                          {context?.navigate && (
                            <NavLink path="/agendas/new" context={context}>
                              В повестку
                            </NavLink>
                          )}
                        </ItemFoot>
                      </QuestionItem>
                    ))}
                  </ItemList>
                  {closedQuestions.length > 0 && (
                    <ClosedDetails>
                      <summary>Закрытые вопросы ({closedQuestions.length})</summary>
                      <ItemList>
                        {closedQuestions.map((question) => (
                          <QuestionItem key={question.id}>
                            <Badge $tone="done">Закрыт</Badge>
                            <ItemTitle $question>{question.text}</ItemTitle>
                            <QuestionMeetingText>
                              Встреча:{' '}
                              {question.meetingTitle ||
                                meetingTitles.get(question.meetingId) ||
                                question.meetingId}
                            </QuestionMeetingText>
                            <ItemFoot>
                              {canToggleQuestion(question) && (
                                <ActionButton
                                  type="button"
                                  className="rf-button"
                                  $variant="secondary"
                                  disabled={busyQuestionId === question.id}
                                  aria-label={`Открыть снова вопрос: ${question.text}`}
                                  onClick={() => void changeQuestionStatus(question, 'open')}
                                >
                                  Открыть снова
                                </ActionButton>
                              )}
                              <SourceLink record={question} context={context} />
                            </ItemFoot>
                          </QuestionItem>
                        ))}
                      </ItemList>
                    </ClosedDetails>
                  )}
                </SectionCard>
                {monetizationEnabled && (
                  <TariffCard aria-labelledby="rf-plan-title">
                    <SectionHead>
                      <SectionTitle id="rf-plan-title">
                        {effectivePlan === 'team' ? 'Командный тариф' : 'Бесплатный тариф'}
                      </SectionTitle>
                      <Badge $tone="done">{effectivePlan === 'team' ? 'Team' : 'Free'}</Badge>
                    </SectionHead>
                    <TariffPrice>
                      {effectivePlan === 'team' ? '1 490 ₽ / месяц за команду' : '0 ₽'}
                    </TariffPrice>
                    <MetaText>{access.limit} успешных разборов текста в месяц</MetaText>
                    <QuotaLine aria-live="polite">
                      Осталось разборов: <strong>{access.remaining}</strong> из {access.limit}
                    </QuotaLine>
                    <ProgressTrack
                      role="progressbar"
                      aria-label="Использованные разборы"
                      aria-valuenow={access.used}
                      aria-valuemin={0}
                      aria-valuemax={access.limit}
                    >
                      <ProgressFill
                        $full={access.remaining === 0}
                        style={{ width: `${progressPercent}%` }}
                      />
                    </ProgressTrack>
                    <QuotaToggle>
                      <input
                        type="checkbox"
                        checked={exhausted}
                        onChange={(event) => dispatch(setSimulateExhausted(event.target.checked))}
                      />
                      Показать исчерпанный лимит
                    </QuotaToggle>
                    {access.remaining === 0 && (
                      <QuotaMessage role="status">
                        Лимит разборов исчерпан. Просмотр материалов и работа с вопросами остаются
                        доступны.
                      </QuotaMessage>
                    )}
                    <DemoNote>Пилотный режим · оплата пока не подключена.</DemoNote>
                  </TariffCard>
                )}
              </ColumnStack>
            </ColumnsGrid>
          </>
        )}
        <FooterNote>{footerText}</FooterNote>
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
  const client = useMemo(
    () => createStandClient({ includeRuns: true, apiBaseUrl: context?.apiBaseUrl }),
    [context?.apiBaseUrl],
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
          if (explicitUsedRunsCount === undefined) {
            dispatch(setUsedRunsCount(data.usedRunsCount));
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
  }, [client, dispatch, explicitUsedRunsCount, getState, revision]);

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
      <Global styles={followupGlobalStyles} />
      <ContentWrap $embedded={Boolean(context?.embedded)}>
        <StandaloneTopBar context={context} />
        <ScreenHeader>
          <div>
            <Eyebrow>Реплика / Контроль поручений</Eyebrow>
            <ScreenTitle>Сводка команды</ScreenTitle>
          </div>
          <ModeBadge $tone="team">{context?.badgeLabel ?? 'Команда'}</ModeBadge>
        </ScreenHeader>
        {state.kind === 'loading' ? (
          <FollowupSkeleton />
        ) : (
          <ErrorCard>
            <p role="alert">{state.message}</p>
            <ActionButton className="rf-button" type="button" onClick={refresh}>
              Повторить загрузку
            </ActionButton>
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
    if (usedRunsCount !== undefined) {
      store.dispatch(setUsedRunsCount(usedRunsCount));
    }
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
