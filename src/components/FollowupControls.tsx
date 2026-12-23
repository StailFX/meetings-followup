import { Select } from '@replica/ui';
import type { FollowupBilling, FollowupContext } from '../model/contextTypes';
import type { DemoPlan } from '../model/demoPlan';
import type { AccessSummary } from '../model/scopeSelectors';
import type { MeetingSummary } from '../model/types';
import { ControlPanel } from '../styles/controls.styles';
import { ScopeField } from '../styles/filters.styles';
import { AssigneeFilterBar } from './AssigneeFilterBar';
import { FollowupControlAside, PlanChooserControl } from './PlanControls';

type FollowupControlsProps = {
  context?: FollowupContext;
  isStand: boolean;
  standRefreshing: boolean;
  showPlanChooser: boolean;
  monetizationEnabled: boolean;
  canManagePlan: boolean;
  plan: DemoPlan;
  serverBilling: FollowupBilling | null;
  access: AccessSummary;
  meetings: readonly MeetingSummary[];
  effectiveSelection: string;
  assigneeChoices: readonly string[];
  assigneeFilter: string;
  hasCurrentUser: boolean;
  onPlanChange: (plan: DemoPlan) => void;
  onScopeChange: (value: string) => void;
  onAssigneeChange: (value: string) => void;
  onRefresh?: () => void;
};

export function FollowupControls({
  context,
  isStand,
  standRefreshing,
  showPlanChooser,
  monetizationEnabled,
  canManagePlan,
  plan,
  serverBilling,
  access,
  meetings,
  effectiveSelection,
  assigneeChoices,
  assigneeFilter,
  hasCurrentUser,
  onPlanChange,
  onScopeChange,
  onAssigneeChange,
  onRefresh,
}: FollowupControlsProps) {
  return (
    <ControlPanel>
      {showPlanChooser && <PlanChooserControl plan={plan} onPlanChange={onPlanChange} />}
      <ScopeField data-full-width={!showPlanChooser && !(isStand && onRefresh)}>
        <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18">
          <path d="M3 7l9-4 9 4-9 4zM3 12l9 4 9-4M3 17l9 4 9-4" />
        </svg>
        <Select
          label="Область сводки"
          value={effectiveSelection}
          onChange={onScopeChange}
          disabled={!access.teamOverview && meetings.length === 0}
          options={[
            ...(access.teamOverview ? [{ value: 'all', label: 'Все встречи команды' }] : []),
            ...(!access.teamOverview && !meetings.length ? [{ value: '', label: 'Нет встреч' }] : []),
            ...meetings.map(({ id, title }) => ({ value: id, label: title })),
          ]}
        />
      </ScopeField>
      <FollowupControlAside
        context={context}
        isStand={isStand}
        standRefreshing={standRefreshing}
        monetizationEnabled={monetizationEnabled}
        canManagePlan={canManagePlan}
        serverBilling={serverBilling}
        access={access}
        onRefresh={onRefresh}
      />
      <AssigneeFilterBar
        choices={assigneeChoices}
        value={assigneeFilter}
        hasCurrentUser={hasCurrentUser}
        onChange={onAssigneeChange}
      />
    </ControlPanel>
  );
}
