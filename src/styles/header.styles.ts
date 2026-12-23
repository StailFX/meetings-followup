import { css } from '@emotion/react';
import styled from '@emotion/styled';
import { resolveTheme } from './primitives.styles';

export const ScreenHeader = styled.header`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px 16px;
  margin-bottom: var(--rf-panel-gap);

  > div { min-width: 0; }

  @container (max-width: 540px) {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 8px;
    > div { display: contents; }
    > span { grid-area: 1 / 2; }
    h1, div > p:last-child { grid-column: 1 / -1; margin: 0; }
  }
`;

export const Eyebrow = styled.p`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      color: ${t.muted};
      text-transform: uppercase;
      letter-spacing: 0.12em;
      line-height: 1.4;
      font-size: 11px;
      font-weight: 700;
      margin-bottom: 8px;
      @container (max-width: 540px) {
        margin-bottom: 0;
      }
    `;
  }}
`;

export const ScreenTitle = styled.h1`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      font-size: var(--replica-page-title, ${t.fonts.pageTitle});
      font-weight: 700;
      line-height: 1.12;
      letter-spacing: -0.045em;
      color: ${t.ink};
    `;
  }}
`;

export const Subtitle = styled.p`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      color: ${t.muted};
      margin-top: 8px;
      font-size: 14px;
      text-wrap: pretty;
    `;
  }}
`;
