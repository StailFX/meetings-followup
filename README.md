# Реплика · Сводка сроков и открытых вопросов

Владелец зоны — участник 5. Репозиторий соответствует приложению BroJS `meetings-followup`. Это стартовый экран для разработки.

## Локальный запуск

Из корня этого репозитория на Node 22.12+ выполните `npm ci` и `npm run dev`. Превью открывается на http://localhost:5176. Исходники экрана в `src/`, точка входа BroJS — `src/entry.tsx`. Для проверки запустите `npm run typecheck`, `npm test` и `npm run build:prod`. Результат — System.register в `dist/index.js`.

Рабочая база — ветка `develop`. Для задачи создайте свою ветку и откройте pull request в develop. Общие контракты согласуйте с владельцем оболочки; секреты сервиса агента остаются на сервере.

[ТЗ и дизайн команды](https://telegra.ph/Porucheniya-iz-vstrech--arhitektura-proekta-12-10) · [Оболочка](https://github.com/StailFX/meetings-intake) · [Протокол](https://github.com/StailFX/meetings-protocol) · [Доска](https://github.com/StailFX/meetings-board) · [Сводка](https://github.com/StailFX/meetings-followup)
