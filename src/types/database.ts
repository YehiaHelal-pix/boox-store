export type ProductCondition = 'new' | 'like_new' | 'good' | 'fair'
export type ProductNetwork = 'unlocked' | 'vodafone' | 'orange' | 'etisalat' | 'we'
export type OrderStatus = 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled'
export type OrderPaymentStatus = 'not_submitted' | 'waiting_confirmation' | 'verified' | 'rejected'
export type RequestStatus = 'pending' | 'in_progress' | 'reviewed' | 'completed' | 'cancelled'

export interface Category {
  id: string
  name: string
  name_ar: string | null
  slug: string
  description: string | null
  is_active: boolean
  created_at: string
  name_en: string | null
  icon: string | null
  display_order: number | null
}

export interface ProductRow {
  id: string
  name: string
  slug: string
  description: string | null
  price: number | string | null
  original_price: number | string | null
  model: string
  storage: string
  color: string
  color_hex: string | null
  condition: ProductCondition
  battery_health: number | null
  network: ProductNetwork | null
  images: string[] | null
  in_stock: boolean | null
  stock_quantity: number | null
  is_featured: boolean | null
  is_visible: boolean | null
  warranty_days: number | null
  views_count: number | null
  created_at: string
  updated_at: string
  is_tax_exempt: boolean | null
  tax_value: number | string | null
  category: string | null
  category_id: string | null
  price_on_inquiry: boolean | null
  storage_size: string | null
  grade: string | null
  is_available: boolean | null
  name_ar: string | null
  brand: string | null
  model_year: number | null
  short_description: string | null
  full_description: string | null
  highlights: string[] | null
  internal_price: number | null
  price_hidden: boolean | null
  discount_percentage: number | null
  sim_type: string | null
  region: string | null
  face_id_status: boolean | null
  screen_condition: string | null
  body_condition: string | null
  processor: string | null
  ram: string | null
  battery_cycles: number | null
  screen_size: string | null
  network_type: string | null
  is_new_arrival: boolean | null
  is_best_seller: boolean | null
  show_on_homepage: boolean | null
  homepage_section: string | null
  display_order: number | null
  badge_text: string | null
  badge_color: string | null
  specs: any | null
  in_the_box: string[] | null
  meta_title: string | null
  meta_description: string | null
  internal_notes: string | null
  purchase_price: number | null
}

export interface Product extends Omit<ProductRow, 'price' | 'original_price' | 'tax_value' | 'images'> {
  price: number | null
  original_price: number | null
  tax_value: number | null
  images: string[]
  image_url: string | null
  device_model: string
  storage_size: string
  category: string
  price_on_inquiry: boolean
  category_name_ar: string | null
  category_record: Category | null
  in_stock: boolean
  is_featured: boolean
  is_visible: boolean
  is_available: boolean
  is_tax_exempt: boolean
  stock_quantity: number
}

export interface OrderRow {
  id: string
  order_number: string
  customer_name: string
  customer_phone: string
  customer_address: string | null
  product_id: string | null
  quantity: number | null
  total_price: number | string | null
  status: OrderStatus
  notes: string | null
  created_at: string
  updated_at: string
  payment_status: OrderPaymentStatus
  payment_method: 'vodafone_cash' | 'instapay' | null
  payment_transaction_reference: string | null
  payment_receipt_url: string | null
  payment_rejection_reason: string | null
  payment_verified_by: string | null
  payment_verified_at: string | null
  idempotency_key?: string | null
  subtotal_cents?: number | string | null
  discount_cents?: number | string | null
  coupon_code?: string | null
}

export type CustomerPaymentTracking = Pick<
  OrderRow,
  | 'order_number'
  | 'status'
  | 'payment_status'
  | 'payment_rejection_reason'
  | 'created_at'
  | 'updated_at'
  | 'total_price'
  | 'quantity'
> & {
  product_name: string | null
}

