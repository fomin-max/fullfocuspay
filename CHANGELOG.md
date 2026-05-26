# Changelog

## [1.8.0] — 2026-05-26

### Аналитика переходов
- Новая Prisma-модель `Visit`: `from`, `club?`, `ip?`, `device`, `browser`, `os`, `city`, `region`, `country`, `isp`, `vpn?`, `createdAt`
- `POST /api/analytics/visit` — записывает визит; geo (ip-api.com) и VPN-детект (proxycheck.io) выполняются параллельно в фоне
- `GET /api/analytics/stats` — сводка: по источнику, клубу, клуб×источник, по дням (30), устройствам, браузерам, ОС, топ городов, странам, активность по часам (0–23), кол-во VPN
- `GET /api/analytics/recent?limit=N` — последние визиты с полными данными
- `VisitTracker` — client component на главной: читает `?from=` и `?club=` из URL, стреляет в API, очищает параметры через `router.replace`
- Поддерживаемые источники: `lklg` (ЛК Langame), `ipad`, `tv`, `slideshow`, `stipay` (редирект со stipay.ru, без club)
- Клубы: `komenda`, `electra`, `prosvet`, `vaska`, `tehno`, `sadovaya`, `manta`
- `/admin/analytics` — закрытая страница (только `fullfocusclubru@gmail.com`, остальным 404): KPI-плашки, таблицы по всем измерениям, бар-чарт активности по часам, таблица последних визитов

### Миграции БД
- `20260525221007_add_visit` — базовая модель Visit
- `20260525222450_visit_add_device` — поле device
- `20260525223137_visit_club_optional` — club → nullable
- `20260526121905_visit_add_geo` — city, region, country, isp
- `20260526122251_visit_add_vpn` — vpn Boolean?
- `20260526125457_visit_add_browser_os` — browser, os

## [1.7.0] — 2026-05-25

### Главная — Home Dashboard v3
- Stats strip: 4 равных колонки (сервисов / доставка / успешных·30д / выполнено) вместо FULFILLED-ячейки + 4 иконочных блоков
- `PopularServicesCard` — карточка "Популярные сервисы" с табами All/Игры/Бизнес и сеткой 4×2 тайлов; бейдж "хит" на Steam, Discord, Spotify
- `NewArrivalsCard` — карточка "Новые товары" (правая колонка): список 8 новейших товаров из БД с ценами и бейджем NEW
- Layout: 2-колонная сетка `1.55fr 1fr` с `stretch` (одинаковая высота блоков), коллапс ≤1080px
- Удалены: NewProducts (секция на главной), GroupsGrid (убран с главной, остался на /services)
- Иконка Steam: заменена самодельная inline SVG → `/assets/services/steam.svg` (настоящий логотип Steam)
- `steam.svg` обновлён: официальный gear-cog логотип #66C0F4 на фоне #1B2838

### Каталог — автоматический трекинг новых товаров
- **`GET /api/products/new`** теперь читает из БД, а не сортирует по product_id
- Новые Prisma-модели: `KnownProduct` (снапшот-baseline), `NewProduct` (обнаруженные с discoveredAt)
- `catalogScanner.ts`: при старте API — baseline-сидинг если первый запуск; ежедневно в 09:00 МСК diff каталога ForeignPay → новые товары пишутся в `NewProduct`; записи старше 30 дней удаляются
- При первом запуске на проде: `MANUAL_SEED_IDS` (Resident Evil Requiem и др.) засеяны как новые
- Зависимость: `node-cron` добавлен в package.json

### Миграции БД
- `20260524_add_last_steam_login` — `User.lastSteamLogin String?`
- `20260524_add_catalog_tracking` — модели `KnownProduct`, `NewProduct`

### /services — скролл в начало
- `ScrollToTop` компонент подключён к `/services` — страница всегда открывается с верха

### i18n
- Новые ключи в `home`: `statsOrders`, `statsDelivery` (обновлён), `statsSuccess` ("·30д"), `popularCard.sub`, `popularBadge`, `recentOrders.*`, `newArrivals.*`

## [1.6.0] — 2026-05-22

