import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import demoData from '../fixtures/team_board_sample.json';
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
import { screenStyles } from './Screen.styles';
import { getDemoEntitlements, selectMeetingItems, type DemoPlan } from './demoPlan';
import {
  createStandClient,
  isBrojsHost,
  resolveSourceRef,
  sourceHref,
  type FollowupData,
  type SetQuestionStatusCommand,
  type SourceLinkRecord,
} from './standData';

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
  className = 'rf-link',
  children,
}: {
  path: string;
  context?: FollowupContext;
  className?: string;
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
  return (
    <a className={className} href={appHref(context?.basePath, path)} onClick={onClick}>
      {children}
    </a>
  );
}

function StandaloneTopBar({ context }: { context?: FollowupContext }) {
  if (context?.embedded) return null;
  const brojs = !context?.navigate && isBrojsHost();
  const intakeHref = brojs ? '/meetings-intake' : appHref(context?.basePath, '/');
  const boardHref = brojs ? '/meetings-intake#/board' : appHref(context?.basePath, '/board');

  return (
    <nav className="rf-topbar" aria-label="Навигация Реплики">
      {context?.navigate ? (
        <NavLink path="/" context={context} className="rf-brand">
          <span className="rf-brand-mark" aria-hidden="true">R</span>
          <span>Реплика</span>
        </NavLink>
      ) : (
        <a className="rf-brand" href={intakeHref}>
          <span className="rf-brand-mark" aria-hidden="true">R</span>
          <span>Реплика</span>
        </a>
      )}
      <div className="rf-topnav">
        {context?.navigate ? (
          <>
            <NavLink path="/" context={context} className="rf-topnav-link">
              Разбор встреч
            </NavLink>
            <NavLink path="/board" context={context} className="rf-topnav-link">
              Доска задач
            </NavLink>
          </>
        ) : (
          <>
            <a className="rf-topnav-link" href={intakeHref}>
              Разбор встреч
            </a>
            <a className="rf-topnav-link" href={boardHref}>
              Доска задач
            </a>
          </>
        )}
        <span className="rf-topnav-link rf-topnav-active" aria-current="page">
          Сводка
        </span>
      </div>
    </nav>
  );
}

