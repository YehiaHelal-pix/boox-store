const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Single-store public tenant context used by Boox Store's public APIs.
 * It is intentionally an environment value rather than a body/query parameter.
 * Future multi-store routing must resolve a verified host -> shop mapping here.
 */
export function getConfiguredBooxStoreShopId(): string {
  const shopId = process.env.BOOX_STORE_SHOP_ID?.trim();
  if (!shopId || !UUID_PATTERN.test(shopId)) {
    throw new Error('BOOX_STORE_SHOP_ID is missing or invalid');
  }
  return shopId;
}
