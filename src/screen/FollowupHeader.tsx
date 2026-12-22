import { Button } from '@replica/ui';
import { Eyebrow, ModeBadge, ScreenHeader, ScreenTitle, Subtitle } from '../styles/header.styles';
import { WarningBanner } from '../styles/layout.styles';
import { formatDate } from './formatters';
import { StandaloneTopBar } from './NavigationLinks';
import type { FollowupContext } from './types';

type FollowupHeaderProps = {
  context?: FollowupContext;
  meetingId: string | null;
  asOfDate: string;
  hasServices: boolean;
  badgeText: string;
  badgeTone: 'team' | 'sandbox' | 'demo';
  storageWarning: string;
  onRetryLive: () => void;
};

export function FollowupHeader({
  context,
  meetingId,
  asOfDate,
  hasServices,
  badgeText,
  badgeTone,
  storageWarning,
  onRetryLive,
}: FollowupHeaderProps) {
  return (
    <>
      <StandaloneTopBar context={context} />
      <ScreenHeader>
        <div>
          <Eyebrow><span>Реплика / </span>Контроль поручений</Eyebrow>
          <ScreenTitle>{meetingId === null ? 'Сводка команды' : 'Сводка встречи'}</ScreenTitle>
          <Subtitle>
            Поручения и открытые вопросы на{'\u00a0'}
            {formatDate(asOfDate)}
            {hasServices ? '' : ', Москва'}
          </Subtitle>
        </div>
        <ModeBadge $tone={badgeTone}>{badgeText}</ModeBadge>
      </ScreenHeader>
      {storageWarning && (
        <WarningBanner role="alert">
          {storageWarning}
          {hasServices && (
            <Button
              type="button"
              className="rf-button"
              variant="secondary"
              onClick={onRetryLive}
            >
              Повторить
            </Button>
          )}
        </WarningBanner>
      )}
    </>
  );
}
