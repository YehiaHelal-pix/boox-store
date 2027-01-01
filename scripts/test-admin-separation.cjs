'use strict'
// Admin-separation tests: app-role decisions for both deployments.
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const { mkdtempSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join, resolve } = require('node:path')

const root = resolve(__dirname, '..')
const output = mkdtempSync(join(tmpdir(), 'boox-role-tests-'))

try {
  execFileSync(process.execPath, [
    join(root, 'node_modules', 'typescript', 'bin', 'tsc'),
    '--target', 'ES2020', '--module', 'commonjs', '--moduleResolution', 'node',
    '--strict', '--skipLibCheck', '--outDir', output,
    'src/lib/app-role.ts',
  ], { cwd: root, stdio: 'inherit' })

  const { decideRoleAccess, registrationAllowed } = require(join(output, 'app-role.js'))
  const act = (path, env) => decideRoleAccess(path, env).action

  // Store before separation: unchanged behavior.
  assert.equal(act('/admin', {}), 'pass')
  assert.equal(act('/api/admin/products', {}), 'pass')
  assert.equal(act('/', {}), 'pass')

  // Store after separation: admin surface closed, storefront open.
  const separated = { ADMIN_SEPARATED: 'true', ADMIN_ORIGIN: 'https://admin.example.com' }
  assert.equal(act('/admin', separated), 'redirect-admin-origin')
  assert.equal(act('/admin/login', separated), 'redirect-admin-origin')
  assert.equal(act('/api/admin/products', separated), 'not-found')
  assert.equal(act('/', separated), 'pass')
  assert.equal(act('/products', separated), 'pass')
  assert.equal(act('/api/products', separated), 'pass')
  assert.equal(act('/admin', { ADMIN_SEPARATED: 'true' }), 'not-found')

  // Admin deployment: owner surface only.
  const admin = { APP_ROLE: 'admin' }
  assert.equal(act('/', admin), 'redirect-admin-home')
  assert.equal(act('/admin', admin), 'pass')
  assert.equal(act('/admin/login', admin), 'pass')
  assert.equal(act('/auth/register', admin), 'pass')
  assert.equal(act('/api/admin/support/conversations', admin), 'pass')
  assert.equal(act('/api/products', admin), 'pass')
  assert.equal(act('/products', admin), 'not-found')
  assert.equal(act('/maintenance', admin), 'not-found')
  assert.equal(act('/support', admin), 'not-found')

  // Registration: flag required; after separation admin deployment only.
  assert.equal(registrationAllowed({}), false)
  assert.equal(registrationAllowed({ ALLOW_ADMIN_REGISTRATION: 'true' }), true)
  assert.equal(registrationAllowed({ ALLOW_ADMIN_REGISTRATION: 'true', ADMIN_SEPARATED: 'true' }), false)
  assert.equal(registrationAllowed({ ALLOW_ADMIN_REGISTRATION: 'true', ADMIN_SEPARATED: 'true', APP_ROLE: 'admin' }), true)

  console.log('admin-separation: all assertions passed')
} finally {
  rmSync(output, { recursive: true, force: true })
}
