import type { FollowupContext } from '../model/contextTypes';
import { formatDate } from '../model/formatters';
import { canAddToAgenda } from '../model/permissions';
import type { Task } from '../model/types';
import { StatusPill } from '../styles/badges.styles';
import { EmptyText } from '../styles/sections.styles';
import {
  ItemFoot,
  ItemHeading,
  ItemList,
  ItemTitle,
  MetaText,
  TaskItem,
} from '../styles/tasks.styles';
import { NavLink, SourceLink, TaskBoardLink } from './NavigationLinks';

type TaskListProps = {
  tasks: readonly Task[];
  meetingTitles: ReadonlyMap<string, string>;
  context?: FollowupContext;
  isStand?: boolean;
  showAddToAgenda?: boolean;
};

export function TaskList({
  tasks,
  meetingTitles,
  context,
  isStand,
  showAddToAgenda = false,
}: TaskListProps) {
  const allowAgenda = showAddToAgenda && canAddToAgenda(context) && Boolean(context?.navigate);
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
            {allowAgenda && (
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
