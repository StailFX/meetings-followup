import { css } from '@emotion/react';
import styled from '@emotion/styled';
import { resolveTheme } from './primitives.styles';

export const ErrorCard = styled.div`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      padding: var(--rf-panel-inset);
      border: 1px solid ${t.line};
      border-radius: 16px;
      background: ${t.surface};
      box-shadow: ${t.shadows.md};
      min-width: 0;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 16px;
    `;
  }}
`;

export const ErrorActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
`;

export const WarningBanner = styled.p`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      background: ${t.amberSoft};
      color: ${t.warnInk};
      border: 1px solid rgba(200, 132, 29, 0.24);
      padding: 12px 16px;
      border-radius: ${t.radii.md};
      margin-bottom: 16px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      font-size: 13.5px;
    `;
  }}
`;
