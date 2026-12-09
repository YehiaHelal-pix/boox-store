export type OrderStatus = 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
export type PaymentStatus = 'not_submitted' | 'waiting_confirmation' | 'verified' | 'rejected';
export type ProductCondition = 'new' | 'like_new';
export type SupportConversationStatus = 'active' | 'handed_off' | 'closed';
export type SupportMessageRole = 'customer' | 'system' | 'admin';
export type SupportMessageSource = 'rule' | 'admin' | 'customer';

export type OtpPurpose = 'signup' | 'signin';

export interface VerifiedOtpRow {
  id: string;
  email: string;
  purpose: OtpPurpose;
  expires_at: Date;
  consumed_at: Date | null;
  created_at: Date;
}

export interface CustomerProfileRow {
  id: string;
  email: string;
  phone: string;
  created_at: Date;
  updated_at: Date;
}

export interface SupportConversation {
  id: string;
  customer_phone: string;
  customer_name: string | null;
  order_id: string | null;
  status: SupportConversationStatus;
  language: 'ar' | 'en';
  created_at: Date;
  updated_at: Date;
}

export interface SupportMessage {
  id: string;
  conversation_id: string;
  role: SupportMessageRole;
  body: string;
  source: SupportMessageSource;
  source_ref: string | null;
  created_at: Date;
}

export interface SupportHandoff {
  id: string;
  conversation_id: string;
  reason: string;
  admin_id: string | null;
  resolved_at: Date | null;
  created_at: Date;
}

export interface CategoryRow {
  id: string;
  name: string;
  name_ar: string | null;
  name_en: string | null;
  slug: string;
  description: string | null;
  icon: string | null;
  display_order: number | null;
  is_active: boolean;
  created_at: Date;
}

export interface ProductRow {
  id: string;
  name: string;
  name_ar: string | null;
  slug: string;
  model: string;
  condition: ProductCondition;
  image_url: string | null;
  price: string | null;
  price_on_inquiry: boolean;
  price_hidden: boolean;
  is_available: boolean;
  is_visible: boolean;
  display_order: number;
  created_at: Date;
  updated_at: Date;
  has_tax?: boolean | null;
  show_tax_value?: boolean;
  is_tax_exempt?: boolean;
  tax_value?: string | null;
}

export interface ProductImageRow {
  id: string;
  product_id: string;
  image_url: string;
  alt_text: string | null;
  display_order: number;
  is_primary: boolean;
  created_at: Date;
}

export interface OrderRow {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  product_id: string | null;
  quantity: number;
  total_price: string | null;
  status: OrderStatus;
  payment_status: PaymentStatus;
  payment_transaction_reference: string | null;
  payment_receipt_url: string | null;
  payment_rejection_reason: string | null;
  payment_verified_by: string | null;
  payment_verified_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

export interface SiteSettingRow {
  key: string;
  value: Record<string, unknown>;
  updated_at: Date;
}

export interface RateLimitBucketRow {
  key: string;
  count: number;
  reset_at: Date;
}

export interface AdminUserRow {
  id: string;
  user_id: string;
  email: string | null;
  is_active: boolean;
  created_at: Date;
}

export interface AdminActivityLogRow {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
  admin_id: string | null;
  created_at: Date;
}
