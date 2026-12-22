import {
  BROJS_VIRTUAL_MODULE_URL,
  DEFAULT_BROJS_API_BASE,
  loadBrojsRuntime,
  resolveBooleanFeature,
  resolveSafeApiBaseUrl,
} from '../src/brojsRuntime';

describe('resolveBooleanFeature', () => {
  test('query override ?ff_<key> имеет приоритет над значением из BroJS', () => {
    expect(resolveBooleanFeature('monetization', { on: true, value: 'true' }, '?ff_monetization=0')).toBe(false);
    expect(resolveBooleanFeature('monetization', true, '?ff_monetization=false')).toBe(false);
    expect(resolveBooleanFeature('monetization', true, '?ff_monetization=off')).toBe(false);
    expect(resolveBooleanFeature('monetization', { on: false }, '?ff_monetization=1')).toBe(true);
    expect(resolveBooleanFeature('monetization', false, '?ff_monetization=true')).toBe(true);
    expect(resolveBooleanFeature('monetization', false, '?ff_monetization=on')).toBe(true);
  });

  test('корректно разбирает объект BroJS { on, value }', () => {
    expect(resolveBooleanFeature('monetization', { on: false }, '')).toBe(false);
    expect(resolveBooleanFeature('monetization', { on: false, value: 'true' }, '')).toBe(false);
    expect(resolveBooleanFeature('monetization', { on: true, value: 'false' }, '')).toBe(false);
    expect(resolveBooleanFeature('monetization', { on: true, value: '0' }, '')).toBe(false);
    expect(resolveBooleanFeature('monetization', { on: true, value: 'off' }, '')).toBe(false);
    expect(resolveBooleanFeature('monetization', { on: true, value: 'no' }, '')).toBe(false);
    expect(resolveBooleanFeature('monetization', { on: true, value: 'true' }, '')).toBe(true);
    expect(resolveBooleanFeature('monetization', { on: true, value: '1' }, '')).toBe(true);
    expect(resolveBooleanFeature('monetization', { on: true, value: 'on' }, '')).toBe(true);
    expect(resolveBooleanFeature('monetization', { on: true, value: 'yes' }, '')).toBe(true);
    expect(resolveBooleanFeature('monetization', { on: true }, '')).toBe(true);
  });

  test('разбирает примитивы и использует defaultValue при отсутствии значения', () => {
    expect(resolveBooleanFeature('monetization', false, '')).toBe(false);
    expect(resolveBooleanFeature('monetization', 'off', '')).toBe(false);
    expect(resolveBooleanFeature('monetization', true, '')).toBe(true);
    expect(resolveBooleanFeature('monetization', 'yes', '')).toBe(true);
    expect(resolveBooleanFeature('monetization', undefined, '')).toBe(true);
    expect(resolveBooleanFeature('monetization', undefined, '', false)).toBe(false);
    expect(resolveBooleanFeature('monetization', { value: 'invalid' }, '', false)).toBe(false);
  });
});

