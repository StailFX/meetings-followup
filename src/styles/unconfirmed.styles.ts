import { css } from '@emotion/react';
import styled from '@emotion/styled';
import { resolveTheme } from './primitives.styles';
import { SectionCard } from './sections.styles';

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
