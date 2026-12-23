import styled from '@emotion/styled';
import type { FollowupTheme } from '../theme';
import { fadeIn } from './primitives.styles';

export type KpiTone = 'default' | 'danger' | 'pine' | 'warn';

export function resolveKpiToneColors(t: FollowupTheme, tone: KpiTone) {
  const accent = {
    danger: t.coralSoft,
    pine: t.lime,
    warn: t.amberSoft,
    default: t.pineSoft,
  }[tone];
  const valueColor =
    tone === 'danger'
      ? t.coralHover
      : tone === 'pine'
        ? t.pine
        : tone === 'warn'
          ? t.warnInk
          : t.ink;
  return { accent, valueColor };
}

export const KpiGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--rf-panel-gap);
  margin-bottom: var(--rf-panel-gap);
  animation: ${fadeIn} 160ms ease-out;
  .rs-stage & { animation: none; }

  @media (max-width: 520px) {
    gap: 8px;
  }
`;
