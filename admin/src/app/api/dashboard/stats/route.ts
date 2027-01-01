// Re-export only: the separate admin app reuses the single
// implementation in ../../src — no duplicated store/admin code.
export * from '../../../../../../src/app/api/dashboard/stats/route'
export const dynamic = 'force-dynamic'
