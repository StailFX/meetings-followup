import { useStandData } from '../hooks/useStandData';
import type { FollowupContext } from '../model/contextTypes';
import { FollowupView } from './FollowupView';
import { StandShell } from './StandShell';

export function StandScreen({
  context,
  aiParseEnabled = true,
  explicitUsedRunsCount,
}: {
  context?: FollowupContext;
  aiParseEnabled?: boolean;
  explicitUsedRunsCount?: number;
}) {
  const { state, refresh, onQuestionUpdated, onQuestionStatus, onDigest } = useStandData(context);

  if (state.kind === 'ready') {
    return (
      <FollowupView
        context={context}
        standData={state.data}
        standRefreshing={state.refreshing}
        isStand
        aiParseEnabled={aiParseEnabled}
        explicitUsedRunsCount={explicitUsedRunsCount}
        onRefresh={refresh}
        onStandQuestionStatus={onQuestionStatus}
        onStandQuestionUpdated={onQuestionUpdated}
        onStandDigest={onDigest}
      />
    );
  }

  return <StandShell context={context} state={state} onRetry={refresh} />;
}
