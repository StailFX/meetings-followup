import { css } from '@emotion/react';
import styled from '@emotion/styled';
import type { FollowupTheme } from '../theme';
import { resolveTheme } from './primitives.styles';

const topNavLinkBase = (theme?: Partial<FollowupTheme>) => {
  const t = resolveTheme(theme);
  return css`
    display: inline-flex;
    align-items: center;
    padding: 6px 11px;
    border-radius: 9px;
    font-size: 13px;
    font-weight: 600;
    color: ${t.muted};
    text-decoration: none;
    transition: background-color 150ms ease, color 150ms ease;

    @media (max-width: 520px) {
      padding: 5px 9px;
      font-size: 12.5px;
    }
  `;
};

export const TopNavLink = styled.a`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      ${topNavLinkBase(theme)}

      &:hover {
        background: rgba(16, 63, 54, 0.07);
        color: ${t.ink};
      }

      &:focus-visible {
        outline: 2.5px solid ${t.pine};
        outline-offset: 2px;
        box-shadow: 0 0 0 4px rgba(16, 63, 54, 0.14);
      }
    `;
  }}
`;

export const TopNavActive = styled.span`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      ${topNavLinkBase(theme)}
      background: ${t.pineSoft};
      color: ${t.pine};
    `;
  }}
`;
