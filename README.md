# ТЕЛЕФОНЫ — запуск
Нужен Node.js ≥ 22.5 (встроенный node:sqlite).
1. `npm install && npm start` — сервер на :3000, игра по http://localhost:3000
2. В консоли при первом старте печатается ОДНОРАЗОВЫЙ КОД ВЛАДЕЛЬЦА. Зарегистрируйтесь → «Аккаунт» → введите код → появится админ-панель. Ник не даёт прав.
3. Хостинг (Render/Railway/Fly): Node 22+, команда `npm start`, подключите постоянный диск и задайте `DB_PATH=/data/game.db`. GitHub Pages не подходит.
4. APK: в `client/config.js` укажите публичный URL сервера; затем `npm i`, `npx cap add android`, `npx cap sync android`, `cd android && ./gradlew assembleDebug` (APK) / `./gradlew bundleRelease` (AAB, нужна подпись). Нужны JDK 17 и Android SDK.
5. Обновление: `git push` → хостинг пересоберёт сервер; для APK повторить `cap sync` и сборку.
