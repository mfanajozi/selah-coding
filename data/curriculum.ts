/* Selah Coding and Robotics - CAPS Foundation Phase curriculum aggregation (Grade R-3). */
import { gradeR } from "./gradeR";
import { grade1 } from "./grade1";
import { grade2 } from "./grade2";
import { grade3 } from "./grade3";
import type { ActivityWithMeta, Grade } from "@/lib/types";

export const GRADES: Grade[] = [gradeR, grade1, grade2, grade3];

export function allActivities(): ActivityWithMeta[] {
  const list: ActivityWithMeta[] = [];
  for (const g of GRADES) {
    for (const t of g.terms) {
      for (const a of t.activities) {
        list.push({ ...a, grade: g.grade, term: t.term, gradeObj: g });
      }
    }
  }
  return list;
}

export function findActivity(id: string): ActivityWithMeta | null {
  return allActivities().find((a) => a.id === id) || null;
}

export function gradeMaxStars(gradeObj: Grade): number {
  return gradeObj.terms.reduce(
    (sum, t) => sum + t.activities.length * 3,
    0
  );
}

export function totalMaxStars(): number {
  return GRADES.reduce((sum, g) => sum + gradeMaxStars(g), 0);
}

/* Grade unlock rule: a grade unlocks when the previous grade has
 * at least 60% of its activities completed (CAPS mastery progression). */
export const UNLOCK_THRESHOLD = 0.6;
