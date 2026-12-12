import { css, keyframes } from '@emotion/react';
import styled from '@emotion/styled';
import { followupTheme, type FollowupTheme } from './theme';

const SELECT_CHEVRON =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 16 16' fill='none'%3E%3Cpath d='M4 6l4 4 4-4' stroke='%23103f36' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")";

const DETAILS_CHEVRON =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 14 14' fill='none'%3E%3Cpath d='M5 3.25L8.75 7 5 10.75' stroke='%23526961' stroke-width='1.65' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")";

const transientProps = {
  shouldForwardProp: (prop: string) => prop !== 'as' && !prop.startsWith('$'),
};

function resolveTheme(theme?: Partial<FollowupTheme>): FollowupTheme {
  if (theme && theme.colors && theme.shadows) {
    return theme as FollowupTheme;
  }
  return followupTheme;
}

export const fadeUp = keyframes`
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
`;

export const shimmer = keyframes`
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
`;

export const followupGlobalStyles = css`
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

    .rf-screen .rf-metric:hover,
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
      overflow-x: clip;

      @media (max-width: 520px) {
        ${!$embedded && 'padding: 14px 12px 24px;'}
      }
    `;
  }}
`;

export const ContentWrap = styled('div', transientProps)<{ $embedded?: boolean }>`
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
      gap: 10px 16px;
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
        margin-bottom: 18px;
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
  gap: 14px 16px;
  margin-bottom: 22px;
  flex-wrap: wrap;
`;

export const Eyebrow = styled.p`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      color: ${t.muted};
      text-transform: uppercase;
      letter-spacing: 0.11em;
      font-size: 11px;
      font-weight: 700;
      margin-bottom: 8px;
    `;
  }}
`;

export const ScreenTitle = styled.h1`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      font-size: clamp(28px, 3.8vw, 44px);
      font-weight: 750;
      line-height: 1.08;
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
      gap: 7px;
      border: 1px solid ${t.lineStrong};
      border-radius: 999px;
      padding: 6px 13px;
      font-size: 12px;
      font-weight: 600;
      color: ${t.ink};
      background: ${t.surface};
      white-space: nowrap;
      box-shadow: 0 1px 2px rgba(16, 63, 54, 0.04);

      &::before {
        content: '';
        width: 7px;
        height: 7px;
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
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      gap: 14px 16px;
      margin-bottom: 20px;
      padding: 16px 18px;
      border: 1px solid ${t.line};
      border-radius: 15px;
      background: ${t.surface};
      box-shadow: ${t.shadows.sm};
      animation: ${fadeUp} 220ms cubic-bezier(0.22, 1, 0.36, 1) both;

      @media (max-width: 760px) {
        padding: 14px;
      }
    `;
  }}
`;

export const ControlField = styled.label`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      display: grid;
      gap: 6px;
      color: ${t.muted};
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.01em;
      flex: 1 1 200px;
      min-width: 0;

      @media (max-width: 520px) {
        flex: 1 1 100%;
      }
    `;
  }}
`;

export const StyledSelect = styled.select`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      appearance: none;
      -webkit-appearance: none;
      font-family: inherit;
      font-size: 14px;
      font-weight: 500;
      line-height: 1.35;
      color: ${t.ink};
      min-height: 42px;
      padding: 9px 38px 9px 13px;
      width: 100%;
      background-color: ${t.surfaceSoft};
      background-image: ${SELECT_CHEVRON};
      background-repeat: no-repeat;
      background-position: right 12px center;
      background-size: 16px 16px;
      border: 1.5px solid #cfd9d2;
      border-radius: 10px;
      cursor: pointer;
      transition: background-color 150ms ease, border-color 150ms ease, box-shadow 150ms ease;

      &:hover:not(:disabled) {
        background-color: ${t.surface};
        border-color: #9cb3a6;
      }

      &:focus {
        outline: none;
        background-color: ${t.surface};
        border-color: ${t.pine};
        box-shadow: 0 0 0 3.5px rgba(16, 63, 54, 0.12);
      }

      &:disabled {
        opacity: 0.62;
        cursor: not-allowed;
        background-color: #f2f4ef;
      }

      @media (max-width: 760px) {
        font-size: 16px;
      }
    `;
  }}
