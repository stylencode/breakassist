// Security rules tests. Run with: npm run test:rules (starts the Firestore emulator).
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, updateDoc, collection, getDocs, query, where } from "firebase/firestore";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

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
    await setDoc(doc(db, "programs/p1"), { title: "101", published: true, ownerId: "admin", visibility: "everyone", visibleTo: [] });
    await setDoc(doc(db, "programs/p1/steps/s1"), { name: "s1", order: 1 });
    await setDoc(doc(db, "programs/draft"), { title: "Draft", published: false, ownerId: "coach" });
    await setDoc(doc(db, "programs/draft/steps/s1"), { name: "s1", order: 1 });
    await setDoc(doc(db, "programs/open"), { title: "Open", published: true, ownerId: "admin", visibility: "everyone", visibleTo: [] });
    await setDoc(doc(db, "programs/private"), { title: "Private", published: true, ownerId: "admin", visibility: "selected", visibleTo: ["dancer"] });
    await setDoc(doc(db, "programs/private/steps/s1"), { name: "s1", order: 1 });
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
  it("selected-people programs are visible only to the people on the list", async () => {
    const mine = as("dancer", "dancer");
    const other = as("other", "dancer");
    await assertSucceeds(getDoc(doc(mine, "programs/private")));
    await assertSucceeds(getDocs(collection(mine, "programs/private/steps")));
    await assertFails(getDoc(doc(other, "programs/private")));
    await assertFails(getDocs(collection(other, "programs/private/steps")));
    await assertSucceeds(getDoc(doc(other, "programs/open")));
    // The two queries the Programs page runs.
    await assertSucceeds(getDocs(query(collection(other, "programs"), where("published", "==", true), where("visibility", "==", "everyone"))));
    await assertSucceeds(getDocs(query(collection(other, "programs"), where("published", "==", true), where("visibleTo", "array-contains", "other"))));
    // A broad query must never hand back a program that isn't shared with this user.
    const broad = await getDocs(query(collection(other, "programs"), where("published", "==", true))).catch(() => null);
    if (broad) console.log("broad query returned:", broad.docs.map((d) => d.id));
    expect(broad?.docs.map((d) => d.id) ?? []).not.toContain("private");
    await assertFails(updateDoc(doc(as("admin", "admin"), "programs/open"), { visibility: "secret" }));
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
