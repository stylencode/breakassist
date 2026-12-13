export type Role = "dancer" | "coach" | "admin";
export const ROLES: Role[] = ["dancer", "coach", "admin"];
export const isStaff = (role?: Role | null) => role === "coach" || role === "admin";

export type Difficulty = "easy" | "medium" | "hard" | "very_hard";
export const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard", "very_hard"];
export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
  very_hard: "Very hard",
};

export type Focus =
  | "warm_up" | "strength" | "toprock" | "godowns" | "transitions" | "freezes"
  | "power" | "conditioning" | "combos" | "footwork" | "musicality" | "flow";
export const FOCUSES: Focus[] = [
  "warm_up", "strength", "toprock", "godowns", "transitions", "freezes",
  "power", "conditioning", "combos", "footwork", "musicality", "flow",
];
export const FOCUS_LABEL: Record<Focus, string> = {
  warm_up: "Warm-up", strength: "Strength", toprock: "TopRock", godowns: "Go-downs",
  transitions: "Transitions", freezes: "Freezes", power: "Power", conditioning: "Conditioning",
  combos: "Combos", footwork: "Footwork", musicality: "Musicality", flow: "Flow",
};

export type DurationUnit = "days" | "weeks" | "months" | "years";
export const DURATION_UNITS: DurationUnit[] = ["days", "weeks", "months", "years"];

/** 0–4, stored as a number. */
export const CONFIDENCE = [
  { value: 0, key: "none", label: "None", emoji: "😵" },
  { value: 1, key: "low", label: "Low", emoji: "😬" },
  { value: 2, key: "medium", label: "Medium", emoji: "🙂" },
  { value: 3, key: "confident", label: "Confident", emoji: "😎" },
  { value: 4, key: "expert", label: "Expert", emoji: "🔥" },
] as const;

export type StepStatus = "not_started" | "in_progress" | "completed";
export type MoveStatus = "not_started" | "learning" | "got_it";
export const MOVE_STATUS_LABEL: Record<MoveStatus, string> = {
  not_started: "Not started",
  learning: "Learning",
  got_it: "Got it",
};

/** How a step is completed. */
export type UnlockRule = "sessions" | "moves" | "both";
export const UNLOCK_RULE_LABEL: Record<UnlockRule, string> = {
  sessions: "Sessions reached",
  moves: "All moves got",
  both: "Sessions and moves",
};

export const MOVE_FAMILIES = ["Toprock", "Go-downs", "Footwork", "Freezes", "Power"] as const;

type Ts = { toMillis(): number } | null | undefined;

export interface UserProfile {
  uid: string;
  nickname: string;
  email: string;
  avatarUrl?: string | null;
  role: Role;
  signInProvider?: string;
  coachId?: string | null;
  coachName?: string | null;
  coachJoinedAt?: Ts;
  currentProgramId?: string | null;
  currentStepId?: string | null;
  inviteCode?: string | null;
  createdAt?: Ts;
  updatedAt?: Ts;
}

/** Who can find a published program: every signed-in user, or only the people in visibleTo. */
export type ProgramVisibility = "everyone" | "selected";

export interface Program {
  id: string;
  title: string;
  description: string;
  goal: string;
  coverUrl?: string | null;
  difficulty: Difficulty;
  durationNumber: number;
  durationUnit: DurationUnit;
  published: boolean;
  /** Missing counts as hidden from dancers (run npm run migrate:visibility on older data). */
  visibility?: ProgramVisibility;
  /** User ids that can see the program when visibility is "selected". */
  visibleTo?: string[];
  ownerId: string;
  ownerName?: string;
  stepCount: number;
  createdAt?: Ts;
  updatedAt?: Ts;
}

export interface Step {
  id: string;
  programId: string;
  name: string;
  /** Practice plan, e.g. "3x per side · 2 times per session". */
  description: string;
  order: number;
  week: number;
  focus: Focus;
  difficulty: Difficulty;
  practiceCountRequired: number;
  moveIds: string[];
  unlockRule: UnlockRule;
  /** Explicit unlock target. Empty means "the next step in this program". */
  unlocksProgramId?: string | null;
  unlocksStepId?: string | null;
  /** Must be true for unlocksProgramId to point at another program. */
  crossProgramUnlock?: boolean;
}

export interface Move {
  id: string; // slug
  slug: string;
  name: string;
  otherNames: string[];
  family: string;
  difficulty: number; // 1–5
  curriculumLevel: string;
  status: "draft" | "published";
  description: string;
  prerequisites: string[];
  leadsInto: string[];
  relatedMoves: string[];
  variations: string[];
  creditedTo: string;
  sources: string[];
  clipUrl: string;
  thumbnailUrl: string;
  thumbnailCredit: string;
  howToSteps: string[];
  cues: string[];
  commonMistakes: string[];
  safety: string;
  drills: string[];
  history: string;
  reviewNote: string;
  ownerId?: string | null;
  createdAt?: Ts;
  updatedAt?: Ts;
}

export interface StepProgress {
  id: string; // = stepId
  programId: string;
  stepId: string;
  status: StepStatus;
  practiceCount: number;
  logCounter: number;
  startedAt?: Ts;
  completedAt?: Ts;
  lastLoggedAt?: Ts;
  updatedAt?: Ts;
}

export interface PracticeLog {
  id: string;
  programId: string;
  stepId: string;
  stepName: string;
  logNumber: number;
  loggedAt?: Ts;
  confidence: number;
  comment: string;
}

export interface MoveProgress {
  id: string; // = moveId
  status: MoveStatus;
  updatedAt?: Ts;
}

/** Mirrors the Firestore rule: may a signed-in user who isn't staff see this program? */
export function canSeeProgram(p: Pick<Program, "published" | "visibility" | "visibleTo">, uid: string) {
  return p.published && (p.visibility === "everyone" || (p.visibleTo ?? []).includes(uid));
}
