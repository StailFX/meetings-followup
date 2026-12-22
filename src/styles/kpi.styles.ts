import { css } from '@emotion/react';
import styled from '@emotion/styled';
import { fadeIn, iconStroke, resolveTheme, transientProps } from './primitives.styles';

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

export const KpiCard = styled('div', transientProps)<{
  $tone?: 'default' | 'danger' | 'pine' | 'warn';
}>`
  ${({ theme, $tone = 'default' }) => {
    const t = resolveTheme(theme);
    const accent = {
      danger: t.coralSoft,
      pine: t.lime,
      warn: t.amberSoft,
      default: t.pineSoft,
    }[$tone];
    const valueColor =
      $tone === 'danger'
        ? t.coralHover
        : $tone === 'pine'
          ? t.pine
          : $tone === 'warn'
            ? t.warnInk
            : t.ink;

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
