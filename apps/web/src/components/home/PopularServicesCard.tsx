'use client'
import Link from 'next/link'
import { useState, useMemo } from 'react'
import { useTranslations } from 'next-intl'
import s from './PopularServicesCard.module.css'

interface Group {
  group: string
  icon?: string
  category?: string
}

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
  'miHoYo': '/assets/services/mihoyo.svg',
}

const POPULAR_ORDER = [
  'Steam', 'Discord', 'Roblox', 'Spotify', 'Netflix',
  'PlayStation', 'Epic Games', 'Xbox', 'Riot Games',
  'OpenAI', 'Claude', 'Telegram Stars', 'miHoYo',
]

const POPULAR_BADGE_SERVICES = new Set(['Steam', 'Discord', 'Spotify'])

function popularityIndex(name: string) {
  const i = POPULAR_ORDER.indexOf(name)
  return i === -1 ? POPULAR_ORDER.length : i
}

const MAX_TILES = 8

export function PopularServicesCard({ groups }: { groups: Group[] }) {
  const t = useTranslations('home')
  const tg = useTranslations('groups')
  const [activeTab, setActiveTab] = useState('All')
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({})

  const unique = useMemo(
    () => groups.filter((g, i, arr) => arr.findIndex(x => x.group === g.group) === i),
    [groups],
  )

  const gameCnt = useMemo(() => unique.filter(g => g.category === 'games').length, [unique])
  const bizCnt = useMemo(() => unique.filter(g => g.category === 'business').length, [unique])

  const filtered = useMemo(() =>
    unique
      .filter(g => activeTab === 'All' || g.category === activeTab)
      .sort((a, b) => popularityIndex(a.group) - popularityIndex(b.group))
      .slice(0, MAX_TILES),
    [unique, activeTab],
  )

  const tabs = [
    { key: 'All', label: tg('all'), count: unique.length },
    { key: 'games', label: tg('games'), count: gameCnt },
    { key: 'business', label: tg('business'), count: bizCnt },
  ]

  return (
    <div className={s.card}>
      <div className={s.head}>
        <div>
          <div className={s.title}>{t('popularServices')}</div>
          <div className={s.sub}>{t('popularCard.sub')}</div>
        </div>
        <div className={s.tabs} role="tablist">
          {tabs.map(tab => (
            <button
              key={tab.key}
              role="tab"
              aria-selected={activeTab === tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`${s.tab} ${activeTab === tab.key ? s.tabActive : ''}`}
            >
              {tab.label}
              <span className={s.tabCount}>{tab.count}</span>
            </button>
          ))}
        </div>
      </div>

      <div className={s.grid}>
        {filtered.map((group) => {
          const localIcon = SERVICE_ICONS[group.group]
          const iconSrc = group.icon || localIcon
          const isPopular = POPULAR_BADGE_SERVICES.has(group.group)
          const sub = group.category === 'games'
            ? tg('games')
            : group.category === 'business'
              ? tg('business')
              : null

          return (
            <Link
              key={group.group}
              href={`/services/${encodeURIComponent(group.group)}`}
              className={s.service}
            >
              {isPopular && <span className={s.badge}>{t('popularBadge')}</span>}
              <div className={s.logo}>
                {iconSrc && !imgErrors[group.group] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={iconSrc}
                    alt={group.group}
                    width={44}
                    height={44}
                    loading="lazy"
                    onError={() => setImgErrors(e => ({ ...e, [group.group]: true }))}
                    style={{ objectFit: 'contain', width: 44, height: 44 }}
                  />
                ) : (
                  <span className={s.logoFallback}>{group.group[0]}</span>
                )}
              </div>
              <div className={s.name}>{group.group}</div>
              <div className={s.meta}>
                {sub && <><span className={s.metaType}>{sub}</span><span className={s.metaDot} /></>}
                <span>{t('statsInstant')}</span>
              </div>
            </Link>
          )
        })}
      </div>

      <div className={s.foot}>
        <Link href="/services" className={s.footLink}>{t('newProducts.seeAll')}</Link>
      </div>
    </div>
  )
}
