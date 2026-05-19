'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useTranslations, useLocale } from 'next-intl'
import s from './OrderSuccess.module.css'

interface Order {
  id: string
  productName: string
  productType: string
  userAmount: number
  amount: number
  currency: string
  paymentMethod: string
  steamLogin?: string
  createdAt: string
  updatedAt: string
  resultKey?: string
}

const RAYS = [-72, -54, -36, -18, 0, 18, 36, 54, 72]

const CONFETTI = [
  { left: '28%', color: 'var(--pay-success)',     delay: '350ms', x: '0px' },
  { left: '38%', color: 'var(--pay-brand)',        delay: '420ms', x: '-10px' },
  { left: '46%', color: 'var(--pay-success)',     delay: '280ms', x: '8px' },
  { left: '54%', color: 'var(--pay-brand-hover)', delay: '380ms', x: '4px' },
  { left: '62%', color: 'var(--pay-success)',     delay: '460ms', x: '-6px' },
  { left: '72%', color: 'var(--pay-brand)',        delay: '320ms', x: '12px' },
  { left: '33%', color: 'var(--pay-brand-hover)', delay: '510ms', x: '-4px' },
  { left: '67%', color: 'var(--pay-success)',     delay: '240ms', x: '6px' },
]

const POPULAR = [
  { key: 'steam',   logo: '/assets/services/steam.svg',   href: '/top-up' },
  { key: 'discord', logo: '/assets/services/discord.svg', href: '/services/Discord%20Nitro' },
  { key: 'chatgpt', logo: '/assets/services/openai.svg',  href: '/services/ChatGPT' },
]

function formatShortId(id: string) {
  return `FFP-${id.slice(-7).toUpperCase()}`
}

function deliverySec(createdAt: string, updatedAt: string) {
  const sec = Math.round((new Date(updatedAt).getTime() - new Date(createdAt).getTime()) / 1000)
  return sec > 0 && sec < 3600 ? sec : null
}

function getServiceLogo(productName: string, productType: string): string | null {
  const n = productName.toLowerCase()
  if (productType === 'STEAM' || n.includes('steam')) return '/assets/services/steam.svg'
  if (n.includes('discord'))                           return '/assets/services/discord.svg'
  if (n.includes('spotify'))                           return '/assets/services/spotify.svg'
  if (n.includes('epic'))                              return '/assets/services/epic.svg'
  if (n.includes('roblox'))                            return '/assets/services/roblox.svg'
  if (n.includes('openai') || n.includes('chatgpt'))  return '/assets/services/openai.svg'
  if (n.includes('netflix'))                           return '/assets/services/netflix.svg'
  if (n.includes('xbox'))                              return '/assets/services/xbox.svg'
  if (n.includes('playstation') || n.includes('psn')) return '/assets/services/playstation.svg'
  if (n.includes('riot') || n.includes('valorant'))   return '/assets/services/riot.svg'
  if (n.includes('claude') || n.includes('anthropic'))return '/assets/services/claude.svg'
  return null
}

function formatAmount(amount: number) {
  const fixed = amount.toFixed(2)
  const [whole, frac] = fixed.split('.')
  return { whole, frac }
}

