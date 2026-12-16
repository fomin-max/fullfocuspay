import type { FastifyInstance } from 'fastify'
import { prisma } from '../lib/prisma.js'
import * as fp from '../services/foreignpay.js'
import { config } from '../config.js'
import { getSessionUser, sendReceipt } from '../services/auth.js'
import {
  badRequest, isCurrency, isEmail, isKnownProduct, isPayType, isPositiveAmount,
  isOptionalPrice, isSteamLogin, isTopupFormData, isUuid,
} from '../lib/validate.js'

const SUCCESS_URL = (orderId: string) =>
  `${config.frontUrl}/orders/${orderId}/success`

async function getUserId(req: any): Promise<string | null> {
  const token = req.cookies?.ffp_session
  if (!token) return null
  const user = await getSessionUser(token)
  return user?.id ?? null
}

const ORDER_LIST_SELECT = {
  id: true,
  productName: true,
  productType: true,
  status: true,
  amount: true,
  userAmount: true,
  currency: true,
  paymentMethod: true,
  createdAt: true,
  email: true,
  steamLogin: true,
}

export async function orderRoutes(app: FastifyInstance) {

  // List orders for current user (session required)
  app.get('/orders/mine', async (req: any, reply: any) => {
    const token = req.cookies?.ffp_session
    if (!token) return reply.code(401).send({ error: { message: 'Not authenticated', code: 401 } })
    const user = await getSessionUser(token)
    if (!user) return reply.code(401).send({ error: { message: 'Session expired', code: 401 } })
    const orders = await prisma.order.findMany({
      where: { userId: user.id },
      select: ORDER_LIST_SELECT,
      orderBy: { createdAt: 'desc' },
    })
    return { result: orders }
  })

  // Guest lookup by email
  app.get('/orders/by-email', async (req: any, reply: any) => {
    const { email } = req.query as { email?: string }
    if (!email) return reply.code(400).send({ error: { message: 'email required', code: 400 } })
    const orders = await prisma.order.findMany({
      where: { email: email.toLowerCase() },
      select: ORDER_LIST_SELECT,
      orderBy: { createdAt: 'desc' },
    })
    return { result: orders }
  })

  // Validate promo code — also checks per-steamLogin uniqueness if provided
  app.post('/orders/steam/promo', async (req: any, reply: any) => {
    try {
      const { code, steamLogin } = req.body as { code: string; steamLogin?: string }
      if (!code) return reply.code(400).send({ error: { message: 'code required', code: 400 } })

      const promo = await prisma.promoCode.findUnique({ where: { code: code.toUpperCase() } })

      if (!promo || !promo.active) {
        return reply.code(400).send({ error: { message: 'Invalid or expired code', code: 'PROMO_INVALID' } })
      }
      if (promo.expiresAt && promo.expiresAt < new Date()) {
        return reply.code(400).send({ error: { message: 'Invalid or expired code', code: 'PROMO_INVALID' } })
      }
      if (promo.maxUses !== null && promo.usedCount >= promo.maxUses) {
        return reply.code(400).send({ error: { message: 'Promo code limit reached', code: 'PROMO_INVALID' } })
      }

      if (steamLogin) {
        const alreadyUsed = await prisma.order.count({
          where: {
            steamLogin: steamLogin.toLowerCase().trim(),
            promoCode: promo.code,
            status: { in: ['paid', 'processing', 'completed'] },
          },
        })
        if (alreadyUsed > 0) {
          return reply.code(400).send({ error: { message: 'Already used on this account', code: 'PROMO_USED_STEAM' } })
        }
      }

      return { result: { discount: promo.discountPct } }
    } catch (e: any) {
      return reply.code(500).send({ error: { message: e.message, code: 500 } })
    }
  })

  // Steam: check account (old direct top-up flow)
  app.post('/orders/steam/check', async (req: any, reply: any) => {
    try {
      const { steamLogin } = req.body as { steamLogin: string }
      if (!steamLogin) return reply.code(400).send({ error: { message: 'steamLogin required', code: 400 } })
      // Invalid characters can't be a real Steam login — answer "not found" without calling ForeignPay
      if (!isSteamLogin(steamLogin)) return badRequest(reply, 'Steam account not found')
      const check = await fp.steamCheck(steamLogin.trim())
      const txId = check.transactionId
      if (!txId) {
        return reply.code(400).send({ error: { message: 'Steam account not found', code: 400 } })
      }
      return { result: { transactionId: txId } }
    } catch (e: any) {
      // ForeignPay understood the request and rejected it (400/404…) → the account really wasn't found
      if (e instanceof fp.ForeignPayHttpError && e.isBusinessReject) {
        return reply.code(400).send({ error: { message: 'Steam account not found', code: 400 } })
      }
      // Upstream failure (401/403/429/5xx/network/our outbound limit) is not "account not found"
      req.log.error({ err: e?.message }, 'steam/check upstream error')
      return reply.code(502).send({ error: { message: 'Steam check temporarily unavailable', code: 502 } })
    }
  })

  // Steam: get rate (calculated locally)
  app.post('/orders/steam/rate', async (req: any, reply: any) => {
    try {
      const { netAmount, payType = 'sbp' } = req.body as { netAmount: number; payType?: 'sbp' | 'card' }
      if (!netAmount || netAmount < 100) {
        return reply.code(400).send({ error: { message: 'netAmount required (min 100)', code: 400 } })
      }
      const amount = fp.calculateSteamAmount(netAmount, payType)
      return { result: { net_amount: netAmount, amount } }
    } catch (e: any) {
      return reply.code(500).send({ error: { message: e.message, code: 500 } })
    }
  })

  // Steam direct top-up: create order & pay
  app.post('/orders/steam', async (req: any, reply: any) => {
    try {
      const { steamLogin, netAmount, transactionId, currency, payType = 'sbp', promoCode } = req.body as {
        steamLogin: string
        netAmount: number
        transactionId: string
        currency: string
        payType?: 'sbp' | 'card'
        promoCode?: string
      }

      if (!steamLogin || !netAmount || !transactionId) {
        return reply.code(400).send({ error: { message: 'steamLogin, netAmount, transactionId required', code: 400 } })
      }
      if (!isSteamLogin(steamLogin)) return badRequest(reply, 'invalid steamLogin')
      if (!isUuid(transactionId)) return badRequest(reply, 'invalid transactionId')
      if (!isPositiveAmount(netAmount)) return badRequest(reply, 'invalid netAmount')
      if (!isPayType(payType)) return badRequest(reply, 'invalid payType')
      if (currency !== undefined && !isCurrency(currency)) return badRequest(reply, 'invalid currency')

      // Resolve promo — validate and check per-steamLogin uniqueness
      let resolvedPromo: { code: string; discountPct: number } | null = null
      if (promoCode) {
        const promo = await prisma.promoCode.findUnique({ where: { code: promoCode.toUpperCase() } })
        const isValid =
          promo &&
          promo.active &&
          (!promo.expiresAt || promo.expiresAt > new Date()) &&
          (promo.maxUses === null || promo.usedCount < promo.maxUses)

        if (isValid) {
          const alreadyUsed = await prisma.order.count({
            where: {
              steamLogin: steamLogin.toLowerCase().trim(),
              promoCode: promo!.code,
              status: { in: ['paid', 'processing', 'completed'] },
            },
          })
          if (alreadyUsed === 0) {
            resolvedPromo = { code: promo!.code, discountPct: promo!.discountPct }
          }
          // silently ignore if already used — don't error, just don't apply
        }
      }

      // Calculate full amount first, then discount from fee only
      const amount = fp.calculateSteamAmount(netAmount, payType)
      const fee = amount - netAmount
      const discountAmount = resolvedPromo
        ? Math.round(fee * resolvedPromo.discountPct / 100)
        : 0
      // chargeAmount = what the user actually pays; netAmount to Steam stays unchanged
      const chargeAmount = amount - discountAmount
      const userId = await getUserId(req)

      const order = await prisma.order.create({
        data: {
          productId: 'steam-topup',
          productName: 'Steam Wallet',
          productType: 'STEAM',
          userAmount: netAmount,
          amount: chargeAmount,
          currency: currency || 'RUB',
          paymentMethod: payType,
          status: 'pending',
          steamLogin: steamLogin.toLowerCase().trim(),
          ...(resolvedPromo ? { promoCode: resolvedPromo.code, discountAmount } : {}),
          ...(userId ? { userId } : {}),
        },
      })

      // Save last steam login to user profile (non-blocking)
      if (userId) {
        prisma.user.update({
          where: { id: userId },
          data: { lastSteamLogin: steamLogin.toLowerCase().trim() },
        }).catch(() => {})
      }

      const pay = await fp.steamPay({
        steamUsername: steamLogin,
        netAmount,
        amount: chargeAmount,
        currency: (currency || 'RUB').toUpperCase(),
        transactionId,
        successUrl: SUCCESS_URL(order.id),
        orderId: order.id,
        payType,
      })

      if (!pay.payUrl) {
        await prisma.order.update({ where: { id: order.id }, data: { status: 'failed' } })
        return reply.code(500).send({ error: { message: pay.message || 'Payment init failed', code: 500 } })
      }

      await prisma.order.update({
        where: { id: order.id },
        data: { payUrl: pay.payUrl, transactionUuid: pay.sbpTransactionUuid, status: 'awaiting_payment' },
      })

      return { result: { orderId: order.id, payUrl: pay.payUrl } }
    } catch (e: any) {
      return reply.code(500).send({ error: { message: e.message, code: 500 } })
    }
  })

  // Voucher: create order & pay
  app.post('/orders/voucher', async (req: any, reply: any) => {
    try {
      const { productId, productName, email, retailPrice, currency } = req.body as {
        productId: string
        productName: string
        email: string
        retailPrice?: number
        currency?: string
      }

      if (!productId || !productName || !email) {
        return reply.code(400).send({ error: { message: 'productId, productName, email required', code: 400 } })
      }
      if (!(await isKnownProduct(productId, 'VOUCHER'))) return badRequest(reply, 'unknown productId')
      if (!isEmail(email)) return badRequest(reply, 'invalid email')
      if (!isOptionalPrice(retailPrice)) return badRequest(reply, 'invalid retailPrice')
      if (currency !== undefined && !isCurrency(currency)) return badRequest(reply, 'invalid currency')

      const userId = await getUserId(req)

      const order = await prisma.order.create({
        data: {
          productId: String(productId),
          productName,
          productType: 'VOUCHER',
          userAmount: retailPrice || 0,
          amount: retailPrice || 0,
          currency: currency || 'RUB',
          paymentMethod: 'sbp',
          status: 'pending',
          email,
          ...(userId ? { userId } : {}),
        },
      })

      const buy = await fp.voucherBuy({
        productId: String(productId),
        email,
        successUrl: SUCCESS_URL(order.id),
        retailPrice,
        orderId: order.id,
      })

      if (!buy.status || !buy.sbp_url) {
        await prisma.order.update({ where: { id: order.id }, data: { status: 'failed' } })
        return reply.code(500).send({ error: { message: buy.message || 'Payment init failed', code: 500 } })
      }

      await prisma.order.update({
        where: { id: order.id },
        data: {
          payUrl: buy.sbp_url,
          transactionUuid: buy.sbp_uuid,
          status: 'awaiting_payment',
        },
      })

      return { result: { orderId: order.id, payUrl: buy.sbp_url, qrUrl: buy.qr_url } }
    } catch (e: any) {
      return reply.code(500).send({ error: { message: e.message, code: 500 } })
    }
  })

  // Topup: create order & pay
  app.post('/orders/topup', async (req: any, reply: any) => {
    try {
      const { productId, productName, formData, retailPrice, currency } = req.body as {
        productId: string
        productName: string
        formData: Record<string, unknown>
        retailPrice?: number
        currency?: string
      }

      if (!productId || !productName || !formData) {
        return reply.code(400).send({ error: { message: 'productId, productName, formData required', code: 400 } })
      }
      if (!(await isKnownProduct(productId, 'TOPUP'))) return badRequest(reply, 'unknown productId')
      if (!isTopupFormData(formData)) return badRequest(reply, 'invalid formData')
      if (!isOptionalPrice(retailPrice)) return badRequest(reply, 'invalid retailPrice')
      if (currency !== undefined && !isCurrency(currency)) return badRequest(reply, 'invalid currency')

      const userId = await getUserId(req)

      const order = await prisma.order.create({
        data: {
          productId: String(productId),
          productName,
          productType: 'TOPUP',
          userAmount: retailPrice || 0,
          amount: retailPrice || 0,
          currency: currency || 'RUB',
          paymentMethod: 'sbp',
          status: 'pending',
          ...(userId ? { userId } : {}),
        },
      })

      const pay = await fp.topupCheck({
        ...formData,
        product_id: productId,
        order_id: order.id,
        success_url: SUCCESS_URL(order.id),
        ...(retailPrice ? { retail_price: retailPrice } : {}),
      })

      if (!pay.status || !pay.sbp_url) {
        await prisma.order.update({ where: { id: order.id }, data: { status: 'failed' } })
        return reply.code(500).send({ error: { message: pay.message || 'Payment init failed', code: 500 } })
      }

      await prisma.order.update({
        where: { id: order.id },
        data: {
          payUrl: pay.sbp_url,
          transactionUuid: pay.sbp_uuid,
          status: 'awaiting_payment',
        },
      })

      return { result: { orderId: order.id, payUrl: pay.sbp_url, qrUrl: pay.qr_url } }
    } catch (e: any) {
      return reply.code(500).send({ error: { message: e.message, code: 500 } })
    }
  })

  // Complete a Steam order (called from success page after ForeignPay redirect)
  app.post('/orders/:id/complete', async (req: any, reply: any) => {
    try {
      const { id } = req.params as { id: string }
      const order = await prisma.order.findUnique({ where: { id } })
      if (!order) return reply.code(404).send({ error: { message: 'Order not found', code: 404 } })

      if (order.productType === 'STEAM' && order.status === 'awaiting_payment') {
        await prisma.order.update({ where: { id }, data: { status: 'completed' } })
        if (order.promoCode) {
          await prisma.promoCode.update({
            where: { code: order.promoCode },
            data: { usedCount: { increment: 1 } },
          })
        }
      }

      const updated = await prisma.order.findUnique({ where: { id } })
      return { result: updated }
    } catch (e: any) {
      return reply.code(500).send({ error: { message: e.message, code: 500 } })
    }
  })

  // Get order
  app.get('/orders/:id', async (req: any, reply: any) => {
    try {
      const { id } = req.params as { id: string }
      const order = await prisma.order.findUnique({ where: { id } })
      if (!order) return reply.code(404).send({ error: { message: 'Order not found', code: 404 } })
      return { result: order }
    } catch (e: any) {
      return reply.code(500).send({ error: { message: e.message, code: 500 } })
    }
  })

  // Poll payment status + fetch result when paid
  app.post('/orders/:id/check-status', async (req: any, reply: any) => {
    try {
      const { id } = req.params as { id: string }
      const order = await prisma.order.findUnique({ where: { id } })
      if (!order) return reply.code(404).send({ error: { message: 'Order not found', code: 404 } })

      // Already in terminal state — no need to poll
      if (['completed', 'failed', 'refunded', 'expired'].includes(order.status)) {
        return { result: order }
      }

      if (order.transactionUuid) {
        const txStatus = await fp.checkTransaction(order.transactionUuid)

        if (txStatus?.status === 'Paid' && order.status !== 'completed') {
          // Fetch the actual product (key/code/instructions)
          let resultData: { resultKey?: string; resultType?: string; resultUrl?: string } = {}
          try {
            const info: any = await fp.getProductInfo(order.transactionUuid)
            resultData = {
              resultType: info?.type || 'voucher',
              resultKey: info?.key || info?.code,
              resultUrl: info?.redeem_url || info?.url,
            }
          } catch {
            // product info not critical — order still marked completed
          }

          await prisma.order.update({
            where: { id },
            data: { status: 'completed', ...resultData },
          })
          if (order.promoCode) {
            await prisma.promoCode.update({
              where: { code: order.promoCode },
              data: { usedCount: { increment: 1 } },
            })
          }
          // Send receipt email (non-blocking)
          if (order.email) {
            const shortId = `FFP-${order.id.slice(-7).toUpperCase()}`
            sendReceipt({
              to: order.email,
              orderId: order.id,
              shortId,
              productName: order.productName,
              userAmount: order.userAmount,
              amount: order.amount,
              currency: order.currency,
              steamLogin: order.steamLogin,
              createdAt: order.createdAt,
            }).catch(e => console.error('[receipt]', e))
          }
        } else if (txStatus?.status === 'Expired') {
          await prisma.order.update({ where: { id }, data: { status: 'expired' } })
        }
      }

      const updated = await prisma.order.findUnique({ where: { id } })
      return { result: updated }
    } catch (e: any) {
      return reply.code(500).send({ error: { message: e.message, code: 500 } })
    }
  })

  // Get order result (called from success page)
  app.get('/orders/:id/result', async (req: any, reply: any) => {
    try {
      const { id } = req.params as { id: string }
      const order = await prisma.order.findUnique({ where: { id } })
      if (!order) return reply.code(404).send({ error: { message: 'Order not found', code: 404 } })

      // If completed and we have the key — return it
      if (order.status === 'completed' && order.resultKey) {
        return {
          result: {
            status: order.status,
            productName: order.productName,
            resultKey: order.resultKey,
            resultType: order.resultType,
            resultUrl: order.resultUrl,
          },
        }
      }

      // If paid but no key yet — try fetching product info
      if ((order.status === 'paid' || order.status === 'completed') && order.transactionUuid) {
        try {
          const info: any = await fp.getProductInfo(order.transactionUuid)
          const resultKey = info?.key || info?.code
          const resultType = info?.type || 'voucher'
          const resultUrl = info?.redeem_url || info?.url

          await prisma.order.update({
            where: { id },
            data: { status: 'completed', resultKey, resultType, resultUrl },
          })

          return {
            result: {
              status: 'completed',
              productName: order.productName,
              resultKey,
              resultType,
              resultUrl,
            },
          }
        } catch {
          // key not ready yet
        }
      }

      return { result: { status: order.status, productName: order.productName } }
    } catch (e: any) {
      return reply.code(500).send({ error: { message: e.message, code: 500 } })
    }
  })
}
