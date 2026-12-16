import { config } from '../config.js'
import { alert, alertIfRepeated } from './alerts.js'

const BASE_URL = config.foreignPay.baseUrl
const TOKEN = config.foreignPay.token
const STEAM_URL = config.foreignPay.steamUrl
const STEAM_SBP_TOKEN = config.foreignPay.steamSbpToken
const STEAM_CARD_TOKEN = config.foreignPay.steamCardToken
const MAX_RPM = config.foreignPay.maxRequestsPerMinute
const TIMEOUT_MS = 20_000
// Full catalog lists are ~3.5 MB and can be slow on ForeignPay's cold cache
const CATALOG_TIMEOUT_MS = 60_000

// ── Outbound guard ────────────────────────────────────────────────────────────
// ForeignPay blocks our IP (72h) or disconnects us for "suspicious activity".
// Whatever happens upstream of this file (bots, SSR, bugs), this server never
// sends more than MAX_RPM requests per minute to them.

export class ForeignPayLimitError extends Error {
  constructor() { super('ForeignPay outbound limit reached'); this.name = 'ForeignPayLimitError' }
}

export class ForeignPayHttpError extends Error {
  constructor(message: string, public status: number) { super(message); this.name = 'ForeignPayHttpError' }
  /** 400/404/422…: ForeignPay understood the request and said "no" (e.g. account not found) */
  get isBusinessReject() {
    return this.status >= 400 && this.status < 500 && ![401, 403, 429].includes(this.status)
  }
}

const sentAt: number[] = []

function guardOutbound(what: string) {
  const now = Date.now()
  while (sentAt.length && now - sentAt[0] > 60_000) sentAt.shift()
  if (sentAt.length >= MAX_RPM) {
    alert('fp-outbound-limit',
      `Сработал предохранитель: ${MAX_RPM} запросов в ForeignPay за минуту. Новые запросы не отправляются, пока поток не спадёт. Последний: ${what}`,
      10 * 60 * 1000)
    throw new ForeignPayLimitError()
  }
  sentAt.push(now)
}

async function send(what: string, url: string, init: RequestInit, timeoutMs = TIMEOUT_MS): Promise<Response> {
  guardOutbound(what)
  try {
    return await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) })
  } catch (e: any) {
    alertIfRepeated('fp-network', `ForeignPay недоступен (сеть/таймаут), последний запрос: ${what} — ${e?.message ?? e}`)
    throw new Error(`ForeignPay network error: ${e?.message ?? e}`)
  }
}

async function failUpstream(label: string, what: string, res: Response): Promise<never> {
  const text = await res.text()
  const isJson = text.trimStart().startsWith('{') || text.trimStart().startsWith('[')

  if (text.includes('временно ограничен')) {
    const reqId = text.match(/id=w>([0-9a-f]+)/)?.[1]
    alert('fp-blocked',
      `ForeignPay БЛОКИРУЕТ наш IP (страница «Доступ временно ограничен», HTTP ${res.status}).\n` +
      `Запрос: ${what}${reqId ? `\nID запроса: ${reqId}` : ''}\nПисать в поддержку ForeignPay.`,
      60 * 60 * 1000)
  } else if (res.status === 401 || res.status === 403 || res.status === 429 || res.status >= 500) {
    // 4xx like 400/404 are normal business answers (e.g. "Account Not Found") — no alert
    alert(`fp-http-${res.status}`, `ForeignPay ответил ${res.status} на ${what}: ${isJson ? text.slice(0, 300) : '(HTML)'}`)
  }

  // Never pass upstream HTML to our clients
  throw new ForeignPayHttpError(`${label} ${res.status}${isJson ? `: ${text.slice(0, 300)}` : ''}`, res.status)
}

async function request<T>(
  method: 'GET' | 'POST',
  path: string,
  body?: unknown,
  params?: Record<string, string>,
  timeoutMs = TIMEOUT_MS,
): Promise<T> {
  const url = new URL(`${BASE_URL}${path}`)
  if (params) {
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v))
  }
  const what = `${method} ${path}${body && typeof body === 'object' && 'path' in body ? ` (${(body as any).path})` : ''}`

  const res = await send(what, url.toString(), {
    method,
    headers: {
      'Authorization': `Bearer ${TOKEN}`,
      'Content-Type': 'application/json',
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  }, timeoutMs)

  if (!res.ok) return failUpstream('ForeignPay error', what, res)

  return res.json() as Promise<T>
}

