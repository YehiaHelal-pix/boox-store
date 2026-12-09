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

function readString(formData: FormData, name: string): string {
  const value = formData.get(name)
  return typeof value === 'string' ? value.trim() : ''
}

function readNullableString(formData: FormData, name: string): string | null {
  const value = readString(formData, name)
  return value || null
}

function readBoolean(formData: FormData, name: string, fallback = false): boolean {
  const value = formData.get(name)
  if (typeof value !== 'string') return fallback

  const normalized = value.trim().toLowerCase()
  if (!normalized) return fallback

  return normalized === 'true' || normalized === '1' || normalized === 'on' || normalized === 'yes'
}

function readNumber(formData: FormData, name: string): number | null {
  const value = readString(formData, name)
  if (!value) return null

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
  input: ProductWriteInput
  uploadedImagePaths: string[]
}> {
  const existingImages = readStringList(formData, 'existingImages')
  const files = formData.getAll('files').filter((value): value is File => value instanceof File && value.size > 0)

  // Uploads now go to public/images/products/ on disk (see lib/uploads.ts)
  // instead of Supabase Storage. uploadedImagePaths are relative to
  // public/images so removeUploadedProductImages can delete them.
  const { paths: uploadedImagePaths, urls: uploadedImageUrls } =
    files.length > 0 ? await saveUploadedFiles(files, 'products') : { paths: [], urls: [] }

  return {
    input: {
      name: readString(formData, 'name'),
      description: readNullableString(formData, 'description'),
      price: readNumber(formData, 'price'),
      original_price: readNumber(formData, 'original_price'),
      discount_percentage: readNumber(formData, 'discount_percentage'),
      category: readString(formData, 'category'),
      category_id: readNullableString(formData, 'category_id'),
      model: readNullableString(formData, 'model'),
      storage_size: readNullableString(formData, 'storage_size'),
      color: readNullableString(formData, 'color'),
      condition: readNullableString(formData, 'condition') as ProductWriteInput['condition'],
      battery_health: readNumber(formData, 'battery_health'),
      grade: readNullableString(formData, 'grade'),
      price_on_inquiry: readBoolean(formData, 'price_on_inquiry'),
      in_stock: readBoolean(formData, 'in_stock', true),
      is_featured: readBoolean(formData, 'is_featured'),
      is_visible: readBoolean(formData, 'is_visible', true),
      is_available: readBoolean(formData, 'is_available', true),
      is_tax_exempt: readBoolean(formData, 'is_tax_exempt', true),
      tax_value: readNumber(formData, 'tax_value'),
      images: [...existingImages, ...uploadedImageUrls],
    },
    uploadedImagePaths,
  }
}
