import { deleteUploadedFiles, saveUploadedFiles } from '@/lib/uploads'
import {
  findProductByIdOrSlug,
  getCategoryMap,
  resolveUniqueProductSlug as resolveUniqueSlug,
} from '@/lib/supabase/queries'
import type { Category, ProductWriteInput } from '@/types/database'

// Product data access lives in lib/supabase/queries.ts — these are the
// admin route's names for the same helpers, kept so the routes don't change.
export const findAdminProduct = findProductByIdOrSlug
export const resolveUniqueProductSlug = resolveUniqueSlug

export async function getAdminProductCategories() {
  return [...new Set((await getCategoryMap()).values())]
}

// Form parsing follows the one write contract (src/lib/products.ts):
// a field ABSENT from the form is undefined = untouched on update;
// a present empty/"null" value is an explicit clear (null) for
// nullable fields. Nothing defaults to invented values here —
// defaults live only in the create payload builder.
function rawValue(formData: FormData, name: string): string | undefined {
  const value = formData.get(name)
  return typeof value === 'string' ? value.trim() : undefined
}

function isClearValue(value: string): boolean {
  return value === '' || value === 'null' || value === 'undefined'
}

/** Absent -> undefined (untouched); present -> trimmed string. */
function readOptionalString(formData: FormData, name: string): string | undefined {
  return rawValue(formData, name)
}

/** Absent -> undefined; empty/"null" -> null (explicit clear). */
function readNullableString(formData: FormData, name: string): string | null | undefined {
  const value = rawValue(formData, name)
  if (value === undefined) return undefined
  return isClearValue(value) ? null : value
}

/** Absent -> undefined; empty/"null" -> null; true/false -> boolean. */
function readOptionalBoolean(formData: FormData, name: string): boolean | null | undefined {
  const value = rawValue(formData, name)
  if (value === undefined) return undefined
  const normalized = value.toLowerCase()
  if (isClearValue(normalized)) return null
  return normalized === 'true' || normalized === '1' || normalized === 'on' || normalized === 'yes'
}

function readBoolean(formData: FormData, name: string): boolean | undefined {
  const value = readOptionalBoolean(formData, name)
  return value === null ? undefined : value
}

/** Absent -> undefined; empty/"null"/non-numeric -> null. */
function readNumber(formData: FormData, name: string): number | null | undefined {
  const value = rawValue(formData, name)
  if (value === undefined) return undefined
  if (isClearValue(value)) return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function readStringList(formData: FormData, name: string): string[] {
  return formData
    .getAll(name)
    .flatMap((value) => (typeof value === 'string' ? [value.trim()] : []))
    .filter(Boolean)
}

export function buildAdminCategoryMap(categories: Category[]) {
  const categoryMap = new Map<string, Category>()

  categories.forEach((category) => {
    categoryMap.set(category.id, category)
    categoryMap.set(category.slug, category)
  })

  return categoryMap
}

export async function removeUploadedProductImages(paths: string[]) {
  if (paths.length === 0) return
  await deleteUploadedFiles(paths)
}

export async function parseAdminProductFormData(formData: FormData): Promise<{
  input: Partial<ProductWriteInput>
  uploadedImagePaths: string[]
}> {
  const existingImages = readStringList(formData, 'existingImages')
  const files = formData.getAll('files').filter((value): value is File => value instanceof File && value.size > 0)
  // Images are "touched" only when the form says so (marker) or sends
  // some; otherwise an update preserves the stored gallery.
  const imagesSubmitted =
    formData.get('images_submitted') !== null || existingImages.length > 0 || files.length > 0

  // Uploads now go to public/images/products/ on disk (see lib/uploads.ts)
  // instead of Supabase Storage. uploadedImagePaths are relative to
  // public/images so removeUploadedProductImages can delete them.
  const { paths: uploadedImagePaths, urls: uploadedImageUrls } =
    files.length > 0 ? await saveUploadedFiles(files, 'products') : { paths: [], urls: [] }

  const conditionRaw = readNullableString(formData, 'condition')
  const networkRaw = readNullableString(formData, 'network')

  return {
    input: {
      name: readOptionalString(formData, 'name'),
      description: readNullableString(formData, 'description'),
      price: readNumber(formData, 'price'),
      original_price: readNumber(formData, 'original_price'),
      discount_percentage: readNumber(formData, 'discount_percentage'),
      category: readOptionalString(formData, 'category'),
      category_id: readNullableString(formData, 'category_id'),
      model: readNullableString(formData, 'model'),
      storage_size: readNullableString(formData, 'storage_size'),
      color: readNullableString(formData, 'color'),
      // ""/"null" from a form select means no condition chosen yet
      // (seeded model row) — keep it null, never invent one. Absent
      // means untouched.
      condition: conditionRaw as ProductWriteInput['condition'],
      battery_health: readNumber(formData, 'battery_health'),
      grade: readNullableString(formData, 'grade'),
      price_on_inquiry: readBoolean(formData, 'price_on_inquiry'),
      price_hidden: readBoolean(formData, 'price_hidden'),
      in_stock: readBoolean(formData, 'in_stock'),
      is_featured: readBoolean(formData, 'is_featured'),
      is_visible: readBoolean(formData, 'is_visible'),
      is_available: readBoolean(formData, 'is_available'),
      // Tri-state: absent = untouched, "null" = unknown stays null,
      // true/false = owner's explicit tax choice. Never defaults.
      is_tax_exempt: readOptionalBoolean(formData, 'is_tax_exempt'),
      tax_value: readNumber(formData, 'tax_value'),
      warranty_days: readNumber(formData, 'warranty_days'),
      stock_quantity: readNumber(formData, 'stock_quantity'),
      network: networkRaw as ProductWriteInput['network'],
      images: imagesSubmitted ? [...existingImages, ...uploadedImageUrls] : undefined,
    },
    uploadedImagePaths,
  }
}
