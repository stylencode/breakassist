/**
 * One-off: give programs created before the Visibility setting `visibility: "everyone"`,
 * so they keep showing for all dancers.
 *   npm run migrate:visibility
 */
import { db } from "./admin";

async function main() {
  const snap = await db.collection("programs").get();
  let n = 0;
  for (const d of snap.docs) {
    if (!d.get("visibility")) {
      await d.ref.update({ visibility: "everyone" });
      n++;
    }
  }
  console.log(`Programs: ${snap.size}, set to visible for everyone: ${n}`);
}
main().then(() => process.exit(0), (e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
