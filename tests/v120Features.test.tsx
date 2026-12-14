import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Screen from '../src/Screen';
import {
  createFollowupEmotionCache,
  FollowupEmotionProvider,
  followupTheme,
} from '../src/theme';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  delete window.System;
});

describe('Monetization feature flag', () => {
  test('при monetizationEnabled={false} скрывает выбор тарифа и карточку квоты, сохраняя всю сводку команды', async () => {
    const user = userEvent.setup();
    render(<Screen monetizationEnabled={false} />);

    expect(screen.getByRole('heading', { name: 'Сводка команды' })).toBeVisible();
    expect(screen.queryByLabelText('Предпросмотр тарифа')).not.toBeInTheDocument();
    expect(screen.queryByText('Командный тариф')).not.toBeInTheDocument();
    expect(screen.queryByText('Бесплатный тариф')).not.toBeInTheDocument();
    expect(screen.queryByText(/Осталось разборов:/)).not.toBeInTheDocument();

    // Фильтр области, KPI, поручения и вопросы продолжают работать
    expect(screen.getByLabelText('Область сводки')).toBeVisible();
    expect(screen.getByText('Отправить смету')).toBeVisible();
    expect(screen.getByText('Проверить договор')).toBeVisible();
    await user.click(
      screen.getByRole('button', {
        name: 'Закрыть вопрос: Какой язык нужен для второй версии?',
      }),
    );
    expect(screen.getByText('Закрытые вопросы (2)')).toBeVisible();
  });

  test('поддерживает отключение монетизации через context.flags.monetization', () => {
    render(<Screen context={{ basePath: '/', flags: { monetization: false } }} />);
    expect(screen.queryByLabelText('Предпросмотр тарифа')).not.toBeInTheDocument();
    expect(screen.queryByText('Командный тариф')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Сводка команды' })).toBeVisible();
  });
});

describe('Live monetization usage quota', () => {
  test('расход приходит только от хоста и обновляется независимо от числа встреч', async () => {
    const user = userEvent.setup();
    const liveServices = {
      listMeetings: jest.fn().mockResolvedValue([
        { id: 'm1', title: 'Планёрка' },
        { id: 'm2', title: 'Дизайн-ревью' },
        { id: 'm3', title: 'Спринт' },
      ]),
      listTasks: jest.fn().mockResolvedValue([]),
      listQuestions: jest.fn().mockResolvedValue([]),
      setQuestionStatus: jest.fn(),
    };

    const context = { basePath: '/', services: liveServices, embedded: true };
    const { rerender } = render(<Screen context={context} />);
    expect(await screen.findByText('Командный тариф')).toBeVisible();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(screen.queryByText(/Осталось разборов:/)).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    rerender(<Screen context={context} usedRunsCount={3} />);
    expect(screen.getByText(/Осталось разборов:/)).toHaveTextContent('27 из 30');
    const progress = screen.getByRole('progressbar', { name: 'Использованные разборы' });
    expect(progress).toHaveAttribute('aria-valuenow', '3');
    expect(progress).toHaveAttribute('aria-valuemax', '30');
    expect(progress).toHaveAttribute('aria-valuetext', '3 из 30 · 10%');
    expect(progress).toHaveStyle({ height: '14px' });

    rerender(<Screen context={context} usedRunsCount={30} />);
    expect(screen.getByText(/Осталось разборов:/)).toHaveTextContent('0 из 30');
    expect(screen.getByRole('status')).toHaveTextContent('Лимит разборов исчерпан');

    rerender(<Screen context={context} usedRunsCount={3} />);
    expect(screen.getByText(/Осталось разборов:/)).toHaveTextContent('27 из 30');

    await user.click(screen.getByRole('button', { name: 'Free' }));
    expect(screen.getByText(/Осталось разборов:/)).toHaveTextContent('0 из 3');
  });

  test('стенд не подменяет месячный расход общим числом встреч из /api/runs', async () => {
    globalThis.fetch = jest.fn(async (path: RequestInfo | URL) => {
      const url = String(path);
      if (url === '/api/session') return { ok: true, status: 200, json: async () => ({ ok: true }) } as Response;
      if (url === '/api/runs') {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            meetings: [
              { id: 'm1', title: 'Встреча 1' },
              { id: 'm2', title: 'Встреча 2' },
              { id: 'm3', title: 'Встреча 3' },
            ],
          }),
        } as Response;
      }
      if (url === '/api/tasks') return { ok: true, status: 200, json: async () => ({ tasks: [] }) } as Response;
      return { ok: true, status: 200, json: async () => ({ questions: [] }) } as Response;
    });

    render(<Screen mode="stand" />);
    expect(await screen.findByText('Командный тариф')).toBeVisible();
    expect(screen.queryByText(/Осталось разборов:/)).not.toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });
});