export interface OrderItemSnapshot {
  product_id: string
  product_name: string
  quantity: number
  unit_price: number
  line_total: number
}

export interface PersistedOrderItem {
  id: string
  order_id: string
  line_number: number
  product_id: string | null
  product_name: string
  quantity: number
  unit_price_cents: number | string
  line_total_cents: number | string
  product_snapshot: Record<string, unknown>
  created_at: string
}

export type InventoryMovementType = 'reservation' | 'release' | 'adjustment' | 'sale' | 'return'

export interface InventoryMovement {
  id: string
  event_id: string
  order_id: string
  product_id: string | null
  product_name: string
  movement_type: InventoryMovementType
  quantity: number
  stock_before: number
  stock_after: number
  note: string | null
  created_at: string
}

export interface Order extends Omit<OrderRow, 'quantity' | 'total_price'> {
  quantity: number
  total_price: number | null
  subtotal_price: number | null
  discount_amount: number
  coupon_code: string | null
  items: OrderItemSnapshot[] | null
  product_name: string | null
  product_slug: string | null
}

export interface AdminActivityLog {
  id: string
  action: string
  entity_type: string | null
  entity_id: string | null
  old_data: Record<string, unknown> | null
  new_data: Record<string, unknown> | null
  performed_at: string
}

export interface AdminUser {
  id: string
  user_id: string
  email: string | null
  is_active: boolean
  created_at: string
}

export interface DashboardStats {
  active_products: number
  total_products: number
  pending_orders: number
  total_orders: number
  completed_orders: number
}

export interface MaintenanceRequest {
  id: string
  customer_name: string
  customer_phone: string
  device_model: string
  issue_description: string
  status: RequestStatus
  estimated_cost: number | null
  notes: string | null
  admin_reply: string | null
  reply_at: string | null
  media_urls: string[]
  created_at: string
  updated_at: string
}

export interface TradeRequest {
  id: string
  customer_name: string
  customer_phone: string
  device_model: string
  device_condition: string
  battery_health: number | null
  desired_model: string | null
  tax_exempt: boolean
  tax_value: number | null
  has_warranty: boolean
  warranty_months: number
  status: RequestStatus
  offered_price: number | null
  notes: string | null
  admin_reply: string | null
  reply_at: string | null
  media_urls: string[]
  created_at: string
  updated_at: string
}

export interface ProductWriteInput {
  name: string
  description?: string | null
  price?: number | null
  original_price?: number | null
  discount_percentage?: number | null
  model?: string | null
  category?: string | null
  category_id?: string | null
  storage_size?: string | null
  color?: string | null
  condition?: ProductCondition | null
  battery_health?: number | null
  grade?: string | null
  images?: string[] | null
  in_stock?: boolean | null
  is_featured?: boolean | null
  is_visible?: boolean | null
  is_available?: boolean | null
  price_on_inquiry?: boolean | null
  is_tax_exempt?: boolean | null
  tax_value?: number | null
}

export type ProductImage = {
  id: string
  product_id: string
  image_url: string
  alt_text: string | null
  display_order: number | null
  is_primary: boolean | null
  created_at: string
}

export type FilterDefinition = {
  id: string
  category_id: string | null
  field_name: string
  label_ar: string
  filter_type: 'select' | 'multi_select' | 'range' | 'boolean' | 'chips' | null
  filter_options: any | null
  display_order: number | null
  is_active: boolean | null
}

export type HomepageSection = {
  id: string
  section_key: string
  title_ar: string | null
  subtitle_ar: string | null
  display_order: number | null
  is_active: boolean | null
  config: any | null
}

export type Lead = {
  id: string
  product_id: string | null
  product_name: string | null
  customer_name: string | null
  customer_phone: string | null
  customer_message: string | null
  source: string | null
  status: 'new' | 'contacted' | 'deal_done' | 'no_deal' | 'follow_up' | null
  admin_notes: string | null
  created_at: string
}

export type CallbackStatus = 'new' | 'contacted' | 'done'

