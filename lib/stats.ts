/* Derived progress helpers shared by the React views. */
import {
  GRADES,
  UNLOCK_THRESHOLD,
  allActivities,
  gradeMaxStars,
} from "@/data/curriculum";
import type { ActivityWithMeta, Grade, Stars } from "@/lib/types";

export interface GradeStats {
  done: number;
  total: number;
  stars: number;
  max: number;
  pct: number;
}

export function gradeStats(stars: Stars, grade: Grade): GradeStats {
  const activities = grade.terms.flatMap((t) => t.activities);
  const done = activities.filter((a) => (stars[a.id] || 0) > 0).length;
  const earned = activities.reduce((sum, a) => sum + (stars[a.id] || 0), 0);
  const max = gradeMaxStars(grade);
  return {
    done,
    total: activities.length,
    stars: earned,
    max,
    pct: activities.length ? done / activities.length : 0,
  };
}

/** Grade unlocks when the previous grade has 60% of activities completed. */
export function gradeUnlocked(stars: Stars, index: number): boolean {
  if (index <= 0) return true;
  const previous = GRADES[index - 1];
  if (!previous) return false;
  return gradeStats(stars, previous).pct >= UNLOCK_THRESHOLD;
}

/** Activities inside a grade unlock in order. */
export function activityUnlocked(
  stars: Stars,
  grade: Grade,
  activityId: string
): boolean {
  const activities = grade.terms.flatMap((t) => t.activities);
  const index = activities.findIndex((a) => a.id === activityId);
  if (index <= 0) return true;
  return (stars[activities[index - 1].id] || 0) > 0;
}

export function nextActivityId(activity: ActivityWithMeta): string | null {
  const sameGrade = allActivities().filter((a) => a.grade === activity.grade);
  const index = sameGrade.findIndex((a) => a.id === activity.id);
  if (index >= 0 && index < sameGrade.length - 1) {
    return sameGrade[index + 1].id;
  }
  const gradeIndex = GRADES.findIndex((g) => g.grade === activity.grade);
  if (gradeIndex >= 0 && gradeIndex < GRADES.length - 1) {
    return GRADES[gradeIndex + 1].terms[0].activities[0].id;
  }
  return null;
}
