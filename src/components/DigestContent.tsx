import { Button, TextArea } from '@replica/ui';
import type { FollowupContext } from '../model/contextTypes';
import type { FollowupDigest, Question } from '../model/types';
import { DigestBody, DigestHeadline, DigestHint } from '../styles/digest.styles';
import {
  DigestBulletItem,
  DigestBulletList,
  DigestBulletText,
  DigestFoot,
  DigestGroup,
  DigestGroups,
  DigestGroupTitle,
  DigestStatus,
} from '../styles/digestList.styles';
import { DigestBulletLink } from './DigestBulletLink';

type DigestContentProps = {
  digest: FollowupDigest;
  copyStatus: string;
  manualCopy: boolean;
  questionsById: ReadonlyMap<string, Question>;
  context?: FollowupContext;
  isStand?: boolean;
  onCopy: () => void;
};

export function DigestContent({
  digest,
  copyStatus,
  manualCopy,
  questionsById,
  context,
  isStand,
  onCopy,
}: DigestContentProps) {
  const digestGroups = ([
    { key: 'risks', title: 'Риски', items: digest.risks },
    { key: 'nextSteps', title: 'Ближайшие шаги', items: digest.nextSteps },
    { key: 'highlights', title: 'Открытые вопросы', items: digest.highlights },
  ] as const).filter((group) => group.items.length > 0);

  return (
    <DigestBody>
      {digest.mode === 'fallback' && digest.fallbackReason && (
        <DigestHint>{digest.fallbackReason}</DigestHint>
      )}
      <DigestHeadline>{digest.headline}</DigestHeadline>
      {digestGroups.length > 0 && (
        <DigestGroups>
          {digestGroups.map((group) => (
            <DigestGroup key={group.key}>
              <DigestGroupTitle>{group.title}</DigestGroupTitle>
              <DigestBulletList>
                {group.items.map((bullet, index) => (
                  <DigestBulletItem key={`${group.key}-${bullet.ref?.id ?? 'item'}-${index}`}>
                    <DigestBulletText>{bullet.text}</DigestBulletText>
                    <DigestBulletLink
                      bullet={bullet}
                      questionsById={questionsById}
                      context={context}
                      isStand={isStand}
                    />
                  </DigestBulletItem>
                ))}
              </DigestBulletList>
            </DigestGroup>
          ))}
        </DigestGroups>
      )}
      <DigestFoot>
        <Button type="button" className="rf-button" variant="secondary" onClick={onCopy}>
          Скопировать для чата
        </Button>
        {copyStatus && <DigestStatus role="status">{copyStatus}</DigestStatus>}
      </DigestFoot>
      {manualCopy && (
        <TextArea label="Текст дайджеста для копирования" readOnly value={digest.shareText} />
      )}
    </DigestBody>
  );
}
