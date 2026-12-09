import { NextResponse } from 'next/server';
import { requireAdminApiAccess } from '@/lib/auth/admin';
import { getDashboardCounts } from '@/lib/queries';
export const dynamic = 'force-dynamic';
export async function GET() {
  const auth = await requireAdminApiAccess();
  if ('response' in auth) return auth.response;
  try {
    return NextResponse.json(await getDashboardCounts());
  } catch {
    return NextResponse.json(
      { error: 'تعذر تحميل البيانات.' },
      { status: 500 },
    );
  }
}
