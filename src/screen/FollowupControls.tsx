import { Button, ButtonBase, Select } from '@replica/ui';
import type { DemoPlan } from '../demoPlan';
import type { MeetingSummary } from '../domain/types';
import { ControlHint, ControlPanel, PlanChooser, ScopeField } from '../styles/controls.styles';
import { PlanUpgradeBanner } from '../styles/tariff.styles';
import { AssigneeFilterBar } from './AssigneeFilterBar';
import type { AccessSummary } from './scopeSelectors';
import type { FollowupBilling, FollowupContext } from './types';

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
      {showPlanChooser && (
        <PlanChooser role="group" aria-label="Предпросмотр тарифа">
          Предпросмотр тарифа
          <div>
            {(['free', 'team'] as const).map((id) => (
              <ButtonBase key={id} type="button" aria-pressed={id === plan} onClick={() => onPlanChange(id)}>
                <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18">
                  <circle cx="10" cy="8" r="3.5" />
                  <path d="M3 20v-1a7 5 0 0 1 14 0v1" />
                  {id === 'team' && <path d="M16 5a3 3 0 0 1 0 6m2 3q4 1 4 6" />}
                </svg>
                {id === 'team' ? 'Team' : 'Free'}
              </ButtonBase>
            ))}
          </div>
        </PlanChooser>
      )}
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
      {isStand && onRefresh ? (
        <Button
          type="button"
          className="rf-button"
          variant="secondary"
          loading={standRefreshing}
          loadingLabel="Обновляем сводку…"
          disabled={standRefreshing}
          onClick={onRefresh}
        >
          Обновить сводку
        </Button>
      ) : serverBilling && serverBilling.plan === 'free' ? (
        <PlanUpgradeBanner role="note">
          <span>
            Тариф Free: обзор одной встречи. Общая сводка по всем встречам команды доступна на тарифе Team.
          </span>
          {canManagePlan && context?.navigate && (
            <Button type="button" variant="secondary" size="sm" onClick={() => context.navigate?.('/team')}>
              Настроить тариф
            </Button>
          )}
        </PlanUpgradeBanner>
      ) : !serverBilling && monetizationEnabled ? (
        <ControlHint>
          {access.teamOverview
            ? 'Демонстрация Team: общий обзор сроков, ожидающих ответа и вопросов по всем встречам.'
            : 'Демонстрация Free: обзор одной выбранной встречи. Общий список сроков и ожидающих ответа доступен в Team.'}
        </ControlHint>
      ) : null}
      <AssigneeFilterBar
        choices={assigneeChoices}
        value={assigneeFilter}
        hasCurrentUser={hasCurrentUser}
        onChange={onAssigneeChange}
      />
    </ControlPanel>
  );
}
