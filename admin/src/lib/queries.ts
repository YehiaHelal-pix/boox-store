import { query, queryOne } from '@/lib/db';
import type { OrderRow, ProductRow } from '@/types/database';
export async function getDashboardCounts() {
  const row = await queryOne<{
    awaiting_payment_review: string;
    total_products: string;
    active_conversations: string;
    new_leads: string;
  }>(
    `SELECT (SELECT count(*) FROM public.orders WHERE payment_status='waiting_confirmation') AS awaiting_payment_review, (SELECT count(*) FROM public.products) AS total_products, (SELECT count(*) FROM public.support_conversations WHERE status='active') AS active_conversations, (SELECT count(*) FROM public.leads WHERE status='new') AS new_leads`,
  );
  return (
    row ?? {
      awaiting_payment_review: '0',
      total_products: '0',
      active_conversations: '0',
      new_leads: '0',
    }
  );
}
export async function listOrders(page: number, limit: number) {
  return query<OrderRow>(
    `SELECT o.*, p.name AS product_name FROM public.orders o LEFT JOIN public.products p ON p.id=o.product_id ORDER BY (o.payment_status='waiting_confirmation') DESC, o.created_at DESC LIMIT $1 OFFSET $2`,
    [limit, (page - 1) * limit],
  );
}
export async function getOrder(id: string) {
  return queryOne<OrderRow>(
    `SELECT o.*, p.name AS product_name FROM public.orders o LEFT JOIN public.products p ON p.id=o.product_id WHERE o.id=$1`,
    [id],
  );
}
export async function listProducts(page: number, limit: number) {
  return query<ProductRow>(
    'SELECT * FROM public.products ORDER BY created_at DESC, id DESC LIMIT $1 OFFSET $2',
    [limit, (page - 1) * limit],
  );
}