`;

export const ControlHint = styled.p`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      color: ${t.muted};
      font-size: 13px;
      line-height: 1.45;
      flex: 2 1 220px;
      align-self: center;
      padding-top: 16px;

      @media (max-width: 900px) {
        padding-top: 0;
      }
    `;
  }}
`;

/* KPI Metric Tiles */
export const KpiGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 22px;
  animation: ${fadeUp} 220ms cubic-bezier(0.22, 1, 0.36, 1) 40ms both;

  @media (max-width: 520px) {
    gap: 8px;
  }
`;

export const KpiCard = styled('div', transientProps)<{
  $tone?: 'default' | 'danger' | 'pine' | 'warn';
}>`
  ${({ theme, $tone = 'default' }) => {
    const t = resolveTheme(theme);
    const barColor =
      $tone === 'danger'
        ? t.coral
        : $tone === 'pine'
          ? t.pine
          : $tone === 'warn'
            ? t.amber
            : '#d5dfd4';
    const valueColor =
      $tone === 'danger'
        ? '#b0372b'
        : $tone === 'pine'
          ? t.pine
          : $tone === 'warn'
            ? '#966010'
            : t.ink;

    return css`
      position: relative;
      overflow: hidden;
      background: ${t.surface};
      border: 1px solid ${t.line};
      border-radius: 15px;
      padding: 20px 22px 18px;
      min-width: 0;
      box-shadow: ${t.shadows.sm};
      transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 180ms ease,
        border-color 180ms ease;

      &::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        height: 3px;
        background: ${barColor};
        transition: background-color 200ms ease;
      }

      &:hover {
        transform: translateY(-2px);
        border-color: ${t.lineStrong};
        box-shadow: ${t.shadows.hover};
      }

      strong {
        display: block;
        font-size: clamp(28px, 3vw, 36px);
        font-weight: 700;
        line-height: 1.08;
        margin-bottom: 6px;
        letter-spacing: -0.05em;
        font-variant-numeric: tabular-nums;
        color: ${valueColor};
      }

      span {
        display: block;
        color: ${t.muted};
        font-size: 13px;
        font-weight: 500;
        line-height: 1.3;
        overflow-wrap: break-word;
      }

      @media (max-width: 760px) {
        padding: 15px 14px;

        span {
          font-size: 12px;
        }

        strong {
          font-size: 28px;
        }
      }

      @media (max-width: 520px) {
        padding: 13px 10px;
        border-radius: 13px;

        strong {
          font-size: 25px;
        }

        span {
          font-size: 11.5px;
        }
      }
    `;
  }}
`;

/* Main Columns & Panels */
export const ColumnsGrid = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr);
  gap: 20px;
  align-items: start;
  animation: ${fadeUp} 220ms cubic-bezier(0.22, 1, 0.36, 1) 80ms both;

  @media (max-width: 900px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const ColumnStack = styled.div`
  display: grid;
  gap: 18px;
  min-width: 0;
`;

export const SectionCard = styled.section`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      padding: 22px;
      border: 1px solid ${t.line};
      border-radius: 16px;
      background: ${t.surface};
      box-shadow: ${t.shadows.md};
      min-width: 0;

      @media (max-width: 760px) {
        padding: 18px;
      }

      @media (max-width: 520px) {
        padding: 15px;
        border-radius: 14px;
      }
    `;
  }}
`;

export const TariffCard = styled(SectionCard)``;

export const ErrorCard = styled.div`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      padding: 22px;
      border: 1px solid ${t.line};
      border-radius: 16px;
      background: ${t.surface};
      box-shadow: ${t.shadows.md};
      min-width: 0;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 14px;

      @media (max-width: 760px) {
        padding: 18px;
      }

      @media (max-width: 520px) {
        padding: 15px;
        border-radius: 14px;
      }
    `;
  }}
`;

export const SectionHead = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px 12px;
  flex-wrap: wrap;
  margin-bottom: 14px;
`;

export const SectionTitle = styled.h2`
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.035em;
  line-height: 1.2;
`;

export const ItemList = styled.ul`
  list-style: none;
  padding: 0;
  margin: 0;
`;

