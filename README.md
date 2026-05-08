# MathClass (шаблон MVP)

Сделан каркас всех страниц и переходов:
- вход/регистрация
- верификация email + заявка
- главная
- голосование
- модератор / старший модератор
- лидерборд
- блокировка по device fingerprint

## ВАЖНО ПО БЕЗОПАСНОСТИ

Нельзя безопасно хранить пароли пользователей в Firestore в открытом виде с чисто клиентской проверкой.
Рекомендуется:
1. Использовать Firebase Authentication (email/password) для логина.
2. Firestore хранит только профиль/роль/верификации.
3. Отправка кода на почту и чтение `Assets/Bot` — только через Cloud Functions (сервер), никогда не из браузера.

## Пошагово в Firebase

1. Создать Web app (у вас уже создан).
2. Включить Authentication -> Email/Password.
3. В Firestore создать коллекции:
   - `users` (doc id = email или uid)
   - `leaderboard`
   - `leaderboardresults`
   - `blocked`
   - `verificationRequests` (рекомендуется отдельная)
4. В `Assets/Bot` положить поля:
   - `address`
   - `password`
   Доступ только для Cloud Functions.
5. Деплой правил из `firestore.rules`.
6. Поднять Cloud Functions:
   - `sendVerificationCode(email)` генерирует 6-значный код, пишет hash в `emailCodes`, отправляет письмо через SMTP mail.ru
   - `confirmCode(email, code)` сверяет code/hash и ставит `users.emailChecked=true`
7. Добавить планировщик/триггер перерасчета `leaderboardresults` после новых подтвержденных таблиц.

## Локальный запуск

Откройте `index.html` через любой статический сервер (например, `python3 -m http.server`).
