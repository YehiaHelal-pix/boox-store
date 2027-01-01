// Re-export only: the separate admin app reuses the single
// implementation in ../../src — no duplicated store/admin code.
export { default } from '../../../../../../src/app/admin/products/[id]/page'
export const dynamic = 'force-dynamic'
