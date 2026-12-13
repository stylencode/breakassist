import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { computeStreak, countThisWeek, isStepComplete, resolveUnlockTarget } from "./progress";
import { generateInviteCode, normalizeInviteCode } from "./invite";
import { parseMovesCsv } from "./moves-csv";
import { youtubeEmbedUrl } from "./youtube";

describe("isStepComplete", () => {
  const step = { practiceCountRequired: 4, moveIds: ["a", "b"] };
  it("sessions rule", () => {
    expect(isStepComplete({ ...step, unlockRule: "sessions" }, 3, {})).toBe(false);
    expect(isStepComplete({ ...step, unlockRule: "sessions" }, 4, {})).toBe(true);
  });
  it("moves rule", () => {
    expect(isStepComplete({ ...step, unlockRule: "moves" }, 0, { a: "got_it", b: "learning" })).toBe(false);
    expect(isStepComplete({ ...step, unlockRule: "moves" }, 0, { a: "got_it", b: "got_it" })).toBe(true);
  });
  it("both rule", () => {
    const s = { ...step, unlockRule: "both" as const };
    expect(isStepComplete(s, 4, { a: "got_it" })).toBe(false);
    expect(isStepComplete(s, 3, { a: "got_it", b: "got_it" })).toBe(false);
    expect(isStepComplete(s, 4, { a: "got_it", b: "got_it" })).toBe(true);
  });
  it("moves rule without moves falls back to sessions", () => {
    expect(isStepComplete({ practiceCountRequired: 2, moveIds: [], unlockRule: "moves" }, 2, {})).toBe(true);
  });
});

describe("resolveUnlockTarget", () => {
  const steps = [
    { id: "s1", order: 1 },
    { id: "s2", order: 2 },
    { id: "s3", order: 3 },
  ];
  const base = { programId: "p1", unlocksProgramId: null, unlocksStepId: null, crossProgramUnlock: false };
  it("defaults to the next step by order", () => {
    expect(resolveUnlockTarget({ ...base, id: "s1", order: 1 }, steps)).toEqual({ programId: "p1", stepId: "s2" });
    expect(resolveUnlockTarget({ ...base, id: "s3", order: 3 }, steps)).toBeNull();
  });
  it("uses an explicit same-program target", () => {
    expect(resolveUnlockTarget({ ...base, id: "s1", order: 1, unlocksStepId: "s3" }, steps)).toEqual({ programId: "p1", stepId: "s3" });
  });
  it("needs crossProgramUnlock for another program", () => {
    const s = { ...base, id: "s3", order: 3, unlocksProgramId: "p2", unlocksStepId: "x1" };
    expect(resolveUnlockTarget(s, steps)).toBeNull();
    expect(resolveUnlockTarget({ ...s, crossProgramUnlock: true }, steps)).toEqual({ programId: "p2", stepId: "x1" });
  });
});

describe("streaks", () => {
  const now = new Date(2026, 11, 13, 12).getTime();
  const day = (d: number) => new Date(2026, 11, d, 9).getTime();
  it("counts consecutive days", () => {
    expect(computeStreak([day(13), day(12), day(11), day(9)], now)).toBe(3);
    expect(computeStreak([day(12), day(11)], now)).toBe(2);
    expect(computeStreak([day(10)], now)).toBe(0);
  });
  it("counts this week (Mon start)", () => {
    // Dec 13 2026 is a Sunday; week starts Mon Dec 7.
    expect(countThisWeek([day(13), day(7), day(6)], now)).toBe(2);
  });
});

describe("invite codes", () => {
  it("generates BRK-XXXX", () => expect(generateInviteCode()).toMatch(/^BRK-[2-9A-Z]{4}$/));
  it("normalizes", () => {
    expect(normalizeInviteCode("brk4q7x")).toBe("BRK-4Q7X");
    expect(normalizeInviteCode(" 4q7x ")).toBe("BRK-4Q7X");
    expect(normalizeInviteCode("BRK-4Q7")).toBeNull();
  });
});

describe("parseMovesCsv", () => {
  const csv = readFileSync(path.resolve(__dirname, "../../data/moves-researched.csv"), "utf8");
  const { moves, errors } = parseMovesCsv(csv);
  it("parses all 74 moves", () => {
    expect(errors).toEqual([]);
    expect(moves).toHaveLength(74);
  });
  it("splits lists and links names to slugs", () => {
    const front = moves.find((m) => m.slug === "front-rock")!;
    expect(front.relatedMoves).toEqual(["back-rock", "side-rock"]);
    expect(front.howToSteps).toHaveLength(4);
    expect(front.thumbnailCredit).toBe("Jeskilz top rocking, via The Breaks (CC BY 4.0)");
    expect(front.sources.some((s) => s.startsWith("Thumbnail"))).toBe(false);
    expect(front.status).toBe("draft");
  });
});

describe("youtubeEmbedUrl", () => {
  it("handles common forms", () => {
    expect(youtubeEmbedUrl("https://www.youtube.com/watch?v=abc123")).toBe("https://www.youtube-nocookie.com/embed/abc123");
    expect(youtubeEmbedUrl("https://youtu.be/abc123")).toBe("https://www.youtube-nocookie.com/embed/abc123");
    expect(youtubeEmbedUrl("https://example.com/x.gif")).toBeNull();
  });
});

import { readServiceAccount } from "./firebase/service-account";
describe("readServiceAccount", () => {
  const key = "-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----\n";
  it("accepts separate variables with escaped newlines", () => {
    const sa = readServiceAccount({ FIREBASE_PROJECT_ID: "p", FIREBASE_CLIENT_EMAIL: "e", FIREBASE_PRIVATE_KEY: `"${key.replace(/\n/g, "\\n")}"` } as never);
    expect(sa).toEqual({ projectId: "p", clientEmail: "e", privateKey: key });
  });
  it("accepts the whole JSON pasted into FIREBASE_PRIVATE_KEY", () => {
    const json = JSON.stringify({ type: "service_account", project_id: "p2", client_email: "e2", private_key: key });
    expect(readServiceAccount({ FIREBASE_PRIVATE_KEY: json } as never)).toEqual({ projectId: "p2", clientEmail: "e2", privateKey: key });
  });
});
