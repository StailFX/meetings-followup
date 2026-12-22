import { Button, TextArea } from '@replica/ui';
import type { FollowupDigest, Question } from '../domain/types';
import {
  DigestActions,
  DigestBody,
  DigestCard,
  DigestError,
  DigestHead,
  DigestHeadline,
  DigestHint,
  DigestTitleGroup,
} from '../styles/digest.styles';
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
import { SectionTitle } from '../styles/layout.styles';
import { Badge } from '../styles/tasks.styles';
import { DIGEST_MODE_META, DigestBulletLink } from './DigestBulletLink';
import type { FollowupContext } from './types';

type DigestPanelProps = {
  aiParseEnabled: boolean;
  isOfflineLocal: boolean;
  visibleDigest: FollowupDigest | null;
  digestLoading: boolean;
  digestError: string;
  copyStatus: string;
  manualCopy: boolean;
  questionsById: ReadonlyMap<string, Question>;
  context?: FollowupContext;
  isStand?: boolean;
  onGenerate: () => void;
  onCopy: () => void;
};

export function DigestPanel({
  aiParseEnabled,
  isOfflineLocal,
  visibleDigest,
  digestLoading,
  digestError,
  copyStatus,
  manualCopy,
  questionsById,
  context,
  isStand,
  onGenerate,
  onCopy,
}: DigestPanelProps) {
  const digestModeMeta = visibleDigest ? DIGEST_MODE_META[visibleDigest.mode] : null;
  const digestGroups = visibleDigest
    ? ([
        { key: 'risks', title: 'Риски', items: visibleDigest.risks },
        { key: 'nextSteps', title: 'Ближайшие шаги', items: visibleDigest.nextSteps },
        { key: 'highlights', title: 'Открытые вопросы', items: visibleDigest.highlights },
      ] as const).filter((group) => group.items.length > 0)
    : [];

  return (
    <DigestCard id="rf-digest" aria-labelledby="rf-digest-title">
      <DigestHead>
        <DigestTitleGroup>
          <SectionTitle id="rf-digest-title">Дайджест для отправки</SectionTitle>
          {digestModeMeta && <Badge $tone={digestModeMeta.tone}>{digestModeMeta.label}</Badge>}
        </DigestTitleGroup>
        <DigestActions>
          <Button
            type="button"
            className="rf-button"
            variant="secondary"
            loading={digestLoading}
            loadingLabel="Собираем дайджест…"
            disabled={digestLoading}
            onClick={onGenerate}
          >
            {visibleDigest ? 'Обновить дайджест' : 'Собрать дайджест'}
          </Button>
        </DigestActions>
      </DigestHead>
      {!aiParseEnabled ? (
        <DigestHint>Авторазбор отключён — дайджест собирается по данным команды.</DigestHint>
      ) : !visibleDigest && !digestError ? (
        <DigestHint>
          {isOfflineLocal
            ? 'Краткая сводка по задачам и открытым вопросам выбранной области.'
            : 'Соберите краткую сводку по задачам и вопросам выбранной области для отправки в чат.'}
        </DigestHint>
      ) : null}
      {digestError && <DigestError role="alert">{digestError}</DigestError>}
      {visibleDigest && (
        <DigestBody>
          {visibleDigest.mode === 'fallback' && visibleDigest.fallbackReason && (
            <DigestHint>{visibleDigest.fallbackReason}</DigestHint>
          )}
          <DigestHeadline>{visibleDigest.headline}</DigestHeadline>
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
            <TextArea label="Текст дайджеста для копирования" readOnly value={visibleDigest.shareText} />
          )}
        </DigestBody>
      )}
    </DigestCard>
  );
}
