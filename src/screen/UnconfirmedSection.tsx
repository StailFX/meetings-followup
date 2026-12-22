import type { UnconfirmedTaskItem } from '../domain/types';
import { SectionTitle } from '../styles/layout.styles';
import { Badge, BadgeGroup } from '../styles/tasks.styles';
import {
  RejectionNote,
  UnconfirmedActions,
  UnconfirmedHead,
  UnconfirmedHeading,
  UnconfirmedList,
  UnconfirmedMain,
  UnconfirmedMeta,
  UnconfirmedNote,
  UnconfirmedRow,
  UnconfirmedSection as StyledUnconfirmedSection,
  UnconfirmedTitle,
} from '../styles/unconfirmed.styles';
import { formatDate } from './formatters';
import { NavLink, SourceLink, TaskBoardLink } from './NavigationLinks';
import { canReassignRejected } from './permissions';
import type { FollowupContext } from './types';

type UnconfirmedSectionProps = {
  items: readonly UnconfirmedTaskItem[];
  pendingCount: number;
  rejectedCount: number;
  meetingTitles: ReadonlyMap<string, string>;
  context?: FollowupContext;
  isStand?: boolean;
};

export function UnconfirmedSection({
  items,
  pendingCount,
  rejectedCount,
  meetingTitles,
  context,
  isStand,
}: UnconfirmedSectionProps) {
  if (items.length === 0) return null;
  const allowReassign = canReassignRejected(context);

  return (
    <StyledUnconfirmedSection
      id="rf-unconfirmed"
      data-rf-anchor
      tabIndex={-1}
      aria-labelledby="rf-unconfirmed-title"
    >
      <UnconfirmedHead>
        <div>
          <SectionTitle id="rf-unconfirmed-title">Без подтверждения</SectionTitle>
          <UnconfirmedNote>Эти поручения ещё не приняты. Их сроки показаны отдельно.</UnconfirmedNote>
        </div>
        <BadgeGroup>
          {rejectedCount > 0 && <Badge $tone="danger">Отказ: {rejectedCount}</Badge>}
          {pendingCount > 0 && <Badge $tone="wait">Ожидают ответа: {pendingCount}</Badge>}
        </BadgeGroup>
      </UnconfirmedHead>
      <UnconfirmedList>
        {items.map(({ task, assignmentState, urgency }) => {
          const priority =
            urgency === 'overdue' || assignmentState === 'rejected'
              ? 'critical'
              : urgency === 'soon'
                ? 'high'
                : 'normal';
          const meetingLabel =
            task.meetingTitle || meetingTitles.get(task.meetingId) || task.meetingId;
          return (
            <UnconfirmedRow key={task.id} $priority={priority}>
              <UnconfirmedMain>
                <UnconfirmedHeading>
                  <UnconfirmedTitle>{task.title}</UnconfirmedTitle>
                  <BadgeGroup>
                    {assignmentState === 'rejected' ? (
                      <Badge $tone="danger">
                        {allowReassign ? 'Отказ · переназначить' : 'Отказ'}
                      </Badge>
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
        })}
      </UnconfirmedList>
    </StyledUnconfirmedSection>
  );
}
