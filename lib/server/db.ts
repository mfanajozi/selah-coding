/**
 * Server-only Nhost database access.
 *
 * Nhost's Postgres database is not exposed publicly, so the Next.js server
 * talks to it through the Nhost Hasura admin API using the server-only
 * `HASURA_GRAPHQL_ADMIN_SECRET` (or `NHOST_ADMIN_SECRET`). This module exposes
 * a small `pg`-style `query` API plus transaction batches so existing SQL stays
 * unchanged and never leaves the server.
 *
 * Never import this module from client components and never expose the admin
 * secret with a `NEXT_PUBLIC_*` variable.
 */
import "server-only";
import { SCHEMA_SQL } from "./schema";

export interface QueryResult<T = Record<string, unknown>> {
  rows: T[];
  rowCount: number;
}

export interface SqlStatement {
  sql: string;
  params?: unknown[];
}

export interface DbPool {
  query<T = Record<string, unknown>>(
    sql: string,
    params?: unknown[]
  ): Promise<QueryResult<T>>;
}

const NUMERIC_COLUMNS = new Set([
  "stars",
  "completed",
  "term",
  "sort_order",
  "count",
  "total",
]);

const BOOLEAN_COLUMNS = new Set([
  "is_active",
  "is_published",
  "email_verified",
  "disabled",
]);

const JSON_COLUMNS = new Set(["data"]);

const ARRAY_COLUMNS = new Set(["caps", "parent_ids", "facilitator_ids"]);

const globalForDb = globalThis as unknown as {
  selahSchema?: Promise<void>;
};

function hasuraBase(): string {
  const configured = (process.env.NHOST_HASURA_URL ?? "").trim();
  if (configured) {
    return configured.replace(/\/console\/?$/, "").replace(/\/$/, "");
  }
  const subdomain = process.env.NEXT_PUBLIC_NHOST_SUBDOMAIN ?? "";
  const region = process.env.NEXT_PUBLIC_NHOST_REGION ?? "";
  if (subdomain && region) {
    return `https://${subdomain}.hasura.${region}.nhost.run`;
  }
  return "";
}

function adminSecret(): string {
  return (
    process.env.NHOST_ADMIN_SECRET ??
    process.env.HASURA_GRAPHQL_ADMIN_SECRET ??
    ""
  ).trim();
}

function sqlLiteral(value: unknown): string {
  if (value === null || value === undefined) return "null";
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new Error("Invalid numeric SQL parameter.");
    }
    return String(value);
  }
  if (typeof value === "boolean") return value ? "true" : "false";
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      throw new Error("Invalid date SQL parameter.");
    }
    return `'${value.toISOString().replace(/'/g, "''")}'`;
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return "array[]";
    return `array[${value.map((item) => sqlLiteral(item)).join(", ")}]`;
  }
  if (typeof value === "object") {
    const json = JSON.stringify(value);
    if (typeof json !== "string") {
      throw new Error("Invalid JSON SQL parameter.");
    }
    return `'${json.replace(/'/g, "''")}'`;
  }
  const text = String(value);
  if (text.includes("\u0000")) {
    throw new Error("Invalid string SQL parameter.");
  }
  return `'${text.replace(/'/g, "''")}'`;
}

function interpolate(sql: string, params?: unknown[]): string {
  if (!params || params.length === 0) return sql;
  return sql.replace(/\$(\d+)/g, (_match, rawIndex: string) => {
    const index = Number(rawIndex) - 1;
    return sqlLiteral(params[index]);
  });
}

function normalizeTimestamp(value: string): string {
  const match = value.match(
    /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2}(?:\.\d+)?)([+-]\d{2})(?::?(\d{2}))?$/
  );
  if (!match) return value;
  return `${match[1]}T${match[2]}${match[3]}:${match[4] ?? "00"}`;
}

