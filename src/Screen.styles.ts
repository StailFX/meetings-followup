import { css, keyframes } from '@emotion/react';
import styled from '@emotion/styled';
import { followupTheme, type FollowupTheme } from './theme';

const transientProps = {
  shouldForwardProp: (prop: string) => prop !== 'as' && !prop.startsWith('$'),
};

function resolveTheme(theme?: Partial<FollowupTheme>): FollowupTheme {
  if (theme && theme.colors && theme.shadows) {
    return theme as FollowupTheme;
  }
  return followupTheme;
}

const fadeIn = keyframes`
  from { opacity: 0.8; }
  to { opacity: 1; }
`;

export const shimmer = keyframes`
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
`;

export const followupGlobalStyles = (embedded = false) => css`
  ${!embedded && css`html { scrollbar-gutter: stable; }`}

  .rf-screen,
  .rf-screen * {
    box-sizing: border-box;
  }

  ${embedded && css`
    .rf-embedded [id^='rf-']:focus {
      scroll-margin-top: 0;
    }
  `}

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

export const FollowupRoot = styled('main', transientProps)<{ $embedded?: boolean }>`
  ${({ theme, $embedded }) => {
    const t = resolveTheme(theme);
    return css`
      color: ${t.ink};
      background: ${$embedded ? 'transparent' : t.bg};
      min-height: ${$embedded ? '0' : '100vh'};
      padding: ${$embedded ? '0' : 'clamp(18px, 3.6vw, 48px)'};
      font: 15px/1.5 Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
      --rf-panel-gap: 20px;
      --rf-panel-inset: 24px;
      overflow-wrap: anywhere;

      @media (max-width: 760px) {
        --rf-panel-gap: 16px;
        --rf-panel-inset: 16px;
      }

      @media (max-width: 520px) {
        ${!$embedded && 'padding: 14px 12px 24px;'}
      }
    `;
  }}
`;

export const ContentWrap = styled('div', transientProps)<{ $embedded?: boolean }>`
  container-type: inline-size;
  max-width: ${({ $embedded }) => ($embedded ? 'none' : '1180px')};
  margin: 0 auto;
  width: 100%;
`;

export const SrOnly = styled.span`
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
`;

/* Standalone Replica Top Link Bar */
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

export const BrandMark = styled.span`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 24px;
      height: 24px;
      border-radius: 7px;
      background: ${t.pine};
      color: #ffffff;
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 0;
      flex-shrink: 0;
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
      background: #edf4ec;
      color: ${t.pine};
    `;
  }}
`;

/* Header */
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
      font-size: var(--replica-page-title, clamp(26px, 2.5vw, 32px));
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

export const ModeBadge = styled('span', transientProps)<{ $tone?: 'team' | 'sandbox' | 'demo' }>`
  ${({ theme, $tone = 'team' }) => {
    const t = resolveTheme(theme);
    const dotColor =
      $tone === 'sandbox' ? t.amber : $tone === 'demo' ? '#7c948b' : t.pine;
    return css`
      display: inline-flex;
      align-items: center;
      gap: 8px;
      border: 1px solid ${t.lineStrong};
      border-radius: 999px;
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
        border-radius: 999px;
        background: ${dotColor};
        flex-shrink: 0;
      }
    `;
  }}
`;

/* Control Toolbar */
export const ControlPanel = styled.div`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      display: grid;
      position: relative;
      z-index: 1;
      grid-template-columns: minmax(184px, 0.6fr) minmax(0, 1.4fr);
      align-items: end;
      gap: 8px 16px;

      > :only-child, > [data-full-width='true'] {
        grid-column: 1 / -1;
      }
      > button { justify-self: start; }
      margin-bottom: var(--rf-panel-gap);
      padding: 16px var(--rf-panel-inset);
      border: 1px solid ${t.line};
      border-radius: 16px;
      background: ${t.surface};
      box-shadow: ${t.shadows.sm};
      [role='option'] svg { flex-shrink: 0; }
      @container (max-width: 540px) {
        row-gap: 12px;
        grid-template-columns: minmax(0, 1fr);
      }
    `;
  }}
