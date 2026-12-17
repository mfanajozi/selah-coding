import { createClient } from "@nhost/nhost-js";

/**
 * Nhost browser client.
 *
 * Nhost is the identity provider (sign in, sign up, email verification).
 * Live lesson progress is stored in the app's Postgres database through the
 * server-only API routes.
 */
export const nhost = createClient({
  subdomain: process.env.NEXT_PUBLIC_NHOST_SUBDOMAIN ?? "local",
  region: process.env.NEXT_PUBLIC_NHOST_REGION ?? "local",
  authUrl: process.env.NEXT_PUBLIC_NHOST_AUTH_URL,
  graphqlUrl: process.env.NEXT_PUBLIC_NHOST_GRAPHQL_URL,
  storageUrl: process.env.NEXT_PUBLIC_NHOST_STORAGE_URL,
  functionsUrl: process.env.NEXT_PUBLIC_NHOST_FUNCTIONS_URL,
});