async function steamRequest<T>(path: string, body: Record<string, unknown>, payType: 'sbp' | 'card' = 'sbp'): Promise<T> {
  const token = payType === 'card' ? STEAM_CARD_TOKEN : STEAM_SBP_TOKEN
  const what = `steam/${path.replace(/^steam\//, '')} (${payType})`
  const res = await send(what, `${STEAM_URL}/${path}`, {
    method: 'POST',
    headers: {
      'X-Partner-ID': token,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })

  if (!res.ok) return failUpstream('ForeignPay Steam error', what, res)

  return res.json() as Promise<T>
}

// Catalog
export function getProducts(type?: 'TOPUP' | 'VOUCHER', currency?: string) {
  const params: Record<string, string> = {}
  if (type) params.type = type
  if (currency) params.currency = currency
  return request<unknown[]>('GET', '/webhook/v2/merchant/get-products', undefined, params, CATALOG_TIMEOUT_MS)
}

export function getProduct(type: string, productId: string) {
  return request<unknown>('GET', '/webhook/v2/merchant/get-product', undefined, {
    type,
    product_id: productId,
  })
}

export function getGroups(category?: string) {
  const params: Record<string, string> = {}
  if (category) params.category = category
  return request<unknown[]>('GET', '/webhook/v2/merchant/get-groups', undefined, params, CATALOG_TIMEOUT_MS)
}

export function getGroupForm(group: string) {
  return request<unknown>('GET', '/webhook/v2/merchant/get-group-form', undefined, { group })
}

// Proxy for purchases (topup/voucher token)
function proxy<T>(path: string, data: Record<string, unknown>) {
  return request<T>('POST', '/webhook/proxy-request-post', { path, request: data })
}

// Steam flow (foreign.foreignpay.ru, X-Partner-ID auth)
export function steamCheck(steamUsername: string) {
  return steamRequest<{ status: string; transactionId?: string; message?: string }>(
    'steam/check',
    { steamUsername },
  )
}

export function steamPay(params: {
  steamUsername: string
  netAmount: number
  amount: number
  currency: string
  transactionId: string
  successUrl: string
  orderId: string
  payType: 'sbp' | 'card'
}) {
  return steamRequest<{ payUrl?: string; sbpTransactionUuid?: string; message?: string }>(
    'steam/pay',
    {
      steamUsername: params.steamUsername,
      netAmount: params.netAmount,
      amount: params.amount,
      currency: params.currency,
      transactionId: params.transactionId,
      successUrl: params.successUrl,
      orderId: params.orderId,
      directSuccess: false,
    },
    params.payType,
  )
}

export function calculateSteamAmount(netAmount: number, payType: 'sbp' | 'card'): number {
  const foreignPercent = payType === 'card'
    ? config.foreignPay.foreignPercentCard
    : config.foreignPay.foreignPercentSbp
  const ourPercent = payType === 'card'
    ? config.payment.ourPercentCard
    : config.payment.ourPercentSbp
  const markup = Math.round(netAmount * (foreignPercent + ourPercent) / 100)
  return netAmount + markup
}

// Voucher flow
export function voucherBuy(params: {
  productId: string
  email: string
  successUrl: string
  retailPrice?: number
  orderId: string
}) {
  return proxy<{ status: boolean; sbp_url?: string; qr_url?: string; sbp_uuid?: string; message?: string }>(
    '/voucher/buy',
    {
      product_id: params.productId,
      email: params.email,
      success_url: params.successUrl,
      order_id: params.orderId,
      ...(params.retailPrice ? { retail_price: params.retailPrice } : {}),
    },
  )
}

// Topup flow
export function topupCheck(params: Record<string, unknown>) {
  return proxy<{ status: boolean; sbp_url?: string; qr_url?: string; sbp_uuid?: string; message?: string }>(
    '/topup/check',
    params,
  )
}

// Status checks
export function checkTransaction(transactionUuid: string) {
  return fetch(`https://acquiring.foreignpay.ru/webhook/check_transaction`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ transaction_uuid: transactionUuid }),
  }).then(r => r.json()) as Promise<{ status?: string; sbp_uuid?: string }>
}

export function getProductInfo(transactionId: string) {
  return request<unknown>('POST', '/webhook/product/information', { transaction_id: transactionId })
}
