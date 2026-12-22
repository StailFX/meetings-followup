import { css } from '@emotion/react';
import styled from '@emotion/styled';
import { resolveTheme } from './primitives.styles';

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
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: ${({ theme }) => resolveTheme(theme).muted};
  overflow-wrap: anywhere;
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
      border-radius: ${t.radii.sm};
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
  font-size: 13.5px;
  line-height: 1.45;
  color: ${({ theme }) => resolveTheme(theme).ink};
  overflow-wrap: anywhere;
  flex: 1 1 220px;
  min-width: 0;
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
  font-size: 13px;
  font-weight: 600;
  color: ${({ theme }) => resolveTheme(theme).pine};
  overflow-wrap: anywhere;
`;
