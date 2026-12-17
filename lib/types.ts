/* Shared domain types for the Selah Coding and Robotics LMS. */

export type StrandKey = "patterns" | "coding" | "robotics" | "digital";

export type ActivityKind = "maze" | "pattern" | "quiz" | "debug" | "build";

export type ActivityData = Record<string, any>;

export interface Activity {
  id: string;
  kind: ActivityKind;
  strand: StrandKey;
  caps: string[];
  title: string;
  story: string;
  data: ActivityData;
}

export interface Term {
  term: number;
  activities: Activity[];
}

export interface Grade {
  grade: string;
  title: string;
  world: string;
  subtitle: string;
  color: string;
  icon: string;
  mode: string;
  terms: Term[];
}

export interface ActivityWithMeta extends Activity {
  grade: string;
  term: number;
  gradeObj: Grade;
}

export interface Competency {
  strand: StrandKey;
  formal: string;
  kid: string;
  icon: string;
}

export interface Strand {
  key: StrandKey;
  name: string;
  kidName: string;
  weight: string;
  color: string;
  colorSoft: string;
  icon: string;
  blurb: string;
}

export interface MasteryRung {
  key: string;
  name: string;
  kid: string;
  minPct: number;
  icon: string;
  color: string;
  desc: string;
}

export type Stars = Record<string, number>;

export interface ProgressSnapshot {
  version: 1;
  stars: Stars;
  learnerLine: string;
  createdAt: number;
  updatedAt: number;
}

export type CloudStatus = "guest" | "loading" | "synced" | "error";

export interface GameResult {
  stars: number;
  collected?: number;
  total?: number;
  cards?: number;
}
