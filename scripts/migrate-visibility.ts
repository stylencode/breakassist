/**
 * One-off: give every program without a visibility field visibility "everyone" (and visibleTo,
 * pre-filled with dancers currently on the program). Safe to run again.
 *   npm run migrate:visibility
 */
import { FieldValue } from "firebase-admin/firestore";
import { db } from "./admin";

async function main() {
  const programs = await db.collection("programs").get();
  let changed = 0;
  for (const p of programs.docs) {
    const update: Record<string, unknown> = {};
    if (!p.get("visibility")) update.visibility = "everyone";
    const enrolled = (await db.collection("users").where("currentProgramId", "==", p.id).select().get()).docs.map((d) => d.id);
    if (!Array.isArray(p.get("visibleTo"))) update.visibleTo = enrolled;
    else if (enrolled.length) update.visibleTo = FieldValue.arrayUnion(...enrolled);
    if (Object.keys(update).length) {
      await p.ref.update(update);
      changed++;
    }
    console.log(`${p.get("title")}: ${update.visibility ? "set to everyone" : `kept ${p.get("visibility")}`}, ${enrolled.length} enrolled`);
  }
  console.log(`Done: ${changed} of ${programs.size} programs updated.`);
}
main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
