import type { FollowupContext } from '../model/contextTypes';
import { canReassignRejected } from '../model/permissions';
import type { UnconfirmedTaskItem } from '../model/types';
import { Badge, BadgeGroup } from '../styles/badges.styles';
import { SectionTitle } from '../styles/sections.styles';
import {
  UnconfirmedHead,
  UnconfirmedList,
  UnconfirmedNote,
  UnconfirmedSection as StyledUnconfirmedSection,
} from '../styles/unconfirmed.styles';
import { UnconfirmedTaskRow } from './UnconfirmedTaskRow';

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
        {items.map((item) => (
          <UnconfirmedTaskRow
            key={item.task.id}
            item={item}
            meetingLabel={item.task.meetingTitle || meetingTitles.get(item.task.meetingId) || item.task.meetingId}
            allowReassign={allowReassign}
            context={context}
            isStand={isStand}
          />
        ))}
      </UnconfirmedList>
    </StyledUnconfirmedSection>
  );
}
