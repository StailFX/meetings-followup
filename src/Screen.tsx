import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import data from '../fixtures/team_board_sample.json';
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

export type FollowupServices = {
  listMeetings?: () => Promise<readonly MeetingSummary[]>;
  listTasks: () => Promise<readonly Task[]>;
  listQuestions: () => Promise<readonly Question[]>;
  setQuestionStatus: (command: {
    questionId: string;
    expectedRevision: number;
    requestId: string;
    status: QuestionStatus;
  }) => Promise<Question>;
  subscribe?: (entity: 'task' | 'question' | 'run', onChange: () => void) => () => void;
};

export type FollowupContext = {
  basePath?: string;
  asOfDate?: string;
  navigate?: (path: string) => void;
  embedded?: boolean;
  services?: FollowupServices;
};

const STORAGE_KEY = `replica:demo:${data.teamId}:followup:questions:v1`;
const formatDate = (date?: string | null) => (date ? date.split('-').reverse().join('.') : 'Срок не указан');
const newRequestId = () =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

// Временное хранилище автономного демо. При интеграции заменяется services оболочки.
function loadDemoQuestions(): Question[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) {
      return data.questions.map((question) => ({ ...question }));
    }
    const statuses = saved as Record<string, unknown>;
    return data.questions.map((question) => {
      const status = statuses[question.id];
      return { ...question, status: status === 'open' || status === 'closed' ? status : question.status };
    });
  } catch {
    return data.questions.map((question) => ({ ...question }));
  }
}

function NavLink({
  path,
  context,
  children,
}: {
  path: string;
  context?: FollowupContext;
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
    <a className="rf-link" href={appHref(context?.basePath, path)} onClick={onClick}>
      {children}
    </a>
  );
}

