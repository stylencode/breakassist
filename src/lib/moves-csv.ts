import Papa from "papaparse";
import type { Move } from "./types";

export type MoveInput = Omit<Move, "id" | "createdAt" | "updatedAt" | "ownerId">;

const list = (v: string | undefined) =>
  (v ?? "").split("|").map((s) => s.trim()).filter(Boolean);

const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/**
 * Parses the moves CSV (pipe-separated lists inside cells). Names in
 * prerequisites/leadsInto/relatedMoves/variations become slugs when they match a
 * move in the same file; anything else is kept as text.
 */
export function parseMovesCsv(csv: string): { moves: MoveInput[]; errors: string[] } {
  const parsed = Papa.parse<Record<string, string>>(csv.replace(/^﻿/, ""), {
    header: true,
    skipEmptyLines: true,
  });
  const errors = parsed.errors.map((e) => `Row ${(e.row ?? 0) + 2}: ${e.message}`);
  const rows = parsed.data.filter((r) => (r.name ?? "").trim());

  const bySlugOrName = new Map<string, string>();
  for (const r of rows) {
    const slug = (r.slug || slugify(r.name)).trim();
    bySlugOrName.set(r.name.trim().toLowerCase(), slug);
    bySlugOrName.set(slug, slug);
    for (const other of list(r.other_names)) bySlugOrName.set(other.toLowerCase(), slug);
  }
  const link = (names: string[]) => names.map((n) => bySlugOrName.get(n.toLowerCase()) ?? n);

  const moves = rows.map((r): MoveInput => {
    const sources = list(r.sources);
    const credit = sources.find((s) => /^thumbnail:/i.test(s));
    const difficulty = Math.min(5, Math.max(1, parseInt(r.difficulty, 10) || 1));
    return {
      slug: (r.slug || slugify(r.name)).trim(),
      name: r.name.trim(),
      otherNames: list(r.other_names),
      family: (r.family ?? "").trim(),
      difficulty,
      curriculumLevel: (r.curriculum_level ?? "").trim(),
      status: (r.status ?? "").trim().toLowerCase() === "published" ? "published" : "draft",
      description: (r.description ?? "").trim(),
      prerequisites: link(list(r.prerequisites)),
      leadsInto: link(list(r.leads_into)),
      relatedMoves: link(list(r.related_moves)),
      variations: link(list(r.variations)),
      creditedTo: (r.credited_to ?? "").trim(),
      sources: sources.filter((s) => s !== credit),
      clipUrl: (r.clip ?? "").trim(),
      thumbnailUrl: (r.thumbnail ?? "").trim(),
      thumbnailCredit: credit ? credit.replace(/^thumbnail:\s*/i, "") : "",
      howToSteps: list(r.how_to_steps),
      cues: list(r.cues),
      commonMistakes: list(r.common_mistakes),
      safety: (r.safety ?? "").trim(),
      drills: list(r.drills),
      history: (r.history ?? "").trim(),
      reviewNote: (r.review_note ?? "").trim(),
    };
  });
  return { moves, errors };
}
