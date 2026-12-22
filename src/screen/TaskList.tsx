import type { Task } from '../domain/types';
import { EmptyText } from '../styles/layout.styles';
import {
  ItemFoot,
  ItemHeading,
  ItemList,
  ItemTitle,
  MetaText,
  StatusPill,
  TaskItem,
} from '../styles/tasks.styles';
import { formatDate } from './formatters';
import { NavLink, SourceLink, TaskBoardLink } from './NavigationLinks';
import { canAddToAgenda } from './permissions';
import type { FollowupContext } from './types';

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
