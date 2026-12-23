import { css } from '@emotion/react';
import styled from '@emotion/styled';
import { resolveTheme, transientProps } from './primitives.styles';

export const ModeBadge = styled('span', transientProps)<{ $tone?: 'team' | 'sandbox' | 'demo' }>`
  ${({ theme, $tone = 'team' }) => {
    const t = resolveTheme(theme);
    const dotColor =
      $tone === 'sandbox' ? t.amber : $tone === 'demo' ? t.subtle : t.pine;
    return css`
      display: inline-flex;
      align-items: center;
      gap: 8px;
      border: 1px solid ${t.lineStrong};
      border-radius: ${t.radii.pill};
      padding: 6px 12px;
      font-size: 12px;
      font-weight: 600;
      color: ${t.ink};
      background: ${t.surface};
      max-width: 40vw;
      box-shadow: 0 1px 2px rgba(16, 63, 54, 0.04);

      @container (max-width: 540px) {
        padding: 2px 8px;
        font-size: 11px;
        line-height: 1.5;
        margin-block: -4px;
      }

      &::before {
        content: '';
        width: 8px;
        height: 8px;
        border-radius: ${t.radii.pill};
        background: ${dotColor};
        flex-shrink: 0;
      }
    `;
  }}
`;
