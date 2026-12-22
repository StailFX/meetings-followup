import { css } from '@emotion/react';
import styled from '@emotion/styled';
import { choiceCss, resolveTheme } from './primitives.styles';

export const CalendarPanel = styled.div`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      container: week / inline-size;
      margin-bottom: 16px;
      font-variant-numeric: tabular-nums;
      > div:first-child {
        display: flex;
        gap: 8px;
        justify-content: space-between;
        align-items: center;
        color: ${t.muted};
        font-size: 13px;
        font-weight: 600;
        margin-bottom: 12px;
        button {
          ${choiceCss(t)}
          padding: 6px 12px;
          flex: none;
          &[aria-pressed='true'] { background: ${t.lime}; color: ${t.pine}; }
        }
      }
      > div:last-child {
        display: grid;
        grid-template-columns: repeat(7, minmax(0, 1fr));
        gap: 6px;
        /* Keep all seven dates visible when seven 44px buttons cannot fit. */
        @container week (max-width: 343px) {
          display: flex;
          flex-wrap: wrap;
          button { flex: 1 0 calc(25% - 6px); }
        }
        button {
          ${choiceCss(t)}
          display: grid;
          justify-items: center;
          gap: 3px;
          padding: 8px 0;
          background: ${t.disabledBg};
          font-size: 12px;
          line-height: 16px;
          text-transform: uppercase;
          strong { font-size: 16px; line-height: 22px; }
          i { width: 5px; height: 5px; border-radius: 50%; }
          i[data-active='true'] { background: ${t.success}; }
          &[aria-pressed='true'] i[data-active='true'] { background: ${t.lime}; }
        }
      }
    `;
  }}
`;
