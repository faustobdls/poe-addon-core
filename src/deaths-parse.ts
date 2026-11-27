// Addon module: death counter, read from Client.txt.
//
// Lines written by the game (always right after "] : ", unlike chat lines which
// start with "#", "$", "@" or "%" followed by the sender name):
//   ... [INFO Client 1] : Name has been slain.
//   ... [INFO Client 1] : Name (Inquisitor) is now level 68
//
// The log never says which character is the player's own, so the caller decides
// whose deaths to count (see deaths-state.ts).

export type DeathEvent =
  | { type: "death"; name: string }
  | { type: "level"; name: string; className: string; level: number };

const SLAIN_RE = /\] : (?<name>[^\s:]+) has been slain\.\s*$/;
const LEVEL_RE =
  /\] : (?<name>[^\s:]+) \((?<cls>[^)]+)\) is now level (?<level>\d+)\s*$/;

export function parseDeathLine(line: string): DeathEvent | null {
  const slain = line.match(SLAIN_RE);
  if (slain) {
    return { type: "death", name: slain.groups!.name };
  }
  const level = line.match(LEVEL_RE);
  if (level) {
    return {
      type: "level",
      name: level.groups!.name,
      className: level.groups!.cls,
      level: Number(level.groups!.level),
    };
  }
  return null;
}
