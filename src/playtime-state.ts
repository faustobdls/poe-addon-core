import { computed, ref } from "vue";
import { parsePlaytimeLine } from "./playtime-parse";
import { noteEvent } from "./debug";

// Addon module: live "time played" and "character age".
//
// The game only tells us these when the player types /played or /age. We take that value
// as a baseline and keep counting in real time:
//  - age:    wall-clock time since creation, so we only remember the creation timestamp.
//  - played: only grows while the character is in game. It pauses when the game goes back to
//            the character selection screen and resumes on the next area.
//
// Known limits: the log has no character name, so the numbers belong to whichever character
// ran /played last. Closing the game window does not write anything to the log, so the counter
// keeps running until the next /played.

const STORAGE_KEY = "playtime-v1";

interface Stored {
  /** seconds played at the moment it was stored */
  playedSeconds: number | null;
  creationMs: number | null;
}

function load(): Stored {
  try {
    const parsed = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? "null",
    ) as Partial<Stored> | null;
    return {
      playedSeconds:
        typeof parsed?.playedSeconds === "number" ? parsed.playedSeconds : null,
      creationMs:
        typeof parsed?.creationMs === "number" ? parsed.creationMs : null,
    };
  } catch {
    return { playedSeconds: null, creationMs: null };
  }
}

const stored = load();

const now = ref(Date.now());
const playedBase = ref<number | null>(stored.playedSeconds);
const syncedAt = ref(Date.now());
/** After an app restart we do not know if the game is still running: wait for the next area. */
export const running = ref(false);
const creationMs = ref<number | null>(stored.creationMs);

export const playedSeconds = computed<number | null>(() => {
  if (playedBase.value === null) return null;
  return (
    playedBase.value + (running.value ? (now.value - syncedAt.value) / 1000 : 0)
  );
});

export const ageSeconds = computed<number | null>(() => {
  if (creationMs.value === null) return null;
  return (now.value - creationMs.value) / 1000;
});

function persist() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        playedSeconds: playedSeconds.value,
        creationMs: creationMs.value,
      } satisfies Stored),
    );
  } catch {}
}

let ticker: ReturnType<typeof setInterval> | null = null;
let ticksSincePersist = 0;

/** Starts the 1 second clock (once). */
export function startPlaytimeClock() {
  if (ticker !== null) return;
  ticker = setInterval(() => {
    now.value = Date.now();
    if (running.value && ++ticksSincePersist >= 10) {
      ticksSincePersist = 0;
      persist();
    }
  }, 1000);
}

function pause() {
  if (running.value) {
    playedBase.value = playedSeconds.value;
    running.value = false;
    persist();
  }
}

export function handlePlaytimeLine(line: string) {
  const event = parsePlaytimeLine(line);
  if (!event) return;

  noteEvent(`playtime: ${event.type}`);
  const t = Date.now();
  now.value = t;
  switch (event.type) {
    case "played":
      playedBase.value = event.seconds;
      syncedAt.value = t;
      running.value = true;
      persist();
      break;
    case "age":
      creationMs.value = t - event.seconds * 1000;
      persist();
      break;
    case "logout":
      pause();
      break;
    case "in-game":
      if (playedBase.value !== null && !running.value) {
        syncedAt.value = t;
        running.value = true;
      }
      break;
  }
}

export function resetPlaytime() {
  playedBase.value = null;
  creationMs.value = null;
  running.value = false;
  persist();
}
