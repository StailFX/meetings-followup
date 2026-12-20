import { screen, within } from '@testing-library/react';

export function expectSummaryCounts(overdue: number, upcoming: number, questions: number) {
  const overview = within(screen.getByLabelText('Показатели сводки'));
  expect(overview.getByRole('button', { name: new RegExp(`^${overdue} Просрочено$`) })).toBeVisible();
  expect(overview.getByRole('button', { name: new RegExp(`^${upcoming} Ближайшие 7\\sдней$`) })).toBeVisible();
  expect(overview.getByRole('button', { name: new RegExp(`^${questions} Открытые вопросы$`) })).toBeVisible();
}
