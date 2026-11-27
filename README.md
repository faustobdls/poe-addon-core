# poe-addon-core

Game-agnostic code shared by two overlay forks, so it is written once:

- **Awakened PoE Trade** fork (Path of Exile 1)
- **Exiled Exchange 2** fork (Path of Exile 2)

What lives here (read `Client.txt`, no memory reading, no input automation):

| File | Purpose |
|------|---------|
| `config.ts` | `config.addon` types, defaults, `ensureAddonConfig`, `addonNeedsClientLog` |
| `access.ts` | `addonConfig()`: reads `AppConfig().addon` from the host app |
| `playtime-parse.ts`, `playtime-state.ts` | `/played` and `/age` clock (PoE 1 and PoE 2 login servers) |
| `deaths-parse.ts`, `deaths-state.ts` | death counter and level/class tracking |
| `debug.ts` | diagnostics shown in the settings tab |

What stays in each fork: the widgets (`.vue`), the settings page, texts/i18n, the campaign
data and the few hooks into upstream files (see `docs/SYNC.md` in the forks).

## How a fork uses it

Mounted as a git submodule at `renderer/src/web/addon-core` and imported as
`@/web/addon-core/<file>`. It needs `vue` and the host's `@/web/Config` (`AppConfig()`).

Code style is Prettier defaults (double quotes, semicolons). Forks that lint differently
must exclude this folder.

## Credits

Built for and from: Awakened PoE Trade (SnosMe, MIT), Exiled Exchange 2 (Kvan7, MIT),
exile-leveling (HeartofPhos, MIT). See `CREDITS.md` in the forks. Path of Exile is a
trademark of Grinding Gear Games; this project is not affiliated with it.

## License

MIT, see `LICENSE`.
