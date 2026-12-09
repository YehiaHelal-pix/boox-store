'use client';

import { createAuthClient } from '@neondatabase/auth/next';

let client: ReturnType<typeof createAuthClient> | undefined;

/** Browser auth is also lazy so importing shared UI needs no auth env vars. */
export function getAuthClient() {
  client ??= createAuthClient();
  return client;
}
