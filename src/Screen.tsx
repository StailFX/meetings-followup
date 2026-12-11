import { useEffect, useState } from 'react';
import data from '../fixtures/team_board_sample.json';
import { getFollowup } from './followup';
import type { Question, Task } from './followup';
import { screenStyles } from './Screen.styles';

const STORAGE_KEY = `replica:demo:${data.teamId}:followup:questions:v1`;
const formatDate = (date: string) => date.split('-').reverse().join('.');

// Временное хранилище автономного демо. При интеграции заменим сервисом оболочки.
function loadQuestions(): Question[] {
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

function TaskList({ tasks }: { tasks: readonly Task[] }) {
  if (tasks.length === 0) return <p className="rf-empty">Поручений на эти даты нет.</p>;
  return (
    <ul className="rf-list">
      {tasks.map((task) => (
        <li key={task.id} className="rf-task">
          <h3>{task.title}</h3>
          <p className="rf-meta">{task.assignee} · {formatDate(task.dueDate)}</p>
          <span className="rf-task-status">{task.status === 'in_progress' ? 'В работе' : 'К работе'}</span>
        </li>
      ))}
    </ul>
  );
}

export default function Screen() {
  const [questions, setQuestions] = useState(loadQuestions);
  const [storageWarning, setStorageWarning] = useState('');

  useEffect(() => {
    try {
      const statuses = Object.fromEntries(questions.map((q) => [q.id, q.status]));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(statuses));
      setStorageWarning('');
    } catch {
      setStorageWarning('Не удалось сохранить изменения в браузере. После обновления страницы они могут потеряться.');
    }
  }, [questions]);

  const { overdue, upcoming, openQuestions } = getFollowup(data.tasks, questions, data.asOfDate);
  const closedQuestions = questions.filter((question) => question.status === 'closed');

  function changeQuestionStatus(id: string, status: 'open' | 'closed') {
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
            <h1>Сводка команды</h1>
            <p className="rf-subtitle">Поручения и открытые вопросы · на {formatDate(data.asOfDate)}, Москва</p>
          </div>
          <span className="rf-demo-badge">Демо</span>
        </header>
        {storageWarning && <p className="rf-warning" role="alert">{storageWarning}</p>}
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
              <TaskList tasks={overdue} />
            </section>
            <section className="rf-panel" aria-labelledby="rf-upcoming-title">
              <div className="rf-panel-head"><h2 id="rf-upcoming-title">Ближайшие сроки</h2></div>
              <TaskList tasks={upcoming} />
            </section>
          </div>
          <section className="rf-panel rf-questions" aria-labelledby="rf-questions-title">
            <div className="rf-panel-head"><h2 id="rf-questions-title">Вопросы встреч</h2></div>
            {openQuestions.length === 0 && <p className="rf-empty">Все вопросы закрыты.</p>}
            <ul className="rf-list">
              {openQuestions.map((question) => (
                <li key={question.id} className="rf-question">
                  <span className="rf-badge rf-badge-wait">Открыт</span>
                  <h3>{question.text}</h3>
                  <button type="button" className="rf-button"
                    aria-label={`Закрыть вопрос: ${question.text}`}
                    onClick={() => changeQuestionStatus(question.id, 'closed')}>Закрыть</button>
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
                      <button type="button" className="rf-button rf-button-secondary"
                        aria-label={`Открыть снова вопрос: ${question.text}`}
                        onClick={() => changeQuestionStatus(question.id, 'open')}>Открыть снова</button>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </section>
        </div>
        <footer className="rf-footer">
          Тестовые данные · {data.timeZone} · Статусы вопросов сохраняются в этом браузере для этого адреса.
        </footer>
      </div>
    </main>
  );
}