function TaskList({
  tasks,
  meetingTitles,
  context,
}: {
  tasks: readonly Task[];
  meetingTitles: Map<string, string>;
  context?: FollowupContext;
}) {
  if (tasks.length === 0) return <p className="rf-empty">Поручений на эти даты нет.</p>;
  return (
    <ul className="rf-list">
      {tasks.map((task) => (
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
            <NavLink path={taskPath(task.id)} context={context}>
              Карточка на доске
            </NavLink>
            {task.source && (
              <NavLink path={sourcePath(task.source)} context={context}>
                К цитате ↗
              </NavLink>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function Screen({ context }: { context?: FollowupContext } = {}) {
  const services = context?.services;
  const live = Boolean(services);
  const [tasks, setTasks] = useState<readonly Task[]>(() => (live ? [] : data.tasks));
  const [meetings, setMeetings] = useState<readonly MeetingSummary[]>(() =>
    live ? [] : data.meetings,
  );
  const [questions, setQuestions] = useState<Question[]>(() => (live ? [] : loadDemoQuestions()));
  const [loading, setLoading] = useState(live);
  const [busyQuestionId, setBusyQuestionId] = useState<string | null>(null);
  const [storageWarning, setStorageWarning] = useState('');
  const [plan, setPlan] = useState<DemoPlan>('team');
  const [meetingSelection, setMeetingSelection] = useState('all');
  const [exhausted, setExhausted] = useState(false);
  const loadSeq = useRef(0);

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

  const asOfDate = context?.asOfDate ?? (live ? todayIsoDate() : data.asOfDate);
  const meetingTitles = new Map(meetings.map((meeting) => [meeting.id, meeting.title]));
  const access = getDemoEntitlements(plan, exhausted);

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

  async function changeQuestionStatus(question: Question, status: QuestionStatus) {
    if (!services) {
      setQuestions((current) =>
        current.map((item) => (item.id === question.id ? { ...item, status } : item)),
      );
      return;
    }
    if (busyQuestionId) return;
    setBusyQuestionId(question.id);
    setStorageWarning('');
    try {
      const updated = await services.setQuestionStatus({
        questionId: question.id,
        expectedRevision: question.revision ?? 1,
        requestId: newRequestId(),
        status,
      });
      setQuestions((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    } catch (error) {
      setStorageWarning(
        error instanceof Error ? error.message : 'Не удалось обновить статус вопроса.',
      );
      await reloadLive();
    } finally {
      setBusyQuestionId(null);
    }
  }

  const Tag = context?.embedded ? 'section' : 'main';

  return (
    <Tag className={`rf-screen${context?.embedded ? ' rf-embedded' : ''}`} aria-label="Сводка поручений и вопросов">
      <style>{screenStyles}</style>
      <div className="rf-content">
        <header className="rf-header">
          <div>
            <p className="rf-eyebrow">Реплика / Контроль поручений</p>
            <h1>{meetingId === null ? 'Сводка команды' : 'Сводка встречи'}</h1>
            <p className="rf-subtitle">
              Поручения и открытые вопросы · на {formatDate(asOfDate)}
              {live ? '' : ', Москва'}
            </p>
          </div>
          <span className="rf-demo-badge">{live ? 'Живые данные' : 'Демо'}</span>
        </header>
        {storageWarning && (
          <p className="rf-warning" role="alert">
            {storageWarning}
            {live && (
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
          <label>
            Демонстрационный тариф
            <select value={plan} onChange={(event) => setPlan(event.target.value as DemoPlan)}>
              <option value="free">Free</option>
              <option value="team">Team</option>
            </select>
          </label>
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
          <p className="rf-control-hint">
            {access.teamOverview
              ? 'Team объединяет поручения и вопросы нескольких встреч.'
              : 'Free показывает выбранную встречу. Общий обзор доступен в Team.'}
          </p>
        </div>
        {loading ? (
          <p role="status" className="rf-panel">
            Загружаем сводку…
          </p>
        ) : (
          <>
            <div className="rf-metrics" aria-label="Показатели сводки">
              <div className="rf-metric">
                <strong>{overdue.length}</strong>
                <span>Просрочено</span>
              </div>
              <div className="rf-metric">
                <strong>{upcoming.length}</strong>
                <span>В ближайшие 7 дней</span>
              </div>
              <div className="rf-metric" aria-live="polite" aria-atomic="true">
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
                  <TaskList tasks={overdue} meetingTitles={meetingTitles} context={context} />
                </section>
                <section className="rf-panel" aria-labelledby="rf-upcoming-title">
                  <div className="rf-panel-head">
                    <h2 id="rf-upcoming-title">Ближайшие сроки</h2>
                  </div>
                  <TaskList tasks={upcoming} meetingTitles={meetingTitles} context={context} />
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
                          <button
                            type="button"
                            className="rf-button"
                            disabled={busyQuestionId === question.id}
                            aria-label={`Закрыть вопрос: ${question.text}`}
                            onClick={() => void changeQuestionStatus(question, 'closed')}
                          >
                            Закрыть
                          </button>
                          {question.source && (
                            <NavLink path={sourcePath(question.source)} context={context}>
                              К цитате ↗
                            </NavLink>
                          )}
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
                              <button
                                type="button"
                                className="rf-button rf-button-secondary"
                                disabled={busyQuestionId === question.id}
                                aria-label={`Открыть снова вопрос: ${question.text}`}
                                onClick={() => void changeQuestionStatus(question, 'open')}
                              >
                                Открыть снова
                              </button>
                              {question.source && (
                                <NavLink path={sourcePath(question.source)} context={context}>
                                  К цитате ↗
                                </NavLink>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </section>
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
                  <progress
                    className="rf-progress"
                    value={access.used}
                    max={access.limit}
                    aria-label="Использованные разборы"
                  />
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
                    Демонстрация тарифов и расхода. Цена Team — гипотеза для пилота; оплата не
                    подключена.
                  </p>
                </section>
              </div>
            </div>
          </>
        )}
        <footer className="rf-footer">
          {live
            ? 'Общие данные команды из PostgreSQL · Изменения вопросов и поручений синхронизируются между вкладками.'
            : `Тестовые данные · ${data.timeZone} · Статусы вопросов сохраняются в этом браузере для этого адреса. После обновления демотариф возвращается к Team, область — ко всем встречам.`}
        </footer>
      </div>
    </Tag>
  );
}
