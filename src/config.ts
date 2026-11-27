// Addon settings (campaign guide, play time, death counter).
// Lives under `config.addon` so it never collides with upstream config keys.

// UI language: 'game' follows the game language chosen in the General tab.
export type UiLanguage = "game" | "en" | "pt-BR";
// Language of the campaign guide instructions (used by the PoE 1 guide; PoE 2 ignores it).
export type HelperLanguage = "en" | "pt-BR";

export interface AddonConfig {
  uiLanguage: UiLanguage;
  campaign: { enabled: boolean; scale: number; language: HelperLanguage };
  playtime: { enabled: boolean; scale: number; showAge: boolean };
  deaths: { enabled: boolean; scale: number; character: string };
}

export const defaultAddonConfig = (): AddonConfig => ({
  uiLanguage: "game",
  campaign: { enabled: true, scale: 1, language: "en" },
  playtime: { enabled: true, scale: 1, showAge: true },
  deaths: { enabled: true, scale: 1, character: "" },
});

export const SCALE_MIN = 0.6;
export const SCALE_MAX = 2;

export function clampScale(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(SCALE_MAX, Math.max(SCALE_MIN, n)) : 1;
}

// Fills in anything missing (new settings added in later versions, or a
// config saved before this addon existed) without touching what is set.
export function ensureAddonConfig(config: {
  addon?: Partial<AddonConfig>;
}): AddonConfig {
  const defaults = defaultAddonConfig();
  const saved = config.addon ?? {};
  const merged: AddonConfig = {
    uiLanguage: saved.uiLanguage ?? defaults.uiLanguage,
    campaign: { ...defaults.campaign, ...saved.campaign },
    playtime: { ...defaults.playtime, ...saved.playtime },
    deaths: { ...defaults.deaths, ...saved.deaths },
  };
  merged.campaign.scale = clampScale(merged.campaign.scale);
  merged.playtime.scale = clampScale(merged.playtime.scale);
  merged.deaths.scale = clampScale(merged.deaths.scale);
  config.addon = merged;
  return merged;
}

// The addon widgets work from the game log (Client.txt). Exiled Exchange 2 only reads it
// when "Read client log" is on, so the host reads it too whenever any widget is enabled.
export function addonNeedsClientLog(addon: AddonConfig): boolean {
  return (
    addon.campaign.enabled || addon.playtime.enabled || addon.deaths.enabled
  );
}