export interface CallbackRequest {
  id: string
  customer_name: string
  customer_phone: string
  product_id: string | null
  status: CallbackStatus
  created_at: string
}

export type ReservationStatus = 'pending' | 'confirmed' | 'cancelled'

export interface Reservation {
  id: string
  customer_name: string
  customer_phone: string
  product_id: string | null
  pickup_date: string | null
  pickup_time: string | null
  status: ReservationStatus
  created_at: string
}

export interface CustomerSession {
  session_id: string
  name: string | null
  phone: string | null
  viewed_products: string[]
  favorite_ids: string[]
  last_seen: string
  created_at: string
}

export interface Shop {
  id: string
  name: string
  slug: string
  owner_email: string
  is_active: boolean
  created_at: string
  updated_at: string
}

// smart_invoice_data — per-shop invoice-app data stored as JSONB blobs.
// The payloads are free-form shop data; only the fields the share route
// reads or strips are typed, the rest stays open via the index signature.
export type SharedInvoiceItem = Record<string, unknown>

export interface SharedInvoice {
  id: string
  items?: SharedInvoiceItem[]
  cost?: unknown
  margin?: unknown
  profit?: unknown
  expectedProfit?: unknown
  purchaseCost?: unknown
  [key: string]: unknown
}

export interface SharedMaintenanceJob {
  id: string
  repairCenter?: unknown
  centerCost?: unknown
  paidToCenter?: unknown
  expectedCommission?: unknown
  commission?: unknown
  [key: string]: unknown
}

export interface SharedContract {
  id: string
  [key: string]: unknown
}

export interface SmartInvoiceSettings {
  maintenanceJobs?: SharedMaintenanceJob[]
  contracts?: SharedContract[]
  [key: string]: unknown
}

export interface SmartInvoiceData {
  id: string
  invoices: SharedInvoice[]
  customers: unknown[]
  settings: SmartInvoiceSettings
  created_at: string
  updated_at: string
}

// --------------------------------------------------------------------------
// AI customer-service system (neon/0002_chat_system.sql)
// --------------------------------------------------------------------------

export type SupportConversationStatus = 'active' | 'handed_off' | 'closed'
export type SupportMessageRole = 'customer' | 'system' | 'admin'
export type SupportMessageSource = 'rule' | 'llm' | 'admin' | 'customer'
export type SupportProposalStatus = 'pending' | 'approved' | 'rejected'
export type SupportLanguage = 'ar' | 'en'

export interface SupportConversation {
  id: string
  customer_phone: string
  customer_name: string | null
  order_id: string | null
  status: SupportConversationStatus
  language: SupportLanguage
  created_at: string
  updated_at: string
}

export interface SupportMessage {
  id: string
  conversation_id: string
  role: SupportMessageRole
  body: string
  source: SupportMessageSource
  source_ref: string | null
  created_at: string
}

export interface SupportKnowledge {
  id: string
  intent: string
  trigger_phrases: string[]
  answer_template: string
  is_active: boolean
  updated_by: string | null
  created_at: string
  updated_at: string
}

export interface SupportHandoff {
  id: string
  conversation_id: string
  reason: string
  admin_id: string | null
  resolved_at: string | null
  created_at: string
}

export interface SupportProposal {
  id: string
  phrase: string
  normalized_phrase: string
  suggested_intent: string | null
  suggested_answer: string | null
  occurrences: number
  status: SupportProposalStatus
  conversation_id: string | null
  created_at: string
  updated_at: string
  resolved_at: string | null
  resolved_by: string | null
}

/** A conversation with its messages attached (admin inbox detail view). */
export type SupportConversationWithMessages = SupportConversation & {
  messages: SupportMessage[]
  /** True when older messages exist beyond this page. */
  has_more_messages: boolean
}

/** A conversation with its open handoff attached (admin inbox list view). */
export type SupportConversationWithHandoff = SupportConversation & {
  open_handoff: SupportHandoff | null
  message_count: number
}