describe('resolveSafeApiBaseUrl', () => {
  test('разрешает относительные пути /... и доверенный HTTPS origin replica.readmepls.ru', () => {
    expect(resolveSafeApiBaseUrl('/api/', { hostname: 'localhost' })).toBe('/api');
    expect(resolveSafeApiBaseUrl('/v2/api///', { hostname: 'localhost' })).toBe('/v2/api');
    expect(
      resolveSafeApiBaseUrl('https://replica.readmepls.ru/api/', { hostname: 'ift-1.brojs.ru' }),
    ).toBe('https://replica.readmepls.ru/api');
    expect(
      resolveSafeApiBaseUrl('https://replica.readmepls.ru/custom-api/', { hostname: 'localhost' }),
    ).toBe('https://replica.readmepls.ru/custom-api');
  });

  test('отклоняет недоверенные origins, http, protocol-relative // и возвращает безопасный fallback', () => {
    expect(resolveSafeApiBaseUrl('https://evil.example/api', { hostname: 'localhost' })).toBe('/api');
    expect(resolveSafeApiBaseUrl('https://evil.example/api', { hostname: 'ift-1.brojs.ru' })).toBe(
      DEFAULT_BROJS_API_BASE,
    );
    expect(resolveSafeApiBaseUrl('http://replica.readmepls.ru/api', { hostname: 'localhost' })).toBe(
      '/api',
    );
    expect(resolveSafeApiBaseUrl('//evil.example/api', { hostname: 'static.brojs.ru' })).toBe(
      DEFAULT_BROJS_API_BASE,
    );
    expect(resolveSafeApiBaseUrl('javascript:alert(1)', { hostname: 'localhost' })).toBe('/api');
    expect(resolveSafeApiBaseUrl(undefined, { hostname: 'ift-1.brojs.ru' })).toBe(
      DEFAULT_BROJS_API_BASE,
    );
    expect(resolveSafeApiBaseUrl(undefined, { hostname: 'static.brojs.ru' })).toBe(
      DEFAULT_BROJS_API_BASE,
    );
    expect(resolveSafeApiBaseUrl(undefined, { hostname: 'IFT-1.BROJS.RU' })).toBe(
      DEFAULT_BROJS_API_BASE,
    );
    expect(resolveSafeApiBaseUrl(undefined, { hostname: 'replica.readmepls.ru' })).toBe('/api');
    expect(resolveSafeApiBaseUrl('/api\r\nX-Injected: 1', { hostname: 'localhost' })).toBe('/api');
    expect(
      resolveSafeApiBaseUrl('https://user:pass@replica.readmepls.ru/api', { hostname: 'localhost' }),
    ).toBe('/api');
    expect(
      resolveSafeApiBaseUrl('https://replica.readmepls.ru/api?debug=1', { hostname: 'localhost' }),
    ).toBe('/api');
    expect(
      resolveSafeApiBaseUrl('https://replica.readmepls.ru/api#hash', { hostname: 'localhost' }),
    ).toBe('/api');
  });
});

