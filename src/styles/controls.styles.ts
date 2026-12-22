import { css } from '@emotion/react';
import styled from '@emotion/styled';
import { choiceCss, iconStroke, resolveTheme } from './primitives.styles';

export const ControlPanel = styled.div`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      display: grid;
      position: relative;
      z-index: 1;
      grid-template-columns: minmax(184px, 0.6fr) minmax(0, 1.4fr);
      align-items: end;
      gap: 8px 16px;
      margin-bottom: var(--rf-panel-gap);
      padding: 16px var(--rf-panel-inset);
      border: 1px solid ${t.line};
      border-radius: 16px;
      background: ${t.surface};
      box-shadow: ${t.shadows.sm};
      > :only-child, > [data-full-width='true'] { grid-column: 1 / -1; }
      > button { justify-self: start; }
      [role='option'] svg { flex-shrink: 0; }
      @container (max-width: 540px) {
        row-gap: 12px;
        grid-template-columns: minmax(0, 1fr);
      }
    `;
  }}
`;

export const PlanChooser = styled.div`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      display: grid;
      gap: 6px;
      font-size: 13px;
      line-height: 18px;
      font-weight: 600;
      > div {
        display: grid;
        grid-template-columns: 1fr 1fr;
        background: ${t.disabledBg};
        border-radius: ${t.radii.md};
        padding: 4px;
        gap: 4px;
      }
      button {
        ${choiceCss(t)}
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 6px;
        font-size: 14px;
        height: 36px;
        svg { ${iconStroke} }
        &[aria-pressed='true'] svg { color: ${t.lime}; }
      }
    `;
  }}
`;

export const ScopeField = styled.div`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      position: relative;
      min-width: 0;
      > svg {
        ${iconStroke}
        pointer-events: none;
        color: ${t.pineHover};
        position: absolute;
        left: 14px;
        bottom: 13px;
        z-index: 1;
      }
      [role='combobox'] {
        padding-left: 40px;
        height: 44px;
        border-radius: ${t.radii.md};
        background: ${t.surfaceSoft};
        > span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        > svg { flex: none; }
      }
      [role='option'] { overflow-wrap: anywhere; }
    `;
  }}
`;

export const ControlHint = styled.p`
  color: ${({ theme }) => resolveTheme(theme).muted};
  font-size: 13px;
  line-height: 1.45;
  grid-column: 1 / -1;
`;

export const FilterPillsRow = styled.div`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      button {
        font: inherit;
        font-size: 12.5px;
        font-weight: 600;
        padding: 5px 11px;
        border-radius: ${t.radii.pill};
        border: 1px solid ${t.lineStrong};
        background: ${t.surface};
        color: ${t.ink};
        cursor: pointer;
        transition: background 140ms ease, border-color 140ms ease, color 140ms ease;
      }
      button[aria-pressed='true'] {
        background: ${t.pine};
        border-color: ${t.pine};
        color: ${t.surface};
      }
      button:focus-visible {
        outline: 2px solid ${t.success};
        outline-offset: 2px;
      }
    `;
  }}
`;
