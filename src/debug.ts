import { reactive } from "vue";

// Diagnostics for the addon widgets: what the renderer actually received from the
// game log and what each tracker understood. Shown in Settings -> Counters.

const MAX_ITEMS = 12;

export const addonDebug = reactive({
  startedAt: Date.now(),
  lines: 0,
  lastLineAt: 0,
  lastLine: "",
  events: [] as string[],
  errors: [] as string[],
});

function push(list: string[], text: string) {
  const stamp = new Date().toLocaleTimeString();
  list.unshift(`${stamp}  ${text}`);
  if (list.length > MAX_ITEMS) list.length = MAX_ITEMS;
}

export function noteLine(line: string) {
  addonDebug.lines += 1;
  addonDebug.lastLineAt = Date.now();
  addonDebug.lastLine = line.slice(0, 200);
}

/** A tracker understood something (e.g. "death: Hero", "played: 3720s"). */
export function noteEvent(text: string) {
  push(addonDebug.events, text);
}

export function noteError(source: string, error: unknown) {
  push(addonDebug.errors, `${source}: ${String(error)}`);
}
