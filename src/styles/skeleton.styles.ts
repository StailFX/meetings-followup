import { css } from '@emotion/react';
import styled from '@emotion/styled';
import { resolveTheme, shimmer, transientProps } from './primitives.styles';

export const SkeletonGrid = styled.div``;

export const SkeletonBlock = styled.span`
  ${({ theme }) => {
    const t = resolveTheme(theme);
    return css`
      display: block;
      border-radius: 8px;
      background: linear-gradient(90deg, ${t.track} 25%, ${t.surfaceSoft} 50%, ${t.track} 75%);
      background-size: 200% 100%;
      animation: ${shimmer} 1.4s ease-in-out infinite;
    `;
  }}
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
  margin-bottom: 16px;
`;

export const SkeletonItem = styled.div`
  padding: 16px 0;
  border-top: 1px solid ${({ theme }) => resolveTheme(theme).line};
  display: grid;
  gap: 8px;

  &:last-child {
    padding-bottom: 0;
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
