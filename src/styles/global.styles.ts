import { css } from '@emotion/react';

const followupGlobalStylesBase = css`
  .rf-screen,
  .rf-screen * {
    box-sizing: border-box;
  }

  :where(.rf-screen) :where(h1, h2, h3, p) {
    margin: 0;
  }

  @media (prefers-reduced-motion: reduce) {
    .rf-screen *,
    .rf-screen *::before,
    .rf-screen *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
    }

    .rf-screen .rf-button:hover:not(:disabled),
    .rf-screen .rf-button:active:not(:disabled) {
      transform: none !important;
    }
  }
`;

export const followupGlobalStylesStandalone = css`
  html {
    scrollbar-gutter: stable;
  }

  ${followupGlobalStylesBase}
`;

export const followupGlobalStylesEmbedded = css`
  ${followupGlobalStylesBase}

  .rf-embedded [data-rf-anchor]:focus {
    scroll-margin-top: 0;
  }
`;

export const followupGlobalStyles = (embedded = false) =>
  embedded ? followupGlobalStylesEmbedded : followupGlobalStylesStandalone;
