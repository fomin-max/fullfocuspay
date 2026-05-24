import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import s from './NewProducts.module.css'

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

function groupIcon(group?: string): string | null {
  if (!group) return null
  for (const [key, icon] of Object.entries(SERVICE_ICONS)) {
    if (group.toLowerCase().includes(key.toLowerCase())) return icon
  }
  return null
}

export async function NewProducts({ products }: { products: Product[] }) {
  const t = await getTranslations('home')

  return (
    <section>
      <div className={s.head}>
        <h2 className={s.title}>{t('newProducts.title')}</h2>
        <Link href="/services" className={s.seeAll}>{t('newProducts.seeAll')}</Link>
      </div>
      <div className={s.grid}>
        {products.map((p) => {
          const icon = groupIcon(p.group)
          const price = p.price ?? p.retail_price
          const href = p.group
            ? `/services/${encodeURIComponent(p.group)}/${p.product_id}`
            : '/services'
          return (
            <Link key={p.product_id} href={href} className={s.card}>
              <div className={s.newBadge}>{t('newProducts.newBadge')}</div>
              <div className={s.iconWrap}>
                {icon
                  ? <img src={icon} alt="" width={32} height={32} style={{ objectFit: 'contain', display: 'block' }} />
                  : <span className={s.iconFallback}>{(p.group ?? p.name)[0]}</span>
                }
              </div>
              <div className={s.cardBody}>
                <span className={s.cardName}>{p.name}</span>
                {p.group && <span className={s.cardGroup}>{p.group}</span>}
                {price ? <span className={s.cardPrice}>{price.toLocaleString('ru-RU')} ₽</span> : null}
              </div>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
