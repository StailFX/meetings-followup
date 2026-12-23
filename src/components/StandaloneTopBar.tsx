import { ReplicaMark } from '@replica/ui';
import type { FollowupContext } from '../model/contextTypes';
import { getStandaloneNavHrefs } from '../model/navigationHelpers';
import { BrandLink, StandaloneNav, TopNavGroup } from '../styles/nav.styles';
import { TopNavActive, TopNavLink } from '../styles/navLinks.styles';
import { NavLink } from './NavigationLinks';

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