`;

const iconStroke = css`
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
  fill: none;
  flex: none;
`;

const choice = css`
  @media (max-width: 900px) { min-height: 44px; }
  appearance: none;
  cursor: pointer;
  font: inherit;
  color: #37564e;
  border: 0;
  background: transparent;
  border-radius: 9px;
  transition: background-color 160ms ease, color 160ms ease;
  &:hover { background: #e2ece4; }
  &[aria-pressed='true'] { background: #103f36; color: white; }
  &:focus-visible { outline: 2px solid #185448; outline-offset: 2px; }
`;

export const PlanChooser = styled.div`
  display: grid;
  gap: 6px;
  font-size: 13px;
  line-height: 18px;
  font-weight: 600;
  > div {
    display: grid;
    grid-template-columns: 1fr 1fr;
    background: #f0f5f0;
    border-radius: 12px;
    padding: 4px;
    gap: 4px;
  }
  button {
    ${choice}
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 6px;
    font-size: 14px;
    height: 36px;
    svg { ${iconStroke} }
    &[aria-pressed='true'] svg { color: #d8f6a2; }
  }
`;

export const ScopeField = styled.div`
  position: relative;
  min-width: 0;
  > svg {
    ${iconStroke}
    pointer-events: none;
    color: #185448;
    position: absolute;
    left: 14px;
    bottom: 13px;
    z-index: 1;
  }
  [role='combobox'] {
    padding-left: 40px;
    height: 44px;
    border-radius: 12px;
    background: #fafcf9;
    > span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    > svg { flex: none; }
  }
  [role='option'] { overflow-wrap: anywhere; }
`;

export const CalendarPanel = styled.div`
  container: week / inline-size;
  margin-bottom: 16px;
  font-variant-numeric: tabular-nums;
  > div:first-child {
    display: flex;
    gap: 8px;
    justify-content: space-between;
    align-items: center;
    color: #526961;
    font-size: 13px;
    font-weight: 600;
    margin-bottom: 12px;
    button {
      ${choice}
      padding: 6px 12px;
      flex: none;
      &[aria-pressed='true'] { background: #d8f6a2; color: #103f36; }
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
      ${choice}
      display: grid;
      justify-items: center;
      gap: 3px;
      padding: 8px 0;
      background: #f3f6f1;
      font-size: 12px;
      line-height: 16px;
      text-transform: uppercase;
      strong { font-size: 16px; line-height: 22px; }
      i { width: 5px; height: 5px; border-radius: 50%; }
      i[data-active='true'] { background: #298064; }
      &[aria-pressed='true'] i[data-active='true'] { background: #d8f6a2; }
    }
  }
`;

export const ControlHint = styled.p`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      color: ${t.muted};
      font-size: 13px;
      line-height: 1.45;
      grid-column: 1 / -1;
    `;
  }}
`;

/* Follow-up Digest Card */
export const DigestCard = styled.section`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      margin-bottom: var(--rf-panel-gap);
      padding: 18px var(--rf-panel-inset);
      border: 1px solid ${t.line};
      border-radius: 16px;
      background: ${t.surface};
      box-shadow: ${t.shadows.md};
      min-width: 0;
    `;
  }}
`;

export const DigestHead = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px 14px;
  flex-wrap: wrap;
  min-width: 0;
`;

export const DigestTitleGroup = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 10px;
  min-width: 0;
`;

export const DigestActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 10px;
  min-width: 0;
  max-width: 100%;

  > button {
    max-width: 100%;
    white-space: normal;
    text-align: center;
  }
`;

export const DigestHint = styled.p`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      color: ${t.muted};
      font-size: 13px;
      line-height: 1.45;
      margin-top: 10px;
      overflow-wrap: anywhere;
    `;
  }}
`;

export const DigestError = styled.p`
  margin-top: 12px;
  background: #fdeceb;
  color: #9c342b;
  border: 1px solid rgba(201, 74, 61, 0.22);
  border-radius: 10px;
  padding: 10px 12px;
  font-size: 13px;
  line-height: 1.45;
  overflow-wrap: anywhere;
`;

export const DigestBody = styled.div`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      margin-top: 14px;
      padding-top: 14px;
      border-top: 1px solid ${t.line};
      display: grid;
      gap: 14px;
      min-width: 0;
    `;
  }}
`;

export const DigestHeadline = styled.p`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      font-size: 15px;
      font-weight: 600;
      line-height: 1.45;
      color: ${t.ink};
      overflow-wrap: anywhere;
    `;
  }}
`;

export const DigestGroups = styled.div`
  display: grid;
  gap: 12px;
  min-width: 0;
`;

export const DigestGroup = styled.div`
  display: grid;
  gap: 6px;
  min-width: 0;
`;

export const DigestGroupTitle = styled.h3`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: ${t.muted};
      overflow-wrap: anywhere;
    `;
  }}
`;

export const DigestBulletList = styled.ul`
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 8px;
  min-width: 0;
`;

export const DigestBulletItem = styled.li`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px 12px;
      padding: 8px 10px;
      border-radius: 10px;
      background: ${t.surfaceSoft};
      border: 1px solid ${t.line};
      min-width: 0;

      > a {
        max-width: 100%;
        white-space: normal;
        text-align: center;
      }
    `;
  }}
