import { ButtonBase } from '@replica/ui';
import { FilterPillsRow } from '../styles/controls.styles';

type AssigneeFilterBarProps = {
  choices: readonly string[];
  value: string;
  hasCurrentUser: boolean;
  onChange: (value: string) => void;
};

export function AssigneeFilterBar({
  choices,
  value,
  hasCurrentUser,
  onChange,
}: AssigneeFilterBarProps) {
  if (choices.length === 0) return null;

  return (
    <FilterPillsRow role="group" aria-label="Фильтр по исполнителю" style={{ gridColumn: '1 / -1' }}>
      <ButtonBase type="button" aria-pressed={value === 'all'} onClick={() => onChange('all')}>
        Все исполнители
      </ButtonBase>
      {hasCurrentUser && (
        <ButtonBase type="button" aria-pressed={value === 'mine'} onClick={() => onChange('mine')}>
          Мои
        </ButtonBase>
      )}
      {choices.map((name) => (
        <ButtonBase key={name} type="button" aria-pressed={value === name} onClick={() => onChange(name)}>
          {name}
        </ButtonBase>
      ))}
    </FilterPillsRow>
  );
}
