import { ActionPill } from '@replica/ui';
import { sourceHref } from '../client/sourceLinks';
import type { FollowupContext } from '../model/contextTypes';
import { scrollToScreenSection } from '../model/navigationHelpers';
import type { DigestBullet, FollowupDigest, Question } from '../model/types';
import { SourceLink, TaskBoardLink } from './NavigationLinks';

export const DIGEST_MODE_META: Record<
  FollowupDigest['mode'],
  { label: string; tone: 'done' | 'neutral' | 'wait' }
> = {
  live: { label: 'Автосводка', tone: 'done' },
  manual: { label: 'По данным команды', tone: 'neutral' },
  fallback: { label: 'Резервный режим', tone: 'wait' },
};

export function DigestBulletLink({
  bullet,
  questionsById,
  context,
  isStand,
}: {
  bullet: DigestBullet;
  questionsById: ReadonlyMap<string, Question>;
  context?: FollowupContext;
  isStand?: boolean;
}) {
  const ref = bullet.ref;
  if (!ref) return null;
  if (ref.kind === 'task') {
    return (
      <TaskBoardLink taskId={ref.id} context={context} isStand={isStand}>
        К задаче
      </TaskBoardLink>
    );
  }
  const matchedQuestion = questionsById.get(ref.id);
  const hasSource =
    matchedQuestion !== undefined
    && sourceHref(matchedQuestion, { basePath: context?.basePath }) !== null;
  if (matchedQuestion && hasSource) {
    return <SourceLink record={matchedQuestion} context={context} />;
  }
  return (
    <ActionPill
      href="#rf-questions"
      onClick={(event) => {
        if (scrollToScreenSection(event.currentTarget, 'rf-questions')) {
          event.preventDefault();
        }
      }}
    >
      К вопросам
    </ActionPill>
  );
}
