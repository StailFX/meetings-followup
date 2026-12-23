import { ActionPill } from '@replica/ui';
import type { MouseEvent, ReactNode } from 'react';
import { resolveSourceRef, sourceHref } from '../client/sourceLinks';
import type { SourceLinkRecord } from '../client/types';
import type { FollowupContext } from '../model/contextTypes';
import { appHref, sourcePath, taskPath } from '../model/dates';
import { getTaskBoardBrojsHref, isPlainPrimaryClick } from '../model/navigationHelpers';
import { BrandLink } from '../styles/nav.styles';
import { TopNavLink } from '../styles/navLinks.styles';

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
