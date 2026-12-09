export const productFields = [
  'name', 'name_ar', 'slug', 'description', 'model', 'condition', 'price',
  'price_on_inquiry', 'price_hidden', 'original_price', 'discount_percentage',
  'storage', 'color', 'color_hex', 'image_url', 'stock_quantity', 'is_available',
  'is_visible', 'is_featured', 'category_id', 'warranty_days', 'has_tax',
  'show_tax_value', 'is_tax_exempt', 'tax_value',
] as const;

type ProductValidation = { value: Record<string, unknown>; error: null } | { value: null; error: string };
const invalid = (error: string): ProductValidation => ({ value: null, error });
const optionalStrings = ['name_ar', 'description', 'price', 'original_price', 'discount_percentage', 'storage', 'color', 'color_hex', 'image_url', 'category_id', 'warranty_days', 'has_tax', 'tax_value'];

export function validateProduct(inputValue: unknown): ProductValidation {
  if (!inputValue || typeof inputValue !== 'object' || Array.isArray(inputValue)) return invalid('بيانات المنتج غير صالحة.');
  const input = inputValue as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const key of productFields) {
    const value = input[key];
    if (value === undefined) return invalid(`الحقل ${key} مطلوب.`);
    if (value === '' && optionalStrings.includes(key)) { out[key] = null; continue; }
    out[key] = value;
  }

  if (typeof out.name !== 'string' || !out.name.trim() || out.name.length > 200) return invalid('اسم المنتج مطلوب وبحد أقصى 200 حرف.');
  if (out.name_ar !== null && (typeof out.name_ar !== 'string' || out.name_ar.length > 200)) return invalid('الاسم العربي يجب ألا يتجاوز 200 حرف.');
  if (out.description !== null && (typeof out.description !== 'string' || out.description.length > 5000)) return invalid('الوصف يجب ألا يتجاوز 5000 حرف.');
  if (typeof out.slug !== 'string' || out.slug.length > 200 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(out.slug)) return invalid('رابط المنتج غير صالح.');
  if (typeof out.model !== 'string' || out.model.length > 200) return invalid('الموديل مطلوب وبحد أقصى 200 حرف.');
  if (!['new', 'like_new'].includes(String(out.condition))) return invalid('حالة المنتج غير صالحة.');
  if (typeof out.stock_quantity !== 'number' || !Number.isInteger(out.stock_quantity) || out.stock_quantity < 0) return invalid('كمية المخزون يجب أن تكون عدداً صحيحاً غير سالب.');

  for (const key of ['color']) if (out[key] !== null && (typeof out[key] !== 'string' || out[key].length > 100)) return invalid('اللون يجب ألا يتجاوز 100 حرف.');
  if (out.color_hex !== null && (typeof out.color_hex !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(out.color_hex))) return invalid('رمز اللون يجب أن يكون بصيغة #RRGGBB.');
  if (out.storage !== null && (typeof out.storage !== 'string' || !['32GB', '64GB', '128GB', '256GB', '512GB', '1TB', '2TB'].includes(out.storage))) return invalid('سعة التخزين غير مدعومة.');
  if (out.category_id !== null && (typeof out.category_id !== 'string' || !out.category_id.trim() || out.category_id.length > 100)) return invalid('معرّف الفئة غير صالح.');
  if (out.warranty_days !== null && (typeof out.warranty_days !== 'number' || !Number.isInteger(out.warranty_days) || out.warranty_days < 0)) return invalid('مدة الضمان يجب أن تكون عدداً صحيحاً غير سالب.');

  for (const key of ['price', 'original_price', 'discount_percentage', 'tax_value']) {
    if (out[key] !== null && (typeof out[key] !== 'number' || !Number.isFinite(out[key] as number) || (out[key] as number) < 0)) return invalid(`قيمة ${key} يجب أن تكون عدداً غير سالب.`);
  }
  if (out.discount_percentage !== null && (out.discount_percentage as number) > 100) return invalid('نسبة الخصم يجب ألا تتجاوز 100.');
  for (const key of ['price_on_inquiry', 'price_hidden', 'is_available', 'is_visible', 'is_featured', 'show_tax_value', 'is_tax_exempt']) {
    if (typeof out[key] !== 'boolean') return invalid(`قيمة ${key} يجب أن تكون منطقية.`);
  }
  if (out.has_tax !== null && typeof out.has_tax !== 'boolean') return invalid('قيمة has_tax يجب أن تكون منطقية.');
  return { value: out, error: null };
}
