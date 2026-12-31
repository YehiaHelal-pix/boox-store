import type { Category, Product } from '@/types/database'
import { modelPreviewImages } from '@/lib/model-preview-images'

// Opt-in local storefront data. No customer records or live inventory.
export const isStorePreview = () => process.env.BOOX_STOREFRONT_PREVIEW === '1'

const now = '2026-01-01T00:00:00.000Z'
export const previewCategories: Category[] = [{
  id: 'preview-iphone', name: 'iPhone', name_ar: 'آيفون', slug: 'iphone',
  description: null, is_active: true, created_at: now, name_en: 'iPhone',
  icon: null, display_order: 1,
}]

export const previewProducts: Product[] = modelPreviewImages.map((item, index) => ({
  id: 'preview-' + item.model + '-' + item.color,
  slug: 'preview-' + item.model + '-' + item.color,
  name: item.name + ' · ' + item.en,
  description: null, price: null, original_price: null, model: item.name,
  device_model: item.name, storage: '256GB', storage_size: '256GB',
  color: item.en, color_hex: null, condition: 'new', battery_health: null,
  network: 'unlocked', images: [item.image], image_url: item.image,
  // Preview records describe display options only; inventory is unknown locally.
  in_stock: false, stock_quantity: 0, is_featured: index < 8, is_visible: true,
  is_available: true, warranty_days: null, views_count: 0, created_at: now,
  updated_at: now, is_tax_exempt: true, tax_value: null, category: 'iphone',
  category_id: 'preview-iphone', price_on_inquiry: true, grade: null,
  name_ar: item.name + ' ' + item.ar, brand: 'Apple', model_year: null,
  short_description: null, full_description: null, highlights: null,
  internal_price: null, price_hidden: false, discount_percentage: null,
  sim_type: null, region: null, face_id_status: null, screen_condition: null,
  body_condition: null, processor: null, ram: null, battery_cycles: null,
  screen_size: null, network_type: null, is_new_arrival: false, is_best_seller: false,
  show_on_homepage: false, homepage_section: null, display_order: index,
  badge_text: null, badge_color: null, specs: null, in_the_box: null,
  meta_title: null, meta_description: null, internal_notes: null, purchase_price: null,
  category_name_ar: 'آيفون', category_record: previewCategories[0],
}))
