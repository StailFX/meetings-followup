import { css } from '@emotion/react';
import styled from '@emotion/styled';
import { SectionCard } from './layout.styles';
import { resolveTheme, transientProps } from './primitives.styles';

export const UnconfirmedSection = styled(SectionCard)`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      margin-bottom: var(--rf-panel-gap);
      padding: 16px var(--rf-panel-inset);
      background: linear-gradient(180deg, ${t.surfaceSoft} 0%, ${t.surface} 100%);
      border-color: rgba(200, 132, 29, 0.28);
      @container (max-width: 400px) { padding: 12px; }
    `;
  }}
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
  color: ${({ theme }) => resolveTheme(theme).muted};
  font-size: 12.5px;
  line-height: 1.4;
  margin-top: 2px;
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
      $priority === 'critical' ? t.coral : $priority === 'high' ? t.amber : t.subtle;
    return css`
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
      gap: 10px 16px;
      padding: 10px 12px;
      border: 1px solid ${t.line};
      border-left: 3px solid ${accent};
      border-radius: ${t.radii.md};
      background: ${t.surface};
      min-width: 0;
      content-visibility: auto;
      contain-intrinsic-size: auto 76px;
      &:focus-within { content-visibility: visible; }
      @container (max-width: 640px) { grid-template-columns: minmax(0, 1fr); gap: 8px; }
      @container (max-width: 400px) { padding: 8px 10px; gap: 6px; }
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
  font-size: 14.5px;
  font-weight: 600;
  line-height: 1.35;
  color: ${({ theme }) => resolveTheme(theme).ink};
  overflow-wrap: anywhere;
`;

export const UnconfirmedMeta = styled.p`
  color: ${({ theme }) => resolveTheme(theme).muted};
  font-size: 12.5px;
  line-height: 1.4;
  margin-top: 3px;
  overflow-wrap: anywhere;
`;

export const RejectionNote = styled.p`
  margin: 4px 0 0;
  font-size: 12.5px;
  color: ${({ theme }) => resolveTheme(theme).dangerInk};
  line-height: 1.4;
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

  @media (max-width: 520px) { > a { min-height: 38px; } }
  @container (max-width: 332px) { > a { padding-inline: 8px; font-size: 12px; } }
`;
