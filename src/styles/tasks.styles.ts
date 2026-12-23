import styled from '@emotion/styled';
import { resolveTheme, rowCardBase } from './primitives.styles';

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