### Email — замена Resend на Yandex SMTP
- Resend отказал по соображениям безопасности — мигрировали на nodemailer + Yandex SMTP
- `apps/api/src/services/auth.ts`: `sendOtp` переписан с `resend` на `nodemailer.createTransport`
- `apps/api/src/config.ts`: удалены `resendApiKey`/`resendFrom`, добавлен блок `smtp` (host/port/secure/user/pass/from)
- Новые env-переменные: `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
- Без `SMTP_USER`/`SMTP_PASS` — код пишется в консоль (`[DEV] OTP for ...`)

### Login — валидация email
- Кириллица и non-ASCII символы фильтруются при вводе (не попадают в поле)
- Кнопка "Получить код" активна только при корректном формате email (`x@x.xx`)
- Добавлена клиентская валидация перед отправкой с ошибкой `errorEmail`
- Новые ключи в `ru.json`/`en.json`: `login.errorEmail`

### Login — фикс вёрстки мобайл
- Длинный email в шаге "Код отправлен на" — добавлен `wordBreak: 'break-all'`
- Убраны избыточные отступы на странице логина (`paddingBottom: 80` → `0`, `padding: 60px` → `40px`)

### Главная — динамический счётчик заказов
- Новый эндпоинт `GET /api/stats` → `{ ordersCompleted: 418 + COUNT(status=completed) }`
- Главная страница получает счётчик динамически (revalidate: 60s), fallback = 420
- Хардкод `419+` заменён на `{stats?.ordersCompleted ?? 420}+`

### i18n — фиксы
- `home.statsInstant` — перевод "мгновенно" / "instant" для delivery stat (вместо хардкода `instant`)
- Breadcrumbs группы/сервисов переведены через `tn('services')`

## [1.5.0] — 2026-05-22

### Промокоды — исправление логики
- Проверка уже-использованного промокода: `notIn: ['failed','expired']` → `in: ['paid','processing','completed']` — заказы в `awaiting_payment` без оплаты больше не блокируют повторное использование кода
- `promoCode.usedCount` инкрементируется только при фактическом завершении заказа: в `/orders/:id/complete` (Steam) и в `check-status` при переходе в `completed` (non-Steam), а не при создании заказа

### Иконки сервисов (GroupsGrid)
- Замена `next/image <Image>` на обычный `<img>` — Next.js не оптимизирует SVG по умолчанию, что приводило к пустому рендеру
- API-иконка (PNG с s3.api.foreignpay.ru) теперь primary source; локальный SVG — fallback
- `onError` state → показывает букву-фоллбэк если оба источника недоступны

### Delivery time — "instant" вместо хардкода
- Везде где раньше было "42 сек" / "63 сек" — теперь "instant" (EN) / "мгновенно" (RU)
- `en.json`: `etaMeta`, `checkout.eta.title`, `subSteam/subSteamNoTime/subWithTime`, `statsDelivery`, `subline`
- `ru.json`: аналогично
- OrderSuccess: удалён блок "Delivery time" со счётчиком секунд

### OrderSuccess — UX
- Ссылка на Steam-профиль (`<a href="steamcommunity.com/...">`) убрана → просто `<span>` с логином
- "Go to Orders" показывается только залогиненным пользователям (проверка через `/api/auth/me`)
- "Top up again" редиректит на `/` (главная) вместо устаревшей `/top-up`
- `heroGlow`: фикс overflow (`inset: 0` + ellipse-градиенты вместо fixed 800×800px позиции)
- Временная тест-страница `/test-success` удалена

### Главная страница
- Breadcrumbs "Services / Games" сделаны кликабельными через `<Link>`
- Stats обновлены по реальным данным: 419+ заказов, ~671₽ avg top-up
- Delivery stat: убрана sparkline, показывает "instant" без единиц

### Глобальный фикс выравнивания иконок
- `globals.css`: `svg { display: block; flex-shrink: 0 }` + `button, a { line-height: 1 }` — иконки в кнопках выровнены по всему приложению
- Live dot (`pulse-dot`): `display: block; align-self: center` в Home, OrderSuccess, CheckoutForm, page.module
- `.unit`, `.cardSub`, `.reorderSub`: `font-mono` → `font-sans`

### Логотип v2
- Mark, wordmark, favicon переработаны: градиентный фон (#863BFF → #381176), шевроны с white/mint градиентами
- `src/app/icon.svg` переработан с `<defs>` и тремя linearGradient

### Мобильная вёрстка
- Checkout payment method: на ≤480px флаг "recommended"/"soon" переносится на вторую строку (не обрезается)

## [1.4.0] — 2026-05-20

### Design system — главная страница
- **Stats trust bar**: плоская сетка 4 колонки → 5-колонный trust bar: левая ячейка "FULFILLED · 450+" + 4 ячейки с иконками (services, delivery+sparkline, success rate, avg top-up). Радиальный violet bloom слева, зелёная иконка shield для success rate
- **Promo code redesign**: кнопка-триггер с ticket-иконкой и анимированным шевроном → collapsible expand с `data-open`/`max-height` анимацией. Applied state — зелёный баннер с code-пиллом и кнопкой удаления
- **Stipay modal redesign**: brand bridge (dim "S" → dashed arrow → FFP mark), eyebrow с pulse-dot "С возвращением", 3 перка с green check icons, dashed промо-баннер STIPAY10 −10%

### Промокоды — новая система
- Схема Prisma: модель `PromoCode` (code, discountPct, maxUses, usedCount, expiresAt, active) + поля `promoCode`/`discountAmount` в `Order`
- `POST /api/orders/steam/promo` — валидация кода + проверка per-Steam-login uniqueness
- Скидка считается от комиссии (не от полной суммы) — Steam получает полный netAmount
- Защита от абуза: ограничение по `steamLogin` в БД (не по email/IP — Steam логин нельзя создать заново)
- Seeded: `STIPAY10` — 10% от комиссии, max 500 использований, expires 2026-09-01

### UX / валидация
- Steam login input: фильтрация → только `[A-Za-z0-9_\-]`, `spellCheck=false`
- Promo input: фильтрация → только `[A-Za-z0-9]`, uppercase, `spellCheck=false`
- Promo trigger задизейблен пока не верифицирован аккаунт И не выбрана сумма; `title` подсказывает причину
- `onBlur` на Steam input не перезапускает проверку если `verifyState === 'found'`
- Смена суммы после применённого промокода → автосброс промо
- Убрано тройное дублирование: статус-строка "Аккаунт найден" удалена (осталось: зелёная рамка + кнопка "Найден ✓")
- Спиннер только в кнопке верификации (убран из иконки поля)
- Реальный логотип FFP (`/assets/logo-pay-mark.svg`) в Stipay modal вместо placeholder

### i18n
- Новые ключи: `statsLive`, `statsLiveSub`, `promoHintAccount`, `promoHintAmount`, `promoUsedOnAccount`
- Обновлён `stipayModal`: `perk1/2/3`, `promoLabel`, `cta`, `dismiss`, `badge`

## [1.3.0] — 2026-05-19

### Лого и брендинг
- Новый логотип: двойные шевроны >> на фиолетовом фоне (#863bff) — navbar + favicon
- `src/app/icon.svg` — фавиконка подхватывается Next.js App Router автоматически
- `public/assets/logo-pay-mark.svg` и `logo-pay-wordmark.svg` обновлены из design system

### Адаптивная вёрстка
- **Navbar**: ≤1080px скрывает поиск, ≤768px — hamburger + выдвижное мобильное меню (scrim, анимация slideDown, блокировка scroll)
- **Hero (главная)**: переведён в CSS Modules с тремя брейкпоинтами (860 / 560 / 420px); статы адаптируются: колонка → строка → скрыты
- **Каталог сервисов**: карточки переделаны в стиль reorder (лого 40px + имя + категория + CTA "Browse"); `margin-top: auto` на кнопке — выравнивание в сетке

### UX улучшения
- **Steam login**: debounce-проверка 600мс при вводе — не нужно кликать вне поля; onBlur как немедленный фоллбэк
- **Заголовки вкладок**: все страницы переведены через `generateMetadata` + `getTranslations` (были хардкоды RU/EN)

### Страница /help
- FAQ (7 вопросов) через нативный `<details>/<summary>` — без JS
- Contact card → mailto:info@fullfocusclub.ru
- Полный i18n RU/EN, адаптив ≤600px

### i18n
- Добавлены namespace `help` (7 FAQ + контакты)
- `groups.browse` — кнопка в карточках сервисов
- `topup.pageTitle` — отдельный заголовок вкладки для /top-up
- `order.pageTitle` — заголовок вкладки для /orders/[id]

## [1.2.1] — 2026-05-18

### Деплой на VPS
- VPS Timeweb Cloud (147.45.183.250, Ubuntu 24.04, СПб) — nginx + PM2 + Let's Encrypt
- SSL сертификат через DNS challenge (certbot + REG.RU TXT запись)
- nginx: reverse proxy порт 80/443 → Next.js :3000, `/api/` → Fastify :3001
- HTTP → HTTPS редирект
- Удалены AAAA записи REG.RU (мешали Let's Encrypt challenge)

### ForeignPay
- Переключён с тестового токена на боевой — ваучеры и топапы теперь работают
- Steam карточный эквайринг временно недоступен на стороне ForeignPay

### Steam топап
- Карточный метод оплаты задизейблен (бейдж "SOON") до готовности эквайринга

## [1.2.0] — 2026-05-17

### Авторизация (Email OTP)
- Новые модели Prisma: `User`, `Session`, `OtpCode`; поле `Order.userId?`
- `POST /api/auth/send-otp` — 6-значный OTP, 10 минут, invalidates предыдущие
- `POST /api/auth/verify-otp` — создаёт DB-сессию, httpOnly cookie `ffp_session`
- `GET /api/auth/me` — текущий пользователь по cookie
- `POST /api/auth/logout` — удаляет сессию
- `linkGuestOrders` — гостевые заказы по email автоматически привязываются к аккаунту при логине
- Страница `/login` — двухшаговая форма: email → 6-значный код
- `NavbarServer` (server component) + обновлённый `Navbar` — кнопка "Войти" для гостей, аватар + dropdown для залогиненных

### История заказов (`/orders`)
- `GET /api/orders/mine` — список заказов залогиненного пользователя
- `GET /api/orders/by-email` — гостевой поиск по email
- Страница `/orders` — для залогиненных список, для гостей форма поиска
- `OrdersList` — карточки с иконкой типа, статус-бейджем, суммой, датой
- `GuestLookup` — поиск заказов по email с подсказкой войти

### Привязка userId при покупке
- `credentials: 'include'` добавлен в SteamForm и CheckoutForm
- Steam, voucher, topup заказы записывают `userId` если пользователь залогинен

### i18n
- СБП → FPS (Faster Payments System) во всех английских текстах
- Hero section обновлён: "Pay with FPS or card"
- Добавлены ключи: `orders.*`, `login.*`, `topup.minAmount`, кнопки по типу оплаты

### Карта для Steam
- Кнопка оплаты динамически меняется: "Оплатить 500 ₽ через СБП" / "Оплатить 500 ₽ картой"
- Секция "Способ оплаты" использует i18n ключи
- Дисклеймер меняется в зависимости от метода
- Валидация минимальной суммы в custom amount поле (< 100₽ → красная граница + подпись)

### Email (Resend)
- Пакет `resend` установлен, lazy import для dev без API key
- Домен fullfocuspay.ru добавлен в Resend (EU регион), DNS записи настроены
- `RESEND_API_KEY` / `RESEND_FROM` в config

### Инфраструктура
- VPS Timeweb Cloud (147.45.183.250, Ubuntu 24.04, СПб)
- Node.js 22, PostgreSQL 16, PM2, nginx установлены
- БД `ffp` создана, пользователь `ffp` настроен

## [1.0.0] — 2026-05-15

Первый публичный релиз Full Focus Pay.

### Backend (apps/api)

- Fastify + Prisma + PostgreSQL монолит на порту 3001
- Интеграция с keys.foreignpay.ru через Bearer-токен
- `GET /api/groups` — список групп сервисов (110+)
- `GET /api/products` — каталог с фильтрацией по типу и группе
- `GET /api/products/:id` — карточка продукта
- `GET /api/group-form` — динамическая форма топапа для группы
- `POST /api/orders/voucher` — создание заказа на ваучер/ключ
- `POST /api/orders/topup` — создание заказа на топап
- `POST /api/orders/steam` — прямое пополнение Steam (логин + сумма в USD)
- `GET /api/orders/:id` — статус заказа
- `POST /api/orders/:id/check-status` — polling статуса + сохранение ключа при оплате
- `GET /api/orders/:id/result` — результат (ключ/код) для success-страницы
- Prisma-схема: модель Order с полями productType, status, transactionUuid, resultKey

### Frontend (apps/web)

- Next.js 15 App Router, CSS Modules, next-intl (RU/EN)
- Шрифты по брендбуку: Grandis Extended, Magistral, Audiowide — через next/font/local
- **Главная страница** — hero с live-статусом, статистика, список сервисов
- **`/services`** — все 110+ сервисов с поиском, категориями, сортировкой по популярности
- **`/services/[group]`** — список продуктов группы с фильтрами (тип, цена, страна, наличие)
- **`/services/[group]/[productId]`** — страница продукта:
  - Сервис-хедер с логотипом, бейджами, тегами, aside-статистикой
  - Форма оплаты: динамические поля, inline-валидация с auto-scroll, inline ошибки
  - Методы оплаты: СБП (активен), Карта и USDT (coming soon)
  - Summary с разбивкой суммы и ETA-карточкой
- **`/orders/[id]`** — статус заказа с polling, анимацией ожидания, отображением ключа
- **`/orders/[id]/success`** — страница после редиректа с СБП
- Navbar: поиск (Enter → `/services?q=`), account dropdown, переключатель RU/EN
- ScrollToTop при переходе на страницу продукта
