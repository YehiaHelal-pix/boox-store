#!/usr/bin/env bash
# Boox Store — E2E smoke test (preview).
#
# Usage:
#   ./e2e-smoke.sh <store-base-url> [admin-base-url]
# Examples:
#   ./e2e-smoke.sh https://boox-store-preview-xyz.vercel.app https://boox-admin-preview-xyz.vercel.app
#   ./e2e-smoke.sh https://booxstore.dev
#
# What it does: curls every public store page + API route and every
# unauthenticated admin page + API route, asserting the expected HTTP
# status for each, and prints PASS/FAIL per route. It only checks
# statuses — full flows (order -> payment -> admin verify -> tracking,
# chat round-trips) are in ops/E2E-CHECKLIST.md and need a human.
#
# What it does NOT do: no writes that change data (all POSTs use empty
# or deliberately invalid bodies that the API rejects with 400/404/409),
# no login, no DB access, no deployment. Safe to run against a preview.
#
# Rate limits: a single run stays under every limiter (products 60/min,
# orders 8/min, track 20/min, payment 5/min, waitlist/leads 8/min,
# chat start 10/hour per phone — the invalid bodies below fail validation
# BEFORE the chat limiter is hit). If a check returns 429, wait a minute
# and re-run; that is the limiter working, not a failure of the route.
#
# Exit code: 0 when every check passes, 1 when any check fails.

set -u

