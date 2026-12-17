import { NextResponse } from "next/server";
import { listCoursesWithFallback } from "@/lib/server/courses";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Public course catalogue.
 *
 * The catalogue is seeded into the Nhost Postgres database by
 * `npm run db:seed-courses`. If the database is unreachable the API serves the
 * bundled `data/*.ts` curriculum so the app still renders.
 */
export async function GET() {
  const { courses, source } = await listCoursesWithFallback();
  return NextResponse.json({ courses, source });
}
