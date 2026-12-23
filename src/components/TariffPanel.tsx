import { ProgressBar } from '@replica/ui';
import type { DemoPlan } from '../model/demoPlan';
import type { AccessSummary } from '../model/scopeSelectors';
import { Badge, BadgeGroup } from '../styles/badges.styles';
import { SectionHead, SectionTitle } from '../styles/sections.styles';
import { QuotaLine, QuotaMessage, TariffCard, TariffPrice } from '../styles/tariff.styles';
import { MetaText } from '../styles/tasks.styles';

type TariffPanelProps = {
  effectivePlan: DemoPlan;
  access: AccessSummary;
  hasUsage: boolean;
  canManagePlan: boolean;
  isStand: boolean;
};

export function TariffPanel({
  effectivePlan,
  access,
  hasUsage,
  canManagePlan,
  isStand,
}: TariffPanelProps) {
  return (
    <TariffCard aria-labelledby="rf-plan-title">
      <SectionHead>
        <SectionTitle id="rf-plan-title">
          {effectivePlan === 'team' ? 'Командный тариф' : 'Бесплатный тариф'}
        </SectionTitle>
        <BadgeGroup>
          <Badge $tone="neutral">Демонстрация</Badge>
          <Badge $tone="done">{effectivePlan === 'team' ? 'Team' : 'Free'}</Badge>
        </BadgeGroup>
      </SectionHead>
      <TariffPrice>
        {effectivePlan === 'team' ? '1 490 ₽ / месяц за команду' : '0 ₽'}
      </TariffPrice>
      <MetaText>{access.limit} успешных разборов текста в месяц</MetaText>
      {hasUsage && (
        <>
          <QuotaLine aria-live="polite">
            Осталось разборов: <strong>{access.remaining}</strong> из {access.limit}
          </QuotaLine>
          <ProgressBar
            className="rf-quota-progress"
            label="Использовано"
            valueText={`${access.used} из ${access.limit} · ${Math.round((100 * access.used) / Math.max(1, access.limit))}%`}
            aria-label="Использованные разборы"
            value={access.used}
            max={access.limit}
            height={14}
            tone="auto"
          />
          {access.remaining === 0 && (
            <QuotaMessage role="status">
              Лимит разборов исчерпан. Просмотр материалов и работа с вопросами остаются доступны.
            </QuotaMessage>
          )}
        </>
      )}
      <MetaText>
        {canManagePlan && !isStand
          ? 'Предпросмотр тарифа: переключатель меняет вид сводки и не оформляет подписку.'
          : 'Демонстрация условий тарифа · оплата и подписка здесь не оформляются.'}
      </MetaText>
    </TariffCard>
  );
}
