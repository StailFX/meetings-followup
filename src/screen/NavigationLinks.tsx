import { ActionPill, ReplicaMark } from '@replica/ui';
import type { MouseEvent, ReactNode } from 'react';
import { resolveSourceRef, sourceHref } from '../data/sourceLinks';
import type { SourceLinkRecord } from '../data/types';
import { appHref, sourcePath, taskPath } from '../domain/dates';
import { BrandLink, StandaloneNav, TopNavActive, TopNavGroup, TopNavLink } from '../styles/nav.styles';
import {
  getStandaloneNavHrefs,
  getTaskBoardBrojsHref,
  isPlainPrimaryClick,
} from './formatters';
import type { FollowupContext } from './types';

export function NavLink({
  path,
  context,
  variant = 'inline',
  children,
}: {
  path: string;
  context?: FollowupContext;
  variant?: 'inline' | 'brand' | 'topnav';
  children: ReactNode;
}) {
  function onClick(event: MouseEvent<HTMLAnchorElement>) {
    if (!context?.navigate || !isPlainPrimaryClick(event)) return;
    event.preventDefault();
    context.navigate(path);
  }

  const href = appHref(context?.basePath, path);
  if (variant === 'brand') {
    return <BrandLink href={href} onClick={onClick}>{children}</BrandLink>;
  }
  if (variant === 'topnav') {
    return <TopNavLink href={href} onClick={onClick}>{children}</TopNavLink>;
  }
  return <ActionPill href={href} onClick={onClick}>{children}</ActionPill>;
}

export function StandaloneTopBar({ context }: { context?: FollowupContext }) {
  if (context?.embedded) return null;
  const { intakeHref, boardHref } = getStandaloneNavHrefs(context);

  return (
    <StandaloneNav aria-label="Навигация Реплики">
      {context?.navigate ? (
        <NavLink path="/" context={context} variant="brand">
          <ReplicaMark size={24} />
          <span>Реплика</span>
        </NavLink>
      ) : (
        <BrandLink href={intakeHref}>
          <ReplicaMark size={24} />
          <span>Реплика</span>
        </BrandLink>
      )}
      <TopNavGroup>
        {context?.navigate ? (
          <>
            <NavLink path="/" context={context} variant="topnav">Разбор встреч</NavLink>
            <NavLink path="/board" context={context} variant="topnav">Доска задач</NavLink>
          </>
        ) : (
          <>
            <TopNavLink href={intakeHref}>Разбор встреч</TopNavLink>
            <TopNavLink href={boardHref}>Доска задач</TopNavLink>
          </>
        )}
        <TopNavActive aria-current="page">Сводка</TopNavActive>
      </TopNavGroup>
    </StandaloneNav>
  );
}

export function SourceLink({
  record,
  context,
}: {
  record: SourceLinkRecord;
  context?: FollowupContext;
}) {
  const ref = resolveSourceRef(record);
  if (ref) {
    if (context?.navigate) {
      return <NavLink path={sourcePath(ref)} context={context}>К цитате ↗</NavLink>;
    }
    const href = sourceHref(record, { basePath: context?.basePath });
    return href ? <ActionPill href={href}>К цитате ↗</ActionPill> : null;
  }
  const legacyHref = sourceHref(record);
  return legacyHref ? <ActionPill href={legacyHref}>К исходной реплике</ActionPill> : null;
}

export function TaskBoardLink({
  taskId,
  context,
  isStand,
  children,
}: {
  taskId: string;
  context?: FollowupContext;
  isStand?: boolean;
  children: ReactNode;
}) {
  const brojsHref = getTaskBoardBrojsHref(taskId, context, isStand);
  if (brojsHref) return <ActionPill href={brojsHref}>{children}</ActionPill>;
  return <NavLink path={taskPath(taskId)} context={context}>{children}</NavLink>;
}
