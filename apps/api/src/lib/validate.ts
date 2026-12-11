import * as fp from '../services/foreignpay.js'

// Everything here guards values that get forwarded to ForeignPay with our token.
// Garbage from vulnerability scanners (SQLi, path traversal) must be rejected
// before it reaches them — their security team blocks our IP and tokens otherwise.

export const PRODUCT_TYPES = ['VOUCHER', 'TOPUP'] as const
export type ProductType = (typeof PRODUCT_TYPES)[number]

export function isProductType(v: unknown): v is ProductType {
  return typeof v === 'string' && (PRODUCT_TYPES as readonly string[]).includes(v)
}

export function isProductId(v: unknown): boolean {
  return (typeof v === 'string' && /^\d{1,10}$/.test(v)) || (typeof v === 'number' && Number.isInteger(v) && v > 0)
}

export function isCurrency(v: unknown): boolean {
  return typeof v === 'string' && /^[A-Za-z]{3}$/.test(v)
}

export function isCategory(v: unknown): boolean {
  return typeof v === 'string' && /^[a-z_-]{1,32}$/.test(v)
}

// Steam account names: latin letters, digits, underscore (dot/dash tolerated).
export function isSteamLogin(v: unknown): boolean {
  return typeof v === 'string' && /^[A-Za-z0-9_.-]{2,64}$/.test(v.trim())
}

export function isUuid(v: unknown): boolean {
  return typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)
}

export function isEmail(v: unknown): boolean {
  return typeof v === 'string' && v.length <= 254 && /^[^\s@'"<>;]+@[^\s@'"<>;]+\.[^\s@'"<>;]+$/.test(v)
}

export function isPayType(v: unknown): v is 'sbp' | 'card' {
  return v === 'sbp' || v === 'card'
}

export function isPositiveAmount(v: unknown, max = 1_000_000): boolean {
  return typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= max
}

// retailPrice comes from the product card (`price ?? retail_price ?? 0`), so 0 / numeric string are legit.
export function isOptionalPrice(v: unknown): boolean {
  if (v === undefined || v === null || v === 0) return true
  if (typeof v === 'number') return Number.isFinite(v) && v >= 0 && v <= 1_000_000
  return typeof v === 'string' && /^\d{1,7}(\.\d{1,2})?$/.test(v)
}

// Obvious attack signatures (SQLi, path traversal, template/script injection).
// Applied to free-text values we forward; narrow enough not to hit real logins/passwords.
const ATTACK_RE =
  /(\bunion\b[\s\S]*\bselect\b|\bselect\b[\s\S]*\bfrom\b|--(\s|$)|\/\*|\*\/|;\s*(drop|delete|insert|update|alter)\b|\b(sleep|benchmark|pg_sleep|waitfor)\s*\(|\.\.[\/\\]|\/etc\/|\/proc\/|<\s*script|\$\{|\{\{|%00|\x00|'\s*(or|and)\s+['\d]|\b(or|and)\s+\d+\s*=\s*\d+)/i

export function looksMalicious(v: string): boolean {
  return ATTACK_RE.test(v)
}

// Top-up form fields come from ForeignPay's topup_fields (account, password, nickname, region…).
// Values are free text (passwords may contain anything), so shape, size and attack signatures are checked.
export function isTopupFormData(v: unknown): v is Record<string, string | number> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false
  const entries = Object.entries(v as Record<string, unknown>)
  if (entries.length === 0 || entries.length > 20) return false
  return entries.every(([k, val]) =>
    /^[a-z][a-z0-9_]{0,31}$/i.test(k) &&
    (typeof val === 'number' || (typeof val === 'string' && val.length <= 256 && !looksMalicious(val))),
  )
}

// Group names are checked against ForeignPay's actual group list (cached).
const GROUPS_TTL_MS = 10 * 60 * 1000
let groupsCache: { names: Set<string>; at: number } | null = null

export async function isKnownGroup(name: unknown): Promise<boolean> {
  if (typeof name !== 'string' || name.length === 0 || name.length > 100) return false
  if (!groupsCache || Date.now() - groupsCache.at > GROUPS_TTL_MS) {
    const groups = (await fp.getGroups()) as Array<{ group?: string }>
    groupsCache = { names: new Set(groups.map((g) => g.group).filter(Boolean) as string[]), at: Date.now() }
  }
  return groupsCache.names.has(name)
}

export function badRequest(reply: any, message: string) {
  return reply.code(400).send({ error: { message, code: 400 } })
}
