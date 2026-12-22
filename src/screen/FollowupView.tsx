import { Global } from '@emotion/react';
import { followupGlobalStylesEmbedded, followupGlobalStylesStandalone } from '../styles/global.styles';
import { ColumnsGrid, ColumnStack, ContentWrap, FollowupRoot, FooterNote } from '../styles/layout.styles';
import { DeadlineTaskList } from './DeadlineTaskList';
import { DigestPanel } from './DigestPanel';
import { FollowupControls } from './FollowupControls';
import { FollowupHeader } from './FollowupHeader';
import { FollowupSkeleton } from './FollowupSkeleton';
import { KpiSummaryBar } from './KpiSummaryBar';
import { QuestionsSection } from './QuestionsSection';
import { TariffPanel } from './TariffPanel';
import type { FollowupViewProps } from './types';
import { UnconfirmedSection } from './UnconfirmedSection';
import { useFollowupViewModel } from './useFollowupViewModel';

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
          <>
            <KpiSummaryBar
              overdueCount={vm.followupSummary.overdue.length}
              upcomingCount={vm.followupSummary.upcoming.length}
              openQuestionsCount={vm.followupSummary.openQuestions.length}
              horizonLabel={vm.horizonKpiLabel}
            />
            <DigestPanel
              aiParseEnabled={aiParseEnabled}
              isOfflineLocal={vm.digest.isOfflineLocal}
              visibleDigest={vm.digest.visibleDigest}
              digestLoading={vm.digest.digestLoading}
              digestError={vm.digest.digestError}
              copyStatus={vm.digest.copyStatus}
              manualCopy={vm.digest.manualCopy}
              questionsById={vm.questionsById}
              context={context}
              isStand={isStand}
              onGenerate={() => void vm.digest.handleGenerateDigest()}
              onCopy={() => void vm.digest.handleCopyDigest()}
            />
            <UnconfirmedSection
              items={vm.followupSummary.unconfirmed}
              pendingCount={vm.followupSummary.pending.length}
              rejectedCount={vm.followupSummary.rejected.length}
              meetingTitles={vm.meetingTitles}
              context={context}
              isStand={isStand}
            />
            <ColumnsGrid>
              <DeadlineTaskList
                overdue={vm.followupSummary.overdue}
                upcoming={vm.followupSummary.upcoming}
                meetingTitles={vm.meetingTitles}
                asOfDate={vm.asOfDate}
                effectivePlan={vm.effectivePlan}
                effectiveSelection={vm.effectiveSelection}
                horizon={vm.horizon}
                onHorizonChange={vm.setHorizon}
                context={context}
                isStand={isStand}
              />
              <ColumnStack>
                <QuestionsSection
                  openQuestions={vm.followupSummary.openQuestions}
                  closedQuestions={vm.closedQuestions}
                  meetingTitles={vm.meetingTitles}
                  focusedQuestionId={vm.focusedQuestionId}
                  focusedQuestionRef={vm.focusedQuestionRef}
                  answeringQuestionId={vm.answeringQuestionId}
                  answerDraft={vm.answerDraft}
                  busyQuestionId={vm.busyQuestionId}
                  canUseAgenda={vm.allowAgenda}
                  context={context}
                  canToggleQuestion={vm.data.canToggleQuestion}
                  onStartAnswer={(id) => {
                    vm.setAnsweringQuestionId(id);
                    vm.setAnswerDraft('');
                  }}
                  onAnswerDraftChange={vm.setAnswerDraft}
                  onCancelAnswer={vm.clearAnswerDraft}
                  onChangeStatus={(q, st, ans) => void vm.data.changeQuestionStatus(q, st, ans)}
                />
                {vm.showDemoTariffCard && (
                  <TariffPanel
                    effectivePlan={vm.effectivePlan}
                    access={vm.access}
                    hasUsage={vm.hasUsage}
                    canManagePlan={vm.allowPlanManage}
                    isStand={isStand}
                  />
                )}
              </ColumnStack>
            </ColumnsGrid>
          </>
        )}
        {vm.footerText && <FooterNote>{vm.footerText}</FooterNote>}
      </ContentWrap>
    </FollowupRoot>
  );
}