if [ $# -lt 1 ] || [ -z "${1:-}" ]; then
  echo "Usage: $0 <store-base-url> [admin-base-url]" >&2
  exit 2
fi

BASE="${1%/}"
ADMIN_BASE="${2:-}"
ADMIN_BASE="${ADMIN_BASE%/}"

PASS=0
FAIL=0
SKIP=0
FAILED_LABELS=()

# check <label> <expected codes...> -- <actual code>
# Expected codes are space-separated; the actual code must match one of them.
check() {
  local label="$1"; shift
  local expected=()
  while [ "$1" != "--" ]; do expected+=("$1"); shift; done
  shift
  local actual="$1"
  for code in "${expected[@]}"; do
    if [ "$actual" = "$code" ]; then
      PASS=$((PASS + 1))
      printf 'PASS  %-58s expected %s, got %s\n' "$label" "${expected[*]}" "$actual"
      return 0
    fi
  done
  FAIL=$((FAIL + 1))
  FAILED_LABELS+=("$label (expected ${expected[*]}, got $actual)")
  printf 'FAIL  %-58s expected %s, got %s\n' "$label" "${expected[*]}" "$actual"
}

skip() {
  SKIP=$((SKIP + 1))
  printf 'SKIP  %s\n' "$1"
}

code_get()  { curl -s -o /dev/null -w '%{http_code}' --max-time 30 "$1"; }
code_post() { curl -s -o /dev/null -w '%{http_code}' --max-time 30 -X POST -H 'Content-Type: application/json' -d "$2" "$1"; }

FAKE_UUID="00000000-0000-0000-0000-000000000000"

echo "== Store pages: $BASE =="
check "GET  /"                                  200 -- "$(code_get "$BASE/")"
check "GET  /iphone/18-pro"                     200 -- "$(code_get "$BASE/iphone/18-pro")"
check "GET  /iphone/18-pro-max"                 200 -- "$(code_get "$BASE/iphone/18-pro-max")"
check "GET  /iphone/unknown-model -> 404"       404 -- "$(code_get "$BASE/iphone/unknown-model")"
check "GET  /products"                          200 -- "$(code_get "$BASE/products")"
check "GET  /products/<unknown-uuid> -> 404"    404 -- "$(code_get "$BASE/products/$FAKE_UUID")"
check "GET  /checkout (no productId)"           200 -- "$(code_get "$BASE/checkout")"
check "GET  /payment/BX-0000"                   200 -- "$(code_get "$BASE/payment/BX-0000")"
check "GET  /orders/track"                      200 -- "$(code_get "$BASE/orders/track")"
check "GET  /services"                          200 -- "$(code_get "$BASE/services")"
check "GET  /support"                           200 -- "$(code_get "$BASE/support")"
check "GET  /no-such-page-xyz -> 404"           404 -- "$(code_get "$BASE/no-such-page-xyz")"

echo "== Store API =="
check "GET  /api/products -> 200"               200 -- "$(code_get "$BASE/api/products")"
check "GET  /api/products?limit=0 -> 400"       400 -- "$(code_get "$BASE/api/products?limit=0")"
check "GET  /api/products?limit=101 -> 400"     400 -- "$(code_get "$BASE/api/products?limit=101")"
check "POST /api/orders {} -> 400"              400 -- "$(code_post "$BASE/api/orders" '{}')"
check "POST /api/orders fake product -> 409"    409 -- "$(code_post "$BASE/api/orders" "{\"productId\":\"$FAKE_UUID\",\"customerName\":\"اختبار\",\"customerPhone\":\"01000000000\",\"quantity\":1}")"
check "POST /api/orders/track/BX-0000 {} -> 400" 400 -- "$(code_post "$BASE/api/orders/track/BX-0000" '{}')"
check "POST /api/orders/track/BX-0000 phone -> 404" 404 -- "$(code_post "$BASE/api/orders/track/BX-0000" '{"phone":"01000000000"}')"
check "POST /api/orders/BX-0000/payment empty -> 400" 400 -- "$(curl -s -o /dev/null -w '%{http_code}' --max-time 30 -X POST "$BASE/api/orders/BX-0000/payment")"
check "POST /api/products/<uuid>/waitlist {} -> 400" 400 -- "$(code_post "$BASE/api/products/$FAKE_UUID/waitlist" '{}')"
check "POST /api/leads {} -> 400"               400 -- "$(code_post "$BASE/api/leads" '{}')"
check "POST /api/chat/conversations {} -> 400"  400 -- "$(code_post "$BASE/api/chat/conversations" '{}')"
check "POST /api/chat/conversations/<uuid>/messages {} -> 400" 400 -- "$(code_post "$BASE/api/chat/conversations/$FAKE_UUID/messages" '{}')"
check "POST /api/chat/conversations/<uuid>/poll {} -> 400" 400 -- "$(code_post "$BASE/api/chat/conversations/$FAKE_UUID/poll" '{}')"

if [ -n "$ADMIN_BASE" ]; then
  echo "== Admin pages (unauthenticated): $ADMIN_BASE =="
  check "GET  / (admin) -> redirect to login"   307 303 -- "$(code_get "$ADMIN_BASE/")"
  check "GET  /login"                           200 -- "$(code_get "$ADMIN_BASE/login")"
  check "GET  /no-access"                       200 -- "$(code_get "$ADMIN_BASE/no-access")"
  check "GET  /products (admin) -> redirect"    307 303 -- "$(code_get "$ADMIN_BASE/products")"
  check "GET  /orders (admin) -> redirect"      307 303 -- "$(code_get "$ADMIN_BASE/orders")"
  check "GET  /support (admin) -> redirect"     307 303 -- "$(code_get "$ADMIN_BASE/support")"

  echo "== Admin API (unauthenticated) =="
  check "GET  /api/admin/dashboard -> 401"      401 -- "$(code_get "$ADMIN_BASE/api/admin/dashboard")"
  check "GET  /api/admin/orders -> 401"         401 -- "$(code_get "$ADMIN_BASE/api/admin/orders")"
  check "GET  /api/admin/products -> 401"       401 -- "$(code_get "$ADMIN_BASE/api/admin/products")"
  check "GET  /api/admin/support/conversations -> 401" 401 -- "$(code_get "$ADMIN_BASE/api/admin/support/conversations")"
  check "POST /api/auth/sign-up/email -> 404 (sign-up blocked)" 404 -- "$(code_post "$ADMIN_BASE/api/auth/sign-up/email" '{}')"
else
  skip "Admin checks (no admin base URL given as \$2)"
fi

echo
echo "== Summary: $PASS passed, $FAIL failed, $SKIP skipped =="
if [ "$FAIL" -gt 0 ]; then
  echo "Failed checks:"
  for label in "${FAILED_LABELS[@]}"; do echo "  - $label"; done
  echo "Note: a 429 on a re-run means the per-IP rate limiter fired — wait a minute and re-run."
  exit 1
fi
echo "All smoke checks passed."
exit 0
