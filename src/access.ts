import { AppConfig } from "@/web/Config";
import type { AddonConfig } from "./config";

// Contract with the host app (Awakened PoE Trade / Exiled Exchange 2): both expose
// `AppConfig()` from "@/web/Config" and keep our settings under `config.addon`.
export function addonConfig(): AddonConfig {
  return AppConfig().addon;
}
