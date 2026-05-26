import { notFound } from 'next/navigation'
import { getUser } from '@/lib/auth'
import s from './Analytics.module.css'

const ADMIN_EMAILS = new Set(['fullfocusclubru@gmail.com', 'korolev@fullfocusclub.ru'])
const API = process.env.API_URL || 'http://localhost:3001'

type Visit = {
  id: string; from: string; club: string | null; device: string | null
  browser: string | null; os: string | null
  city: string | null; region: string | null; country: string | null
  isp: string | null; vpn: boolean | null; createdAt: string
}
type Stats = {
  total: number; vpnCount: number
  bySource: { from: string; count: number }[]
  byClub: { club: string | null; count: number }[]
  byClubAndSource: { club: string | null; from: string; count: number }[]
  byDay: { day: string; count: number }[]
  byDevice: { device: string | null; count: number }[]
  byBrowser: { browser: string | null; count: number }[]
  byOS: { os: string | null; count: number }[]
  byCity: { city: string | null; count: number }[]
  byCountry: { country: string | null; count: number }[]
  byHour: { hour: number; count: number }[]
}

async function getStats(): Promise<Stats> {
  const res = await fetch(`${API}/api/analytics/stats`, { cache: 'no-store' })
  if (!res.ok) throw new Error('Failed to fetch stats')
  return res.json()
}

async function getRecent(): Promise<Visit[]> {
  const res = await fetch(`${API}/api/analytics/recent?limit=100`, { cache: 'no-store' })
  if (!res.ok) return []
  const data = await res.json()
  return data.result ?? []
}

const SOURCE_LABEL: Record<string, string> = { lklg: 'ЛК Langame', ipad: 'iPad', tv: 'TV', slideshow: 'Слайдшоу', stipay: 'Stipay' }
const DEVICE_LABEL: Record<string, string> = { mobile: '📱 Mobile', tablet: '📟 Tablet', desktop: '💻 Desktop' }

const VPN_ISP_KEYWORDS = /hosting|datacenter|data center|vpn|relay|cloud|digitalocean|linode|vultr|hetzner|ovh|amazon|google cloud|microsoft azure|cloudflare/i

function vpnLabel(vpn: boolean | null, isp: string | null): string {
  if (vpn) return '🔴 Да'
  if (isp && VPN_ISP_KEYWORDS.test(isp)) return '🟡 Возм.'
  if (vpn === false) return '🟢 Нет'
  return '—'
}

function formatDate(iso: string) {
  const d = new Date(iso)
  return d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: '2-digit' })
    + ' ' + d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
}

function HourBar({ byHour }: { byHour: { hour: number; count: number }[] }) {
  const max = Math.max(...byHour.map(r => r.count), 1)
  const map = Object.fromEntries(byHour.map(r => [r.hour, r.count]))
  return (
    <div className={s.hourGrid}>
      {Array.from({ length: 24 }, (_, h) => {
        const count = map[h] ?? 0
        const pct = Math.round((count / max) * 100)
        return (
          <div key={h} className={s.hourCol} title={`${h}:00 — ${count} визитов`}>
            <div className={s.hourBar} style={{ height: `${pct}%` }} />
            <span className={s.hourLabel}>{h}</span>
          </div>
        )
      })}
    </div>
  )
}

