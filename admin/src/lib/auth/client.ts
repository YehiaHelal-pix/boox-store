'use client';
import { createAuthClient } from '@neondatabase/auth/next';
let client: ReturnType<typeof createAuthClient> | undefined;
export function getAuthClient() {
  client ??= createAuthClient();
  return client;
}
