import { notFound, redirect } from 'next/navigation'
import ModelExperience from '@/components/products/ModelExperience'
import {
  canonicalModelKey,
  findModelCatalogEntry,
  isKnownHiddenModel,
} from '@/lib/model-catalog'
import { fetchHiddenModelKeys } from '@/lib/hidden-models'

// One canonical page per model, resolved on the server:
//  - /iphone/18-pro(-max)        the dedicated showcase (with quote CTA)
//  - /iphone/iphone-18-pro(-max) redirects to the showcase (no duplicate)
//  - /iphone/iphone-<model>      catalog page (photos/colours/quote)
//  - anything else               a real 404
// A model the owner hid in the DB is not resurrected by its static
// page; with the DB down, hides this instance has seen still hold.
export const dynamic = 'force-dynamic'

export default async function IphoneModelPage({
  params,
}: {
  params: Promise<{ model: string }>
}) {
  const { model } = await params
  if (model === 'iphone-18-pro') redirect('/iphone/18-pro')
  if (model === 'iphone-18-pro-max') redirect('/iphone/18-pro-max')

  const entry = findModelCatalogEntry(model)
  if (!entry) notFound()

  // The hide check covers the 18 Pro showcase too: hiding the model
  // hides its showcase page, it does not keep selling the quote CTA.
  if (isKnownHiddenModel(entry)) notFound()
  try {
    const hiddenKeys = await fetchHiddenModelKeys()
    if (hiddenKeys.includes(canonicalModelKey(entry.name))) notFound()
  } catch (error) {
    // DB unreachable: serve the quote-only catalog page (documented
    // limit — a cold instance cannot know hides it never read).
    if (error && typeof error === 'object' && 'digest' in error) throw error
    console.error('Model page hidden check failed; serving catalog page:', error instanceof Error ? error.message : error)
  }
  return <ModelExperience entry={entry} />
}
