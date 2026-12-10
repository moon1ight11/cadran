# Cadran

**Cadran** — настольное приложение для коллекционеров наручных и карманных часов: каталог коллекции, вишлист и печать карточек для шкатулки.

> Скриншоты будут добавлены в `docs/screenshots/` после первого публичного релиза.

## Возможности

- **Коллекция** — карточки часов: фото, бренд (в т. ч. коллаборации), страна, модель, год, статус `оригинал/реплика`, произвольные характеристики. Поиск по модели, бренду, году и характеристикам.
- **Вишлист** — что хочется купить: название, фото, несколько вариантов «где и за сколько», комментарий.
- **Печать карточек** — векторная вёрстка под бумагу: пресеты размеров в миллиметрах (по умолчанию 45×90 мм), 4/6/9 карточек на листе A4, рукописный шрифт Excalifont, логотипы брендов и флаги стран.
- **Справочники** — бренды и страны с SVG-логотипами и флагами (`src/data/*.json` + `public/`).
- **Резервные копии** — полный экспорт/импорт JSON (включая фото в base64) и обмен с Excel.
- **Обновления** — проверка новых версий через GitHub Releases (Настройки → Обновления).
- Локальные данные, без облака и аккаунтов.

## Стек

- [Tauri 2](https://tauri.app/) (Rust) + [React 19](https://react.dev/) + TypeScript + [Vite](https://vite.dev/)
- SQLite через `@tauri-apps/plugin-sql`
- `xlsx` для обмена с Excel, `react-easy-crop` для кадрирования фото

## Быстрый старт

```bash
npm install
npm run tauri dev
```

Требования: Node.js 20+, Rust (stable), WebView2 (Windows), системные зависимости Tauri для вашей ОС.

## Сборка и релиз

```bash
npm run tauri build
```

Артефакты: `src-tauri/target/release/bundle/` (`.msi`/`.exe`, `.dmg`, `.deb`/`.AppImage` — зависит от ОС).

Пошаговая инструкция (bump версии, тег, GitHub Release, чек-лист) — в [docs/RELEASING.md](./docs/RELEASING.md). История изменений — [CHANGELOG.md](./CHANGELOG.md).

## Где лежат данные

SQLite-база `cadran.db` в каталоге приложения:

| ОС | Путь |
|---|---|
| Windows | `%APPDATA%\com.fedor.cadran\cadran.db` |
| macOS | `~/Library/Application Support/com.fedor.cadran/cadran.db` |
| Linux | `~/.local/share/com.fedor.cadran/cadran.db` |

Перед экспериментами делайте бэкап: **Настройки → Бэкап данных (JSON)**.

## Справочники и ассеты

| Что | Куда класть | Формат |
|---|---|---|
| Логотипы брендов | `public/brands/<id>.svg` | SVG, `id` — из `src/data/brands.json` |
| Флаги стран | `public/flags/<id>.svg` | SVG, `id` — из `src/data/countries.json` |
| Шрифты | `public/fonts/` | WOFF2 |

Отсутствующая картинка просто не отображается — приложение работает и без неё.

### Логотипы брендов (`public/brands/`)

```
casio.svg  swatch.svg  rolex.svg   seiko.svg  citizen.svg
orient.svg tissot.svg  omega.svg   molnia.svg raketa.svg  vostok.svg
```

Источник: Wikimedia Commons (`https://commons.wikimedia.org/wiki/Special:FilePath/<Имя файла>.svg`),
пропорции произвольные — внутри карточки логотип вписывается в рамку.

### Флаги стран (`public/flags/`)

```
jp.svg  ch.svg  ru.svg  su.svg  de.svg  fr.svg  us.svg  gb.svg  cn.svg  hk.svg
```

Источник: [lipis/flag-icons](https://github.com/lipis/flag-icons) (`flags/4x3/<id>.svg`), кроме
`su.svg` (СССР) — его берём с Wikimedia Commons (`Flag of the Soviet Union.svg`).

Чтобы добавить бренд или страну: положите SVG с нужным именем и добавьте запись
`{ "id", "name", "svg" }` в `src/data/brands.json` / `src/data/countries.json`.

### Иконки приложения

Исходник — `src-tauri/icons/icon.svg`. Пересборка набора:

```bash
npm run icons   # SVG → 1024 PNG → tauri icon (png/ico/icns)
```

## CI/CD

| Workflow | Триггер | Что делает |
|---|---|---|
| `.github/workflows/ci.yml` | push и PR в `master` | `npm ci`, `npm run build` (tsc + vite), `cargo check` |
| `.github/workflows/release.yml` | тег `v*` | проверяет совпадение версии с тегом, собирает бандл, публикует GitHub Release с заметками из `CHANGELOG.md` |

Релиз выпускается тегом — подробности в [docs/RELEASING.md](./docs/RELEASING.md).

## Лицензии ассетов

- **Excalifont** — SIL OFL 1.1, © Excalidraw ([текст лицензии](./public/fonts/LICENSE-Excalifont.txt)).
- **Caveat** — SIL OFL 1.1 (резервный шрифт).
- **Флаги** — [lipis/flag-icons](https://github.com/lipis/flag-icons), MIT.
- **Логотипы брендов** — товарные знаки правообладателей, взяты с Wikimedia Commons для личного некоммерческого использования.

## Структура проекта

```
src/
  components/   формы, карточки, загрузчик фото, тосты, проверка обновлений
  data/         справочники брендов и стран
  lib/          работа с БД, справочниками, печатью, GitHub-релизами
  pages/        Коллекция, Вишлист, Настройки
src-tauri/      Rust-часть, конфиг и иконки
public/         бренды, флаги, шрифты, логотип
```

История изменений — [CHANGELOG.md](./CHANGELOG.md), процесс релиза — [docs/RELEASING.md](./docs/RELEASING.md).
