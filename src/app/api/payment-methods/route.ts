import { NextResponse } from 'next/server'
import { fail } from '@/lib/api-helpers'
import { getSiteConfig, getStringSetting } from '@/lib/support/queries'

export const dynamic = 'force-dynamic'

type PaymentMethod = {
  id: 'vodafone_cash' | 'instapay'
  label: string
  account_name: string | null
  receiving_address: string
  enabled: true
}

function isEnabled(value: unknown, fallback: boolean) {
  return typeof value === 'boolean' ? value : fallback
}

/**
 * Public, deliberately narrow projection of payment configuration.
 * Never returns the full site_config object or internal admin settings.
 */
export async function GET() {
  try {
    const config = await getSiteConfig()
    const accountName = getStringSetting(config, 'payment_account_name')
    const methods: PaymentMethod[] = []

    const vodafoneNumber =
      getStringSetting(config, 'vodafone_cash_number') ??
      getStringSetting(config, 'payment_number')
    const instapayAddress =
      getStringSetting(config, 'instapay_address') ??
      getStringSetting(config, 'payment_number')

    if (vodafoneNumber && isEnabled(config.vodafone_cash_enabled, true)) {
      methods.push({
        id: 'vodafone_cash',
        label: 'Vodafone Cash',
        account_name: accountName,
        receiving_address: vodafoneNumber,
        enabled: true,
      })
    }

    if (instapayAddress && isEnabled(config.instapay_enabled, true)) {
      methods.push({
        id: 'instapay',
        label: 'InstaPay',
        account_name: accountName,
        receiving_address: instapayAddress,
        enabled: true,
      })
    }

    return NextResponse.json({ methods }, {
      headers: { 'Cache-Control': 'no-store, max-age=0' },
    })
  } catch (error) {
    return fail(error)
  }
}