describe('Emotion provider & isolated cache', () => {
  test('FollowupEmotionProvider использует изолированный ключ кэша rf и палитру followupTheme', () => {
    const cache = createFollowupEmotionCache();
    expect(cache.key).toBe('rf');
    expect(followupTheme.pine).toBe('#103f36');
    expect(followupTheme.pineHover).toBe('#185448');
    expect(followupTheme.pineDeep).toBe('#0a2b25');
    expect(followupTheme.lime).toBe('#d8f6a2');
    expect(followupTheme.bg).toBe('#f6f7f1');
    expect(followupTheme.coral).toBe('#c94a3d');
    expect(followupTheme.amber).toBe('#c8841d');

    const { container } = render(
      <FollowupEmotionProvider cache={cache}>
        <Screen />
      </FollowupEmotionProvider>,
    );

    const main = container.querySelector('main');
    expect(main).not.toBeNull();
    // Нет raw <style> тега внутри корня Screen
    expect(main?.querySelector('style')).toBeNull();
    // Emotion сгенерировал классы с префиксом rf-
    expect(main?.className).toMatch(/\brf-[a-z0-9]+\b/);
    expect(document.head.querySelector('style[data-emotion^="rf"]')).not.toBeNull();
  });
});

describe('entry.tsx BroJS runtime wiring & mount guard', () => {
  test('standalone mount читает virtual-module.js и защищён от гонки unmount', async () => {
    const entry = await import('../src/entry');
    let resolveImport!: (value: unknown) => void;
    window.System = {
      import: jest.fn(
        () =>
          new Promise((resolve) => {
            resolveImport = resolve;
          }),
      ),
    };

    const container = document.createElement('div');
    document.body.appendChild(container);

    const Probe = ({ runtime }: { runtime?: { monetizationEnabled: boolean; protocolHref: string } }) => (
      <div data-testid="probe">
        {String(runtime?.monetizationEnabled)}|{runtime?.protocolHref}
      </div>
    );

    act(() => {
      entry.mount(Probe as unknown as () => JSX.Element, container);
    });
    // Размонтируем до резолва virtual-module.js — guard должен проигнорировать поздний рендер
    act(() => {
      entry.unmount();
    });
    await act(async () => {
      resolveImport({
        getFeatureValue: () => ({ on: false }),
        getNavigationValue: () => '/custom-protocol',
      });
      await Promise.resolve();
    });
    expect(screen.queryByTestId('probe')).not.toBeInTheDocument();

    // Повторный mount успешно рендерит с resolved runtime
    window.System = {
      import: jest.fn().mockResolvedValue({
        getFeatureValue: () => ({ on: false }),
        getNavigationValue: (key: string) =>
          key === 'meetings-protocol.main' ? '/meetings-protocol' : '/meetings-board',
      }),
    };
    await act(async () => {
      entry.mount(Probe as unknown as () => JSX.Element, container);
      await Promise.resolve();
    });
    expect(await screen.findByTestId('probe')).toHaveTextContent('false|/meetings-protocol');

    act(() => {
      entry.unmount();
    });
    container.remove();
  });

  test('embedded mount передаёт flags.monetization={false} в Screen', () => {
    const entry = require('../src/entry') as typeof import('../src/entry');
    const container = document.createElement('div');
    document.body.appendChild(container);

    let handle!: { unmount: () => void };
    act(() => {
      handle = entry.mount(container, {
        basePath: '/',
        mode: 'demo',
        embedded: true,
        flags: { monetization: false },
      });
    });
    expect(screen.queryByLabelText('Предпросмотр тарифа')).not.toBeInTheDocument();
    expect(screen.queryByText('Командный тариф')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Сводка команды' })).toBeVisible();

    act(() => {
      handle.unmount();
    });
    container.remove();
  });
});
