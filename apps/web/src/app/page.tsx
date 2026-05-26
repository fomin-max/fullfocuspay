import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { NavbarServer as Navbar } from '@/components/layout/NavbarServer'
import { SteamQuickPay } from '@/components/home/SteamQuickPay'
import { PopularServicesCard } from '@/components/home/PopularServicesCard'
import { NewArrivalsCard } from '@/components/home/NewArrivalsCard'
import { VisitTracker } from '@/components/analytics/VisitTracker'
import { getUser } from '@/lib/auth'
import s from './Home.module.css'

const API = process.env.API_URL || 'http://localhost:3001'

async function getGroups() {
  try {
    const res = await fetch(`${API}/api/groups`, { next: { revalidate: 300 } })
    if (!res.ok) return []
    const data = await res.json()
    return data.result ?? []
  } catch {
    return []
  }
}

async function getStats() {
  try {
    const res = await fetch(`${API}/api/stats`, { next: { revalidate: 60 } })
    if (!res.ok) return null
    const data = await res.json()
    return data.result ?? null
  } catch {
    return null
  }
}
async function getNewProducts() {
  try {
    const res = await fetch(`${API}/api/products/new?limit=8`, { next: { revalidate: 300 } })
    if (!res.ok) return []
    const data = await res.json()
    return data.result ?? []
  } catch {
    return []
  }
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>
}) {
  const [groups, user, t, stats, newProducts, sp] = await Promise.all([
    getGroups(), getUser(), getTranslations('home'), getStats(), getNewProducts(), searchParams,
  ])
  const count = groups.length > 0 ? groups.length : 100
  const displayName = user?.name || user?.email?.split('@')[0] || null
  const visitFrom = sp.from
  const visitClub = sp.club

  return (
    <div className={s.page}>
      {visitFrom && <VisitTracker from={visitFrom} club={visitClub} />}
      <Navbar />

      <main className={s.main}>

        {/* Page header */}
        <div className={s.pageHead}>
          <div>
            <div className={s.crumb}>
              <Link href="/services" className={s.crumbLink}>{t('crumbServices')}</Link>
              <span className={s.sep}>/</span>
              <Link href="/services?category=games" className={s.crumbLink}>{t('crumbGames')}</Link>
              <span className={s.sep}>/</span>
              <span style={{ color: 'var(--pay-fg-2)' }}>Steam</span>
            </div>
            <h1 className={s.pageTitle}>
              {user && displayName
                ? t('titleAuth', { name: displayName })
                : t('titleGuest')
              }
            </h1>
            <p className={s.pageSub}>
              {user ? t('subAuth') : t('subGuest')}
            </p>
          </div>
          <span className={s.livePill}>
            <span className={s.liveDot} />
            {t('live')}
          </span>
        </div>

        {/* Steam Quick Pay inline widget */}
        <SteamQuickPay isLoggedIn={!!user} userName={displayName} />

        {/* Stats trust bar — 4 equal columns */}
        <section className={s.statsStrip} aria-label="Service metrics">
          <div className={s.statItem}>
            <span className={s.statL}>{t('statsServices')}</span>
            <span className={s.statN}>{count}</span>
          </div>
          <div className={s.statItem}>
            <span className={s.statL}>{t('statsDelivery')}</span>
            <span className={s.statN}>{t('statsInstant')}</span>
          </div>
          <div className={s.statItem}>
            <span className={s.statL}>{t('statsSuccess')}</span>
            <span className={s.statN}>98.4<span className={s.unit}>%</span><span className={s.statDelta}>+0.3</span></span>
          </div>
          <div className={s.statItem}>
            <span className={s.statL}>{t('statsOrders')}</span>
            <span className={s.statN}>{stats?.ordersCompleted ?? 420}<span className={s.unit}>+</span></span>
          </div>
        </section>

        {/* Two-column main section */}
        <div className={s.gridMain}>
          <PopularServicesCard groups={groups} />
          <NewArrivalsCard products={newProducts} />
        </div>

      </main>
    </div>
  )
}
