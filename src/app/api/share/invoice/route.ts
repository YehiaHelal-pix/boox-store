import { NextRequest, NextResponse } from 'next/server'
import { queryOne } from '@/lib/db'
import { fail, jsonError } from '@/lib/api-helpers'
import type { SmartInvoiceData } from '@/types/database'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return jsonError('رقم المستند غير موجود', 400)
    }

    // Fetch the shop's invoice data by its ?shop= slug.
    // NOTE: the original defaulted to shop id 1 (a legacy integer id) when
    // no ?shop= was given; shop ids are UUIDs now, so no shop means no
    // data row — same 500 outcome as before.
    let shopId: string | null = null
    const shopSlug = searchParams.get('shop')
    if (shopSlug) {
      const shopData = await queryOne<{ id: string }>(
        `SELECT id FROM public.shops WHERE slug = $1 AND is_active = true`,
        [shopSlug],
      )

      if (shopData) {
        shopId = shopData.id
      }
    }

    const dbData = shopId
      ? await queryOne<SmartInvoiceData>(
          `SELECT * FROM public.smart_invoice_data WHERE id = $1`,
          [shopId],
        )
      : null

    if (!dbData) {
      return jsonError('فشل جلب قاعدة البيانات للمحل المطلوب', 500)
    }

    const invoices = dbData.invoices ?? []
    const settings = dbData.settings ?? {}
    const maintenanceJobs = settings.maintenanceJobs ?? []
    const contracts = settings.contracts ?? []

    // 1. Sales invoices
    const salesInv = invoices.find((invoice) => invoice.id === id)
    if (salesInv) {
      // Clean copy, excluding secret cost/profit data
      const sanitized = JSON.parse(JSON.stringify(salesInv)) as typeof salesInv

      delete sanitized.cost
      delete sanitized.margin
      delete sanitized.profit
      delete sanitized.expectedProfit
      delete sanitized.purchaseCost

      sanitized.items?.forEach((item) => {
        delete item.cost
        delete item.purchaseCost
        delete item.profit
      })

      return NextResponse.json({ type: 'sales', data: sanitized })
    }

    // 2. Maintenance / brokerage jobs
    const mntJob = maintenanceJobs.find((job) => job.id === id)
    if (mntJob) {
      const sanitized = JSON.parse(JSON.stringify(mntJob)) as typeof mntJob

      // Remove external repair-center fields, costs and commissions
      delete sanitized.repairCenter
      delete sanitized.centerCost
      delete sanitized.paidToCenter
      delete sanitized.expectedCommission
      delete sanitized.commission

      return NextResponse.json({ type: 'maintenance', data: sanitized })
    }

    // 3. Sale (BOS) contracts
    const contract = contracts.find((item) => item.id === id)
    if (contract) {
      const sanitized = JSON.parse(JSON.stringify(contract)) as typeof contract
      // Sale contracts hold no secret cost fields, but keep the copy anyway
      return NextResponse.json({ type: 'contract', data: sanitized })
    }

    return jsonError('لم يتم العثور على الفاتورة أو المستند المطلوب', 404)
  } catch (error) {
    return fail(error)
  }
}