function FollowupSkeleton() {
  return (
    <div role="status" aria-busy="true" className="rf-skeleton">
      <span className="rf-sr-only">Загружаем сводку…</span>
      <div className="rf-metrics" aria-hidden="true">
        {[0, 1, 2].map((index) => (
          <div key={index} className="rf-metric">
            <span className="rf-skeleton-block rf-skeleton-num" />
            <span className="rf-skeleton-block rf-skeleton-label" />
          </div>
        ))}
      </div>
      <div className="rf-columns" aria-hidden="true">
        <div className="rf-stack">
          {[0, 1].map((panel) => (
            <div key={panel} className="rf-panel">
              <span className="rf-skeleton-block rf-skeleton-title" />
              {[0, 1].map((item) => (
                <div key={item} className="rf-skeleton-item">
                  <span className="rf-skeleton-block rf-skeleton-line-lg" />
                  <span className="rf-skeleton-block rf-skeleton-line-md" />
                  <span className="rf-skeleton-block rf-skeleton-line-sm" />
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="rf-stack">
          <div className="rf-panel">
            <span className="rf-skeleton-block rf-skeleton-title" />
            {[0, 1].map((item) => (
              <div key={item} className="rf-skeleton-item">
                <span className="rf-skeleton-block rf-skeleton-line-sm" />
                <span className="rf-skeleton-block rf-skeleton-line-lg" />
                <span className="rf-skeleton-block rf-skeleton-line-md" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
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
    return href ? (
      <a className="rf-link" href={href}>
        К цитате ↗
      </a>
    ) : null;
  }
  const legacyHref = sourceHref(record);
  return legacyHref ? (
    <a className="rf-link" href={legacyHref}>
      К исходной реплике
    </a>
  ) : null;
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
  if (tasks.length === 0) return <p className="rf-empty">Поручений на эти даты нет.</p>;
  return (
    <ul className="rf-list">
      {tasks.map((task) => {
        const boardHref = isStand && !context?.navigate && isBrojsHost()
          ? `/meetings-intake#${taskPath(task.id)}`
          : null;
        return (
          <li key={task.id} className="rf-task">
            <h3>{task.title}</h3>
            <p className="rf-meta">
              {task.assignee || 'Без исполнителя'} · {formatDate(task.dueDate)}
            </p>
            <p className="rf-meta">
              Встреча: {task.meetingTitle || meetingTitles.get(task.meetingId) || task.meetingId}
            </p>
            <div className="rf-task-foot">
              <span className="rf-task-status">
                {task.status === 'in_progress' ? 'В работе' : 'К работе'}
              </span>
              {boardHref ? (
                <a className="rf-link" href={boardHref}>
                  Карточка на доске
                </a>
              ) : (
                <NavLink path={taskPath(task.id)} context={context}>
                  Карточка на доске
                </NavLink>
              )}
              <SourceLink record={task} context={context} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

type FollowupViewProps = {
  context?: FollowupContext;
  standData?: FollowupData;
  isStand?: boolean;
  onRefresh?: () => void;
  onStandQuestionStatus?: (command: SetQuestionStatusCommand) => Promise<Question>;
  onStandQuestionUpdated?: (question: Question) => void;
};

function FollowupView({
  context,
  standData,
  isStand = false,
  onRefresh,
  onStandQuestionStatus,
  onStandQuestionUpdated,
}: FollowupViewProps) {
  const services = context?.services;
  const sandbox = Boolean(context?.sandbox);
  const live = Boolean(services) || isStand;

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
  const [busyQuestionId, setBusyQuestionId] = useState<string | null>(null);
  const [storageWarning, setStorageWarning] = useState('');
  const [plan, setPlan] = useState<DemoPlan>('team');
  const [meetingSelection, setMeetingSelection] = useState('all');
  const [exhausted, setExhausted] = useState(false);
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
        services.listMeetings ? services.listMeetings() : Promise.resolve([]),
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
      setStorageWarning('');
    } catch (error) {
      if (loadSeq.current === seq) {
        setStorageWarning(
          error instanceof Error ? error.message : 'Не удалось загрузить данные сводки.',
        );
      }
    } finally {
      if (loadSeq.current === seq) setLoading(false);
    }
  }, [services]);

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
      setStorageWarning('');
    } catch {
      setStorageWarning(
        'Не удалось сохранить изменения в браузере. После обновления страницы они могут потеряться.',
      );
    }
  }, [questions, live]);

  const asOfDate =
    context?.asOfDate ?? (standData ? standData.asOfDate : live ? todayIsoDate() : demoData.asOfDate);
  const timeZone = standData?.timeZone ?? demoData.timeZone;
  const meetingTitles = new Map(meetings.map((meeting) => [meeting.id, meeting.title]));
  const access = getDemoEntitlements(isStand ? 'team' : plan, exhausted);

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
    setBusyQuestionId(question.id);
    setStorageWarning('');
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
      setStorageWarning(
        error instanceof Error ? error.message : 'Не удалось обновить статус вопроса.',
      );
      if (services) {
        await reloadLive();
      }
    } finally {
      setBusyQuestionId(null);
    }
  }

  const badgeText =
    context?.badgeLabel ?? (sandbox ? 'Песочница' : live ? 'Команда' : 'Демо');

  const badgeToneClass = sandbox
    ? ' rf-demo-badge-sandbox'
    : !live
      ? ' rf-demo-badge-demo'
      : '';

  const footerText = sandbox
    ? 'Локальная песочница · Изменения сохраняются только в этом браузере и не синхронизируются с сервером.'
    : isStand
      ? `Данные стенда · ${timeZone} · Для новых данных нажмите «Обновить сводку».`
      : live
        ? 'Общее пространство команды · изменения обновляются автоматически.'
        : `Тестовые данные · ${timeZone} · Статусы вопросов сохраняются в этом браузере для этого адреса. После обновления тариф возвращается к Team, область — ко всем встречам.`;

  const Tag = context?.embedded ? 'section' : 'main';
  const progressPercent =
    access.limit > 0 ? Math.min(100, Math.round((access.used / access.limit) * 100)) : 0;

  return (
    <Tag
      className={`rf-screen${context?.embedded ? ' rf-embedded' : ''}`}
      aria-label="Сводка поручений и вопросов"
    >
      <style>{screenStyles}</style>
      <div className="rf-content">
        <StandaloneTopBar context={context} />
        <header className="rf-header">
          <div>
            <p className="rf-eyebrow">Реплика / Контроль поручений</p>
            <h1>{meetingId === null ? 'Сводка команды' : 'Сводка встречи'}</h1>
            <p className="rf-subtitle">
              Поручения и открытые вопросы · на {formatDate(asOfDate)}
              {services ? '' : ', Москва'}
            </p>
          </div>
          <span className={`rf-demo-badge${badgeToneClass}`}>{badgeText}</span>
        </header>
        {storageWarning && (
          <p className="rf-warning" role="alert">
            {storageWarning}
            {services && (
              <button
                type="button"
                className="rf-button rf-button-secondary"
                onClick={() => void reloadLive()}
              >
                Повторить
              </button>
            )}
          </p>
        )}
        <div className="rf-controls">
          {!isStand && (
            <label>
              Тариф
              <select value={plan} onChange={(event) => setPlan(event.target.value as DemoPlan)}>
                <option value="free">Free</option>
                <option value="team">Team</option>
              </select>
            </label>
          )}
          <label>
            Область сводки
            <select
              value={effectiveSelection}
              onChange={(event) => setMeetingSelection(event.target.value)}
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
            </select>
          </label>
          {isStand && onRefresh ? (
            <button
              type="button"
              className="rf-button rf-button-secondary"
              onClick={onRefresh}
            >
              Обновить сводку
            </button>
          ) : (
            <p className="rf-control-hint">
              {access.teamOverview
                ? 'Team объединяет поручения и вопросы нескольких встреч.'
                : 'Free показывает выбранную встречу. Общий обзор доступен в Team.'}
            </p>
          )}
        </div>
        {loading ? (
          <FollowupSkeleton />
        ) : (
          <>
            <div className="rf-metrics" aria-label="Показатели сводки">
              <div className={`rf-metric${overdue.length > 0 ? ' rf-metric-danger' : ''}`}>
                <strong>{overdue.length}</strong>
                <span>Просрочено</span>
              </div>
              <div className="rf-metric rf-metric-pine">
                <strong>{upcoming.length}</strong>
                <span>В ближайшие 7 дней</span>
              </div>
              <div
                className={`rf-metric${openQuestions.length > 0 ? ' rf-metric-warn' : ''}`}
                aria-live="polite"
                aria-atomic="true"
              >
                <strong>{openQuestions.length}</strong>
                <span>Открытые вопросы</span>
              </div>
            </div>
            <div className="rf-columns">
              <div className="rf-stack">
                <section className="rf-panel" aria-labelledby="rf-overdue-title">
                  <div className="rf-panel-head">
                    <h2 id="rf-overdue-title">Просрочено</h2>
                    {overdue.length > 0 && (
                      <span className="rf-badge rf-badge-danger">Требует внимания</span>
                    )}
                  </div>
                  <TaskList
                    tasks={overdue}
                    meetingTitles={meetingTitles}
                    context={context}
                    isStand={isStand}
                  />
                </section>
                <section className="rf-panel" aria-labelledby="rf-upcoming-title">
                  <div className="rf-panel-head">
                    <h2 id="rf-upcoming-title">Ближайшие сроки</h2>
                  </div>
                  <TaskList
                    tasks={upcoming}
                    meetingTitles={meetingTitles}
                    context={context}
                    isStand={isStand}
                  />
                </section>
              </div>
              <div className="rf-stack">
                <section className="rf-panel rf-questions" aria-labelledby="rf-questions-title">
                  <div className="rf-panel-head">
                    <h2 id="rf-questions-title">Вопросы встреч</h2>
                  </div>
                  {openQuestions.length === 0 && (
                    <p className="rf-empty">Открытых вопросов в выбранной области нет.</p>
                  )}
                  <ul className="rf-list">
                    {openQuestions.map((question) => (
                      <li key={question.id} className="rf-question">
                        <span className="rf-badge rf-badge-wait">Открыт</span>
                        <h3>{question.text}</h3>
                        <p className="rf-question-meeting">
                          Встреча:{' '}
                          {question.meetingTitle ||
                            meetingTitles.get(question.meetingId) ||
                            question.meetingId}
                        </p>
                        <div className="rf-question-actions">
                          {canToggleQuestion(question) && (
                            <button
                              type="button"
                              className="rf-button"
                              disabled={busyQuestionId === question.id}
                              aria-label={`Закрыть вопрос: ${question.text}`}
                              onClick={() => void changeQuestionStatus(question, 'closed')}
                            >
                              Закрыть
                            </button>
                          )}
                          <SourceLink record={question} context={context} />
                          {context?.navigate && (
                            <NavLink path="/agendas/new" context={context}>
                              В повестку
                            </NavLink>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                  {closedQuestions.length > 0 && (
                    <details className="rf-closed">
                      <summary>Закрытые вопросы ({closedQuestions.length})</summary>
                      <ul className="rf-list">
                        {closedQuestions.map((question) => (
                          <li key={question.id} className="rf-question">
                            <span className="rf-badge rf-badge-done">Закрыт</span>
                            <h3>{question.text}</h3>
                            <p className="rf-question-meeting">
                              Встреча:{' '}
                              {question.meetingTitle ||
                                meetingTitles.get(question.meetingId) ||
                                question.meetingId}
                            </p>
                            <div className="rf-question-actions">
                              {canToggleQuestion(question) && (
                                <button
                                  type="button"
                                  className="rf-button rf-button-secondary"
                                  disabled={busyQuestionId === question.id}
                                  aria-label={`Открыть снова вопрос: ${question.text}`}
                                  onClick={() => void changeQuestionStatus(question, 'open')}
                                >
                                  Открыть снова
                                </button>
                              )}
                              <SourceLink record={question} context={context} />
                            </div>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </section>
                {!isStand && (
                  <section className="rf-panel" aria-labelledby="rf-plan-title">
                    <div className="rf-panel-head">
                      <h2 id="rf-plan-title">
                        {plan === 'team' ? 'Командный тариф' : 'Бесплатный тариф'}
                      </h2>
                      <span className="rf-badge rf-badge-done">
                        {plan === 'team' ? 'Team' : 'Free'}
                      </span>
                    </div>
                    <p className="rf-price">
                      {plan === 'team' ? '1 490 ₽ / месяц за команду' : '0 ₽'}
                    </p>
                    <p className="rf-meta">{access.limit} успешных разборов текста в месяц</p>
                    <p className="rf-quota" aria-live="polite">
                      Осталось разборов: <strong>{access.remaining}</strong> из {access.limit}
                    </p>
                    <div
                      className="rf-progress-track"
                      role="progressbar"
                      aria-label="Использованные разборы"
                      aria-valuenow={access.used}
                      aria-valuemin={0}
                      aria-valuemax={access.limit}
                    >
                      <div
                        className={`rf-progress-fill${access.remaining === 0 ? ' rf-progress-fill-full' : ''}`}
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                    <label className="rf-quota-toggle">
                      <input
                        type="checkbox"
                        checked={exhausted}
                        onChange={(event) => setExhausted(event.target.checked)}
                      />
                      Показать исчерпанный лимит
                    </label>
                    {access.remaining === 0 && (
                      <p className="rf-quota-message" role="status">
                        Лимит разборов исчерпан. Просмотр материалов и работа с вопросами остаются
                        доступны.
                      </p>
                    )}
                    <p className="rf-demo-note">
                      Пилотный режим · оплата пока не подключена.
                    </p>
                  </section>
                )}
              </div>
            </div>
          </>
        )}
        <footer className="rf-footer">{footerText}</footer>
      </div>
    </Tag>
  );
}

function StandScreen({ context }: { context?: FollowupContext }) {
  const [client] = useState(() =>
    createStandClient({ includeRuns: true, apiBaseUrl: context?.apiBaseUrl }),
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
        if (!controller.signal.aborted) setState({ kind: 'ready', data });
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
  }, [client, revision]);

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
        onRefresh={refresh}
        onStandQuestionStatus={(command) => client.setQuestionStatus(command)}
        onStandQuestionUpdated={onStandQuestionUpdated}
      />
    );
  }

  const Tag = context?.embedded ? 'section' : 'main';
  return (
    <Tag
      className={`rf-screen${context?.embedded ? ' rf-embedded' : ''}`}
      aria-label="Сводка поручений и вопросов"
    >
      <style>{screenStyles}</style>
      <div className="rf-content">
        <StandaloneTopBar context={context} />
        <header className="rf-header">
          <div>
            <p className="rf-eyebrow">Реплика / Контроль поручений</p>
            <h1>Сводка команды</h1>
          </div>
          <span className="rf-demo-badge">{context?.badgeLabel ?? 'Команда'}</span>
        </header>
        {state.kind === 'loading' ? (
          <FollowupSkeleton />
        ) : (
          <div className="rf-panel rf-error-card">
            <p role="alert">{state.message}</p>
            <button className="rf-button" type="button" onClick={refresh}>
              Повторить загрузку
            </button>
          </div>
        )}
      </div>
    </Tag>
  );
}

export default function Screen({
  mode,
  context,
}: {
  mode?: 'demo' | 'stand';
  context?: FollowupContext;
} = {}) {
  const effectiveMode = context?.services ? 'demo' : (mode ?? context?.mode ?? 'demo');
  return effectiveMode === 'stand' ? (
    <StandScreen context={context} />
  ) : (
    <FollowupView context={context} />
  );
}
