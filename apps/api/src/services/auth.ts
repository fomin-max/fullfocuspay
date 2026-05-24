import { randomBytes } from 'crypto'
import { prisma } from '../lib/prisma.js'
import { config } from '../config.js'

const SESSION_TTL_DAYS = 30
const OTP_TTL_MINUTES = 10

export function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

export async function sendOtp(email: string, code: string): Promise<void> {
  if (!config.smtp.user || !config.smtp.pass) {
    console.log(`[DEV] OTP for ${email}: ${code}`)
    return
  }
  const nodemailer = await import('nodemailer')
  const transporter = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.secure,
    auth: { user: config.smtp.user, pass: config.smtp.pass },
  })
  await transporter.sendMail({
    from: config.smtp.from,
    to: email,
    subject: `Ваш код входа: ${code}`,
    html: `
      <div style="font-family:system-ui,sans-serif;max-width:400px;margin:0 auto;padding:32px">
        <h2 style="margin:0 0 8px">Full Focus Pay</h2>
        <p style="color:#666;margin:0 0 24px">Код для входа</p>
        <div style="font-size:36px;font-weight:700;letter-spacing:0.15em;padding:24px;background:#f5f5f5;border-radius:8px;text-align:center">${code}</div>
        <p style="color:#999;font-size:13px;margin:16px 0 0">Код действует ${OTP_TTL_MINUTES} минут. Не передавайте его никому.</p>
      </div>
    `,
  })
}

export async function saveOtp(email: string, code: string): Promise<void> {
  // Invalidate previous unused codes for this email
  await prisma.otpCode.updateMany({
    where: { email, used: false },
    data: { used: true },
  })
  await prisma.otpCode.create({
    data: {
      email,
      code,
      expiresAt: new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000),
    },
  })
}

export async function verifyOtp(email: string, code: string): Promise<boolean> {
  const otp = await prisma.otpCode.findFirst({
    where: { email, code, used: false, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: 'desc' },
  })
  if (!otp) return false
  await prisma.otpCode.update({ where: { id: otp.id }, data: { used: true } })
  return true
}

export async function upsertUser(email: string): Promise<{ id: string; email: string; name: string | null }> {
  return prisma.user.upsert({
    where: { email },
    create: { email },
    update: {},
  })
}

export async function createSession(userId: string): Promise<string> {
  const token = randomBytes(32).toString('hex')
  await prisma.session.create({
    data: {
      token,
      userId,
      expiresAt: new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000),
    },
  })
  return token
}

export async function getSessionUser(token: string): Promise<{ id: string; email: string; name: string | null; lastSteamLogin: string | null } | null> {
  const session = await prisma.session.findUnique({
    where: { token },
    include: { user: true },
  })
  if (!session || session.expiresAt < new Date()) return null
  return session.user
}

export async function deleteSession(token: string): Promise<void> {
  await prisma.session.deleteMany({ where: { token } })
}

export async function sendReceipt(params: {
  to: string
  orderId: string
  shortId: string
  productName: string
  userAmount: number
  amount: number
  currency: string
  steamLogin?: string | null
  createdAt: Date
}): Promise<void> {
  if (!config.smtp.user || !config.smtp.pass) {
    console.log(`[DEV] Receipt for ${params.to}, order ${params.shortId}`)
    return
  }
  const { to, shortId, productName, userAmount, amount, currency, steamLogin, createdAt } = params
  const sign = currency === 'RUB' ? '₽' : currency === 'USD' ? '$' : currency
  const fee = (amount - userAmount).toFixed(2)
  const date = createdAt.toLocaleString('ru-RU', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  const nodemailer = await import('nodemailer')
  const transporter = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.secure,
    auth: { user: config.smtp.user, pass: config.smtp.pass },
  })
  await transporter.sendMail({
    from: config.smtp.from,
    to,
    subject: `Чек #${shortId} — Full Focus Pay`,
    html: `
      <div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;padding:32px;background:#fff">
        <h2 style="margin:0 0 4px;font-size:20px">Full Focus Pay</h2>
        <p style="color:#888;margin:0 0 24px;font-size:13px">Чек об оплате · ${date}</p>
        <div style="background:#f7f7f9;border-radius:10px;padding:20px 24px;margin-bottom:20px">
          <div style="font-size:13px;color:#888;margin-bottom:4px">СЕРВИС</div>
          <div style="font-size:16px;font-weight:600;margin-bottom:${steamLogin ? '4px' : '0'}">${productName}</div>
          ${steamLogin ? `<div style="font-size:12px;color:#888">@${steamLogin}</div>` : ''}
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:14px">
          <tr>
            <td style="padding:8px 0;color:#555">Сумма к зачислению</td>
            <td style="padding:8px 0;text-align:right;font-weight:600">${sign}${userAmount.toFixed(2)}</td>
          </tr>
          <tr>
            <td style="padding:8px 0;color:#555">Комиссия</td>
            <td style="padding:8px 0;text-align:right;color:#888">${sign}${fee}</td>
          </tr>
          <tr style="border-top:1px solid #e5e5e5">
            <td style="padding:12px 0 0;font-weight:700;font-size:15px">Итого оплачено</td>
            <td style="padding:12px 0 0;text-align:right;font-weight:700;font-size:15px">${sign}${amount.toFixed(2)} ${currency}</td>
          </tr>
        </table>
        <div style="margin-top:24px;padding:12px 16px;background:#f0faf5;border-radius:8px;font-size:13px;color:#1a7a50">
          ✓ ${sign}${userAmount.toFixed(2)} ${currency} зачислено${steamLogin ? ` · @${steamLogin}` : ''}
        </div>
        <p style="margin:24px 0 0;font-size:12px;color:#aaa">Номер заказа: ${shortId} · Full Focus Pay</p>
      </div>
    `,
  })
}

// Link guest orders (by email) to a newly logged-in user
export async function linkGuestOrders(email: string, userId: string): Promise<void> {
  await prisma.order.updateMany({
    where: { email, userId: null },
    data: { userId },
  })
}
