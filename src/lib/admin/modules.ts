// Admin control-center module registry.
//
// The admin side is ONE control center made of separate business
// modules. Each module owns its own API prefix, its own tables and
// its own routes — modules never reach into each other's data.
// This registry is the single source of truth for which modules exist
// and where they live, so the admin site can render its navigation
// from it instead of hardcoding sections.
//
// Only `support` is implemented in this repo today. The other modules
// are registered as `planned` — they are architecture, not code: when
// one is built it gets its own `src/lib/<module>/` data layer and its
// own `/api/admin/<module>/` routes, and its status flips to `live`.

export type AdminModuleStatus = 'live' | 'planned'

export interface AdminModule {
  /** Stable id, also the API prefix segment: /api/admin/<id>. */
  id: string
  apiPrefix: string
  labelAr: string
  labelEn: string
  /** What the module manages, in one line. */
  description: string
  status: AdminModuleStatus
}

export const ADMIN_MODULES: readonly AdminModule[] = [
  {
    id: 'support',
    apiPrefix: '/api/admin/support',
    labelAr: 'دعم العملاء',
    labelEn: 'Customer Support',
    description:
      'AI support inbox: conversations, admin takeover and replies, knowledge editor, proposed learnings.',
    status: 'live',
  },
  {
    id: 'installments',
    apiPrefix: '/api/admin/installments',
    labelAr: 'التقسيط',
    labelEn: 'Installments',
    description:
      'Customer installments in detail: financiers, down payments, durations, totals, monthly amounts, fees.',
    status: 'planned',
  },
  {
    id: 'finance',
    apiPrefix: '/api/admin/finance',
    labelAr: 'الأرباح والخسائر',
    labelEn: 'Profit & Loss',
    description: 'Profits and losses: revenue, costs, margins per order, product and period.',
    status: 'planned',
  },
  {
    id: 'inventory',
    apiPrefix: '/api/admin/inventory',
    labelAr: 'المخزون',
    labelEn: 'Inventory',
    description: 'Stock per variant (model + color + storage), movements, low-stock alerts.',
    status: 'planned',
  },
  {
    id: 'purchases',
    apiPrefix: '/api/admin/purchases',
    labelAr: 'المشتريات',
    labelEn: 'Purchases',
    description: 'Purchase orders, suppliers, purchase prices and receiving.',
    status: 'planned',
  },
  {
    id: 'sales',
    apiPrefix: '/api/admin/sales',
    labelAr: 'المبيعات',
    labelEn: 'Sales',
    description: 'Sales: orders, revenue, payment confirmations and delivery states.',
    status: 'planned',
  },
]

/** The modules implemented in this repo today. */
export function liveAdminModules(): AdminModule[] {
  return ADMIN_MODULES.filter((module) => module.status === 'live')
}

export function getAdminModule(id: string): AdminModule | null {
  return ADMIN_MODULES.find((module) => module.id === id) ?? null
}
