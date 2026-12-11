import { useEffect, useState } from 'react';
import demoData from '../fixtures/team_board_sample.json';
import { createStandClient, sourceHref } from './standData';
import type { FollowupData } from './standData';
import { getFollowup } from './followup';
import type { Question, Task } from './followup';
import { screenStyles } from './Screen.styles';
import { getDemoEntitlements, selectMeetingItems } from './demoPlan';
import type { DemoPlan } from './demoPlan';

const STORAGE_KEY = `replica:demo:${demoData.teamId}:followup:questions:v1`;
const formatDate = (date: string) => date.split('-').reverse().join('.');


// Временное хранилище автономного демо. При интеграции заменим сервисом оболочки.
function loadQuestions(): Question[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) {
      return demoData.questions.map((question) => ({ ...question }));
    }
    const statuses = saved as Record<string, unknown>;
    return demoData.questions.map((question) => {
      const status = statuses[question.id];
      return { ...question, status: status === 'open' || status === 'closed' ? status : question.status };
    });
  } catch {
    return demoData.questions.map((question) => ({ ...question }));
  }
}

function SourceLink({ record }: { record: { runId?: string; segmentId?: string } }) {
  const href = sourceHref(record);
  return href ? <p><a href={href}>К исходной реплике</a></p> : null;
}

function TaskList({ tasks, meetingTitles }: { tasks: readonly Task[]; meetingTitles: Map<string, string> }) {
  if (tasks.length === 0) return <p className="rf-empty">Поручений на эти даты нет.</p>;
  return (
    <ul className="rf-list">
      {tasks.map((task) => (
        <li key={task.id} className="rf-task">
          <h3>{task.title}</h3>
          <SourceLink record={task} />
          <p className="rf-meta">{task.assignee} · {formatDate(task.dueDate)}</p>
          <p className="rf-meta">Встреча: {meetingTitles.get(task.meetingId) || task.meetingId}</p>
          <span className="rf-task-status">{task.status === 'in_progress' ? 'В работе' : 'К работе'}</span>
        </li>
      ))}
    </ul>
  );
}

