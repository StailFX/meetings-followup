import { css } from '@emotion/react';
import styled from '@emotion/styled';
import { fadeIn, resolveTheme, transientProps } from './primitives.styles';

export const FollowupRoot = styled('main', transientProps)<{ $embedded?: boolean }>`
  ${({ theme, $embedded }) => {
    const t = resolveTheme(theme);
    return css`
      color: ${t.ink};
      background: ${$embedded ? 'transparent' : t.bg};
      min-height: ${$embedded ? '0' : '100vh'};
      padding: ${$embedded ? '0' : 'clamp(18px, 3.6vw, 48px)'};
      font: 15px/1.5 ${t.fonts.sans};
      -webkit-font-smoothing: antialiased;
      --rf-panel-gap: 20px;
      --rf-panel-inset: 24px;
      overflow-wrap: anywhere;
      @media (max-width: 760px) { --rf-panel-gap: 16px; --rf-panel-inset: 16px; }
      @media (max-width: 520px) { ${!$embedded && 'padding: 14px 12px 24px;'} }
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

export const ColumnsGrid = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(340px, 1fr);
  gap: var(--rf-panel-gap);
  align-items: start;
  animation: ${fadeIn} 160ms ease-out;
  .rs-stage & { animation: none; }
  @container (max-width: 730px) { grid-template-columns: minmax(0, 1fr); }
`;

export const ColumnStack = styled.div`
  display: grid;
  gap: var(--rf-panel-gap);
  min-width: 0;
`;

export const SectionCard = styled.section`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      scroll-margin-top: 104px;
      @media (max-width: 900px) { scroll-margin-top: 124px; }
      &:focus-visible { outline: 2px solid ${t.pineHover}; outline-offset: 2px; }
      padding: var(--rf-panel-inset);
      border: 1px solid ${t.line};
      border-radius: 16px;
      background: ${t.surface};
      box-shadow: ${t.shadows.md};
      min-width: 0;
    `;
  }}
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

export const EmptyText = styled.p`
  color: ${({ theme }) => resolveTheme(theme).muted};
  font-size: 14px;
`;

export const FooterNote = styled.footer`
  color: ${({ theme }) => resolveTheme(theme).muted};
  font-size: 12px;
  margin-top: 24px;
  line-height: 1.5;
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
