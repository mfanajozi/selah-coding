import "server-only";

import { getPool } from "./db";
import { GRADES } from "@/data/curriculum";
import type { Activity, Grade, Term } from "@/lib/types";

interface CourseRow {
  id: string;
  grade: string;
  title: string;
  world: string;
  subtitle: string;
  color: string;
  icon: string;
  mode: string;
  sort_order: number;
}

interface TermRow {
  course_id: string;
  term: number;
  title: string | null;
  sort_order: number;
}

interface ActivityRow {
  id: string;
  course_id: string;
  term: number;
  kind: string;
  strand: string;
  caps: string[] | null;
  title: string;
  story: string | null;
  data: Record<string, unknown> | null;
  sort_order: number;
}

/**
 * Read the published course catalogue from the Nhost Postgres database.
 *
 * The database is the live source of truth. `data/*.ts` remains the authoring
 * source and is only used as an offline fallback by `listCoursesWithFallback`.
 */
export async function listLiveCourses(): Promise<Grade[]> {
  const pool = getPool();
  const [coursesResult, termsResult, activitiesResult] = await Promise.all([
    pool.query<CourseRow>(
      `select id, grade, title, world, subtitle, color, icon, mode, sort_order
         from public.courses
        where is_published = true
        order by sort_order, grade`
    ),
    pool.query<TermRow>(
      `select course_id, term, title, sort_order
         from public.course_terms
        order by course_id, sort_order, term`
    ),
    pool.query<ActivityRow>(
      `select id, course_id, term, kind, strand, caps, title, story, data, sort_order
         from public.course_activities
        where is_published = true
        order by course_id, term, sort_order, id`
    ),
  ]);

  const termsByCourse = new Map<string, Term[]>();
  for (const row of termsResult.rows) {
    const list = termsByCourse.get(row.course_id) ?? [];
    list.push({ term: row.term, activities: [] });
    termsByCourse.set(row.course_id, list);
  }

  const activitiesByTerm = new Map<string, Activity[]>();
  for (const row of activitiesResult.rows) {
    const key = `${row.course_id}:${row.term}`;
    const list = activitiesByTerm.get(key) ?? [];
    list.push({
      id: row.id,
      kind: row.kind as Activity["kind"],
      strand: row.strand as Activity["strand"],
      caps: row.caps ?? [],
      title: row.title,
      story: row.story ?? "",
      data: (row.data ?? {}) as Activity["data"],
    });
    activitiesByTerm.set(key, list);
  }

  return coursesResult.rows.map((row) => {
    const terms = (termsByCourse.get(row.id) ?? []).map((term) => ({
      term: term.term,
      activities: activitiesByTerm.get(`${row.id}:${term.term}`) ?? [],
    }));
    return {
      grade: row.grade,
      title: row.title,
      world: row.world,
      subtitle: row.subtitle,
      color: row.color,
      icon: row.icon,
      mode: row.mode,
      terms,
    };
  });
}

export interface CourseCatalogue {
  courses: Grade[];
  source: "nhost" | "static";
}

/** Live courses, with the bundled curriculum as a safe offline fallback. */
export async function listCoursesWithFallback(): Promise<CourseCatalogue> {
  try {
    const courses = await listLiveCourses();
    if (courses.length > 0) return { courses, source: "nhost" };
  } catch (error) {
    console.error("Could not load live courses from Nhost:", error);
  }
  return { courses: GRADES, source: "static" };
}
