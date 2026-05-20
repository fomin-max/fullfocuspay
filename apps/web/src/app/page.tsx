import { getTranslations } from 'next-intl/server'
import { NavbarServer as Navbar } from '@/components/layout/NavbarServer'
import { GroupsGrid } from '@/components/home/GroupsGrid'
import { SteamQuickPay } from '@/components/home/SteamQuickPay'
import { getUser } from '@/lib/auth'
import s from './Home.module.css'

async function getGroups() {
  try {
    const res = await fetch(`${process.env.API_URL || 'http://localhost:3001'}/api/groups`, {
      next: { revalidate: 300 },
    })
    if (!res.ok) return []
    const data = await res.json()
    return data.result ?? []
  } catch {
    return []
  }
}

export default async function HomePage() {
  const [groups, user, t] = await Promise.all([getGroups(), getUser(), getTranslations('home')])
  const count = groups.length > 0 ? groups.length : 100
  const displayName = user?.name || user?.email?.split('@')[0] || null

  return (
    <div className={s.page}>
      <Navbar />

      <main className={s.main}>

        {/* Page header */}
        <div className={s.pageHead}>
          <div>
            <div className={s.crumb}>
              <span>{t('crumbServices')}</span>
              <span className={s.sep}>/</span>
              <span>{t('crumbGames')}</span>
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

        {/* Stats trust bar */}
        <section className={s.statsStrip} aria-label="Service metrics">

          {/* Fulfilled cell */}
          <div className={s.statLive}>
            <span className={s.statLiveL}>{t('statsLive')}</span>
            <span className={s.statLiveN}>350+</span>
            <span className={s.statLiveSub}>{t('statsLiveSub')}</span>
          </div>

          {/* Services */}
          <div className={s.statItem}>
            <div className={s.statIco}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/>
                <rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>
              </svg>
            </div>
            <span className={s.statL}>{t('statsServices')}</span>
            <div className={s.statRow}>
              <span className={s.statN}>{count}</span>
            </div>
          </div>

          {/* Delivery */}
          <div className={s.statItem}>
            <div className={s.statIco}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>
              </svg>
            </div>
            <span className={s.statL}>{t('statsDelivery')}</span>
            <div className={s.statRow}>
              <span className={s.statN}>42<span className={s.unit}>s</span></span>
              <svg className={s.spark} viewBox="0 0 60 20" fill="none" preserveAspectRatio="none">
                <polyline points="0,14 8,11 14,13 20,9 26,10 32,6 40,8 48,5 54,6 60,4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
              </svg>
            </div>
          </div>

          {/* Success rate */}
          <div className={s.statItem}>
            <div className={[s.statIco, s.statIcoGreen].join(' ')}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>
                <path d="m9 12 2 2 4-4"/>
              </svg>
            </div>
            <span className={s.statL}>{t('statsSuccess')}</span>
            <div className={s.statRow}>
              <span className={s.statN}>98.4<span className={s.unit}>%</span></span>
              <span className={s.statDelta}>+0.3</span>
            </div>
          </div>

          {/* Avg top-up */}
          <div className={s.statItem}>
            <div className={s.statIco}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 7 13.5 15.5 8.5 10.5 2 17"/><path d="M16 7h6v6"/>
              </svg>
            </div>
            <span className={s.statL}>{t('statsAvgOrder')}</span>
            <div className={s.statRow}>
              <span className={s.statN}>~1 500<span className={s.unit}>₽</span></span>
            </div>
          </div>

        </section>

        {/* Popular services */}
        <section>
          <h2 className={s.groupsHead}>{t('popularServices')}</h2>
          <GroupsGrid groups={groups} />
        </section>

      </main>
    </div>
  )
}
