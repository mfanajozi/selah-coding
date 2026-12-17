import "server-only";

/**
 * An error whose message is safe to return to the API caller.
 *
 * Database, configuration and unexpected runtime errors must not be converted
 * into this type: routes return a generic 500 response for those instead so
 * internals are never leaked to the browser.
 */
export class UserFacingError extends Error {
  readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "UserFacingError";
    this.status = status;
  }
}