`;

export const DigestBulletText = styled.span`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      font-size: 13.5px;
      line-height: 1.45;
      color: ${t.ink};
      overflow-wrap: anywhere;
      flex: 1 1 220px;
      min-width: 0;
    `;
  }}
`;

export const DigestFoot = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
  min-width: 0;

  > button {
    max-width: 100%;
    white-space: normal;
    text-align: center;
  }
`;

export const DigestStatus = styled.p`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      font-size: 13px;
      font-weight: 600;
      color: ${t.pine};
      overflow-wrap: anywhere;
    `;
  }}
`;

/* KPI Metric Tiles */
export const KpiGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--rf-panel-gap);
  margin-bottom: var(--rf-panel-gap);
  animation: ${fadeIn} 160ms ease-out;
  .rs-stage & { animation: none; }

  @media (max-width: 520px) {
    gap: 8px;
  }
`;

export const KpiCard = styled('div', transientProps)<{
  $tone?: 'default' | 'danger' | 'pine' | 'warn';
}>`
  ${({ theme, $tone = 'default' }) => {
    const t = resolveTheme(theme);
    const accent = { danger: '#ffe6df', pine: t.lime, warn: '#fff0cc', default: '#e8efe7' }[$tone];
    const valueColor =
      $tone === 'danger'
        ? '#b0372b'
        : $tone === 'pine'
          ? t.pine
          : $tone === 'warn'
            ? '#966010'
            : t.ink;

    return css`
      min-width: 0;
      background: ${t.surface};
      border: 1px solid ${t.line};
      border-radius: 16px;
      box-shadow: ${t.shadows.sm};
      transition: border-color 120ms ease, box-shadow 120ms ease;
      &:has(button:focus-visible) { border-color: ${t.pine}; }
      &:hover { border-color: ${t.lineStrong}; box-shadow: ${t.shadows.hover}; }
      [aria-hidden='true'] > & { padding: 20px var(--rf-panel-inset); }
      > button {
        display: flex;
        flex-direction: column;
        gap: 12px;
        height: 100%;
        width: 100%;
        align-items: stretch;
        padding: 20px var(--rf-panel-inset);
        cursor: pointer;
        border: 0;
        border-radius: inherit;
        background: transparent;
        font: inherit;
        color: ${valueColor};
        text-align: left;
        &:focus-visible { outline: 2px solid ${t.pine}; outline-offset: 2px; }
      }
      span:first-child {
        display: flex;
        flex-wrap: wrap-reverse;
        align-items: center;
        justify-content: space-between;
        gap: 4px;
      }
      svg {
        ${iconStroke}
        box-sizing: content-box;
        padding: 10px;
        border-radius: 14px;
        background: ${accent};
        transition: transform 180ms ease;
      }
      @media (hover: hover) and (prefers-reduced-motion: no-preference) {
        button:hover svg { transform: translateY(-2px); }
      }
      strong {
        font-size: clamp(28px, 3vw, 36px);
        font-weight: 700;
        line-height: 1.08;
        letter-spacing: -0.045em;
        font-variant-numeric: tabular-nums;
      }
      span:last-child {
        color: ${t.muted};
        font-size: 14px;
        font-weight: 600;
        line-height: 1.35;
        text-wrap: balance;
      }
      @container (max-width: 680px) {
        > button { padding: 14px; }
        svg { width: 20px; height: 20px; padding: 7px; border-radius: 10px; }
        span:last-child { font-size: 12px; }
      }
      @container (max-width: 404px) {
        > button { padding: 12px 8px; gap: 8px; }
        svg { width: 16px; height: 16px; padding: 5px; border-radius: 8px; }
        strong { font-size: 24px; }
      }
      @container (max-width: 325px) {
        > button { padding-inline: 5px; }
      }
    `;
  }}