const rowCardBase = css`
  padding: 15px 10px;
  margin: 0 -10px;
  border-top: 1px solid rgba(16, 63, 54, 0.08);
  border-radius: 11px;
  transition: background-color 150ms ease;

  &:hover {
    background: rgba(16, 63, 54, 0.03);
  }

  &:last-child {
    padding-bottom: 12px;
  }

  @media (max-width: 760px) {
    margin: 0 -6px;
    padding: 14px 6px;
  }
`;

export const TaskItem = styled.li`
  ${rowCardBase}
`;

export const QuestionItem = styled.li`
  ${rowCardBase}
`;

export const ItemTitle = styled('h3', transientProps)<{ $question?: boolean }>`
  ${({ theme, $question }) => {
    const t = resolveTheme(theme);
    return css`
      font-size: 15.5px;
      font-weight: 600;
      line-height: 1.4;
      color: ${t.ink};
      overflow-wrap: anywhere;
      ${$question && 'margin: 9px 0 6px;'}
    `;
  }}
`;

export const MetaText = styled.p`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      color: ${t.muted};
      font-size: 13px;
      margin-top: 5px;
      overflow-wrap: anywhere;
    `;
  }}
`;

export const QuestionMeetingText = styled.p`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      color: ${t.muted};
      font-size: 12px;
      margin: 0 0 8px;
    `;
  }}
`;

export const ItemFoot = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 14px;
  margin-top: 12px;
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
      padding: 3px 10px;
      font-size: 12px;
      font-weight: 600;
      line-height: 1.3;
    `;
  }}
`;

export const ActionLink = styled.a`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      display: inline-flex;
      align-items: center;
      gap: 3px;
      color: ${t.pine};
      font-size: 13px;
      font-weight: 600;
      text-decoration: underline;
      text-decoration-color: rgba(16, 63, 54, 0.34);
      text-underline-offset: 3px;
      padding: 4px 8px;
      margin: -4px -8px;
      border-radius: 7px;
      transition: background-color 150ms ease, color 150ms ease, text-decoration-color 150ms ease;

      &:hover {
        background: rgba(16, 63, 54, 0.07);
        color: ${t.pineDeep};
        text-decoration-color: ${t.pine};
      }

      &:focus-visible {
        outline: 2.5px solid ${t.pine};
        outline-offset: 2px;
        box-shadow: 0 0 0 4px rgba(16, 63, 54, 0.14);
      }
    `;
  }}
`;

export const Badge = styled('span', transientProps)<{ $tone: 'danger' | 'wait' | 'done' }>`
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
export const ActionButton = styled('button', transientProps)<{
  $variant?: 'primary' | 'secondary';
}>`
  ${({ theme, $variant = 'primary' }) => {
    const t = resolveTheme(theme);
    const isSecondary = $variant === 'secondary';
    return css`
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      font-family: inherit;
      font-size: 13px;
      font-weight: 600;
      line-height: 1.35;
      min-height: 38px;
      background: ${isSecondary ? t.surface : t.pine};
      color: ${isSecondary ? t.pine : '#ffffff'};
      padding: 8px 15px;
      border: 1px solid ${isSecondary ? t.lineStrong : t.pine};
      border-radius: 10px;
      cursor: pointer;
      box-shadow: ${isSecondary
        ? '0 1px 2px rgba(16, 63, 54, 0.04)'
        : '0 1px 2px rgba(16, 63, 54, 0.14)'};
      transition: transform 150ms cubic-bezier(0.22, 1, 0.36, 1), background-color 150ms ease,
        box-shadow 150ms ease, border-color 150ms ease;

      &:hover:not(:disabled) {
        background: ${isSecondary ? '#f1f6ee' : t.pineHover};
        border-color: ${isSecondary ? 'rgba(16, 63, 54, 0.32)' : t.pineHover};
        transform: translateY(-1px);
        box-shadow: ${isSecondary
          ? '0 4px 10px -3px rgba(16, 63, 54, 0.12)'
          : '0 4px 12px -2px rgba(16, 63, 54, 0.24)'};
      }

      &:active:not(:disabled) {
        transform: scale(0.985);
        box-shadow: 0 1px 2px rgba(16, 63, 54, 0.14);
      }

      &:disabled {
        opacity: 0.6;
        cursor: wait;
      }

      &:focus-visible {
        outline: 2.5px solid ${t.pine};
        outline-offset: 2px;
        box-shadow: 0 0 0 4px rgba(16, 63, 54, 0.14);
      }
    `;
  }}
`;

