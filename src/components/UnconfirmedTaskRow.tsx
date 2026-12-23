import type { FollowupContext } from '../model/contextTypes';
import { formatDate } from '../model/formatters';
import type { UnconfirmedTaskItem } from '../model/types';
import { Badge, BadgeGroup } from '../styles/badges.styles';
import {
  RejectionNote,
  UnconfirmedActions,
  UnconfirmedHeading,
  UnconfirmedMain,
  UnconfirmedMeta,
  UnconfirmedRow,
  UnconfirmedTitle,
} from '../styles/unconfirmedRow.styles';
import { NavLink, SourceLink, TaskBoardLink } from './NavigationLinks';

type UnconfirmedTaskRowProps = {
  item: UnconfirmedTaskItem;
  meetingLabel: string;
  allowReassign: boolean;
  context?: FollowupContext;
  isStand?: boolean;
};

export function UnconfirmedTaskRow({
  item: { task, assignmentState, urgency },
  meetingLabel,
  allowReassign,
  context,
  isStand,
}: UnconfirmedTaskRowProps) {
  const priority =
    urgency === 'overdue' || assignmentState === 'rejected'
      ? 'critical'
      : urgency === 'soon'
        ? 'high'
        : 'normal';

  return (
    <UnconfirmedRow $priority={priority}>
      <UnconfirmedMain>
        <UnconfirmedHeading>
          <UnconfirmedTitle>{task.title}</UnconfirmedTitle>
          <BadgeGroup>
            {assignmentState === 'rejected' ? (
              <Badge $tone="danger">{allowReassign ? 'Отказ · переназначить' : 'Отказ'}</Badge>
            ) : (
              <Badge $tone="neutral">Ожидает ответа</Badge>
            )}
            {urgency === 'overdue' && <Badge $tone="danger">Срок прошёл</Badge>}
            {urgency === 'soon' && <Badge $tone="wait">Скоро срок</Badge>}
          </BadgeGroup>
        </UnconfirmedHeading>
        <UnconfirmedMeta>
          {task.assignee || 'Без исполнителя'} · {formatDate(task.dueDate)} · {meetingLabel}
        </UnconfirmedMeta>
        {assignmentState === 'rejected' && task.rejectionReason && (
          <RejectionNote>Причина отказа: {task.rejectionReason}</RejectionNote>
        )}
      </UnconfirmedMain>
      <UnconfirmedActions>
        <TaskBoardLink taskId={task.id} context={context} isStand={isStand}>
          {assignmentState === 'rejected' && allowReassign ? 'Переназначить' : 'К задаче'}
        </TaskBoardLink>
        {assignmentState === 'rejected' && allowReassign && context?.flags?.agenda !== false && context?.navigate && (
          <NavLink path={`/agendas/new?taskId=${encodeURIComponent(task.id)}`} context={context}>
            Вынести в повестку
          </NavLink>
        )}
        <SourceLink record={task} context={context} />
      </UnconfirmedActions>
    </UnconfirmedRow>
  );
}
