import type { FilterDefinition } from '@/types/database'

const FILTER_TYPES = new Set<NonNullable<FilterDefinition['filter_type']>>([
  'select',
  'multi_select',
  'range',
  'boolean',
  'chips',
])

export class FilterInputError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'FilterInputError'
  }
}

export type FilterWritePayload = {
  category_id: string | null
  field_name: string
  label_ar: string
  filter_type: NonNullable<FilterDefinition['filter_type']>
  filter_options: string
  display_order: number
  is_active: boolean
}

export function normalizeFilterWritePayload(input: unknown): FilterWritePayload {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new FilterInputError('بيانات الفلتر غير صالحة.')
  }

  const raw = input as Record<string, unknown>
  const fieldName = typeof raw.field_name === 'string' ? raw.field_name.trim() : ''
  const label = typeof raw.label_ar === 'string' ? raw.label_ar.trim() : ''
  const filterType = raw.filter_type
  const categoryId = raw.category_id === null || raw.category_id === ''
    ? null
    : typeof raw.category_id === 'string'
      ? raw.category_id.trim()
      : undefined
  const order = raw.display_order === undefined || raw.display_order === null || raw.display_order === ''
    ? 0
    : Number(raw.display_order)
  const isActive = raw.is_active === undefined ? true : raw.is_active

  if (!/^[a-zA-Z][a-zA-Z0-9_]{0,63}$/.test(fieldName)) {
    throw new FilterInputError('اسم الحقل يجب أن يبدأ بحرف إنجليزي ويحتوي على حروف أو أرقام أو underscore فقط.')
  }
  if (!label || label.length > 120) {
    throw new FilterInputError('اسم الفلتر مطلوب ويجب ألا يتجاوز 120 حرفاً.')
  }
  if (typeof filterType !== 'string' || !FILTER_TYPES.has(filterType as NonNullable<FilterDefinition['filter_type']>)) {
    throw new FilterInputError('نوع الفلتر غير مدعوم.')
  }
  if (!Number.isSafeInteger(order) || order < 0 || order > 100_000) {
    throw new FilterInputError('ترتيب العرض يجب أن يكون رقماً صحيحاً بين 0 و100000.')
  }
  if (typeof isActive !== 'boolean') {
    throw new FilterInputError('حالة إظهار الفلتر غير صالحة.')
  }
  if (categoryId !== null && (
    typeof categoryId !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(categoryId)
  )) {
    throw new FilterInputError('التصنيف المرتبط غير صالح.')
  }

  const rawOptions = raw.filter_options === undefined || raw.filter_options === null
    ? []
    : raw.filter_options
  if (!Array.isArray(rawOptions)) {
    throw new FilterInputError('خيارات الفلتر يجب أن تكون قائمة.')
  }
  if (rawOptions.length > 100) {
    throw new FilterInputError('لا يمكن إضافة أكثر من 100 خيار للفلتر الواحد.')
  }

  const options = rawOptions.map((option: unknown) => {
    if (typeof option !== 'string') {
      throw new FilterInputError('كل خيار في الفلتر يجب أن يكون نصاً.')
    }
    const value = option.trim()
    if (!value || value.length > 100) {
      throw new FilterInputError('الخيار يجب ألا يكون فارغاً أو أطول من 100 حرف.')
    }
    return value
  })
  const uniqueOptions = new Set(options)
  if (uniqueOptions.size !== options.length) {
    throw new FilterInputError('لا يمكن تكرار نفس الخيار داخل الفلتر.')
  }
  if (['select', 'multi_select', 'chips'].includes(filterType) && options.length === 0) {
    throw new FilterInputError('أضف خياراً واحداً على الأقل لهذا النوع من الفلاتر.')
  }

  return {
    category_id: categoryId,
    field_name: fieldName,
    label_ar: label,
    filter_type: filterType as NonNullable<FilterDefinition['filter_type']>,
    // The destination column is JSONB. Passing a JS array directly to pg
    // serializes it as a PostgreSQL array, not JSON; send explicit JSON text.
    filter_options: JSON.stringify(options),
    display_order: order,
    is_active: isActive,
  }
}
