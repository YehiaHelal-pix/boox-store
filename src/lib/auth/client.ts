'use client';

import { createAuthClient } from '@neondatabase/auth/next';

// Browser-side auth client. Talks to the app's own /api/auth route, which
// proxies to the Managed Better Auth instance (keeps session cookies
// first-party on the store's domain).
export const authClient = createAuthClient();
