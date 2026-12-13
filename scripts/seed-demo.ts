/**
 * Optional starter content: two programs (Breaking 101, Breaking 201) built from seeded moves,
 * so the app isn't empty on day one. Edit or delete them in Admin → Programs afterwards.
 *
 *   npm run seed:demo -- --owner you@example.com          # owner must have signed up already
 *   npm run seed:demo -- --owner you@example.com --draft  # leave them unpublished
 *
 * Safe to re-run: programs are written to fixed ids (starter-101, starter-201).
 */
import { FieldValue } from "firebase-admin/firestore";
import { auth, db } from "./admin";

const args = process.argv.slice(2);
const ownerEmail = args[args.indexOf("--owner") + 1];
const published = !args.includes("--draft");

type StepSeed = {
  id: string; name: string; description: string; week: number; focus: string; difficulty: string;
  practiceCountRequired: number; moveIds: string[]; unlocksProgramId?: string; unlocksStepId?: string; crossProgramUnlock?: boolean;
};

const PROGRAMS: { id: string; title: string; goal: string; description: string; difficulty: string; durationNumber: number; steps: StepSeed[] }[] = [
  {
    id: "starter-101",
    title: "Breaking 101",
    goal: "Build a strong beginner foundation.",
    description: "Build a strong beginner foundation: rhythm, toprock, footwork, transitions and your first freezes, one step at a time.",
    difficulty: "easy",
    durationNumber: 8,
    steps: [
      { id: "s1", name: "Rocks and bounce", description: "8 counts each side · 3 tracks per session", week: 1, focus: "toprock", difficulty: "easy", practiceCountRequired: 3, moveIds: ["front-rock", "side-rock", "back-rock"] },
      { id: "s2", name: "Indian Step", description: "4 eight-counts each side · 2 times per session", week: 2, focus: "toprock", difficulty: "easy", practiceCountRequired: 3, moveIds: ["indian-step"] },
      { id: "s3", name: "6-step", description: "5 slow rounds, then 5 on the beat", week: 3, focus: "footwork", difficulty: "medium", practiceCountRequired: 4, moveIds: ["6-step"] },
      { id: "s4", name: "Baby freeze intro", description: "3x per side · hold 3 seconds · 4 sessions", week: 4, focus: "freezes", difficulty: "medium", practiceCountRequired: 4, moveIds: ["baby-freeze"] },
      { id: "s5", name: "Elbow Freeze intro", description: "3x per side · 2 times per session · 4 sessions", week: 5, focus: "freezes", difficulty: "medium", practiceCountRequired: 4, moveIds: ["elbow-freeze", "baby-freeze"] },
      { id: "s6", name: "Chair freeze", description: "Hold 5 seconds each side", week: 6, focus: "freezes", difficulty: "hard", practiceCountRequired: 5, moveIds: ["chair-freeze"], unlocksProgramId: "starter-201", unlocksStepId: "s1", crossProgramUnlock: true },
    ],
  },
  {
    id: "starter-201",
    title: "Breaking 201",
    goal: "Your first power moves.",
    description: "From backspins to your first windmill. Take it slow and protect your neck and back.",
    difficulty: "medium",
    durationNumber: 12,
    steps: [
      { id: "s1", name: "Backspin", description: "5 spins each side per session", week: 1, focus: "power", difficulty: "medium", practiceCountRequired: 4, moveIds: ["backspin"] },
      { id: "s2", name: "Windmill practice", description: "Chair freeze to one rotation · 10 tries", week: 3, focus: "power", difficulty: "hard", practiceCountRequired: 6, moveIds: ["windmill", "chair-freeze"] },
      { id: "s3", name: "Swipe", description: "3 swipes in a row · 3 sets", week: 6, focus: "power", difficulty: "hard", practiceCountRequired: 6, moveIds: ["swipe"] },
    ],
  },
];

async function main() {
  if (!ownerEmail || ownerEmail.startsWith("--")) throw new Error("Pass --owner <email of an existing account>.");
  const owner = await auth.getUserByEmail(ownerEmail);
  const ownerName = (await db.doc(`users/${owner.uid}`).get()).get("nickname") ?? owner.displayName ?? "Coach";
  const moveIds = new Set((await db.collection("moves").select().get()).docs.map((d) => d.id));
  if (!moveIds.size) console.warn("No moves found. Run npm run seed:moves first so steps can show their moves.");

  for (const p of PROGRAMS) {
    const batch = db.batch();
    const { steps, ...program } = p;
    batch.set(db.doc(`programs/${p.id}`), {
      ...program,
      coverUrl: null,
      durationUnit: "weeks",
      published,
      visibility: "everyone",
      visibleTo: [],
      ownerId: owner.uid,
      ownerName,
      stepCount: steps.length,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    steps.forEach((s, i) => {
      batch.set(db.doc(`programs/${p.id}/steps/${s.id}`), {
        ...s,
        moveIds: s.moveIds.filter((m) => moveIds.has(m) || !moveIds.size),
        order: i + 1,
        unlockRule: "sessions",
        unlocksProgramId: s.unlocksProgramId ?? null,
        unlocksStepId: s.unlocksStepId ?? null,
        crossProgramUnlock: s.crossProgramUnlock ?? false,
      });
    });
    await batch.commit();
    console.log(`${p.title}: ${steps.length} steps${published ? ", published" : ", draft"}`);
  }
}

main().catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
