import type { FastifyInstance } from 'fastify'
import * as fp from '../services/foreignpay.js'
import { prisma } from '../lib/prisma.js'
import { badRequest, isCategory, isCurrency, isKnownGroup, isProductId, isProductType } from '../lib/validate.js'

const ORDERS_BASE = 418

export async function catalogRoutes(app: FastifyInstance) {
  app.get('/groups', async (req: any, reply: any) => {
    try {
      const { category } = req.query as { category?: string }
      if (category !== undefined && !isCategory(category)) return badRequest(reply, 'invalid category')
      const groups = await fp.getGroups(category)
      return { result: groups }
    } catch (e: any) {
      return reply.code(500).send({ error: { message: e.message, code: 500 } })
    }
  })

  app.get('/products', async (req: any, reply: any) => {
    try {
      const { type, currency, group } = req.query as {
        type?: 'TOPUP' | 'VOUCHER'
        currency?: string
        group?: string
      }
      if (type !== undefined && !isProductType(type)) return badRequest(reply, 'invalid type')
      if (currency !== undefined && !isCurrency(currency)) return badRequest(reply, 'invalid currency')
      const products = await fp.getProducts(type, currency) as any[]
      const filtered = group
        ? products.filter((p) => p.group === group)
        : products
      return { result: filtered }
    } catch (e: any) {
      return reply.code(500).send({ error: { message: e.message, code: 500 } })
    }
  })

  // Products auto-detected as new by the catalog scanner (stored in DB)
  app.get('/products/new', async (req: any, reply: any) => {
    try {
      const { limit = '12' } = req.query as { limit?: string }
      const n = Math.min(Math.max(parseInt(limit, 10) || 12, 1), 50)

      const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      const dbRows = await prisma.newProduct.findMany({
        where: { discoveredAt: { gte: cutoff } },
        orderBy: { discoveredAt: 'desc' },
        take: n,
      })

      if (dbRows.length === 0) return { result: [] }

      // Enrich with full product data from ForeignPay (price, type, etc.)
      const allProducts = await fp.getProducts() as any[]
      const byId = new Map(allProducts.map((p: any) => [Number(p.product_id), p]))

      const result = dbRows
        .map(row => byId.get(row.productId))
        .filter(Boolean)

      return { result }
    } catch (e: any) {
      return reply.code(500).send({ error: { message: e.message, code: 500 } })
    }
  })

  app.get('/products/:id', async (req: any, reply: any) => {
    try {
      const { id } = req.params as { id: string }
      const { type } = req.query as { type: string }
      if (!isProductId(id)) return badRequest(reply, 'invalid product id')
      if (!isProductType(type)) return badRequest(reply, 'invalid type')
      const product = await fp.getProduct(type, id)
      return { result: product }
    } catch (e: any) {
      return reply.code(500).send({ error: { message: e.message, code: 500 } })
    }
  })

  app.get('/stats', async (_req: any, reply: any) => {
    try {
      const completed = await prisma.order.count({ where: { status: 'completed' } })
      return { result: { ordersCompleted: ORDERS_BASE + completed } }
    } catch (e: any) {
      return reply.code(500).send({ error: { message: e.message, code: 500 } })
    }
  })

  app.get('/group-form', async (req: any, reply: any) => {
    try {
      const { group } = req.query as { group: string }
      if (!group) return reply.code(400).send({ error: { message: 'group is required', code: 400 } })
      if (!(await isKnownGroup(group))) return badRequest(reply, 'unknown group')
      const form = await fp.getGroupForm(group)
      return { result: form }
    } catch (e: any) {
      return reply.code(500).send({ error: { message: e.message, code: 500 } })
    }
  })
}
