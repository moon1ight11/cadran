# Как выпустить релиз

Релиз собирается автоматически в GitHub Actions: вы ставите тег — CI собирает бандл и публикует Release.
Вручную собирать ничего не нужно, но версии надо обновить до пуша тега.

Репозиторий: `moon1ight11/cadran`, ветка по умолчанию — `master`.

## 1. Что проверить перед релизом

```bash
npm install
npm run build                                          
cargo check --manifest-path src-tauri/Cargo.toml       
```

Те же проверки дублирует `.github/workflows/ci.yml` на каждый push в `master`.

## 2. Обновить версию (3 файла)

| Файл | Поле |
|---|---|
| `package.json` | `"version"` |
| `src-tauri/Cargo.toml` | `version` в `[package]` |
| `src-tauri/tauri.conf.json` | `"version"` |

```bash
npm version 0.3.0 --no-git-tag-version
```

Затем вручную поправьте `src-tauri/Cargo.toml` и `src-tauri/tauri.conf.json`
и пересоберите `Cargo.lock` (`cargo check`).

> Workflow `release.yml` **упадёт**, если версия в `package.json` / `tauri.conf.json`
> не совпадает с тегом. Это защита от релиза с «неправильной» версией.

## 3. Обновить CHANGELOG

В `CHANGELOG.md` переименуйте `## [Unreleased]` в `## [0.3.0] — ГГГГ-ММ-ДД`
и добавьте сверху пустую секцию `## [Unreleased]`.

Именно эта секция попадёт в тело GitHub Release: `scripts/release-notes.mjs` вырезает
её по номеру версии. Проверить локально:

```bash
node scripts/release-notes.mjs v0.3.0
```

## 4. Коммит и тег

```bash
git add -A
git commit -m "chore: release 0.3.0"
git push origin master
git tag v0.3.0
git push origin v0.3.0
```

Пуш тега запускает `.github/workflows/release.yml`:

1. `npm ci`, проверка версий, сборка заметок;
2. `npm run tauri build` (Windows: `.msi` + NSIS `.exe`);
3. `gh release create` с артефактами и заметками из changelog.

Прогресс — во вкладке **Actions**. Через несколько минут релиз появится в
`https://github.com/moon1ight11/cadran/releases`.

## 5. Проверка после релиза

- Скачать `.msi` из свежего релиза, установить на чистую машину.
- Обновиться со старой версии: данные в `cadran.db` должны сохраниться (миграции идемпотентны).
- В приложении: **Настройки → Обновления → Проверить обновления** — должна определиться новая версия.
- Проверить, что тело релиза читаемое (оно же показывается в приложении).

## Локальная сборка (если нужно без релиза)

```bash
npm run tauri build
```

Артефакты: `src-tauri/target/release/bundle/msi/*.msi`, `.../nsis/*.exe`.

## Если релиз сломался

1. Открыть упавший run в Actions, посмотреть шаг.
2. Исправить, затем удалить тег и поставить заново:

```bash
git tag -d v0.3.0
git push origin :refs/tags/v0.3.0
# после фикса
git tag v0.3.0 && git push origin v0.3.0
```

Если релиз уже создан с ошибкой — отредактируйте его в GitHub UI или
`gh release edit v0.3.0 --notes-file release-notes.md`.

## Про авто-обновление

`tauri-plugin-updater` пока не используется: приложение только сообщает о новой версии и открывает
страницу релиза. Для полноценного авто-апдейта понадобятся ключ подписи Tauri, `plugins.updater`
в `tauri.conf.json` и `latest.json` в релизе.

## Требования к репозиторию

- Проверка обновлений в приложении ходит в `https://api.github.com/repos/moon1ight11/cadran/releases/latest`
  **анонимно**, поэтому для работающих уведомлений репозиторий должен быть публичным.
- Тег должен начинаться с `v` (`v0.3.0`) — версия вычисляется из `tag_name`; `release-notes.mjs`
  ищет секцию `## [0.3.0]` (без `v`).
