import { css, keyframes } from '@emotion/react';
import { followupTheme, type FollowupTheme } from '../theme';

export const transientProps = {
  shouldForwardProp: (prop: string) => prop !== 'as' && !prop.startsWith('$'),
};

export function resolveTheme(theme?: Partial<FollowupTheme>): FollowupTheme {
  if (theme && theme.colors && theme.shadows) {
    return theme as FollowupTheme;
  }
  return followupTheme;
}

export const fadeIn = keyframes`
  from { opacity: 0.8; }
  to { opacity: 1; }
`;

export const shimmer = keyframes`
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
`;

export const iconStroke = css`
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
  fill: none;
  flex: none;
`;

export const choiceCss = (t: FollowupTheme) => css`
  @media (max-width: 900px) { min-height: 44px; }
  appearance: none;
  cursor: pointer;
  font: inherit;
  color: ${t.pineMuted};
  border: 0;
  background: transparent;
  border-radius: 9px;
  transition: background-color 160ms ease, color 160ms ease;
  &:hover { background: ${t.pineSoft}; }
  &[aria-pressed='true'] { background: ${t.pine}; color: ${t.surface}; }
  &:focus-visible { outline: 2px solid ${t.pineHover}; outline-offset: 2px; }
`;

export const rowCardBase = (t: FollowupTheme) => css`
  border-top: 1px solid ${t.line};
  padding-block: 16px;
  content-visibility: auto;
  contain-intrinsic-size: auto 128px;

  &:focus-within {
    content-visibility: visible;
  }

  &:last-child { padding-bottom: 0; }
`;
