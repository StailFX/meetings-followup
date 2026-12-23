import type { FollowupContext } from '../model/contextTypes';
import type { DemoPlan } from '../model/demoPlan';
import { canAddToAgenda, canEditQuestions, canManagePlan } from '../model/permissions';
import { resolveAccessSummary } from '../model/scopeSelectors';
import {
  selectBusyQuestionId,
  selectEntitlements,
  selectError,
  selectMeetingScope,
  selectMeetingSelectionValue,
  selectMonetizationEnabled,
  selectPlanId,
  setPlanId,
  useFollowupDispatch,
  useFollowupSelector,
} from '../store';

export function useFollowupAccess(
  context: FollowupContext | undefined,
  isStand: boolean,
  explicitUsedRunsCount: number | undefined,
) {
  const dispatch = useFollowupDispatch();
  const allowPlanManage = canManagePlan(context);
  const allowAgenda = canAddToAgenda(context);
  const allowQuestionEdit = canEditQuestions(context);

  const serverBilling = context?.embedded && context?.billing ? context.billing : null;
  const plan = useFollowupSelector(selectPlanId);
  const meetingSelection = useFollowupSelector(selectMeetingSelectionValue);
  const monetizationEnabled = useFollowupSelector(selectMonetizationEnabled);
  const busyQuestionId = useFollowupSelector(selectBusyQuestionId);
  const storageWarning = useFollowupSelector(selectError);
  const storeAccess = useFollowupSelector((state) => selectEntitlements(state, isStand));
  const access = resolveAccessSummary(serverBilling, storeAccess);
  const hasUsage =
    explicitUsedRunsCount !== undefined
    && Number.isSafeInteger(explicitUsedRunsCount)
    && explicitUsedRunsCount >= 0;
  const effectivePlan: DemoPlan = serverBilling
    ? serverBilling.plan
    : !monetizationEnabled || isStand
      ? 'team'
      : plan;

  return {
    plan,
    meetingSelection,
    monetizationEnabled,
    busyQuestionId,
    storageWarning,
    serverBilling,
    access,
    hasUsage,
    allowPlanManage,
    allowAgenda,
    allowQuestionEdit,
    effectivePlan,
    showPlanChooser: !serverBilling && monetizationEnabled && !isStand && allowPlanManage,
    showDemoTariffCard: !serverBilling && monetizationEnabled,
    onPlanChange: (id: DemoPlan) => dispatch(setPlanId(id)),
    onScopeChange: (value: string) => dispatch(selectMeetingScope(value)),
  };
}
