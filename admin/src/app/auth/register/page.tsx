// Re-export only: the separate admin app reuses the single
// implementation in ../../src — no duplicated store/admin code.
export { default } from '../../../../../src/app/auth/register/page'
export const dynamic = 'force-dynamic'
