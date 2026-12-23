import { ButtonBase } from '@replica/ui';
import type { FollowupContext } from '../model/contextTypes';
import type { DemoPlan } from '../model/demoPlan';
import type { FollowupHorizon, Task } from '../model/types';
import { Badge } from '../styles/badges.styles';
import { FilterPillsRow } from '../styles/filters.styles';
import { ColumnStack } from '../styles/layout.styles';
import { SectionCard, SectionHead, SectionTitle } from '../styles/sections.styles';
import { DeadlineCalendar } from './DeadlineCalendar';
import { TaskList } from './TaskList';

const HORIZON_OPTIONS: ReadonlyArray<readonly [FollowupHorizon, string]> = [
  ['today', 'Сегодня'],
  ['7d', '7 дней'],
  ['14d', '14 дней'],
  ['all', 'Все'],
];

type DeadlineTaskListProps = {
  overdue: readonly Task[];
  upcoming: readonly Task[];
  meetingTitles: ReadonlyMap<string, string>;
  asOfDate: string;
  effectivePlan: DemoPlan;
  effectiveSelection: string;
  horizon: FollowupHorizon;
  onHorizonChange: (horizon: FollowupHorizon) => void;
  context?: FollowupContext;
  isStand?: boolean;
};

export function DeadlineTaskList({
  overdue,
  upcoming,
  meetingTitles,
  asOfDate,
  effectivePlan,
  effectiveSelection,
  horizon,
  onHorizonChange,
  context,
  isStand,
}: DeadlineTaskListProps) {
  return (
    <ColumnStack>
      <SectionCard id="rf-overdue" data-rf-anchor tabIndex={-1} aria-labelledby="rf-overdue-title">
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
      <SectionCard id="rf-upcoming" data-rf-anchor tabIndex={-1} aria-labelledby="rf-upcoming-title">
        <SectionHead>
          <SectionTitle id="rf-upcoming-title">Ближайшие сроки</SectionTitle>
          <FilterPillsRow role="group" aria-label="Горизонт сроков">
            {HORIZON_OPTIONS.map(([key, label]) => (
              <ButtonBase
                key={key}
                type="button"
                aria-pressed={horizon === key}
                onClick={() => onHorizonChange(key)}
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
  );
}
