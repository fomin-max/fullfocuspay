import { config as dotenvConfig } from 'dotenv'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
dotenvConfig({ path: resolve(__dirname, '../.env') })

export const config = {
  port: Number(process.env.PORT) || 3001,
  frontUrl: process.env.FRONT_URL || 'http://localhost:3000',
  foreignPay: {
    baseUrl: process.env.FOREIGNPAY_URL || 'https://keys.foreignpay.ru',
    token: process.env.FOREIGNPAY_TOKEN || '',
    steamUrl: process.env.FOREIGNPAY_STEAM_URL || 'https://foreign.foreignpay.ru',
    steamSbpToken: process.env.FOREIGNPAY_STEAM_SBP_TOKEN || '',
    steamCardToken: process.env.FOREIGNPAY_STEAM_CARD_TOKEN || '',
    foreignPercentSbp: Number(process.env.FOREIGN_PERCENT_SBP) || 5.5,
    foreignPercentCard: Number(process.env.FOREIGN_PERCENT_CARD) || 7,
    // Hard cap on ALL outgoing requests to ForeignPay from this server (any source: users, SSR, bots)
    maxRequestsPerMinute: Number(process.env.FOREIGNPAY_MAX_RPM) || 120,
  },
  telegram: {
    botToken: process.env.TELEGRAM_BOT_TOKEN || '',
    alertChatId: process.env.TELEGRAM_ALERT_CHAT_ID || '',
  },
  payment: {
    ourPercentSbp: Number(process.env.OUR_PERCENT_SBP) || 2.5,
    ourPercentCard: Number(process.env.OUR_PERCENT_CARD) || 3,
  },
  smtp: {
    host: process.env.SMTP_HOST || 'smtp.yandex.ru',
    port: Number(process.env.SMTP_PORT) || 465,
    secure: process.env.SMTP_SECURE !== 'false',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || 'Full Focus Pay <noreply@fullfocuspay.ru>',
  },
}
