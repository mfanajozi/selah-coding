/**
 * SQL shown in the public setup guide.
 *
 * This is the same idempotent schema the server applies on the first API
 * request. It lives in `lib/server/schema.ts` so the server and the guide
 * cannot drift apart.
 */
import { SCHEMA_SQL } from "./server/schema";

export const SETUP_SQL = SCHEMA_SQL;