describe('loadBrojsRuntime', () => {
  test('читает config, feature flags и navigation из virtual-module.js с фолбэком на meetings-intake', async () => {
    const importer = jest.fn(async (specifier: string) => {
      expect(specifier).toBe(BROJS_VIRTUAL_MODULE_URL);
      return {
        getConfigValue: (key: string) =>
          key === 'meetings-intake.api' ? 'https://replica.readmepls.ru/api/' : undefined,
        getFeatureValue: (app: string, key: string) =>
          app === 'meetings-intake' && key === 'monetization' ? { on: false } : undefined,
        getNavigationValue: (key: string) =>
          key === 'meetings-protocol.main'
            ? '/meetings-protocol'
            : key === 'meetings-board.main'
              ? '/meetings-board'
              : undefined,
      };
    });

    const runtime = await loadBrojsRuntime({
      importer,
      location: { hostname: 'ift-1.brojs.ru', search: '' },
    });

    expect(runtime).toEqual({
      apiBaseUrl: 'https://replica.readmepls.ru/api',
      monetizationEnabled: false,
      aiParseEnabled: true,
      protocolHref: '/meetings-protocol',
      boardHref: '/meetings-board',
    });
  });

  test('безопасно деградирует при ошибке импорта virtual-module.js и фильтрует небезопасные ссылки', async () => {
    const failing = await loadBrojsRuntime({
      importer: jest.fn().mockRejectedValue(new Error('Network fail')),
      location: { hostname: 'ift-1.brojs.ru', search: '' },
    });
    expect(failing).toEqual({
      apiBaseUrl: DEFAULT_BROJS_API_BASE,
      monetizationEnabled: true,
      aiParseEnabled: true,
      protocolHref: '/meetings-intake',
      boardHref: '/meetings-intake#/board',
    });

    const unsafeNav = await loadBrojsRuntime({
      importer: jest.fn().mockResolvedValue({
        getConfigValue: () => 'https://attacker.example/api',
        getNavigationValue: (key: string) =>
          key === 'meetings-protocol.main' ? 'javascript:alert(1)' : '//evil.example/board',
      }),
      location: { hostname: 'localhost', search: '?ff_monetization=0' },
    });
    expect(unsafeNav).toEqual({
      apiBaseUrl: '/api',
      monetizationEnabled: false,
      aiParseEnabled: true,
      protocolHref: '/',
      boardHref: '/board',
    });
  });

  test('считает отсутствующий ключ monetization и aiParse во всех BroJS feature maps выключенными в BroJS', async () => {
    const emptyFollowup = await loadBrojsRuntime({
      importer: jest.fn().mockResolvedValue({
        getFeatures: (app: string) => (app === 'meetings-followup' ? {} : undefined),
        getFeatureValue: () => undefined,
      }),
      location: { hostname: 'ift-1.brojs.ru', search: '' },
    });
    expect(emptyFollowup.monetizationEnabled).toBe(false);
    expect(emptyFollowup.aiParseEnabled).toBe(false);

    const missingAcrossApps = await loadBrojsRuntime({
      importer: jest.fn().mockResolvedValue({
        getFeatures: (app: string) => {
          if (app === 'meetings-followup') return { monetization: true };
          if (app === 'meetings-protocol' || app === 'meetings-intake') return {};
          return undefined;
        },
        getFeatureValue: () => undefined,
      }),
      location: { hostname: 'ift-1.brojs.ru', search: '' },
    });
    expect(missingAcrossApps.monetizationEnabled).toBe(true);
    expect(missingAcrossApps.aiParseEnabled).toBe(false);
  });

  test('не закорачивает aiParse на meetings-followup и читает его из meetings-protocol, meetings-intake и les/Les', async () => {
    const fromProtocol = await loadBrojsRuntime({
      importer: jest.fn().mockResolvedValue({
        getFeatures: (app: string) => {
          if (app === 'meetings-followup') return { monetization: true };
          if (app === 'meetings-protocol') return { aiParse: { on: true } };
          return undefined;
        },
      }),
      location: { hostname: 'ift-1.brojs.ru', search: '' },
    });
    expect(fromProtocol.monetizationEnabled).toBe(true);
    expect(fromProtocol.aiParseEnabled).toBe(true);

    const fromIntake = await loadBrojsRuntime({
      importer: jest.fn().mockResolvedValue({
        getFeatures: (app: string) => {
          if (app === 'meetings-followup') return { monetization: true };
          if (app === 'meetings-protocol') return {};
          if (app === 'meetings-intake') return { aiParse: true };
          return undefined;
        },
      }),
      location: { hostname: 'ift-1.brojs.ru', search: '' },
    });
    expect(fromIntake.aiParseEnabled).toBe(true);

    const fromLes = await loadBrojsRuntime({
      importer: jest.fn().mockResolvedValue({
        getFeatures: (app: string) => {
          if (app === 'meetings-followup') return { monetization: true };
          if (app === 'Les') return { aiParse: { on: true } };
          return undefined;
        },
      }),
      location: { hostname: 'ift-1.brojs.ru', search: '' },
    });
    expect(fromLes.aiParseEnabled).toBe(true);

    const disabledInProtocol = await loadBrojsRuntime({
      importer: jest.fn().mockResolvedValue({
        getFeatures: (app: string) =>
          app === 'meetings-followup' ? { monetization: true } : undefined,
        getFeatureValue: (app: string, key: string) =>
          app === 'meetings-protocol' && key === 'aiParse' ? { on: false } : undefined,
      }),
      location: { hostname: 'ift-1.brojs.ru', search: '' },
    });
    expect(disabledInProtocol.aiParseEnabled).toBe(false);

    const monetizationStillScoped = await loadBrojsRuntime({
      importer: jest.fn().mockResolvedValue({
        getFeatures: (app: string) => {
          if (app === 'meetings-followup') return {};
          if (app === 'meetings-protocol' || app === 'meetings-intake') {
            return { monetization: true, aiParse: true };
          }
          return undefined;
        },
      }),
      location: { hostname: 'ift-1.brojs.ru', search: '' },
    });
    expect(monetizationStillScoped.monetizationEnabled).toBe(false);
    expect(monetizationStillScoped.aiParseEnabled).toBe(true);
  });

  test('разрешает aiParse через ?ff_aiParse поверх кросс-апповых флагов BroJS', async () => {
    const disabledByQuery = await loadBrojsRuntime({
      importer: jest.fn().mockResolvedValue({
        getFeatures: (app: string) => {
          if (app === 'meetings-followup') return { monetization: true };
          if (app === 'meetings-protocol') return { aiParse: true };
          return undefined;
        },
      }),
      location: { hostname: 'ift-1.brojs.ru', search: '?ff_aiParse=0' },
    });
    expect(disabledByQuery.aiParseEnabled).toBe(false);

    const enabledByQuery = await loadBrojsRuntime({
      importer: jest.fn().mockResolvedValue({
        getFeatures: (app: string) => {
          if (app === 'meetings-followup') return { monetization: true };
          if (app === 'meetings-protocol' || app === 'meetings-intake') return {};
          return undefined;
        },
      }),
      location: { hostname: 'ift-1.brojs.ru', search: '?ff_aiParse=1' },
    });
    expect(enabledByQuery.aiParseEnabled).toBe(true);
  });
});
