import { css } from '@emotion/react';
import styled from '@emotion/styled';
import { resolveTheme, rowCardBase, transientProps } from './primitives.styles';

export const QuestionItem = styled('li', transientProps)<{ $focused?: boolean }>`
  ${({ theme, $focused }) => {
    const t = resolveTheme(theme);
    return css`
      ${rowCardBase(t)}
      ${$focused && css`
        border-color: ${t.success};
        box-shadow: 0 0 0 2px rgba(47, 125, 79, 0.22);
      `}
    `;
  }}
`;

export const AnswerForm = styled.form`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      display: grid;
      gap: 8px;
      margin-top: 8px;
      padding: 10px 12px;
      border-radius: ${t.radii.sm};
      background: ${t.surfaceSoft};
      border: 1px solid ${t.lineStrong};
    `;
  }}
`;

export const AnswerFormActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

export const AnswerNote = styled.p`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      margin: 6px 0 0;
      padding: 7px 10px;
      border-radius: 8px;
      background: ${t.successBg};
      border: 1px solid ${t.lineStrong};
      color: ${t.successInk};
      font-size: 13px;
      line-height: 1.45;
    `;
  }}
`;
