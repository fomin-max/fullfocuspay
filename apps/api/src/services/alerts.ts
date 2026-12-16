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

  fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: alertChatId,
      text: `🚨 Full Focus Pay\n${body}`,
      disable_web_page_preview: true,
    }),
    signal: AbortSignal.timeout(10_000),
  }).catch((e) => console.error('[alert] telegram send failed:', e?.message))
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
