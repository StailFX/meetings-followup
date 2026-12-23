import { css } from '@emotion/react';
import styled from '@emotion/styled';
import { resolveTheme } from './primitives.styles';
import { SectionCard } from './sections.styles';

export const PlanUpgradeBanner = styled.div`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px 12px;
      padding: 10px 14px;
      border-radius: ${t.radii.md};
      background: ${t.surfaceSoft};
      border: 1px solid ${t.lineStrong};
      font-size: 13px;
      color: ${t.pine};
      grid-column: 1 / -1;
    `;
  }}
`;

export const TariffCard = styled(SectionCard)`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      > .rf-quota-progress {
        margin-block: 16px;
        padding: 16px;
        background: ${t.surfaceSoft};
        border-radius: ${t.radii.md};
        border: 1px solid ${t.line};
      }
    `;
  }}
`;

export const TariffPrice = styled.p`
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.025em;
  color: ${({ theme }) => resolveTheme(theme).ink};
`;

export const QuotaLine = styled.p`
  margin-top: 16px;
  font-size: 14px;
  color: ${({ theme }) => resolveTheme(theme).ink};
  font-variant-numeric: tabular-nums;
`;

export const QuotaMessage = styled.p`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      background: ${t.amberSoft};
      color: ${t.warnInk};
      border: 1px solid rgba(200, 132, 29, 0.22);
      border-radius: ${t.radii.sm};
      padding: 12px;
      margin-top: 16px;
      font-size: 13px;
      line-height: 1.45;
    `;
  }}
`;