/* Closed Questions Details */
export const ClosedDetails = styled.details`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      border-top: 1px solid rgba(16, 63, 54, 0.08);
      padding-top: 12px;
      margin-top: 8px;

      & > summary {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        list-style: none;
        color: ${t.muted};
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        padding: 7px 10px;
        margin: 0 -10px;
        border-radius: 9px;
        transition: background-color 150ms ease, color 150ms ease;

        &::-webkit-details-marker {
          display: none;
        }

        &::before {
          content: '';
          width: 14px;
          height: 14px;
          flex-shrink: 0;
          background-image: ${DETAILS_CHEVRON};
          background-repeat: no-repeat;
          background-position: center;
          background-size: 14px 14px;
          transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1);
        }

        &:hover {
          background: rgba(16, 63, 54, 0.05);
          color: ${t.ink};
        }

        &:focus-visible {
          outline: 2.5px solid ${t.pine};
          outline-offset: 2px;
          box-shadow: 0 0 0 4px rgba(16, 63, 54, 0.14);
        }

        @media (max-width: 760px) {
          margin: 0 -6px;
          padding: 7px 6px;
        }
      }

      &[open] > summary {
        margin-bottom: 10px;
        color: ${t.ink};

        &::before {
          transform: rotate(90deg);
        }
      }
    `;
  }}
`;

/* Empty, Warning, Footer */
export const EmptyText = styled.p`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      color: ${t.muted};
      font-size: 14px;
      padding: 6px 0 4px;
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
  padding: 13px 16px;
  border-radius: 12px;
  margin-bottom: 18px;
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
      margin-top: 14px;
      font-size: 14px;
      color: ${t.ink};
      font-variant-numeric: tabular-nums;
    `;
  }}
`;

export const ProgressTrack = styled.div`
  width: 100%;
  height: 9px;
  margin: 12px 0 16px;
  background: #e9efe7;
  border-radius: 999px;
  overflow: hidden;
  border: 1px solid rgba(16, 63, 54, 0.06);
`;

export const ProgressFill = styled('div', transientProps)<{ $full?: boolean }>`
  ${({ theme, $full }) => {
    const t = resolveTheme(theme);
    return css`
      height: 100%;
      border-radius: 999px;
      background: ${$full ? t.coral : t.pine};
      transition: width 0.35s cubic-bezier(0.22, 1, 0.36, 1), background-color 200ms ease;
    `;
  }}
`;

export const QuotaToggle = styled.label`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      display: inline-flex;
      gap: 9px;
      align-items: center;
      font-size: 13px;
      font-weight: 500;
      color: ${t.ink};
      cursor: pointer;
      min-height: 36px;
      padding: 4px 8px;
      margin: 0 -8px;
      border-radius: 8px;
      transition: background-color 150ms ease;

      &:hover {
        background: rgba(16, 63, 54, 0.05);
      }

      input {
        accent-color: ${t.pine};
        width: 17px;
        height: 17px;
        flex-shrink: 0;
        cursor: pointer;

        &:focus-visible {
          outline: 2.5px solid ${t.pine};
          outline-offset: 2px;
          box-shadow: 0 0 0 4px rgba(16, 63, 54, 0.14);
        }
      }
    `;
  }}
`;

export const QuotaMessage = styled.p`
  background: #fef4e2;
  color: #8a560f;
  border: 1px solid rgba(200, 132, 29, 0.22);
  border-radius: 10px;
  padding: 11px 13px;
  margin-top: 14px;
  font-size: 13px;
  line-height: 1.45;
`;

export const DemoNote = styled.p`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      color: ${t.muted};
      font-size: 12px;
      margin-top: 14px;
      line-height: 1.45;
    `;
  }}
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
  margin-bottom: 18px;
`;

export const SkeletonItem = styled.div`
  padding: 15px 0;
  border-top: 1px solid rgba(16, 63, 54, 0.08);
  display: grid;
  gap: 9px;

  &:last-child {
    padding-bottom: 2px;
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
