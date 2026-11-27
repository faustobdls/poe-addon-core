// Addon module: parsing of the /played and /age answers written to Client.txt.
//
//   : You have played for 1 hour, 12 minutes, and 3 seconds.
//   : Your character was created 1 hour, 12 minutes, and 36 seconds ago.
//
// Only the English client is known (units can be singular or plural, and zero units
// may be left out), so the duration is read as a list of "<number> <unit>" pairs.

const PLAYED_RE = /\] : You have played for (?<time>.+?)\.\s*$/;
const AGE_RE = /\] : Your character was created (?<time>.+?) ago\.\s*$/;
// "Async connecting to sao.login.pathofexile.com:20492": written when the game starts and
// every time it goes back to the character selection screen.
const LOGIN_SERVER_RE =
  /\] Async connecting to [a-z0-9.-]*login\.pathofexile2?\.com/i;
const AREA_GENERATED_RE = /\] Generating level \d+ area "/;

const UNIT_SECONDS: Record<string, number> = {
  second: 1,
  minute: 60,
  hour: 3600,
  day: 86400,
  week: 7 * 86400,
  month: 30 * 86400,
  year: 365 * 86400,
};

/** "1 hour, 12 minutes, and 3 seconds" -> 4323. Returns null if no duration was found. */
export function parseDuration(text: string): number | null {
  let total = 0;
  let found = false;
  for (const m of text.matchAll(
    /(\d+)\s+(year|month|week|day|hour|minute|second)s?\b/gi,
  )) {
    total += Number(m[1]) * UNIT_SECONDS[m[2].toLowerCase()];
    found = true;
  }
  return found ? total : null;
}

export type PlaytimeEvent =
  | { type: "played"; seconds: number }
  | { type: "age"; seconds: number }
  | { type: "logout" }
  | { type: "in-game" };

export function parsePlaytimeLine(line: string): PlaytimeEvent | null {
  let m = line.match(PLAYED_RE);
  if (m) {
    const seconds = parseDuration(m.groups!.time);
    return seconds === null ? null : { type: "played", seconds };
  }
  m = line.match(AGE_RE);
  if (m) {
    const seconds = parseDuration(m.groups!.time);
    return seconds === null ? null : { type: "age", seconds };
  }
  if (LOGIN_SERVER_RE.test(line)) return { type: "logout" };
  if (AREA_GENERATED_RE.test(line)) return { type: "in-game" };
  return null;
}

/** 4323 -> "1:12:03" */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${h}:${mm}:${ss}`;
}

/** 100000 -> "1d 3h 46m". Used for long durations such as the character age. */
export function formatLong(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  if (s < 86400) return formatClock(s);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${d}d ${h}h ${m}m`;
}
