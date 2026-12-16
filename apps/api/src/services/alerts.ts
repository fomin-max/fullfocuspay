import { config } from '../config.js'

// Telegram alerts for things we must know about before ForeignPay's security team does.
// Each alert key has a cooldown so an ongoing problem doesn't flood the chat;
// suppressed repeats are counted and reported with the next message.

const DEFAULT_COOLDOWN_MS = 30 * 60 * 1000
const state = new Map<string, { lastSent: number; suppressed: number }>()

export function alert(key: string, text: string, cooldownMs = DEFAULT_COOLDOWN_MS): void {
  const now = Date.now()
  const s = state.get(key)
  if (s && now - s.lastSent < cooldownMs) {
    s.suppressed++
    return
  }
  const suppressed = s?.suppressed ?? 0
  state.set(key, { lastSent: now, suppressed: 0 })

  const body = suppressed > 0 ? `${text}\n\n(+${suppressed} таких же за последние ${Math.round(cooldownMs / 60000)} мин)` : text
  console.warn(`[alert:${key}] ${body}`)

  const { botToken, alertChatId } = config.telegram
  if (!botToken || !alertChatId) return

  void sendTelegram(botToken, alertChatId, `🚨 Full Focus Pay\n${body}`)
}

// Alert only when a problem repeats: a single slow ForeignPay response is normal
// (they occasionally take 10–20 s), several within the window mean it's really down.
const repeats = new Map<string, number[]>()

export function alertIfRepeated(key: string, text: string, threshold = 3, windowMs = 10 * 60 * 1000): void {
  const now = Date.now()
  const hits = (repeats.get(key) ?? []).filter((t) => now - t < windowMs)
  hits.push(now)
  repeats.set(key, hits)
  console.warn(`[alert-candidate:${key}] (${hits.length}/${threshold}) ${text}`)
  if (hits.length >= threshold) {
    alert(key, `${text}\n(${hits.length} сбоев за ${Math.round(windowMs / 60000)} мин)`)
  }
}

// From our RU server only ~half of connections to api.telegram.org get through
// (measured 2026-12-16: 6/12), so retry a few times with a pause.
const TG_ATTEMPTS = 6
const TG_PAUSE_MS = 5_000

async function sendTelegram(botToken: string, chatId: string, text: string): Promise<void> {
  let lastErr = ''
  for (let i = 1; i <= TG_ATTEMPTS; i++) {
    try {
      const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
        signal: AbortSignal.timeout(8_000),
      })
      if (res.ok) return
      lastErr = `HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`
      if (res.status >= 400 && res.status < 500 && res.status !== 429) break // bad token/chat — retry won't help
    } catch (e: any) {
      lastErr = e?.cause?.code || e?.message || String(e)
    }
    if (i < TG_ATTEMPTS) await new Promise((r) => setTimeout(r, TG_PAUSE_MS))
  }
  console.error(`[alert] telegram send failed after retries: ${lastErr}`)
}

// ── Spike detector for requests rejected by validation (= someone is scanning us) ──

const REJECT_WINDOW_MS = 5 * 60 * 1000
const REJECT_THRESHOLD = 20
const rejects: { at: number; ip: string; path: string; reason: string }[] = []

export function recordRejectedRequest(ip: string, path: string, reason: string): void {
  const now = Date.now()
  rejects.push({ at: now, ip, path, reason })
  while (rejects.length && now - rejects[0].at > REJECT_WINDOW_MS) rejects.shift()
  if (rejects.length > 1000) rejects.splice(0, rejects.length - 1000)

  if (rejects.length >= REJECT_THRESHOLD) {
    const top = (field: 'ip' | 'path' | 'reason') => {
      const c = new Map<string, number>()
      for (const r of rejects) c.set(r[field], (c.get(r[field]) ?? 0) + 1)
      return [...c.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => `${k} ×${n}`).join(', ')
    }
    alert(
      'validation-spike',
      `Похоже, нас сканируют: ${rejects.length} запросов отклонено валидацией за 5 минут (в ForeignPay они НЕ ушли).\n` +
        `IP: ${top('ip')}\nПути: ${top('path')}\nПричины: ${top('reason')}`,
    )
  }
}
