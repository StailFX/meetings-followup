import { Button } from '@replica/ui';
import type { FollowupContext } from '../model/contextTypes';
import type { FollowupDigest, Question } from '../model/types';
import { Badge } from '../styles/badges.styles';
import {
  DigestActions,
  DigestCard,
  DigestError,
  DigestHead,
  DigestHint,
  DigestTitleGroup,
} from '../styles/digest.styles';
import { SectionTitle } from '../styles/sections.styles';
import { DIGEST_MODE_META } from './DigestBulletLink';
import { DigestContent } from './DigestContent';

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
        <DigestContent
          digest={visibleDigest}
          copyStatus={copyStatus}
          manualCopy={manualCopy}
          questionsById={questionsById}
          context={context}
          isStand={isStand}
          onCopy={onCopy}
        />
      )}
    </DigestCard>
  );
}
