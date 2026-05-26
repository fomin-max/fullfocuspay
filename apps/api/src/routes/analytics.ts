import type { FastifyInstance } from 'fastify'
import { prisma } from '../lib/prisma.js'

const VALID_FROM = new Set(['lklg', 'ipad', 'tv', 'slideshow', 'stipay'])
const VALID_CLUB = new Set(['komenda', 'electra', 'prosvet', 'vaska', 'tehno', 'sadovaya', 'manta'])

function parseDevice(ua: string): 'mobile' | 'tablet' | 'desktop' {
  const s = ua.toLowerCase()
  if (/ipad|tablet|(android(?!.*mobile))/.test(s)) return 'tablet'
  if (/mobile|android|iphone|ipod|blackberry|windows phone/.test(s)) return 'mobile'
  return 'desktop'
}

function parseBrowser(ua: string): string {
  const s = ua.toLowerCase()
  if (s.includes('edg/')) return 'Edge'
  if (s.includes('opr/') || s.includes('opera')) return 'Opera'
  if (s.includes('samsungbrowser')) return 'Samsung'
  if (s.includes('chrome') && !s.includes('chromium')) return 'Chrome'
  if (s.includes('chromium')) return 'Chromium'
  if (s.includes('firefox')) return 'Firefox'
  if (s.includes('safari') && !s.includes('chrome')) return 'Safari'
  return 'Other'
}

function parseOS(ua: string): string {
  const s = ua.toLowerCase()
  if (s.includes('iphone') || s.includes('ipod')) return 'iOS'
  if (s.includes('ipad')) return 'iPadOS'
  if (s.includes('android')) return 'Android'
  if (s.includes('windows')) return 'Windows'
  if (s.includes('macintosh') || s.includes('mac os x')) return 'macOS'
  if (s.includes('linux')) return 'Linux'
  return 'Other'
}

const LOCAL_IP = /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::1$|localhost)/

async function fetchWithTimeout(url: string, ms = 2000): Promise<any> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), ms)
  try {
    const res = await fetch(url, { signal: controller.signal })
    return await res.json()
  } finally {
    clearTimeout(timeout)
  }
}

async function fetchGeo(ip: string): Promise<{ city: string; region: string; country: string; isp: string } | null> {
  if (!ip || LOCAL_IP.test(ip)) return null
  try {
    const data = await fetchWithTimeout(`http://ip-api.com/json/${ip}?fields=status,city,regionName,country,isp`)
    if (data.status !== 'success') return null
    return { city: data.city, region: data.regionName, country: data.country, isp: data.isp }
  } catch {
    return null
  }
}

async function fetchVpn(ip: string): Promise<boolean | null> {
  if (!ip || LOCAL_IP.test(ip)) return null
  try {
    const data = await fetchWithTimeout(`https://proxycheck.io/v2/${ip}?vpn=1`)
    if (data.status !== 'ok') return null
    return data[ip]?.proxy === 'yes'
  } catch {
    return null
  }
}

export async function analyticsRoutes(app: FastifyInstance) {
  app.post('/analytics/visit', async (req, reply) => {
    const { from, club } = req.body as { from?: string; club?: string }

    if (!from) return reply.code(400).send({ error: 'from is required' })
    if (!VALID_FROM.has(from)) return reply.code(400).send({ error: 'invalid from' })
    if (club && !VALID_CLUB.has(club)) return reply.code(400).send({ error: 'invalid club' })

    const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim()
      || req.ip
      || null
    const ua = req.headers['user-agent'] || ''
    const device = parseDevice(ua)
    const browser = parseBrowser(ua)
    const os = parseOS(ua)

    const visit = await prisma.visit.create({ data: { from, club: club || null, ip, device, browser, os } })

    // Geo + VPN lookup in background — don't block response
    if (ip) {
      Promise.all([fetchGeo(ip), fetchVpn(ip)]).then(([geo, vpn]) => {
        const data = { ...(geo ?? {}), ...(vpn !== null ? { vpn } : {}) }
        if (Object.keys(data).length === 0) return
        prisma.visit.update({ where: { id: visit.id }, data }).catch(() => {})
      })
    }

    return reply.code(204).send()
  })

  app.get('/analytics/recent', async (req, reply) => {
    const limit = Math.min(Number((req.query as any).limit) || 50, 200)
    const visits = await prisma.visit.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
      select: { id: true, from: true, club: true, device: true, browser: true, os: true, city: true, region: true, country: true, isp: true, vpn: true, createdAt: true },
    })
    return { result: visits }
  })

  app.get('/analytics/stats', async (_req, reply) => {
    const [
      bySource, byClub, byClubAndSource, byDay,
      byDevice, byBrowser, byOS, byCity, byCountry,
      byHour, vpnCount, total,
    ] = await Promise.all([
      prisma.visit.groupBy({ by: ['from'], _count: true, orderBy: { _count: { from: 'desc' } } }),
      prisma.visit.groupBy({ by: ['club'], _count: true, orderBy: { _count: { club: 'desc' } } }),
      prisma.visit.groupBy({ by: ['club', 'from'], _count: true, orderBy: [{ club: 'asc' }, { _count: { from: 'desc' } }] }),
      prisma.$queryRaw<{ day: string; count: bigint }[]>`
        SELECT DATE("createdAt") AS day, COUNT(*) AS count
        FROM "Visit" GROUP BY day ORDER BY day DESC LIMIT 30
      `,
      prisma.visit.groupBy({ by: ['device'], _count: true, orderBy: { _count: { device: 'desc' } } }),
      prisma.visit.groupBy({ by: ['browser'], _count: true, orderBy: { _count: { browser: 'desc' } } }),
      prisma.visit.groupBy({ by: ['os'], _count: true, orderBy: { _count: { os: 'desc' } } }),
      prisma.visit.groupBy({ by: ['city'], _count: true, orderBy: { _count: { city: 'desc' } }, take: 10, where: { city: { not: null } } }),
      prisma.visit.groupBy({ by: ['country'], _count: true, orderBy: { _count: { country: 'desc' } }, where: { country: { not: null } } }),
      prisma.$queryRaw<{ hour: number; count: bigint }[]>`
        SELECT EXTRACT(HOUR FROM "createdAt") AS hour, COUNT(*) AS count
        FROM "Visit" GROUP BY hour ORDER BY hour ASC
      `,
      prisma.visit.count({ where: { vpn: true } }),
      prisma.visit.count(),
    ])

    return {
      total,
      vpnCount,
      bySource: bySource.map(r => ({ from: r.from, count: r._count })),
      byClub: byClub.map(r => ({ club: r.club, count: r._count })),
      byClubAndSource: byClubAndSource.map(r => ({ club: r.club, from: r.from, count: r._count })),
      byDay: byDay.map(r => ({ day: r.day, count: Number(r.count) })),
      byDevice: byDevice.map(r => ({ device: r.device, count: r._count })),
      byBrowser: byBrowser.map(r => ({ browser: r.browser, count: r._count })),
      byOS: byOS.map(r => ({ os: r.os, count: r._count })),
      byCity: byCity.map(r => ({ city: r.city, count: r._count })),
      byCountry: byCountry.map(r => ({ country: r.country, count: r._count })),
      byHour: byHour.map(r => ({ hour: Number(r.hour), count: Number(r.count) })),
    }
  })
}
