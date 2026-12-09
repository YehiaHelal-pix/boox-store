import { NextResponse } from 'next/server';
import { getVisibleProducts, makeProductCursor } from '@/lib/queries';
import { enforceRateLimit, requestIp } from '@/lib/rate-limit';

export async function GET(request: Request) {
  if (!(await enforceRateLimit(`products:${requestIp(request)}`, 60, 60_000))) return NextResponse.json({ error: 'يرجى المحاولة لاحقاً.' }, { status: 429 });
  try {
    const params = new URL(request.url).searchParams;
    const limit = Number(params.get('limit') ?? '24');
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) return NextResponse.json({ error: 'Invalid pagination.' }, { status: 400 });
    const fetched = await getVisibleProducts({ limit: limit + 1, cursor: params.get('cursor') ?? undefined });
    const products = fetched.slice(0, limit);
    const nextCursor = fetched.length > limit ? makeProductCursor(products[products.length - 1]) : null;
    return NextResponse.json({ products, nextCursor });
  } catch { return NextResponse.json({ error: 'Unable to load products.' }, { status: 400 }); }
}