`;

/* Main Columns & Panels */
export const ColumnsGrid = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(340px, 1fr);
  gap: var(--rf-panel-gap);
  align-items: start;
  animation: ${fadeIn} 160ms ease-out;
  .rs-stage & { animation: none; }

  @container (max-width: 730px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const ColumnStack = styled.div`
  display: grid;
  gap: var(--rf-panel-gap);
  min-width: 0;
`;

export const SectionCard = styled.section`
  scroll-margin-top: 104px;
  @media (max-width: 900px) { scroll-margin-top: 124px; }
  &:focus-visible { outline: 2px solid #185448; outline-offset: 2px; }
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      padding: var(--rf-panel-inset);
      border: 1px solid ${t.line};
      border-radius: 16px;
      background: ${t.surface};
      box-shadow: ${t.shadows.md};
      min-width: 0;
    `;
  }}
`;

export const BadgeGroup = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  min-width: 0;
`;

export const UnconfirmedSection = styled(SectionCard)`
  margin-bottom: var(--rf-panel-gap);
  padding: 16px var(--rf-panel-inset);
  background: linear-gradient(180deg, #fffdf8 0%, #ffffff 100%);
  border-color: rgba(200, 132, 29, 0.28);

  @container (max-width: 400px) {
    padding: 12px;
  }
`;

export const UnconfirmedHead = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px 12px;
  flex-wrap: wrap;
  margin-bottom: 12px;
`;

export const UnconfirmedNote = styled.p`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      color: ${t.muted};
      font-size: 12.5px;
      line-height: 1.4;
      margin-top: 2px;
    `;
  }}
`;

export const UnconfirmedList = styled.ul`
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 8px;
`;

export const UnconfirmedRow = styled('li', transientProps)<{
  $priority: 'critical' | 'high' | 'normal';
}>`
  ${({ theme, $priority }) => {
    const t = resolveTheme(theme);
    const accent =
      $priority === 'critical' ? t.coral : $priority === 'high' ? t.amber : '#8fa69d';
    return css`
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
      gap: 10px 16px;
      padding: 10px 12px;
      border: 1px solid ${t.line};
      border-left: 3px solid ${accent};
      border-radius: 12px;
      background: ${t.surface};
      min-width: 0;
      content-visibility: auto;
      contain-intrinsic-size: auto 76px;

      &:focus-within {
        content-visibility: visible;
      }

      @container (max-width: 640px) {
        grid-template-columns: minmax(0, 1fr);
        gap: 8px;
      }

      @container (max-width: 400px) {
        padding: 8px 10px;
        gap: 6px;
      }
    `;
  }}
`;

export const UnconfirmedMain = styled.div`
  min-width: 0;
`;

export const UnconfirmedHeading = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 8px;
  min-width: 0;
`;

export const UnconfirmedTitle = styled.h3`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      font-size: 14.5px;
      font-weight: 600;
      line-height: 1.35;
      color: ${t.ink};
      overflow-wrap: anywhere;
    `;
  }}
`;

export const UnconfirmedMeta = styled.p`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      color: ${t.muted};
      font-size: 12.5px;
      line-height: 1.4;
      margin-top: 3px;
      overflow-wrap: anywhere;
    `;
  }}
`;

