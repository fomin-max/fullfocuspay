import { getTranslations } from 'next-intl/server'
import { NavbarServer as Navbar } from '@/components/layout/NavbarServer'
import { GroupsGrid } from '@/components/home/GroupsGrid'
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
  const groups = await getGroups()
  const t = await getTranslations('home')
  const count = groups.length > 0 ? groups.length : 100

  const STATS = [
    { value: `${count}+`, label: t('stats.services') },
    { value: '42 sec',    label: t('stats.delivery') },
    { value: '98.4%',     label: t('stats.successRate') },
  ]

  return (
    <div className={s.page}>
      <Navbar />

      <main className={s.main}>

        {/* Hero */}
        <section className={s.hero}>
          <div className={s.heroBloom} />
          <div className={s.heroGrid} />

          <div className={s.heroInner}>
            <div className={s.heroContent}>
              {/* Live pill */}
              <div className={s.livePill}>
                <span className={s.liveDot} />
                {t('live')}
              </div>

              <h1 className={s.headline}>
                {t('headline').split('\n').map((line, i, arr) => (
                  <span key={i}>{line}{i < arr.length - 1 && <br />}</span>
                ))}
              </h1>

              <p className={s.subline}>
                {t('subline', { count })}
              </p>

              <div className={s.heroBtns}>
                <a href="/top-up" className={s.btnPrimary}>
                  {t('topupSteam')}
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14M12 5l7 7-7 7"/>
                  </svg>
                </a>
                <a href="/services" className={s.btnGhost}>
                  {t('browse')}
                </a>
              </div>
            </div>

            {/* Stats */}
            <div className={s.stats}>
              {STATS.map(({ value, label }) => (
                <div key={label} className={s.stat}>
                  <div className={s.statValue}>{value}</div>
                  <div className={s.statLabel}>{label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Groups grid */}
        <section id="popular">
          <h2 className={s.groupsHead}>{t('allServices')}</h2>
          <GroupsGrid groups={groups} />
        </section>

      </main>
    </div>
  )
}
