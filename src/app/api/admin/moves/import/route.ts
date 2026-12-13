import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { parseMovesCsv } from "@/lib/moves-csv";
import { handler, HttpError, requireRole } from "@/lib/server/auth";

/** Upserts moves by slug from a CSV in the same format as moves-researched.csv. */
export const POST = handler<{ csv: string }>(async (_req, caller, body) => {
  requireRole(caller, "admin");
  if (!body.csv) throw new HttpError(400, "Choose a CSV file.");
  const { moves, errors } = parseMovesCsv(body.csv);
  if (!moves.length) throw new HttpError(400, errors[0] ?? "No moves found in that file.");
  const db = adminDb();
  const existing = new Set((await db.collection("moves").select().get()).docs.map((d) => d.id));
  const writer = db.bulkWriter();
  for (const m of moves) {
    const ref = db.doc(`moves/${m.slug}`);
    const isNew = !existing.has(m.slug);
    writer.set(
      ref,
      { ...m, updatedAt: FieldValue.serverTimestamp(), ...(isNew ? { createdAt: FieldValue.serverTimestamp(), ownerId: null } : {}) },
      { merge: true },
    );
  }
  await writer.close();
  const created = moves.filter((m) => !existing.has(m.slug)).length;
  return { imported: moves.length, created, updated: moves.length - created, errors };
});
