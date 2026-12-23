import { ButtonBase } from '@replica/ui';
import { scrollToScreenSection } from '../model/navigationHelpers';
import { KpiCard } from '../styles/kpi.styles';
import { KpiGrid } from '../styles/kpiGrid.styles';

type KpiSummaryBarProps = {
  overdueCount: number;
  upcomingCount: number;
  openQuestionsCount: number;
  horizonLabel: string;
};

export function KpiSummaryBar({
  overdueCount,
  upcomingCount,
  openQuestionsCount,
  horizonLabel,
}: KpiSummaryBarProps) {
  const items = [
    {
      id: 'overdue',
      label: 'Просрочено',
      count: overdueCount,
      tone: overdueCount ? 'danger' : 'default',
      icon: 'M12 3a9 9 0 1 0 .01 0M12 7v5l3 2M4 3l-2 2M20 3l2 2',
    },
    {
      id: 'upcoming',
      label: horizonLabel,
      count: upcomingCount,
      tone: 'pine',
      icon: 'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16M8 15l3 3 5-5',
    },
    {
      id: 'questions',
      label: 'Открытые вопросы',
      count: openQuestionsCount,
      tone: openQuestionsCount ? 'warn' : 'default',
      icon: 'M3 4h18v14H9l-5 4v-4H3zM10 9a2 2 0 1 1 3 2l-1 1M12 15h.01',
    },
  ] as const;

  return (
    <KpiGrid aria-label="Показатели сводки">
      {items.map(({ id, label, count, tone, icon }) => (
        <KpiCard key={id} className="rf-metric" $tone={tone}>
          <ButtonBase
            type="button"
            aria-controls={`rf-${id}`}
            onClick={(event) => {
              scrollToScreenSection(event.currentTarget, `rf-${id}`);
            }}
          >
            <span>
              <strong aria-live="polite">{count}</strong>
              <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24">
                <path d={icon} />
              </svg>
            </span>
            <span>{label}</span>
          </ButtonBase>
        </KpiCard>
      ))}
    </KpiGrid>
  );
}
