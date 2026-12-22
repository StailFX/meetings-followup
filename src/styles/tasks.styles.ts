import { css } from '@emotion/react';
import styled from '@emotion/styled';
import { resolveTheme, rowCardBase, transientProps } from './primitives.styles';

export const BadgeGroup = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  min-width: 0;
`;

export const ItemList = styled.ul`
  list-style: none;
  padding: 0;
  margin: 0;

  & + .rf-closed { margin-top: 16px; }
`;

export const ItemHeading = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;

  > span { flex-shrink: 0; }
`;

export const TaskItem = styled.li`
  ${({ theme }) => rowCardBase(resolveTheme(theme))}
`;

export const ItemTitle = styled.h3`
  font-size: 16px;
  font-weight: 600;
  line-height: 1.4;
  color: ${({ theme }) => resolveTheme(theme).ink};
  overflow-wrap: anywhere;
`;

export const MetaText = styled.p`
  color: ${({ theme }) => resolveTheme(theme).muted};
  font-size: 13px;
  margin-top: 4px;
  overflow-wrap: anywhere;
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

  @media (max-width: 520px) { > a, > button { min-height: 40px; } }
  @container (max-width: 332px) { > a, > button { padding-inline: 8px; font-size: 12px; } }
`;

export const StatusPill = styled.span`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      display: inline-flex;
      align-items: center;
      border-radius: ${t.radii.pill};
      background: ${t.pineSoft};
      border: 1px solid ${t.line};
      color: ${t.pine};
      padding: 4px 10px;
      font-size: 11px;
      font-weight: 600;
      line-height: 1.3;
    `;
  }}
`;

export const Badge = styled('span', transientProps)<{ $tone: 'danger' | 'wait' | 'done' | 'neutral' }>`
  ${({ theme, $tone }) => {
    const t = resolveTheme(theme);
    const palette =
      $tone === 'danger'
        ? css`
            background: ${t.coralSoft};
            color: ${t.dangerInk};
            border: 1px solid rgba(201, 74, 61, 0.2);
          `
        : $tone === 'wait'
          ? css`
              background: ${t.amberSoft};
              color: ${t.warnInk};
              border: 1px solid rgba(200, 132, 29, 0.22);
            `
          : $tone === 'neutral'
            ? css`
                background: ${t.disabledBg};
                color: ${t.pineMuted};
                border: 1px solid ${t.line};
              `
            : css`
                background: ${t.successBg};
                color: ${t.successInk};
                border: 1px solid ${t.line};
              `;
    return css`
      display: inline-flex;
      align-items: center;
      border-radius: ${t.radii.pill};
      padding: 4px 10px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.01em;
      line-height: 1.2;
      ${palette}
    `;
  }}
`;
