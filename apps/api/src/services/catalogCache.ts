import * as fp from './foreignpay.js'
import { alert } from './alerts.js'

// In-process cache for ForeignPay catalog data.
// Goal: client traffic (users, SSR, bots) must not translate 1:1 into requests to ForeignPay.
// - concurrent misses for the same key share one upstream request
// - on upstream error the last good value is served (stale-if-error)
// - an empty catalog is treated as suspicious: keep the last good value and alert

const GROUPS_TTL = 10 * 60 * 1000
const PRODUCTS_TTL = 5 * 60 * 1000
const PRODUCT_TTL = 10 * 60 * 1000
const FORM_TTL = 30 * 60 * 1000

type Entry = { value: unknown; at: number }
const store = new Map<string, Entry>()
const inflight = new Map<string, Promise<unknown>>()

export async function cached<T>(
  key: string,
  ttl: number,
  load: () => Promise<T>,
  opts: { rejectEmpty?: boolean } = {},
): Promise<T> {
  const hit = store.get(key)
  if (hit && Date.now() - hit.at < ttl) return hit.value as T

  // stale-while-revalidate: ForeignPay sometimes takes 10–20 s per request,
  // so a visitor gets the last good value instantly and the refresh runs in background
  // (the refresh never rejects when a stale value exists — see catch below)
  if (hit) {
    void refresh(key, ttl, load, opts, hit)
    return hit.value as T
  }
  return refresh(key, ttl, load, opts, undefined)
}

function refresh<T>(
  key: string,
  ttl: number,
  load: () => Promise<T>,
  opts: { rejectEmpty?: boolean },
  hit: Entry | undefined,
): Promise<T> {
  const pending = inflight.get(key)
  if (pending) return pending as Promise<T>

  const p = (async () => {
    try {
      const value = await load()
      if (opts.rejectEmpty && Array.isArray(value) && value.length === 0) {
        alert(`fp-empty:${key.split(':')[0]}`,
          `ForeignPay вернул ПУСТОЙ ${key.startsWith('groups') ? 'список групп' : 'каталог'} (${key}). ` +
          (hit ? 'Показываем последнюю сохранённую версию.' : 'Сохранённой версии нет — на сайте будет пусто.') +
          ' Возможно, к токену не подключены товары — писать в ForeignPay.')
        if (hit) {
          hit.at = Date.now() - ttl + 60_000 // retry in ~1 min, not on every request
          return hit.value as T
        }
      }
      store.set(key, { value, at: Date.now() })
      return value
    } catch (e) {
      if (hit) {
        hit.at = Date.now() - ttl + 60_000 // serve stale, retry upstream in ~1 min
        return hit.value as T
      }
      throw e
    } finally {
      inflight.delete(key)
    }
  })()

  inflight.set(key, p)
  return p
}

export type Currency = 'RUB' | 'USD'

export function getAllGroups() {
  return cached('groups', GROUPS_TTL, () => fp.getGroups() as Promise<any[]>, { rejectEmpty: true })
}

export async function getGroups(category?: string) {
  const all = await getAllGroups()
  return category ? all.filter((g: any) => g.category === category) : all
}

export function getAllProducts(currency: Currency = 'RUB') {
  return cached(`products:${currency}`, PRODUCTS_TTL, () => fp.getProducts(undefined, currency) as Promise<any[]>, { rejectEmpty: true })
}

export async function getProducts(type?: string, currency: Currency = 'RUB') {
  const all = await getAllProducts(currency)
  return type ? all.filter((p: any) => p.type === type) : all
}

/**
 * Product from the cached catalog, or null if no such id/type exists.
 * product_id is unique only within a type: e.g. 658 is both a TOPUP (Honor of Kings)
 * and a VOUCHER (Mobile Legends), so the type must be part of the lookup.
 */
export async function findProduct(id: string | number, type?: string) {
  const all = await getAllProducts('RUB')
  return all.find((x: any) => String(x.product_id) === String(id) && (!type || x.type === type)) ?? null
}

export function getProduct(type: string, id: string) {
  return cached(`product:${type}:${id}`, PRODUCT_TTL, () => fp.getProduct(type, id))
}

export function getGroupForm(group: string) {
  return cached(`form:${group}`, FORM_TTL, () => fp.getGroupForm(group))
}

export async function isKnownGroup(name: string) {
  const all = await getAllGroups()
  return all.some((g: any) => g.group === name)
}
