import { NextResponse } from 'next/server';

/** Invariant: there are no in-app admin/API routes; restore the auth gate before the first protected route lands. */
export function proxy() {
  return NextResponse.next();
}