export function OrderSuccess({ order }: { order: Order }) {
  const t = useTranslations('orderSuccess')
  const locale = useLocale()
  const [copiedId, setCopiedId] = useState(false)
  const [dateStr, setDateStr] = useState('')

  useEffect(() => {
    const d = new Date(order.updatedAt)
    setDateStr(d.toLocaleString(locale === 'ru' ? 'ru-RU' : 'en-GB', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    }))
  }, [order.updatedAt, locale])

  const shortId = formatShortId(order.id)
  const logo = getServiceLogo(order.productName, order.productType)
  const sec = deliverySec(order.createdAt, order.updatedAt)
  const { whole, frac } = formatAmount(order.userAmount)
  const { whole: totalWhole, frac: totalFrac } = formatAmount(order.amount)
  const sign = order.currency === 'RUB' ? '₽' : order.currency === 'USD' ? '$' : order.currency
  const isSteam = order.productType === 'STEAM'
  const method = order.paymentMethod === 'sbp' ? t('sbp') : t('card')
  const feeRate = order.paymentMethod === 'sbp' ? '2.5%' : '3%'

  const title = isSteam
    ? t('titleSteam')
    : order.productType === 'VOUCHER'
    ? t('titleVoucher')
    : t('titleTopup', { name: order.productName })

  const sub = isSteam && order.steamLogin
    ? sec ? t('subSteam', { sec, login: order.steamLogin }) : t('subSteamNoTime', { login: order.steamLogin })
    : sec ? t('subWithTime', { sec }) : t('subGeneric')

  function copyOrderId() {
    navigator.clipboard.writeText(shortId)
    setCopiedId(true)
    setTimeout(() => setCopiedId(false), 2000)
  }

  return (
    <div className={s.page}>
      {/* Confetti */}
      <div className={s.confetti} aria-hidden="true">
        {CONFETTI.map((c, i) => (
          <span key={i} className={s.dot} style={{ left: c.left, background: c.color, animationDelay: c.delay, '--x': c.x } as React.CSSProperties} />
        ))}
      </div>

      {/* ===== PAGE HEAD: breadcrumb + steps ===== */}
      <div className={s.pageHead}>
        <div className={s.crumb}>
          <Link href="/orders" className={s.crumbLink}>{t('crumbOrders')}</Link>
          <span className={s.crumbSep}>/</span>
          <span className={s.crumbCurrent}>{shortId}</span>
        </div>
        <ol className={s.steps}>
          <li className={`${s.step} ${s.stepDone}`}>
            <span className={s.stepDot}>
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
                <path d="M5 12.5 10 17l9-9.5"/>
              </svg>
            </span>
            {t('stepService')}
          </li>
          <li className={`${s.step} ${s.stepDone}`}>
            <span className={s.stepDot}>
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
                <path d="M5 12.5 10 17l9-9.5"/>
              </svg>
            </span>
            {t('stepPayment')}
          </li>
          <li className={`${s.step} ${s.stepActive}`}>
            <span className={s.stepDot}>
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
                <path d="M5 12.5 10 17l9-9.5"/>
              </svg>
            </span>
            {t('stepConfirmed')}
          </li>
        </ol>
      </div>

      {/* ===== HERO ===== */}
      <section className={s.hero}>
        <div className={s.heroGlow} aria-hidden="true" />
        <div className={s.heroGrid} aria-hidden="true" />

        <div className={s.rays} aria-hidden="true">
          {RAYS.map((a) => (
            <span key={a} className={s.ray} style={{ '--a': `${a}deg` } as React.CSSProperties} />
          ))}
        </div>

        <div className={s.medallion} aria-hidden="true">
          <div className={s.medallionRing} />
          <div className={s.medallionDisc}>
            <svg className={s.medallionCheck} viewBox="0 0 48 48" fill="none">
              <path className={s.medallionCheckPath} d="M14 24.5 21 31l13-14" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" pathLength="100" />
            </svg>
          </div>
        </div>

        <div className={s.eyebrow}>
          <span className={s.liveDot} />
          {t('liveJustNow')}
        </div>
        <h1 className={s.heroTitle}>{title}</h1>
        <p className={s.heroSub} dangerouslySetInnerHTML={{ __html: sub.replace(/(\d+ сек|\d+ sec)/, '<strong>$1</strong>') }} />

        {/* Receipt band */}
        <div className={s.receiptBand}>
          <div className={s.receiptSvc}>
            <span className={s.receiptLogo}>
              {logo
                ? <img src={logo} alt="" width={48} height={48} style={{ display: 'block' }} />
                : <span className={s.receiptLogoFallback}>{order.productName[0]}</span>
              }
            </span>
            <span className={s.receiptArrow}>
              <svg width="24" height="14" viewBox="0 0 28 16" fill="none">
                <path d="M0 8h26" stroke="currentColor" strokeWidth="1.5"/>
                <path d="M20 2l6 6-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </span>
            <span>
              {isSteam && order.steamLogin ? (
                <>
                  <a
                    href={`https://steamcommunity.com/id/${order.steamLogin}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={s.receiptHandle}
                  >
                    @{order.steamLogin}
                  </a>
                  <div className={s.receiptSub}>Steam · {t('verified')}</div>
                </>
              ) : (
                <div className={s.receiptHandle}>{order.productName}</div>
              )}
            </span>
          </div>
          <div className={s.receiptCredit}>
            <span className={s.creditEyebrow}>{t('creditedLabel')}</span>
            <span className={s.creditAmount}>
              <span className={s.creditSign}>{sign}</span>
              <span className={s.creditWhole}>{whole}</span>
              <span className={s.creditFrac}>.{frac}</span>
              <span className={s.creditCcy}>{order.currency}</span>
            </span>
          </div>
        </div>

        {/* Stats */}
        <dl className={s.stats}>
          <div className={s.stat}>
            <dt className={s.statLabel}>{t('orderId')}</dt>
            <dd className={`${s.statValue} ${s.statMono}`}>
              {shortId}
              <button className={s.copyBtn} onClick={copyOrderId} aria-label="Copy order ID">
                {copiedId
                  ? <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="var(--pay-success)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}><polyline points="20 6 9 17 4 12"/></svg>
                  : <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M4 16V6a2 2 0 0 1 2-2h10"/></svg>
                }
              </button>
            </dd>
          </div>
          <div className={s.stat}>
            <dt className={s.statLabel}>{t('delivered')}</dt>
            <dd className={s.statValue}>{dateStr || '—'}</dd>
          </div>
          <div className={s.stat}>
            <dt className={s.statLabel}>{t('deliveryTime')}</dt>
            <dd className={s.statValue}>
              {sec ? <strong style={{ color: 'var(--pay-success-fg)' }}>{sec} {locale === 'ru' ? 'сек' : 'sec'}</strong> : '—'}
            </dd>
          </div>
          <div className={s.stat}>
            <dt className={s.statLabel}>{t('status')}</dt>
            <dd className={s.statValue}>
              <span className={s.statusChip}>
                <span className={s.statusDot} />
                {t('statusDelivered')}
              </span>
            </dd>
          </div>
        </dl>

        {/* Actions */}
        <div className={s.actions}>
          <Link href="/top-up" className={s.btnPrimary}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block', flexShrink: 0 }}>
              <path d="M12 5v14M5 12h14"/>
            </svg>
            {t('topUpAgain')}
          </Link>
          <Link href="/orders" className={s.btnGhost}>
            {t('goToOrders')}
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block', flexShrink: 0 }}>
              <path d="m9 6 6 6-6 6"/>
            </svg>
          </Link>
        </div>
      </section>

      {/* ===== TWO-COL ===== */}
      <div className={s.cols}>
        {/* Left */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* Transaction details */}
          <section className={s.card}>
            <div className={s.cardHead}>
              <div>
                <div className={s.cardEyebrow}>{t('orderDetails')}</div>
                <div className={s.cardTitle}>{t('transaction')}</div>
              </div>
            </div>

            <div className={s.txRows}>
              <div className={s.txRow}>
                <span className={s.txLabel}>{t('serviceLabel')}</span>
                <span className={`${s.txValue} ${s.txSvc}`}>
                  <span className={s.txSvcLogo}>
                    {logo && <img src={logo} alt="" width={32} height={32} style={{ display: 'block' }} />}
                  </span>
                  <span className={s.txSvcMeta}>
                    <span className={s.txSvcName}>{order.productName}</span>
                    {isSteam && order.steamLogin && (
                      <span className={s.txSvcSub}>@{order.steamLogin} · {t('region', { currency: order.currency })}</span>
                    )}
                  </span>
                </span>
              </div>
              <div className={s.txRow}>
                <span className={s.txLabel}>{t('orderId')}</span>
                <span className={`${s.txValue} ${s.txMono}`}>{shortId}</span>
              </div>
              <div className={s.txRow}>
                <span className={s.txLabel}>{t('paymentMethod')}</span>
                <span className={s.txValue}>
                  <span className={s.methodRow}>
                    {order.paymentMethod === 'sbp'
                      ? <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block', flexShrink: 0 }}><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h3"/></svg>
                      : <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block', flexShrink: 0 }}><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h3"/></svg>
                    }
                    {method}
                  </span>
                </span>
              </div>
              <div className={s.txRow}>
                <span className={s.txLabel}>{t('deliveredLabel')}</span>
                <span className={s.txValue}>{dateStr || '—'}</span>
              </div>
            </div>

            {/* Timeline */}
            <div className={s.timeline}>
              <div className={`${s.tlStep} ${s.tlStepDone}`}>
                <span className={s.tlDot}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}><path d="M5 12.5 10 17l9-9.5"/></svg>
                </span>
                <div>
                  <div className={s.tlTitle}>{t('paymentReceived')}</div>
                  <div className={s.tlSub}>{t('paymentReceivedSub', { method })}</div>
                </div>
              </div>
              <div className={`${s.tlStep} ${s.tlStepDone}`}>
                <span className={s.tlDot}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}><path d="M5 12.5 10 17l9-9.5"/></svg>
                </span>
                <div>
                  <div className={s.tlTitle}>{t('orderProcessed')}</div>
                  <div className={s.tlSub}>
                    {isSteam
                      ? t('processedSteam', { amount: `${sign}${whole}.${frac}`, currency: order.currency })
                      : t('processedVoucher', { name: order.productName })
                    }
                  </div>
                </div>
              </div>
              <div className={`${s.tlStep} ${s.tlStepActive}`}>
                <span className={s.tlDot}><span className={s.liveDot} /></span>
                <div>
                  <div className={s.tlTitle}>{t('orderDelivered')}</div>
                  <div className={s.tlSub}>{dateStr || '—'}</div>
                </div>
              </div>
            </div>
          </section>

          {/* Top up another service */}
          <section className={s.card}>
            <div className={s.cardHead}>
              <div>
                <div className={s.cardEyebrow}>{t('keepGoing')}</div>
                <div className={s.cardTitle}>{t('topUpAnother')}</div>
              </div>
              <Link href="/services" className={s.cardLink}>
                {t('allServices')}
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block', flexShrink: 0 }}><path d="m9 6 6 6-6 6"/></svg>
              </Link>
            </div>
            <div className={s.reorderGrid}>
              {POPULAR.map((svc) => (
                <Link key={svc.key} href={svc.href} className={s.reorder}>
                  <span className={s.reorderLogo}>
                    <img src={svc.logo} alt={svc.key} width={44} height={44} style={{ display: 'block' }} />
                  </span>
                  <span className={s.reorderMain}>
                    <span className={s.reorderName}>{svc.key === 'steam' ? 'Steam' : svc.key === 'discord' ? 'Discord Nitro' : 'ChatGPT Plus'}</span>
                    <span className={s.reorderSub}>{t(`${svc.key}Sub` as any)}</span>
                  </span>
                  <span className={s.reorderCta}>
                    {svc.key === 'steam'
                      ? <><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}><path d="M3 12a9 9 0 1 0 3-6.7M3 5v5h5"/></svg>{t('reorder')}</>
                      : <><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}><path d="M5 12h14M13 6l6 6-6 6"/></svg>{t('buy')}</>
                    }
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </div>

        {/* Right: receipt + support */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <section className={s.card}>
            <div className={s.cardHead}>
              <div className={s.cardTitle}>{t('receipt')}</div>
              <span className={s.receiptNum}>{shortId}</span>
            </div>

            <div className={s.summaryItem}>
              <span className={s.summaryLogo}>
                {logo && <img src={logo} alt="" width={40} height={40} style={{ display: 'block' }} />}
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className={s.summaryName}>{order.productName}</div>
                {isSteam && order.steamLogin && (
                  <div className={s.summaryAccount}>@{order.steamLogin} · {order.currency}</div>
                )}
              </div>
              <div className={s.summaryAmount}>{sign}{whole}.{frac}</div>
            </div>

            <div className={s.summaryLines}>
              <div className={s.summaryLine}>
                <span>{t('amount')}</span>
                <span className={s.summaryLineMono}>{sign}{whole}.{frac}</span>
              </div>
              <div className={s.summaryLine}>
                <span>{t('processingFee', { rate: feeRate })}</span>
                <span className={s.summaryLineMono}>{sign}{(order.amount - order.userAmount).toFixed(2)}</span>
              </div>
            </div>

            <div className={s.summaryTotal}>
              <span className={s.totalLabel}>{t('paid')}</span>
              <span className={s.totalAmount}>
                <span className={s.totalSign}>{sign}</span>
                <span className={s.totalWhole}>{totalWhole}</span>
                <span className={s.totalFrac}>.{totalFrac}</span>
                <span className={s.totalCcy}>{order.currency}</span>
              </span>
            </div>

            {isSteam && (
              <div className={s.summaryCredit}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block', flexShrink: 0 }}><path d="M5 12.5 10 17l9-9.5"/></svg>
                <span>{t('steamCredited', { amount: `${sign}${whole}.${frac} ${order.currency}`, login: order.steamLogin ? ` · @${order.steamLogin}` : '' })}</span>
              </div>
            )}

            <div className={s.receiptActions}>
              <button className={s.receiptActionBtn} onClick={copyOrderId}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block', flexShrink: 0 }}><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M4 16V6a2 2 0 0 1 2-2h10"/></svg>
                {copiedId ? t('copiedId') : t('copyId')}
              </button>
              <Link href="/orders" className={s.receiptActionBtn}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block', flexShrink: 0 }}><path d="m9 6 6 6-6 6"/></svg>
                {t('goToOrders')}
              </Link>
            </div>

            <div className={s.summaryFoot}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 1, display: 'block' }}><rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>
              <span>{t('issuedBy', { date: dateStr || '' })}</span>
            </div>
          </section>

          <section className={`${s.card} ${s.supportCard}`}>
            <div className={s.supportIcon}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
                <path d="M21 12a9 9 0 0 1-9 9 9 9 0 0 1-9-9 9 9 0 0 1 18 0Z"/>
                <path d="M8 13a4 4 0 0 0 8 0"/><circle cx="9" cy="10" r="0.6" fill="currentColor"/><circle cx="15" cy="10" r="0.6" fill="currentColor"/>
              </svg>
            </div>
            <div className={s.supportBody}>
              <div className={s.supportTitle}>{t('anythingWrong')}</div>
              <div className={s.supportSub}>{t('supportSub')}</div>
            </div>
            <a href="mailto:info@fullfocusclub.ru" className={s.supportLink}>
              {t('contact')}
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block', flexShrink: 0 }}><path d="m9 6 6 6-6 6"/></svg>
            </a>
          </section>

          <p className={s.legal}>
            {t('legal')}{' '}
            <a href="mailto:info@fullfocusclub.ru" className={s.legalLink}>{t('contactSupport')}</a>.
          </p>
        </div>
      </div>
    </div>
  )
}
