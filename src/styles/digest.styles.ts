import { css } from '@emotion/react';
import styled from '@emotion/styled';
import { resolveTheme } from './primitives.styles';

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
  color: ${({ theme }) => resolveTheme(theme).muted};
  font-size: 13px;
  line-height: 1.45;
  margin-top: 10px;
  overflow-wrap: anywhere;
`;

export const DigestError = styled.p`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      margin-top: 12px;
      background: ${t.coralSoft};
      color: ${t.dangerInk};
      border: 1px solid rgba(201, 74, 61, 0.22);
      border-radius: ${t.radii.sm};
      padding: 10px 12px;
      font-size: 13px;
      line-height: 1.45;
      overflow-wrap: anywhere;
    `;
  }}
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
  font-size: 15px;
  font-weight: 600;
  line-height: 1.45;
  color: ${({ theme }) => resolveTheme(theme).ink};
  overflow-wrap: anywhere;
`;
