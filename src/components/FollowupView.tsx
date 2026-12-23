import { Global } from '@emotion/react';
import { useFollowupViewModel } from '../hooks/useFollowupViewModel';
import type { FollowupViewProps } from '../model/contextTypes';
import { followupGlobalStylesEmbedded, followupGlobalStylesStandalone } from '../styles/global.styles';
import { ContentWrap, FollowupRoot } from '../styles/layout.styles';
import { FooterNote } from '../styles/sections.styles';
import { FollowupContent } from './FollowupContent';
import { FollowupControls } from './FollowupControls';
import { FollowupHeader } from './FollowupHeader';
import { FollowupSkeleton } from './FollowupSkeleton';

export function FollowupView(props: FollowupViewProps) {
  const { context, standRefreshing = false, isStand = false, aiParseEnabled = true, onRefresh } = props;
  const vm = useFollowupViewModel(props);

  return (
    <FollowupRoot
      ref={vm.data.rootRef}
      as={context?.embedded ? 'section' : 'main'}
      $embedded={Boolean(context?.embedded)}
      className={`rf-screen${context?.embedded ? ' rf-embedded' : ''}`}
      aria-label="Сводка поручений и вопросов"
    >
      <Global styles={context?.embedded ? followupGlobalStylesEmbedded : followupGlobalStylesStandalone} />
      <ContentWrap $embedded={Boolean(context?.embedded)}>
        <FollowupHeader
          context={context}
          meetingId={vm.meetingId}
          asOfDate={vm.asOfDate}
          hasServices={Boolean(vm.services)}
          badgeText={vm.badge.text}
          badgeTone={vm.badge.tone}
          storageWarning={vm.storageWarning}
          onRetryLive={() => void vm.data.reloadLive()}
        />
        <FollowupControls
          context={context}
          isStand={isStand}
          standRefreshing={standRefreshing}
          showPlanChooser={vm.showPlanChooser}
          monetizationEnabled={vm.monetizationEnabled}
          canManagePlan={vm.allowPlanManage}
          plan={vm.plan}
          serverBilling={vm.serverBilling}
          access={vm.access}
          meetings={vm.data.meetings}
          effectiveSelection={vm.effectiveSelection}
          assigneeChoices={vm.assigneeChoices}
          assigneeFilter={vm.assigneeFilter}
          hasCurrentUser={vm.hasCurrentUser}
          onPlanChange={vm.onPlanChange}
          onScopeChange={vm.onScopeChange}
          onAssigneeChange={vm.setAssigneeFilter}
          onRefresh={onRefresh}
        />
        {vm.data.loading ? (
          <FollowupSkeleton />
        ) : (
          <FollowupContent vm={vm} context={context} isStand={isStand} aiParseEnabled={aiParseEnabled} />
        )}
        {vm.footerText && <FooterNote>{vm.footerText}</FooterNote>}
      </ContentWrap>
    </FollowupRoot>
  );
}
