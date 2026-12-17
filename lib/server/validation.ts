import "server-only";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const CONTROL_CHAR_PATTERN = /[\u0000-\u001f\u007f]/;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

export function isEmail(value: string): boolean {
  return (
    value.length > 0 &&
    value.length <= 254 &&
    !CONTROL_CHAR_PATTERN.test(value) &&
    EMAIL_PATTERN.test(value)
  );
}

export function hasControlCharacters(value: string): boolean {
  return CONTROL_CHAR_PATTERN.test(value);
}

/** Accept only real calendar dates in YYYY-MM-DD form. */
export function isDateOnly(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}