function FollowupView({ data, isStand = false, onRefresh }: {
  data: FollowupData; isStand?: boolean; onRefresh?: () => void;
}) {
  const meetingTitles = new Map(data.meetings.map((meeting) => [meeting.id, meeting.title]));
  const [questions, setQuestions] = useState(() => isStand ? [] : loadQuestions());
  const [storageWarning, setStorageWarning] = useState('');
  const [plan, setPlan] = useState<DemoPlan>('team');
  const [meetingSelection, setMeetingSelection] = useState('all');
  const [exhausted, setExhausted] = useState(false);

  useEffect(() => {
    if (isStand) return;
    try {
      const statuses = Object.fromEntries(questions.map((q) => [q.id, q.status]));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(statuses));
      setStorageWarning('');
    } catch {
      setStorageWarning('Не удалось сохранить изменения в браузере. После обновления страницы они могут потеряться.');
    }
  }, [questions, isStand]);

  const access = getDemoEntitlements(isStand ? 'team' : plan, exhausted);
  // Free всегда ограничен одной встречей, даже если ранее был выбран общий обзор.
  const effectiveSelection = !access.teamOverview && meetingSelection === 'all'
    ? (data.meetings[0]?.id ?? 'all') : meetingSelection;
  const meetingId = effectiveSelection === 'all' ? null : effectiveSelection;
  const scopedTasks = selectMeetingItems(data.tasks, meetingId);
  const scopedQuestions = selectMeetingItems(isStand ? data.questions : questions, meetingId);
  const { overdue, upcoming, openQuestions } = getFollowup(scopedTasks, scopedQuestions, data.asOfDate);
  const closedQuestions = scopedQuestions.filter((question) => question.status === 'closed');

  function changeQuestionStatus(id: string, status: 'open' | 'closed') {
    if (isStand) return;
    setQuestions((current) => current.map(
      (question) => question.id === id ? { ...question, status } : question,
    ));
  }

  return (
    <main className="rf-screen">
      <style>{screenStyles}</style>
      <div className="rf-content">
        <header className="rf-header">
          <div>
            <p className="rf-eyebrow">Реплика / Контроль поручений</p>
            <h1>{meetingId === null ? 'Сводка команды' : 'Сводка встречи'}</h1>
            <p className="rf-subtitle">Поручения и открытые вопросы · на {formatDate(data.asOfDate)}, {data.timeZone}</p>
          </div>
          <span className="rf-demo-badge">{isStand ? 'Стенд' : 'Демо'}</span>
        </header>
        {storageWarning && <p className="rf-warning" role="alert">{storageWarning}</p>}
        <div className="rf-controls">
          {!isStand && <label>Демонстрационный тариф
            <select value={plan} onChange={(event) => setPlan(event.target.value as DemoPlan)}>
              <option value="free">Free</option>
              <option value="team">Team</option>
            </select>
          </label>}
          <label>Область сводки
            <select value={effectiveSelection} onChange={(event) => setMeetingSelection(event.target.value)}>
              {access.teamOverview && <option value="all">Все встречи команды</option>}
              {data.meetings.map((meeting) => <option key={meeting.id} value={meeting.id}>{meeting.title}</option>)}
            </select>
          </label>
          <p className="rf-control-hint">{isStand ? 'Данные сервера. Изменение статуса вопросов пока недоступно.' : access.teamOverview
            ? 'Team объединяет поручения и вопросы нескольких встреч.'
            : 'Free показывает выбранную встречу. Общий обзор доступен в Team.'}</p>
        </div>
        {isStand && <button className="rf-button" type="button" onClick={onRefresh}>Обновить сводку</button>}
        <div className="rf-metrics" aria-label="Показатели сводки">
          <div className="rf-metric"><strong>{overdue.length}</strong><span>Просрочено</span></div>
          <div className="rf-metric"><strong>{upcoming.length}</strong><span>В ближайшие 7 дней</span></div>
          <div className="rf-metric" aria-live="polite" aria-atomic="true"><strong>{openQuestions.length}</strong><span>Открытые вопросы</span></div>
        </div>
        <div className="rf-columns">
          <div className="rf-stack">
            <section className="rf-panel" aria-labelledby="rf-overdue-title">
              <div className="rf-panel-head">
                <h2 id="rf-overdue-title">Просрочено</h2>
                {overdue.length > 0 && <span className="rf-badge rf-badge-danger">Требует внимания</span>}
              </div>
              <TaskList tasks={overdue} meetingTitles={meetingTitles} />
            </section>
            <section className="rf-panel" aria-labelledby="rf-upcoming-title">
              <div className="rf-panel-head"><h2 id="rf-upcoming-title">Ближайшие сроки</h2></div>
              <TaskList tasks={upcoming} meetingTitles={meetingTitles} />
            </section>
          </div>
          <div className="rf-stack">
          <section className="rf-panel rf-questions" aria-labelledby="rf-questions-title">
            <div className="rf-panel-head"><h2 id="rf-questions-title">Вопросы встреч</h2></div>
            {openQuestions.length === 0 && <p className="rf-empty">Открытых вопросов в выбранной области нет.</p>}
            <ul className="rf-list">
              {openQuestions.map((question) => (
                <li key={question.id} className="rf-question">
                  <span className="rf-badge rf-badge-wait">Открыт</span>
                  <h3>{question.text}</h3>
                  <SourceLink record={question} />
                  <p className="rf-question-meeting">Встреча: {meetingTitles.get(question.meetingId) || question.meetingId}</p>
                  {!isStand && <button type="button" className="rf-button"
                    aria-label={`Закрыть вопрос: ${question.text}`}
                    onClick={() => changeQuestionStatus(question.id, 'closed')}>Закрыть</button>}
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
                  <SourceLink record={question} />
                      <p className="rf-question-meeting">Встреча: {meetingTitles.get(question.meetingId) || question.meetingId}</p>
                      {!isStand && <button type="button" className="rf-button rf-button-secondary"
                        aria-label={`Открыть снова вопрос: ${question.text}`}
                        onClick={() => changeQuestionStatus(question.id, 'open')}>Открыть снова</button>}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </section>
          {!isStand && <section className="rf-panel" aria-labelledby="rf-plan-title">
            <div className="rf-panel-head">
              <h2 id="rf-plan-title">{plan === 'team' ? 'Командный тариф' : 'Бесплатный тариф'}</h2>
              <span className="rf-badge rf-badge-done">{plan === 'team' ? 'Team' : 'Free'}</span>
            </div>
            <p className="rf-price">{plan === 'team' ? '1 490 ₽ / месяц за команду' : '0 ₽'}</p>
            <p className="rf-meta">{access.limit} успешных разборов текста в месяц</p>
            <p className="rf-quota" aria-live="polite">Осталось разборов: <strong>{access.remaining}</strong> из {access.limit}</p>
            <progress className="rf-progress" value={access.used} max={access.limit} aria-label="Использованные разборы" />
            <label className="rf-quota-toggle">
              <input type="checkbox" checked={exhausted} onChange={(event) => setExhausted(event.target.checked)} />
              Показать исчерпанный лимит
            </label>
            {access.remaining === 0 && <p className="rf-quota-message" role="status">Лимит разборов исчерпан. Просмотр материалов и работа с вопросами остаются доступны.</p>}
            <p className="rf-demo-note">Демонстрация тарифов и расхода. Цена Team — гипотеза для пилота; оплата не подключена.</p>
          </section>}
          </div>
        </div>
        <footer className="rf-footer">
          {isStand
            ? `Данные стенда · ${data.timeZone} · Для новых данных нажмите «Обновить сводку».`
            : `Тестовые данные · ${data.timeZone} · Статусы вопросов сохраняются в этом браузере для этого адреса. После обновления демотариф возвращается к Team, область — ко всем встречам.`}
        </footer>
      </div>
    </main>
  );
}


function StandScreen() {
  const [client] = useState(() => createStandClient());
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<
    { kind: 'loading' } | { kind: 'error'; message: string } | { kind: 'ready'; data: FollowupData }
  >({ kind: 'loading' });
  useEffect(() => {
    const controller = new AbortController();
    setState({ kind: 'loading' });
    client.load(controller.signal).then((data) => {
      if (!controller.signal.aborted) setState({ kind: 'ready', data });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setState({ kind: 'error', message:
        error instanceof Error ? error.message : 'Не удалось загрузить сводку.' });
    });
    return () => controller.abort();
  }, [client, revision]);
  const refresh = () => setRevision((value) => value + 1);
  if (state.kind === 'ready') return <FollowupView data={state.data} isStand onRefresh={refresh} />;
  return <main className="rf-screen"><style>{screenStyles}</style><div className="rf-content">
    <h1>Сводка команды</h1>
    {state.kind === 'loading' ? <p role="status">Загрузка сводки…</p> : <>
      <p role="alert">{state.message}</p>
      <button className="rf-button" type="button" onClick={refresh}>Повторить загрузку</button>
    </>}
  </div></main>;
}

export default function Screen({ mode = 'demo' }: { mode?: 'demo' | 'stand' }) {
  return mode === 'stand' ? <StandScreen /> : <FollowupView data={demoData} />;
}