export const FilterPillsRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;

  button {
    font: inherit;
    font-size: 12.5px;
    font-weight: 600;
    padding: 5px 11px;
    border-radius: 999px;
    border: 1px solid #d1ddd0;
    background: #ffffff;
    color: #294139;
    cursor: pointer;
    transition: background 140ms ease, border-color 140ms ease, color 140ms ease;
  }

  button[aria-pressed='true'] {
    background: #13463c;
    border-color: #13463c;
    color: #f6faf6;
  }

  button:focus-visible {
    outline: 2px solid #2b7548;
    outline-offset: 2px;
  }
`;

export const AnswerForm = styled.form`
  display: grid;
  gap: 8px;
  margin-top: 8px;
  padding: 10px 12px;
  border-radius: 10px;
  background: #f5f8f4;
  border: 1px solid #d9e4d8;
`;

export const AnswerFormActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

export const AnswerNote = styled.p`
  margin: 6px 0 0;
  padding: 7px 10px;
  border-radius: 8px;
  background: #eef6e9;
  border: 1px solid #cde2c3;
  color: #19442e;
  font-size: 13px;
  line-height: 1.45;
`;

export const RejectionNote = styled.p`
  margin: 4px 0 0;
  font-size: 12.5px;
  color: #8b3118;
  line-height: 1.4;
`;

export const PlanUpgradeBanner = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  padding: 10px 14px;
  border-radius: 12px;
  background: #f4f8f1;
  border: 1px solid #cfe0cb;
  font-size: 13px;
  color: #1b4337;
  grid-column: 1 / -1;
`;

export const UnconfirmedActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  min-width: 0;

  > a {
    justify-content: center;
    min-height: 32px;
    max-width: 100%;
    border-radius: 9px;
    padding-inline: 10px;
    font-size: 12.5px;
    white-space: normal;
    text-align: center;
  }

  @media (max-width: 520px) {
    > a { min-height: 38px; }
  }

  @container (max-width: 332px) {
    > a { padding-inline: 8px; font-size: 12px; }
  }
`;

export const TariffCard = styled(SectionCard)`
  > .rf-quota-progress {
    margin-block: 16px;
    padding: 16px;
    background: #f5f8f4;
    border-radius: 12px;
    border: 1px solid #e1e9e1;
  }
`;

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

export const SectionHead = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px 12px;
  flex-wrap: wrap;
  margin-bottom: 16px;
`;

export const SectionTitle = styled.h2`
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.035em;
  line-height: 1.25;
`;

export const ItemList = styled.ul`
  list-style: none;
  padding: 0;
  margin: 0;

  & + .rf-closed { margin-top: 16px; }
`;

const rowCardBase = css`
  border-top: 1px solid rgba(16, 63, 54, 0.10);
  padding-block: 16px;
  content-visibility: auto;
  contain-intrinsic-size: auto 128px;

  &:focus-within {
    content-visibility: visible;
  }

  &:last-child { padding-bottom: 0; }
`;

export const ItemHeading = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;

  > span { flex-shrink: 0; }
`;

export const TaskItem = styled.li`
  ${rowCardBase}
`;

export const QuestionItem = styled.li`
  ${rowCardBase}
`;

export const ItemTitle = styled.h3`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      font-size: 16px;
      font-weight: 600;
      line-height: 1.4;
      color: ${t.ink};
      overflow-wrap: anywhere;
    `;
  }}
`;

export const MetaText = styled.p`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      color: ${t.muted};
      font-size: 13px;
      margin-top: 4px;
      overflow-wrap: anywhere;
    `;
  }}
`;

export const ItemFoot = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 12px;

  &:empty { display: none; }
  > a, > button {
    justify-content: center;
    min-height: 36px;
    max-width: 100%;
    border-radius: 10px;
    padding-inline: 12px;
    font-size: 13px;
    white-space: normal;
    text-align: center;
  }

  @media (max-width: 520px) {
    > a, > button { min-height: 40px; }
  }

  @container (max-width: 332px) {
    > a, > button { padding-inline: 8px; font-size: 12px; }
  }
`;

