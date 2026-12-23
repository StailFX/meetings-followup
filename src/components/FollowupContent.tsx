import type { FollowupViewModel } from '../hooks/useFollowupViewModel';
import type { FollowupContext } from '../model/contextTypes';
import { ColumnsGrid, ColumnStack } from '../styles/layout.styles';
import { DeadlineTaskList } from './DeadlineTaskList';
import { DigestPanel } from './DigestPanel';
import { KpiSummaryBar } from './KpiSummaryBar';
import { QuestionsSection } from './QuestionsSection';
import { TariffPanel } from './TariffPanel';
import { UnconfirmedSection } from './UnconfirmedSection';

type FollowupContentProps = {
  vm: FollowupViewModel;
  context?: FollowupContext;
  isStand: boolean;
  aiParseEnabled: boolean;
};

export function FollowupContent({
  vm,
  context,
  isStand,
  aiParseEnabled,
}: FollowupContentProps) {
  return (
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
            onStartAnswer={vm.startAnswer}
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
  );
}
