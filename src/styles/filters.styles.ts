import { css } from '@emotion/react';
import styled from '@emotion/styled';
import { iconStroke, resolveTheme } from './primitives.styles';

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
