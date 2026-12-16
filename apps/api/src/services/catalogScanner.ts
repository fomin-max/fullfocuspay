import { prisma } from '../lib/prisma.js'
import * as catalog from './catalogCache.js'

// Product IDs that were manually flagged as new before auto-tracking started.
// These get seeded into NewProduct on the very first run.
const MANUAL_SEED_IDS: number[] = [
  3502, 3501, 3361, 3360, 3249, 3270,
  3074, 3073, 3072, 3060, 3059, 3058,
  2858, 2857, 2856, 2855, 2010,
]

export async function initCatalogScanner() {
  const isFirstRun = (await prisma.knownProduct.count()) === 0

  if (isFirstRun) {
    await runFirstTimeSetup()
  }

  // Run a scan immediately on startup, then schedule daily at 09:00
  await scanCatalog()
  scheduleDailyScan()
}

async function runFirstTimeSetup() {
  console.log('[catalog-scanner] First run — seeding baseline...')

  const products = await catalog.getAllProducts()

  // Populate KnownProduct with the full current catalog
  await prisma.knownProduct.createMany({
    data: products.map((p: any) => ({ productId: Number(p.product_id) })),
    skipDuplicates: true,
  })

  // Seed NewProduct with the manually provided list (products already known to be new)
  const byId = new Map(products.map((p: any) => [Number(p.product_id), p]))
  const seedData = MANUAL_SEED_IDS
    .map(id => byId.get(id))
    .filter(Boolean)
    .map((p: any) => ({
      productId: Number(p.product_id),
      name: p.name as string,
      group: (p.group as string | undefined) ?? null,
    }))

  if (seedData.length > 0) {
    await prisma.newProduct.createMany({ data: seedData, skipDuplicates: true })
    console.log(`[catalog-scanner] Seeded ${seedData.length} known-new products`)
  }

  console.log(`[catalog-scanner] Baseline: ${products.length} products`)
}

export async function scanCatalog() {
  console.log('[catalog-scanner] Scanning for new products...')
  try {
    const products = await catalog.getAllProducts()

    const knownIds = new Set(
      (await prisma.knownProduct.findMany({ select: { productId: true } }))
        .map(p => p.productId),
    )

    const newOnes = products.filter((p: any) => !knownIds.has(Number(p.product_id)))

    if (newOnes.length > 0) {
      await prisma.newProduct.createMany({
        data: newOnes.map((p: any) => ({
          productId: Number(p.product_id),
          name: p.name as string,
          group: (p.group as string | undefined) ?? null,
        })),
        skipDuplicates: true,
      })

      await prisma.knownProduct.createMany({
        data: newOnes.map((p: any) => ({ productId: Number(p.product_id) })),
        skipDuplicates: true,
      })

      console.log(`[catalog-scanner] ${newOnes.length} new product(s) discovered`)
    } else {
      console.log('[catalog-scanner] No new products found')
    }

    // Remove entries older than 30 days
    const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    await prisma.newProduct.deleteMany({ where: { discoveredAt: { lt: cutoff } } })
  } catch (e) {
    console.error('[catalog-scanner] Scan failed:', e)
  }
}

function scheduleDailyScan() {
  const scheduleNext = () => {
    const now = new Date()
    // 09:00 Moscow time = 06:00 UTC
    const next = new Date()
    next.setUTCHours(6, 0, 0, 0)
    if (next <= now) next.setUTCDate(next.getUTCDate() + 1)
    const delay = next.getTime() - now.getTime()
    const hh = Math.floor(delay / 3600000)
    console.log(`[catalog-scanner] Next scan in ${hh}h (${next.toISOString()})`)
    setTimeout(async () => {
      await scanCatalog()
      scheduleNext()
    }, delay)
  }
  scheduleNext()
}
