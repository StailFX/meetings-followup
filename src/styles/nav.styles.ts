import { css } from '@emotion/react';
import styled from '@emotion/styled';
import type { FollowupTheme } from '../theme';
import { resolveTheme } from './primitives.styles';

export const StandaloneNav = styled.nav`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px 16px;
      flex-wrap: wrap;
      padding: 10px 14px;
      margin-bottom: 24px;
      background: rgba(255, 255, 255, 0.86);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      border: 1px solid ${t.line};
      border-radius: 14px;
      box-shadow: 0 1px 2px rgba(16, 63, 54, 0.03);

      @media (max-width: 520px) {
        padding: 9px 11px;
        margin-bottom: 16px;
      }
    `;
  }}
`;

export const BrandLink = styled.a`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      display: inline-flex;
      align-items: center;
      gap: 9px;
      color: ${t.ink};
      text-decoration: none;
      font-size: 14px;
      font-weight: 700;
      letter-spacing: -0.02em;
      padding: 4px 6px;
      margin: -4px -6px;
      border-radius: 8px;
      transition: background-color 150ms ease, color 150ms ease;

      &:hover {
        background: rgba(16, 63, 54, 0.06);
        color: ${t.pine};
      }

      &:focus-visible {
        outline: 2.5px solid ${t.pine};
        outline-offset: 2px;
        box-shadow: 0 0 0 4px rgba(16, 63, 54, 0.14);
      }
    `;
  }}
`;

export const TopNavGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
`;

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
