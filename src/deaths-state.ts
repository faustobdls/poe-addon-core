import { ref, computed } from "vue";
import { parseDeathLine } from "./deaths-parse";
import { addonConfig } from "./access";
import { noteEvent } from "./debug";

// Death counts per character name, kept in localStorage.
// Whose deaths count: the character name set in the settings or, when that is
// empty, the first character seen in a death / level-up line since the app
// started (in a party this can be someone else: set the name in the settings).

const STORAGE_KEY = "deaths-v1";

interface CharacterStats {
  deaths: number;
  className?: string;
  level?: number;
}

function load(): Record<string, CharacterStats> {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    return raw && typeof raw === "object" ? raw : {};
  } catch {
    return {};
  }
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats.value));
  } catch {
    /* storage unavailable: counting still works for this session */
  }
}

const stats = ref<Record<string, CharacterStats>>(load());
const detectedName = ref<string | null>(null);

// Settings take priority, then what was detected from the log.
export const trackedName = computed(() => {
  const configured = addonConfig().deaths.character.trim();
  return configured || detectedName.value;
});

export const trackedStats = computed<CharacterStats | null>(() => {
  const name = trackedName.value;
  return name ? (stats.value[name] ?? { deaths: 0 }) : null;
});

export function handleDeathLine(line: string) {
  if (!line.includes(" has been slain.") && !line.includes(") is now level "))
    return;
  const event = parseDeathLine(line);
  if (!event) return;

  if (!trackedName.value) {
    detectedName.value = event.name;
  }
  noteEvent(
    `${event.type}: ${event.name} (tracking ${trackedName.value ?? "nobody"})`,
  );
  if (event.name !== trackedName.value) return;

  const entry =
    stats.value[event.name] ?? (stats.value[event.name] = { deaths: 0 });
  if (event.type === "death") {
    entry.deaths += 1;
  } else {
    entry.className = event.className;
    entry.level = event.level;
  }
  save();
}

export function resetDeaths() {
  const name = trackedName.value;
  if (!name) return;
  stats.value[name] = { ...stats.value[name], deaths: 0 };
  save();
}

export function addDeath(delta: 1 | -1) {
  const name = trackedName.value;
  if (!name) return;
  const entry = stats.value[name] ?? (stats.value[name] = { deaths: 0 });
  entry.deaths = Math.max(0, entry.deaths + delta);
  save();
}
