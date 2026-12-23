import { css } from '@emotion/react';
import styled from '@emotion/styled';
import { resolveTheme } from './primitives.styles';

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