export const StatusPill = styled.span`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      display: inline-flex;
      align-items: center;
      border-radius: 999px;
      background: #edf4ec;
      border: 1px solid rgba(16, 63, 54, 0.12);
      color: ${t.pine};
      padding: 4px 10px;
      font-size: 11px;
      font-weight: 600;
      line-height: 1.3;
    `;
  }}
`;

export const Badge = styled('span', transientProps)<{ $tone: 'danger' | 'wait' | 'done' | 'neutral' }>`
  ${({ $tone }) => {
    const palette =
      $tone === 'danger'
        ? css`
            background: #fdeceb;
            color: #9c342b;
            border: 1px solid rgba(201, 74, 61, 0.2);
          `
        : $tone === 'wait'
          ? css`
              background: #fef4e2;
              color: #8a560f;
              border: 1px solid rgba(200, 132, 29, 0.22);
            `
          : $tone === 'neutral'
            ? css`
                background: #f0f5f0;
                color: #37564e;
                border: 1px solid rgba(16, 63, 54, 0.14);
              `
            : css`
                background: #eaf5e1;
                color: #2b5424;
                border: 1px solid rgba(16, 63, 54, 0.14);
              `;
    return css`
      display: inline-flex;
      align-items: center;
      border-radius: 999px;
      padding: 4px 10px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.01em;
      line-height: 1.2;
      ${palette}
    `;
  }}
`;

/* Tactile Buttons */
export const EmptyText = styled.p`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      color: ${t.muted};
      font-size: 14px;
    `;
  }}
`;

export const FooterNote = styled.footer`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      color: ${t.muted};
      font-size: 12px;
      margin-top: 24px;
      line-height: 1.5;
    `;
  }}
`;

export const WarningBanner = styled.p`
  background: #fef4e2;
  color: #8a560f;
  border: 1px solid rgba(200, 132, 29, 0.24);
  padding: 12px 16px;
  border-radius: 12px;
  margin-bottom: 16px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 13.5px;
`;

/* Tariff & Quota Card */
export const TariffPrice = styled.p`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      font-size: 20px;
      font-weight: 700;
      letter-spacing: -0.025em;
      color: ${t.ink};
    `;
  }}
`;

export const QuotaLine = styled.p`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      margin-top: 16px;
      font-size: 14px;
      color: ${t.ink};
      font-variant-numeric: tabular-nums;
    `;
  }}
`;

export const QuotaMessage = styled.p`
  background: #fef4e2;
  color: #8a560f;
  border: 1px solid rgba(200, 132, 29, 0.22);
  border-radius: 10px;
  padding: 12px;
  margin-top: 16px;
  font-size: 13px;
  line-height: 1.45;
`;

/* Animated Shimmer Skeleton */
export const SkeletonGrid = styled.div``;

export const SkeletonBlock = styled.span`
  display: block;
  border-radius: 8px;
  background: linear-gradient(90deg, #eaece6 25%, #f5f7f2 50%, #eaece6 75%);
  background-size: 200% 100%;
  animation: ${shimmer} 1.4s ease-in-out infinite;
`;

export const SkeletonNum = styled(SkeletonBlock)`
  width: 48px;
  height: 34px;
  margin-bottom: 10px;
  border-radius: 9px;
`;

export const SkeletonLabel = styled(SkeletonBlock)`
  width: 72%;
  height: 13px;
`;

export const SkeletonTitle = styled(SkeletonBlock)`
  width: 44%;
  height: 22px;
  margin-bottom: 16px;
`;

export const SkeletonItem = styled.div`
  padding: 16px 0;
  border-top: 1px solid rgba(16, 63, 54, 0.08);
  display: grid;
  gap: 8px;

  &:last-child {
    padding-bottom: 0;
  }
`;

export const SkeletonLine = styled(SkeletonBlock, transientProps)<{ $size: 'lg' | 'md' | 'sm' }>`
  ${({ $size }) =>
    $size === 'lg'
      ? css`
          width: 82%;
          height: 16px;
        `
      : $size === 'md'
        ? css`
            width: 58%;
            height: 13px;
          `
        : css`
            width: 34%;
            height: 22px;
            border-radius: 999px;
          `}
`;
