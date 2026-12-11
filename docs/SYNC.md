# Keeping the forks in sync with upstream

Two forks share this core:

| Fork | Game | Branch | Upstream remote / branch |
|------|------|--------|--------------------------|
| `faustobdls/awakened-poe-trade` | PoE 1 | `master` | `origin` = SnosMe/awakened-poe-trade, `master` |
| `faustobdls/awakened-poe-trade` | PoE 2 | `poe2` | `ee2` = Kvan7/Exiled-Exchange-2, `master` (also tracked as branch `poe2-base`) |

(Both live in the same GitHub repository, as different branches, because Exiled Exchange 2
is itself a fork of Awakened PoE Trade and GitHub allows one fork per network.)

## Update from upstream

From the fork root, on the right branch:

```powershell
.\renderer\src\web\addon-core\tools\sync-upstream.ps1 -Remote origin -Upstream master -DryRun   # PoE 1: how far behind?
.\renderer\src\web\addon-core\tools\sync-upstream.ps1 -Remote origin -Upstream master            # PoE 1: merge + checks
.\renderer\src\web\addon-core\tools\sync-upstream.ps1 -Remote ee2    -Upstream master            # PoE 2
```

It refuses to run with uncommitted changes, fetches, shows which of the files we hook
into changed upstream, merges, updates the submodule, then runs typecheck and lint.

## Where a conflict can happen: the hooks

Our code lives in its own folders, so a merge can only conflict in these small edits to
upstream files. If one conflicts, re-apply the few lines described here.

| File (both forks unless noted) | What we add |
|--------------------------------|-------------|
| `renderer/src/web/Config.ts` | `addon` key in `Config`/`defaultConfig`; create missing addon widgets and call `ensureAddonConfig` in `upgradeConfig`; `readClientLog: config.readClientLog \|\| addonNeedsClientLog(config.addon)` (PoE 2) |
| `renderer/src/web/overlay/widget-registry.ts` | register the addon widgets |
| `renderer/src/web/overlay/OverlayWindow.vue` | feed each game-log line to the addon trackers (each in try/catch) |
| `renderer/src/web/settings/SettingsWindow.vue` | add the addon settings tab |
| `renderer/src/main.ts` (PoE 1) | UI language independent from the game language |
| `main/src/host-files/GameLogWatcher.ts` (PoE 2) | newest `Client.txt` when several installs exist |
| `main/src/server.ts`, `renderer/vite.config.mts` (PoE 1) | `/campaign` route and dev proxy |
| `main/electron-builder.yml` (PoE 2) | own app id/name, updater points at the fork |
| `renderer/eslint.config.mjs` (PoE 1) | ignore the core folder (it uses Prettier style) |
| `renderer/specs/vitest.setup.ts` (PoE 2) | `addon` in the config mock |

## Changing the core

1. Edit in `poe-addon-core` (this folder is a git submodule of each fork), commit there and push.
2. In each fork: `git add renderer/src/web/addon-core`, commit ("update core"), push.
3. Test both forks (`npx vue-tsc --noEmit`, `npx eslint src`, and `npx vitest run` for PoE 2).

Cloning a fork: `git clone --recurse-submodules <fork>` (or `git submodule update --init`).

## What upstream can break

- **Log format** (Client.txt lines): our parsers are in `src/*-parse.ts`; the PoE 2 tests in
  the PoE 2 fork (`renderer/specs/web/addon.test.ts`) fail first.
- **`AppConfig()` / `@/web/Config`**: the core imports it from the host (see `src/access.ts`).
- **Area data** (PoE 2): rebuild with `node tools/build-poe2-areas.mjs` after a game patch.

## Releasing

Both apps ship together in [Super PoE Tools](https://github.com/faustobdls/super-poe-tools).
After pushing a fork, update its commit in `apps.json` there and push a new `v*` tag.
