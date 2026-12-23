import { css } from '@emotion/react';
import styled from '@emotion/styled';
import { resolveKpiToneColors, type KpiTone } from './kpiGrid.styles';
import { iconStroke, resolveTheme, transientProps } from './primitives.styles';

export const KpiCard = styled('div', transientProps)<{ $tone?: KpiTone }>`
  ${({ theme, $tone = 'default' }) => {
    const t = resolveTheme(theme);
    const { accent, valueColor } = resolveKpiToneColors(t, $tone);

    return css`
      min-width: 0;
      background: ${t.surface};
      border: 1px solid ${t.line};
      border-radius: 16px;
      box-shadow: ${t.shadows.sm};
      transition: border-color 120ms ease, box-shadow 120ms ease;
      &:has(button:focus-visible) { border-color: ${t.pine}; }
      &:hover { border-color: ${t.lineStrong}; box-shadow: ${t.shadows.hover}; }
      [aria-hidden='true'] > & { padding: 20px var(--rf-panel-inset); }
      > button {
        display: flex;
        flex-direction: column;
        gap: 12px;
        height: 100%;
        width: 100%;
        align-items: stretch;
        padding: 20px var(--rf-panel-inset);
        cursor: pointer;
        border: 0;
        border-radius: inherit;
        background: transparent;
        font: inherit;
        color: ${valueColor};
        text-align: left;
        &:focus-visible { outline: 2px solid ${t.pine}; outline-offset: 2px; }
      }
      span:first-child {
        display: flex;
        flex-wrap: wrap-reverse;
        align-items: center;
        justify-content: space-between;
        gap: 4px;
      }
      svg {
        ${iconStroke}
        box-sizing: content-box;
        padding: 10px;
        border-radius: 14px;
        background: ${accent};
        transition: transform 180ms ease;
      }
      @media (hover: hover) and (prefers-reduced-motion: no-preference) {
        button:hover svg { transform: translateY(-2px); }
      }
      strong {
        font-size: clamp(28px, 3vw, 36px);
        font-weight: 700;
        line-height: 1.08;
        letter-spacing: -0.045em;
        font-variant-numeric: tabular-nums;
      }
      span:last-child {
        color: ${t.muted};
        font-size: 14px;
        font-weight: 600;
        line-height: 1.35;
        text-wrap: balance;
      }
      @container (max-width: 680px) {
        > button { padding: 14px; }
        svg { width: 20px; height: 20px; padding: 7px; border-radius: ${t.radii.sm}; }
        span:last-child { font-size: 12px; }
      }
      @container (max-width: 404px) {
        > button { padding: 12px 8px; gap: 8px; }
        svg { width: 16px; height: 16px; padding: 5px; border-radius: 8px; }
        strong { font-size: 24px; }
      }
      @container (max-width: 325px) {
        > button { padding-inline: 5px; }
      }
    `;
  }}
`;
