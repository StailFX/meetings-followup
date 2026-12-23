import { css } from '@emotion/react';
import styled from '@emotion/styled';
import { resolveTheme, transientProps } from './primitives.styles';

export const BadgeGroup = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  min-width: 0;
`;

export const StatusPill = styled.span`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      display: inline-flex;
      align-items: center;
      border-radius: ${t.radii.pill};
      background: ${t.pineSoft};
      border: 1px solid ${t.line};
      color: ${t.pine};
      padding: 4px 10px;
      font-size: 11px;
      font-weight: 600;
      line-height: 1.3;
    `;
  }}
`;

export const Badge = styled('span', transientProps)<{ $tone: 'danger' | 'wait' | 'done' | 'neutral' }>`
  ${({ theme, $tone }) => {
    const t = resolveTheme(theme);
    const palette =
      $tone === 'danger'
        ? css`
            background: ${t.coralSoft};
            color: ${t.dangerInk};
            border: 1px solid rgba(201, 74, 61, 0.2);
          `
        : $tone === 'wait'
          ? css`
              background: ${t.amberSoft};
              color: ${t.warnInk};
              border: 1px solid rgba(200, 132, 29, 0.22);
            `
          : $tone === 'neutral'
            ? css`
                background: ${t.disabledBg};
                color: ${t.pineMuted};
                border: 1px solid ${t.line};
              `
            : css`
                background: ${t.successBg};
                color: ${t.successInk};
                border: 1px solid ${t.line};
              `;
    return css`
      display: inline-flex;
      align-items: center;
      border-radius: ${t.radii.pill};
      padding: 4px 10px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.01em;
      line-height: 1.2;
      ${palette}
    `;
  }}
`;
