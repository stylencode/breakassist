// Security rules tests. Run with: npm run test:rules (starts the Firestore emulator).
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, updateDoc, collection, getDocs, query, where } from "firebase/firestore";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, it } from "vitest";

let env: RulesTestEnvironment;
const as = (uid: string, role: string) => env.authenticatedContext(uid, { role }).firestore();

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-breakassist-rules",
    firestore: { rules: readFileSync("firestore.rules", "utf8"), host: "127.0.0.1", port: 8080 },
  });
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users/dancer"), { nickname: "tommy", role: "dancer", coachId: "coach" });
    await setDoc(doc(db, "users/other"), { nickname: "lu", role: "dancer", coachId: null });
    await setDoc(doc(db, "users/coach"), { nickname: "dana", role: "coach" });
    await setDoc(doc(db, "users/dancer/stepProgress/s1"), { programId: "p1", status: "in_progress", practiceCount: 1 });
    await setDoc(doc(db, "programs/p1"), { title: "101", published: true, visibility: "everyone", ownerId: "admin" });
    await setDoc(doc(db, "programs/p1/steps/s1"), { name: "s1", order: 1 });
    await setDoc(doc(db, "programs/draft"), { title: "Draft", published: false, ownerId: "coach" });
    await setDoc(doc(db, "programs/draft/steps/s1"), { name: "s1", order: 1 });
    await setDoc(doc(db, "programs/private"), { title: "Private", published: true, visibility: "specific", ownerId: "coach" });
    await setDoc(doc(db, "programs/private/steps/s1"), { name: "s1", order: 1 });
    await setDoc(doc(db, "users/picked"), { nickname: "picked", role: "dancer", assignedProgramIds: ["private", "draft"] });
    await setDoc(doc(db, "moves/windmill"), { name: "Windmill", ownerId: null });
  });
});
afterAll(() => env?.cleanup());

describe("users", () => {
  it("dancer reads and edits own nickname only", async () => {
    const db = as("dancer", "dancer");
    await assertSucceeds(getDoc(doc(db, "users/dancer")));
    await assertSucceeds(updateDoc(doc(db, "users/dancer"), { nickname: "tommy2" }));
    await assertFails(updateDoc(doc(db, "users/dancer"), { role: "admin" }));
    await assertFails(updateDoc(doc(db, "users/dancer"), { coachId: "x" }));
    await assertFails(getDoc(doc(db, "users/other")));
  });
  it("dancer cannot write progress", async () => {
    const db = as("dancer", "dancer");
    await assertSucceeds(getDoc(doc(db, "users/dancer/stepProgress/s1")));
    await assertFails(setDoc(doc(db, "users/dancer/stepProgress/s1"), { status: "completed" }));
    await assertFails(setDoc(doc(db, "users/dancer/practiceLogs/x"), { comment: "fake" }));
  });
  it("coach sees linked dancers only", async () => {
    const db = as("coach", "coach");
    await assertSucceeds(getDoc(doc(db, "users/dancer")));
    await assertSucceeds(getDoc(doc(db, "users/dancer/stepProgress/s1")));
    await assertSucceeds(getDocs(query(collection(db, "users"), where("coachId", "==", "coach"))));
    await assertFails(getDoc(doc(db, "users/other")));
    await assertFails(getDocs(collection(db, "users")));
  });
  it("admin reads everyone", async () => {
    await assertSucceeds(getDocs(collection(as("admin", "admin"), "users")));
  });
});

describe("programs", () => {
  it("dancers read published only", async () => {
    const db = as("dancer", "dancer");
    await assertSucceeds(getDoc(doc(db, "programs/p1")));
    await assertSucceeds(getDocs(collection(db, "programs/p1/steps")));
    await assertFails(getDoc(doc(db, "programs/draft")));
    await assertFails(getDocs(collection(db, "programs/draft/steps")));
    await assertFails(updateDoc(doc(db, "programs/p1"), { title: "x" }));
  });
  it("coaches edit their own programs only", async () => {
    const db = as("coach", "coach");
    await assertSucceeds(getDoc(doc(db, "programs/draft")));
    await assertSucceeds(updateDoc(doc(db, "programs/draft"), { title: "Mine" }));
    await assertSucceeds(setDoc(doc(db, "programs/draft/steps/s2"), { name: "s2", order: 2 }));
    await assertFails(updateDoc(doc(db, "programs/p1"), { title: "Hijack" }));
    await assertFails(setDoc(doc(db, "programs/p1/steps/s9"), { name: "x" }));
    await assertFails(updateDoc(doc(db, "programs/draft"), { ownerId: "someone" }));
    await assertSucceeds(setDoc(doc(db, "programs/new"), { title: "New", published: false, ownerId: "coach" }));
    await assertFails(setDoc(doc(db, "programs/new2"), { title: "New", published: false, ownerId: "admin" }));
  });
  it("admins edit everything", async () => {
    await assertSucceeds(updateDoc(doc(as("admin", "admin"), "programs/draft"), { title: "Admin edit" }));
  });
});

describe("moves and invite codes", () => {
  it("everyone signed in reads moves; only admin edits seeded moves", async () => {
    await assertSucceeds(getDoc(doc(as("dancer", "dancer"), "moves/windmill")));
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), "moves/windmill")));
    await assertFails(updateDoc(doc(as("coach", "coach"), "moves/windmill"), { name: "x" }));
    await assertSucceeds(updateDoc(doc(as("admin", "admin"), "moves/windmill"), { name: "Windmill" }));
    await assertSucceeds(setDoc(doc(as("coach", "coach"), "moves/coach-move"), { name: "Mine", ownerId: "coach" }));
  });
  it("invite codes are server-only", async () => {
    await assertFails(getDoc(doc(as("coach", "coach"), "inviteCodes/BRK-AAAA")));
  });
});

describe("program visibility", () => {
  it("specific programs are hidden from dancers who aren't assigned", async () => {
    const db = as("other", "dancer");
    await assertFails(getDoc(doc(db, "programs/private")));
    await assertFails(getDoc(doc(db, "programs/private/steps/s1")));
    await assertSucceeds(getDocs(query(collection(db, "programs"), where("published", "==", true), where("visibility", "==", "everyone"))));
    const broad = await getDocs(query(collection(db, "programs"), where("published", "==", true))).catch(() => null);
    if (broad && broad.docs.some((d) => d.id === "private")) throw new Error("LEAK " + broad.docs.map((d) => d.id).join(","));
  });
  it("assigned dancers can open them, drafts included", async () => {
    const db = as("picked", "dancer");
    await assertSucceeds(getDoc(doc(db, "programs/private")));
    await assertSucceeds(getDoc(doc(db, "programs/private/steps/s1")));
    await assertSucceeds(getDoc(doc(db, "programs/draft")));
    await assertSucceeds(getDoc(doc(db, "programs/draft/steps/s1")));
  });
  it("assigned dancers cannot change their own assignments", async () => {
    const db = as("picked", "dancer");
    await assertFails(updateDoc(doc(db, "users/picked"), { assignedProgramIds: ["p1", "private", "x"] }));
  });
});
