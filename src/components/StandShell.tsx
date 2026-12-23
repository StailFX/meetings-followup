import { Global } from '@emotion/react';
import { Button, Skeleton } from '@replica/ui';
import type { FollowupContext } from '../model/contextTypes';
import { getLoginHref } from '../model/navigationHelpers';
import { ControlPanel } from '../styles/controls.styles';
import { ErrorActions, ErrorCard } from '../styles/feedback.styles';
import { followupGlobalStylesEmbedded, followupGlobalStylesStandalone } from '../styles/global.styles';
import { Eyebrow, ScreenHeader, ScreenTitle, Subtitle } from '../styles/header.styles';
import { ModeBadge } from '../styles/headerBadge.styles';
import { ContentWrap, FollowupRoot } from '../styles/layout.styles';
import { FollowupSkeleton } from './FollowupSkeleton';
import { StandaloneTopBar } from './StandaloneTopBar';

type StandShellProps = {
  context?: FollowupContext;
  state: { kind: 'loading' } | { kind: 'error'; message: string; unauthorized: boolean };
  onRetry: () => void;
};

export function StandShell({ context, state, onRetry }: StandShellProps) {
  return (
    <FollowupRoot
      as={context?.embedded ? 'section' : 'main'}
      $embedded={Boolean(context?.embedded)}
      className={`rf-screen${context?.embedded ? ' rf-embedded' : ''}`}
      aria-label="Сводка поручений и вопросов"
    >
      <Global styles={context?.embedded ? followupGlobalStylesEmbedded : followupGlobalStylesStandalone} />
      <ContentWrap $embedded={Boolean(context?.embedded)}>
        <StandaloneTopBar context={context} />
        <ScreenHeader>
          <div>
            <Eyebrow><span>Реплика / </span>Контроль поручений</Eyebrow>
            <ScreenTitle>Сводка команды</ScreenTitle>
            {state.kind === 'loading' && <Subtitle><Skeleton height={21} width="100%" /></Subtitle>}
          </div>
          <ModeBadge $tone="team">{context?.badgeLabel ?? 'Команда'}</ModeBadge>
        </ScreenHeader>
        {state.kind === 'loading' ? (
          <>
            <ControlPanel aria-hidden="true">
              <Skeleton height={68} />
              <Skeleton height={44} />
            </ControlPanel>
            <FollowupSkeleton />
          </>
        ) : (
          <ErrorCard>
            <p role="alert">{state.message}</p>
            <ErrorActions>
              {state.unauthorized && !context?.embedded && (
                <Button as="a" className="rf-button" variant="primary" href={getLoginHref(context)}>
                  Войти
                </Button>
              )}
              <Button
                className="rf-button"
                variant={state.unauthorized && !context?.embedded ? 'secondary' : 'primary'}
                type="button"
                onClick={onRetry}
              >
                Повторить загрузку
              </Button>
            </ErrorActions>
          </ErrorCard>
        )}
      </ContentWrap>
    </FollowupRoot>
  );
}
