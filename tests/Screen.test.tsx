import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Screen from '../src/Screen';

const storageKey = 'replica:demo:demo:followup:questions:v1';
const question = 'Какой язык нужен для второй версии?';
function counters() {
  return Array.from(screen.getByLabelText('Показатели сводки').querySelectorAll('strong'), (node) => node.textContent);
}

test('Team показывает общий обзор и остаток 30 разборов', () => {
  render(<Screen />);
  expect(screen.getByRole('heading', { name: 'Сводка команды' })).toBeVisible();
  expect(counters()).toEqual(['1', '2', '1']);
  expect(screen.getByText('Отправить смету')).toBeVisible();
  expect(screen.getByText('Согласовать запуск')).toBeVisible();
  expect(screen.getByText(/Осталось разборов:/)).toHaveTextContent('30 из 30');
});

test('Free исключает общий обзор и показывает только выбранную встречу', async () => {
  const user = userEvent.setup();
  render(<Screen />);
  await user.selectOptions(screen.getByLabelText('Демонстрационный тариф'), 'free');
  expect(screen.getByRole('heading', { name: 'Сводка встречи' })).toBeVisible();
  expect(screen.queryByRole('option', { name: 'Все встречи команды' })).not.toBeInTheDocument();
  expect(counters()).toEqual(['0', '1', '1']);
  expect(screen.getByText(/Осталось разборов:/)).toHaveTextContent('3 из 3');
  await user.selectOptions(screen.getByLabelText('Область сводки'), 'm2');
  expect(counters()).toEqual(['1', '0', '0']);
  expect(screen.queryByText('Отправить смету')).not.toBeInTheDocument();
  expect(screen.getByText('Проверить договор')).toBeVisible();
  await user.selectOptions(screen.getByLabelText('Область сводки'), 'm3');
  expect(counters()).toEqual(['0', '1', '0']);
  expect(screen.getByText('Согласовать запуск')).toBeVisible();
  await user.selectOptions(screen.getByLabelText('Демонстрационный тариф'), 'team');
  await user.selectOptions(screen.getByLabelText('Область сводки'), 'all');
  expect(counters()).toEqual(['1', '2', '1']);
});

test('при нулевом лимите можно читать данные и закрывать/открывать вопрос', async () => {
  const user = userEvent.setup();
  render(<Screen />);
  await user.selectOptions(screen.getByLabelText('Демонстрационный тариф'), 'free');
  await user.click(screen.getByLabelText('Показать исчерпанный лимит'));
  expect(screen.getByText(/Осталось разборов:/)).toHaveTextContent('0 из 3');
  expect(screen.getByText('Отправить смету')).toBeVisible();
  await user.click(screen.getByRole('button', { name: `Закрыть вопрос: ${question}` }));
  expect(counters()).toEqual(['0', '1', '0']);
  await user.click(screen.getByText('Закрытые вопросы (1)'));
  await user.click(screen.getByRole('button', { name: `Открыть снова вопрос: ${question}` }));
  expect(counters()).toEqual(['0', '1', '1']);
});

test('статус вопроса восстанавливается после повторного запуска экрана', async () => {
  const user = userEvent.setup();
  const first = render(<Screen />);
  await user.click(screen.getByRole('button', { name: `Закрыть вопрос: ${question}` }));
  first.unmount();
  render(<Screen />);
  expect(counters()).toEqual(['1', '2', '0']);
  await user.click(screen.getByText('Закрытые вопросы (2)'));
  await user.click(screen.getByRole('button', { name: `Открыть снова вопрос: ${question}` }));
  expect(JSON.parse(localStorage.getItem(storageKey)!)).toMatchObject({ q1: 'open', q2: 'closed' });
});

test('смена области не удаляет статусы вопросов других встреч', async () => {
  const user = userEvent.setup();
  render(<Screen />);
  await user.click(screen.getByRole('button', { name: `Закрыть вопрос: ${question}` }));
  await user.selectOptions(screen.getByLabelText('Область сводки'), 'm2');
  expect(counters()).toEqual(['1', '0', '0']);
  await user.selectOptions(screen.getByLabelText('Область сводки'), 'm1');
  expect(counters()).toEqual(['0', '1', '0']);
  expect(screen.getByText('Закрытые вопросы (1)')).toBeVisible();
});

test('повреждённое сохранение заменяется исходными демонстрационными данными', () => {
  localStorage.setItem(storageKey, 'invalid JSON');
  render(<Screen />);
  expect(counters()).toEqual(['1', '2', '1']);
});

test('запрет сохранения показывает предупреждение, но кнопки продолжают работать', async () => {
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Storage unavailable'); });
  const user = userEvent.setup();
  render(<Screen />);
  expect(screen.getByRole('alert')).toHaveTextContent('Не удалось сохранить');
  await user.click(screen.getByRole('button', { name: `Закрыть вопрос: ${question}` }));
  expect(counters()).toEqual(['1', '2', '0']);
});
