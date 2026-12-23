import { ButtonBase } from '@replica/ui';
import { useState, type ReactNode } from 'react';
import { isIsoDate, todayIsoDate } from '../model/dates';
import type { Task } from '../model/types';
import { CalendarPanel } from '../styles/calendar.styles';

const weekday = new Intl.DateTimeFormat('ru-RU', { weekday: 'short', timeZone: 'UTC' });
const fullDate = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long', timeZone: 'UTC' });
const shortDate = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', timeZone: 'UTC' });

export function DeadlineCalendar({ asOfDate, tasks, children }: {
  asOfDate: string;
  tasks: readonly Task[];
  children: (filtered: readonly Task[]) => ReactNode;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const start = isIsoDate(asOfDate) ? asOfDate : todayIsoDate();
  const first = Date.parse(`${start}T00:00:00Z`);
  const week = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(first + index * 86400000);
    const iso = date.toISOString().slice(0, 10);
    const count = tasks.filter((task) => task.dueDate === iso).length;
    return { date, iso, count };
  });
  const filtered = selected ? tasks.filter((task) => task.dueDate === selected) : tasks;

  return (
    <>
      <CalendarPanel role="group" aria-label="Сроки по дням">
        <div>
          <span>{shortDate.format(week[0].date)} — {shortDate.format(week[6].date)}</span>
          <ButtonBase type="button" aria-pressed={!selected} onClick={() => setSelected(null)}>Все дни</ButtonBase>
        </div>
        <div>
          {week.map(({ date, iso, count }) => (
            <ButtonBase
              type="button"
              key={iso}
              aria-pressed={selected === iso}
              aria-label={`${fullDate.format(date)}, поручений: ${count}`}
              onClick={() => setSelected(selected === iso ? null : iso)}
            >
              <span>{weekday.format(date)}</span>
              <strong>{date.getUTCDate()}</strong>
              <i data-active={count > 0} />
            </ButtonBase>
          ))}
        </div>
      </CalendarPanel>
      {children(filtered)}
    </>
  );
}