function parsePgArray(value: string): string[] {
  if (!value || value === "{}") return [];
  const inner = value.replace(/^\{/, "").replace(/\}$/, "");
  return inner
    .split(",")
    .map((item) => item.replace(/^"|"$/g, ""))
    .filter((item) => item.length > 0);
}

function convertValue(column: string, value: unknown): unknown {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string") return value;

  if (BOOLEAN_COLUMNS.has(column)) return value === "t" || value === "true";
  if (NUMERIC_COLUMNS.has(column)) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : value;
  }
  if (JSON_COLUMNS.has(column)) {
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  }
  if (ARRAY_COLUMNS.has(column)) return parsePgArray(value);
  return normalizeTimestamp(value);
}

function convertRow(headers: string[], row: unknown[]): Record<string, unknown> {
  const record: Record<string, unknown> = {};
  headers.forEach((header, index) => {
    record[header] = convertValue(header, row[index]);
  });
  return record;
}

async function hasuraRequest<T>(path: string, body: unknown): Promise<T> {
  const base = hasuraBase();
  const secret = adminSecret();
  if (!base || !secret) {
    throw new Error(
      "Nhost Hasura credentials are not configured. Add NHOST_HASURA_URL and HASURA_GRAPHQL_ADMIN_SECRET (or NHOST_ADMIN_SECRET) to .env.local."
    );
  }

  const res = await fetch(`${base}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-hasura-admin-secret": secret,
    },
    body: JSON.stringify(body),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(12_000),
  });

  const json = (await res.json().catch(() => ({}))) as {
    error?: unknown;
    message?: unknown;
  } & T;

  if (!res.ok) {
    const message = json?.error ?? json?.message ?? `Hasura request failed (${res.status})`;
    throw new Error(
      typeof message === "string" ? message : JSON.stringify(message)
    );
  }

  return json;
}

export async function runSql<T = Record<string, unknown>>(
  sql: string,
  params?: unknown[]
): Promise<QueryResult<T>> {
  const finalSql = interpolate(sql, params);
  const json = await hasuraRequest<{
    result_type?: string;
    result?: unknown[][];
  }>("/v2/query", {
    type: "run_sql",
    args: { source: "default", sql: finalSql },
  });

  if (json?.result_type === "TuplesOk") {
    const [headers = [], ...rows] = json.result ?? [];
    const mapped = rows.map((row) =>
      convertRow(headers as string[], row)
    ) as T[];
    return { rows: mapped, rowCount: mapped.length };
  }

  return { rows: [], rowCount: 0 };
}

/** Execute several statements atomically in one Postgres transaction. */
export async function executeTransaction(
  statements: SqlStatement[]
): Promise<void> {
  if (statements.length === 0) return;
  const body = statements
    .map((statement) => {
      const sql = interpolate(statement.sql, statement.params)
        .trim()
        .replace(/;+\s*$/, "");
      return `${sql};`;
    })
    .join("\n");

  await hasuraRequest("/v2/query", {
    type: "run_sql",
    args: {
      source: "default",
      sql: `begin;\n${body}\ncommit;`,
    },
  });
}

function splitStatements(sql: string): string[] {
  const cleaned = sql
    .split("\n")
    .filter((line) => !line.trimStart().startsWith("--"))
    .join("\n");
  return cleaned
    .split(";")
    .map((statement) => statement.trim())
    .filter(Boolean);
}

const pool: DbPool = {
  query: runSql,
};

export function getPool(): DbPool {
  return pool;
}

/** Create/upgrade the app tables once per server process. */
export function ensureSchema(): Promise<void> {
  if (!globalForDb.selahSchema) {
    globalForDb.selahSchema = executeTransaction(
      splitStatements(
        // Imported lazily to keep module init cheap; schema is pure SQL.
        SCHEMA_SQL
      ).map((sql) => ({ sql }))
    ).catch((error) => {
      // Allow the next request to retry after a transient database failure.
      globalForDb.selahSchema = undefined;
      throw error;
    });
  }
  return globalForDb.selahSchema;
}
