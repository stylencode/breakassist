import type { Program } from "./types";

/** Built-in covers for the starter programs, used until a coach uploads their own. */
const DEFAULT_COVERS: Record<string, string> = {
  "starter-101": "/images/programs/starter-101.jpg",
  "starter-201": "/images/programs/starter-201.jpg",
};

export function programCover(p: Pick<Program, "id" | "coverUrl">): string | null {
  return p.coverUrl || DEFAULT_COVERS[p.id] || null;
}
