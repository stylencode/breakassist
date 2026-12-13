// No 0/O/1/I/L so codes are easy to read aloud and type.
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

export function generateInviteCode(random: () => number = Math.random): string {
  let s = "";
  for (let i = 0; i < 4; i++) s += ALPHABET[Math.floor(random() * ALPHABET.length)];
  return `BRK-${s}`;
}

/** Accepts "brk4q7x", "BRK-4Q7X", "4q7x" and returns "BRK-4Q7X", or null. */
export function normalizeInviteCode(input: string): string | null {
  const raw = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const body = raw.startsWith("BRK") ? raw.slice(3) : raw;
  if (body.length !== 4) return null;
  return `BRK-${body}`;
}
