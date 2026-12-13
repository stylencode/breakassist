/**
 * Seeds (upserts) the move library from a CSV.
 *
 *   npm run seed:moves                                  # data/moves-researched.csv, keeps thebreaks.org image URLs
 *   npm run seed:moves -- --media-dir ~/development/breakassist-assets/moves   # uploads local images to Storage
 *   npm run seed:moves -- --csv other.csv --dry-run
 *
 * With --media-dir, a file named <slug>.gif/.jpg/.png is uploaded to content/moves/<slug>/thumb.<ext>
 * and the move's thumbnailUrl points at it. The image credit line is kept either way.
 */
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { FieldValue } from "firebase-admin/firestore";
import { parseMovesCsv } from "../src/lib/moves-csv";
import { bucket, db, projectId, usingEmulators } from "./admin";

const args = process.argv.slice(2);
const arg = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const csvPath = arg("--csv") ?? "data/moves-researched.csv";
const mediaDir = arg("--media-dir")?.replace(/^~/, os.homedir());
const dryRun = args.includes("--dry-run");

const MIME: Record<string, string> = { gif: "image/gif", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };

async function upload(slug: string): Promise<string | null> {
  if (!mediaDir) return null;
  for (const ext of Object.keys(MIME)) {
    const file = path.join(mediaDir, `${slug}.${ext}`);
    if (!existsSync(file)) continue;
    const dest = `content/moves/${slug}/thumb.${ext}`;
    const token = randomUUID();
    await bucket().file(dest).save(readFileSync(file), {
      contentType: MIME[ext],
      metadata: { cacheControl: "public, max-age=31536000", metadata: { firebaseStorageDownloadTokens: token } },
    });
    const host = usingEmulators ? `http://${process.env.FIREBASE_STORAGE_EMULATOR_HOST}` : "https://firebasestorage.googleapis.com";
    return `${host}/v0/b/${bucket().name}/o/${encodeURIComponent(dest)}?alt=media&token=${token}`;
  }
  return null;
}

async function main() {
  const { moves, errors } = parseMovesCsv(readFileSync(csvPath, "utf8"));
  errors.forEach((e) => console.warn("CSV:", e));
  console.log(`${moves.length} moves in ${csvPath} → project ${projectId}${usingEmulators ? " (emulators)" : ""}${dryRun ? " [dry run]" : ""}`);
  const existing = new Set((await db.collection("moves").select().get()).docs.map((d) => d.id));
  let uploaded = 0;
  const writer = db.bulkWriter();
  for (const m of moves) {
    const url = dryRun ? null : await upload(m.slug);
    if (url) uploaded++;
    const isNew = !existing.has(m.slug);
    if (!dryRun) {
      writer.set(
        db.doc(`moves/${m.slug}`),
        { ...m, ...(url ? { thumbnailUrl: url } : {}), updatedAt: FieldValue.serverTimestamp(), ...(isNew ? { createdAt: FieldValue.serverTimestamp(), ownerId: null } : {}) },
        { merge: true },
      );
    }
  }
  await writer.close();
  const created = moves.filter((m) => !existing.has(m.slug)).length;
  console.log(`Done: ${created} new, ${moves.length - created} updated${mediaDir ? `, ${uploaded} images uploaded from ${mediaDir}` : ""}.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
