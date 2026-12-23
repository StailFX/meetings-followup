import { Button, ButtonBase } from '@replica/ui';
import type { FollowupBilling, FollowupContext } from '../model/contextTypes';
import type { DemoPlan } from '../model/demoPlan';
import type { AccessSummary } from '../model/scopeSelectors';
import { ControlHint, PlanChooser } from '../styles/controls.styles';
import { PlanUpgradeBanner } from '../styles/tariff.styles';

export function PlanChooserControl({
  plan,
  onPlanChange,
}: {
  plan: DemoPlan;
  onPlanChange: (plan: DemoPlan) => void;
}) {
  return (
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
  );
}

export function FollowupControlAside({
  context,
  isStand,
  standRefreshing,
  monetizationEnabled,
  canManagePlan,
  serverBilling,
  access,
  onRefresh,
}: {
  context?: FollowupContext;
  isStand: boolean;
  standRefreshing: boolean;
  monetizationEnabled: boolean;
  canManagePlan: boolean;
  serverBilling: FollowupBilling | null;
  access: AccessSummary;
  onRefresh?: () => void;
}) {
  if (isStand && onRefresh) {
    return (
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
    );
  }
  if (serverBilling && serverBilling.plan === 'free') {
    return (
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
    );
  }
  if (!serverBilling && monetizationEnabled) {
    return (
      <ControlHint>
        {access.teamOverview
          ? 'Демонстрация Team: общий обзор сроков, ожидающих ответа и вопросов по всем встречам.'
          : 'Демонстрация Free: обзор одной выбранной встречи. Общий список сроков и ожидающих ответа доступен в Team.'}
      </ControlHint>
    );
  }
  return null;
}
