import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { requireAdminApiAccess } from '@/lib/auth/admin';
export const dynamic = 'force-dynamic';
export async function GET(req: Request) {
  const a = await requireAdminApiAccess();
  if ('response' in a) return a.response;
  const p = new URL(req.url).searchParams,
    status = p.get('status') ?? 'active',
    page = Number(p.get('page') ?? 1),
    limit = Number(p.get('limit') ?? 20);
  if (
    !['active', 'handed_off', 'closed'].includes(status) ||
    !Number.isInteger(page) ||
    page < 1 ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 100
  )
    return NextResponse.json(
      { error: 'بيانات التصفية غير صالحة.' },
      { status: 400 },
    );
  try {
    return NextResponse.json({
      conversations: await query(
        'SELECT * FROM public.support_conversations WHERE status=$1 ORDER BY created_at DESC,id DESC LIMIT $2 OFFSET $3',
        [status, limit, (page - 1) * limit],
      ),
      page,
      limit,
    });
  } catch {
    return NextResponse.json(
      { error: 'تعذر تحميل المحادثات.' },
      { status: 500 },
    );
  }
}