export default async function AdminAnalyticsPage() {
  const user = await getUser()
  if (!user || !ADMIN_EMAILS.has(user.email)) return notFound()

  const [stats, recent] = await Promise.all([getStats(), getRecent()])

  return (
    <div className={s.page}>
      <h1 className={s.title}>Аналитика переходов</h1>
      <div className={s.kpiRow}>
        <div className={s.kpi}><span className={s.kpiN}>{stats.total}</span><span className={s.kpiL}>Всего визитов</span></div>
        <div className={s.kpi}><span className={s.kpiN}>{stats.vpnCount}</span><span className={s.kpiL}>С VPN</span></div>
        <div className={s.kpi}><span className={s.kpiN}>{stats.total ? Math.round(stats.vpnCount / stats.total * 100) : 0}%</span><span className={s.kpiL}>% VPN</span></div>
      </div>

      {/* Row 1: source + club */}
      <div className={s.grid}>
        <section className={s.card}>
          <h2 className={s.cardTitle}>По источнику</h2>
          <table className={s.table}>
            <thead><tr><th>Источник</th><th>Визиты</th></tr></thead>
            <tbody>
              {stats.bySource.map(r => (
                <tr key={r.from}><td>{SOURCE_LABEL[r.from] ?? r.from}</td><td>{r.count}</td></tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className={s.card}>
          <h2 className={s.cardTitle}>По клубу</h2>
          <table className={s.table}>
            <thead><tr><th>Клуб</th><th>Визиты</th></tr></thead>
            <tbody>
              {stats.byClub.map(r => (
                <tr key={r.club}><td>{r.club ?? '—'}</td><td>{r.count}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      {/* Row 2: device + browser + OS */}
      <div className={s.grid3}>
        <section className={s.card}>
          <h2 className={s.cardTitle}>Устройства</h2>
          <table className={s.table}>
            <thead><tr><th>Тип</th><th>Визиты</th></tr></thead>
            <tbody>
              {stats.byDevice.map(r => (
                <tr key={r.device}><td>{DEVICE_LABEL[r.device ?? ''] ?? r.device ?? '—'}</td><td>{r.count}</td></tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className={s.card}>
          <h2 className={s.cardTitle}>Браузеры</h2>
          <table className={s.table}>
            <thead><tr><th>Браузер</th><th>Визиты</th></tr></thead>
            <tbody>
              {stats.byBrowser.map(r => (
                <tr key={r.browser}><td>{r.browser ?? '—'}</td><td>{r.count}</td></tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className={s.card}>
          <h2 className={s.cardTitle}>ОС</h2>
          <table className={s.table}>
            <thead><tr><th>Система</th><th>Визиты</th></tr></thead>
            <tbody>
              {stats.byOS.map(r => (
                <tr key={r.os}><td>{r.os ?? '—'}</td><td>{r.count}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      {/* Row 3: city + country */}
      <div className={s.grid}>
        <section className={s.card}>
          <h2 className={s.cardTitle}>Топ городов</h2>
          <table className={s.table}>
            <thead><tr><th>Город</th><th>Визиты</th></tr></thead>
            <tbody>
              {stats.byCity.map(r => (
                <tr key={r.city}><td>{r.city ?? '—'}</td><td>{r.count}</td></tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className={s.card}>
          <h2 className={s.cardTitle}>По странам</h2>
          <table className={s.table}>
            <thead><tr><th>Страна</th><th>Визиты</th></tr></thead>
            <tbody>
              {stats.byCountry.map(r => (
                <tr key={r.country}><td>{r.country ?? '—'}</td><td>{r.count}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      {/* Клуб × Источник */}
      <section className={s.card}>
        <h2 className={s.cardTitle}>Клуб × Источник</h2>
        <table className={s.table}>
          <thead><tr><th>Клуб</th><th>Источник</th><th>Визиты</th></tr></thead>
          <tbody>
            {stats.byClubAndSource.map(r => (
              <tr key={`${r.club}-${r.from}`}>
                <td>{r.club ?? '—'}</td>
                <td>{SOURCE_LABEL[r.from] ?? r.from}</td>
                <td>{r.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Пиковые часы */}
      <section className={s.card}>
        <h2 className={s.cardTitle}>Активность по часам</h2>
        <HourBar byHour={stats.byHour} />
      </section>

      {/* По дням */}
      <section className={s.card}>
        <h2 className={s.cardTitle}>По дням (последние 30)</h2>
        <table className={s.table}>
          <thead><tr><th>День</th><th>Визиты</th></tr></thead>
          <tbody>
            {stats.byDay.map(r => (
              <tr key={r.day}><td>{String(r.day).slice(0, 10)}</td><td>{r.count}</td></tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Последние визиты */}
      <section className={s.card}>
        <h2 className={s.cardTitle}>Последние визиты</h2>
        <table className={s.table}>
          <thead>
            <tr><th>Дата и время</th><th>Клуб</th><th>Источник</th><th>Устройство</th><th>Браузер</th><th>ОС</th><th>Город</th><th>Провайдер</th><th>VPN</th></tr>
          </thead>
          <tbody>
            {recent.map(v => (
              <tr key={v.id}>
                <td className={s.mono}>{formatDate(v.createdAt)}</td>
                <td>{v.club ?? '—'}</td>
                <td>{SOURCE_LABEL[v.from] ?? v.from}</td>
                <td>{DEVICE_LABEL[v.device ?? ''] ?? v.device ?? '—'}</td>
                <td>{v.browser ?? '—'}</td>
                <td>{v.os ?? '—'}</td>
                <td>{v.city ? `${v.city}${v.region ? `, ${v.region}` : ''}` : '—'}</td>
                <td className={s.isp}>{v.isp ?? '—'}</td>
                <td>{vpnLabel(v.vpn, v.isp)}</td>
              </tr>
            ))}
            {recent.length === 0 && (
              <tr><td colSpan={9} className={s.empty}>Визитов пока нет</td></tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  )
}
