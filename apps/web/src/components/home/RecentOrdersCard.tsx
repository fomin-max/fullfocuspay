'use client'
import Link from 'next/link'
import { useState, useEffect, useCallback } from 'react'
import { useTranslations, useLocale } from 'next-intl'
import s from './RecentOrdersCard.module.css'

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'

const SERVICE_ICONS: Record<string, string> = {
  'Steam': '/assets/services/steam.svg',
  'Discord': '/assets/services/discord.svg',
  'Epic Games': '/assets/services/epic.svg',
  'Spotify': '/assets/services/spotify.svg',
  'Netflix': '/assets/services/netflix.svg',
  'PlayStation': '/assets/services/playstation.svg',
  'Roblox': '/assets/services/roblox.svg',
  'Xbox': '/assets/services/xbox.svg',
  'Riot Games': '/assets/services/riot.svg',
  'OpenAI': '/assets/services/openai.svg',
  'Claude': '/assets/services/claude.svg',
}

function serviceIcon(productName: string): string | null {
  for (const [key, icon] of Object.entries(SERVICE_ICONS)) {
    if (productName.toLowerCase().includes(key.toLowerCase())) return icon
  }
  return null
}

function timeAgo(dateStr: string, locale: string): string {
  const now = Date.now()
  const diff = Math.floor((now - new Date(dateStr).getTime()) / 1000)
  const isRu = locale === 'ru'
  if (diff < 90) return isRu ? 'только что' : 'just now'
  if (diff < 3600) {
    const m = Math.floor(diff / 60)
    return isRu ? `${m} мин.` : `${m}m ago`
  }
  if (diff < 86400) {
    const h = Math.floor(diff / 3600)
    return isRu ? `${h} ч.` : `${h}h ago`
  }
  const d = Math.floor(diff / 86400)
  if (d < 7) return isRu ? `${d} дн.` : `${d}d ago`
  return new Date(dateStr).toLocaleDateString(isRu ? 'ru-RU' : 'en-US', { day: 'numeric', month: 'short' })
}

interface Order {
  id: string
  productName: string
  productType: string
  status: string
  amount: number
  userAmount: number
  currency: string
  paymentMethod: string | null
  createdAt: string
  steamLogin: string | null
}

export function RecentOrdersCard({ isLoggedIn }: { isLoggedIn: boolean }) {
  const t = useTranslations('home')
  const tOrders = useTranslations('orders')
  const tNav = useTranslations('nav')
  const locale = useLocale()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(false)
  const [loaded, setLoaded] = useState(false)

  const fetchOrders = useCallback(async () => {
    if (!isLoggedIn) return
    setLoading(true)
    try {
      const res = await fetch(`${API}/api/orders/mine`, { credentials: 'include' })
      if (res.ok) {
        const data = await res.json()
        setOrders((data.result ?? []).slice(0, 7))
      }
    } catch {}
    setLoading(false)
    setLoaded(true)
  }, [isLoggedIn])

  useEffect(() => { fetchOrders() }, [fetchOrders])

  function statusClass(status: string): string {
    if (status === 'completed') return s.statusSuccess
    if (status === 'processing' || status === 'paid') return s.statusPending
    if (status === 'failed' || status === 'expired' || status === 'refunded') return s.statusFailed
    return ''
  }

  function statusLabel(status: string): string {
    const map: Record<string, string> = {
      completed: tOrders('statusCompleted'),
      processing: tOrders('statusProcessing'),
      paid: tOrders('statusPaid'),
      failed: tOrders('statusFailed'),
      refunded: tOrders('statusRefunded'),
      expired: tOrders('statusExpired'),
      awaiting_payment: tOrders('statusAwaiting'),
      pending: tOrders('statusPending'),
    }
    return map[status] ?? status
  }

  return (
    <div className={s.card}>
      <div className={s.head}>
        <div>
          <div className={s.title}>{t('recentOrders.title')}</div>
          {loaded && orders.length > 0 && (
            <div className={s.sub}>{t('recentOrders.last30d')}</div>
          )}
        </div>
        {isLoggedIn && (
          <Link href="/orders" className={s.viewAll}>
            {t('recentOrders.viewAll')}
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m9 6 6 6-6 6"/>
            </svg>
          </Link>
        )}
      </div>

      {!isLoggedIn ? (
        <div className={s.empty}>
          <div className={s.emptyIcon}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="5" width="20" height="14" rx="2"/>
              <path d="M2 10h20"/>
            </svg>
          </div>
          <div className={s.emptyText}>{t('recentOrders.signIn')}</div>
          <Link href="/login" className={s.signInBtn}>{tNav('signIn')}</Link>
        </div>
      ) : !loaded || loading ? (
        <div className={s.skeleton}>
          {[0, 1, 2].map(i => <div key={i} className={s.skeletonRow} />)}
        </div>
      ) : orders.length === 0 ? (
        <div className={s.empty}>
          <div className={s.emptyIcon}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/>
              <rect x="9" y="3" width="6" height="4" rx="1"/>
            </svg>
          </div>
          <div className={s.emptyText}>{tOrders('empty')}</div>
          <div className={s.emptyHint}>{tOrders('emptyHint')}</div>
        </div>
      ) : (
        <div className={s.list}>
          {orders.map((order) => {
            const icon = serviceIcon(order.productName)
            const shortId = `FFP-${order.id.slice(-7).toUpperCase()}`
            return (
              <Link key={order.id} href={`/orders/${order.id}`} className={s.item}>
                <div className={s.logo}>
                  {icon ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={icon}
                      alt=""
                      width={36}
                      height={36}
                      style={{ objectFit: 'contain', width: 36, height: 36 }}
                    />
                  ) : (
                    <span className={s.logoFallback}>{order.productName[0]}</span>
                  )}
                </div>
                <div className={s.main}>
                  <div className={s.itemTitle}>{order.productName}</div>
                  <div className={s.itemSub}>
                    <span className={s.itemId}>{shortId}</span>
                    <span className={s.dotSep} />
                    <span>{timeAgo(order.createdAt, locale)}</span>
                  </div>
                </div>
                <div className={s.right}>
                  <div className={s.amount}>{order.userAmount.toLocaleString(locale === 'ru' ? 'ru-RU' : 'en-US')} ₽</div>
                  <div className={`${s.status} ${statusClass(order.status)}`}>
                    <span className={s.statusDot} />
                    {statusLabel(order.status)}
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
