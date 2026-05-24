import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import s from './NewArrivalsCard.module.css'

interface Product {
  product_id: number | string
  name: string
  group?: string
  type?: string
  price?: number
  retail_price?: number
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
}

function groupIcon(name: string, group?: string): string | null {
  const haystack = `${name} ${group ?? ''}`.toLowerCase()
  for (const [key, icon] of Object.entries(SERVICE_ICONS)) {
    if (haystack.includes(key.toLowerCase())) return icon
  }
  return null
}

function initial(name: string): string {
  return name.trim()[0]?.toUpperCase() ?? '?'
}

export async function NewArrivalsCard({ products }: { products: Product[] }) {
  const t = await getTranslations('home')

  return (
    <div className={s.card}>
      <div className={s.head}>
        <div>
          <div className={s.title}>{t('newArrivals.title')}</div>
          <div className={s.sub}>{t('newArrivals.sub')}</div>
        </div>
        <Link href="/services" className={s.viewAll}>
          {t('newArrivals.viewAll')}
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m9 6 6 6-6 6"/>
          </svg>
        </Link>
      </div>

      <div className={s.list}>
        {products.map((p) => {
          const icon = groupIcon(p.name, p.group)
          const price = p.price ?? p.retail_price
          const href = p.group
            ? `/services/${encodeURIComponent(p.group)}/${p.product_id}`
            : '/services'

          return (
            <Link key={p.product_id} href={href} className={s.item}>
              <div className={s.logo}>
                {icon ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={icon} alt="" width={36} height={36} style={{ objectFit: 'contain', width: 36, height: 36 }} />
                ) : (
                  <span className={s.logoFallback}>{initial(p.name)}</span>
                )}
              </div>
              <div className={s.main}>
                <div className={s.name}>{p.name}</div>
                {p.group && <div className={s.group}>{p.group}</div>}
              </div>
              <div className={s.right}>
                {price ? (
                  <div className={s.price}>{price.toLocaleString('ru-RU')} ₽</div>
                ) : null}
                <span className={s.badge}>{t('newProducts.newBadge')}</span>
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
