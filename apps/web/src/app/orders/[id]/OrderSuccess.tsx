'use client'
import { useState } from 'react'
import Link from 'next/link'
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

function formatShortId(id: string) {
  return `FFP-${id.slice(-7).toUpperCase()}`
}

function formatDate(iso: string) {
  const d = new Date(iso)
  return (
    d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) +
    ' · ' +
    d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }) +
    ' UTC'
  )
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

function getTitle(productType: string, productName: string) {
  if (productType === 'STEAM')   return 'Steam wallet credited.'
  if (productType === 'VOUCHER') return 'Code delivered.'
  return `${productName} — done.`
}

function formatAmount(amount: number, currency: string) {
  const fixed = amount.toFixed(2)
  const [whole, frac] = fixed.split('.')
  const sign = currency === 'RUB' ? '₽' : currency === 'USD' ? '$' : currency
  return { whole, frac, sign }
}

export function OrderSuccess({ order }: { order: Order }) {
  const [copiedId, setCopiedId] = useState(false)
  const shortId = formatShortId(order.id)
  const logo = getServiceLogo(order.productName, order.productType)
  const title = getTitle(order.productType, order.productName)
  const sec = deliverySec(order.createdAt, order.updatedAt)
  const { whole, frac, sign } = formatAmount(order.userAmount, order.currency)
  const deliveredDate = formatDate(order.updatedAt)
  const isSteam = order.productType === 'STEAM'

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
          <span
            key={i}
            className={s.dot}
            style={{
              left: c.left,
              background: c.color,
              animationDelay: c.delay,
              '--x': c.x,
            } as React.CSSProperties}
          />
        ))}
      </div>

      {/* ===== HERO ===== */}
      <section className={s.hero}>
        <div className={s.heroGlow} aria-hidden="true" />
        <div className={s.heroGrid} aria-hidden="true" />

        {/* Spinning rays */}
        <div className={s.rays} aria-hidden="true">
          {RAYS.map((a) => (
            <span key={a} className={s.ray} style={{ '--a': `${a}deg` } as React.CSSProperties} />
          ))}
        </div>

        {/* Medallion */}
        <div className={s.medallion} aria-hidden="true">
          <div className={s.medallionRing} />
          <div className={s.medallionDisc}>
            <svg className={s.medallionCheck} viewBox="0 0 48 48" fill="none">
              <path
                className={s.medallionCheckPath}
                d="M14 24.5 21 31l13-14"
                stroke="currentColor"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength="100"
              />
            </svg>
          </div>
        </div>

        <div className={s.eyebrow}>
          <span className={s.liveDot} />
          Live · just now
        </div>
        <h1 className={s.heroTitle}>{title}</h1>
        <p className={s.heroSub}>
          {sec ? (
            <>Delivered in <strong>{sec} sec</strong>. {isSteam && order.steamLogin ? `Funds are in @${order.steamLogin}'s Steam account.` : ''}</>
          ) : (
            isSteam && order.steamLogin
              ? `Funds have been added to @${order.steamLogin}'s Steam account.`
              : 'Your order has been processed successfully.'
          )}
        </p>

        {/* Receipt band */}
        <div className={s.receiptBand}>
          <div className={s.receiptSvc}>
            <span className={s.receiptLogo}>
              {logo ? (
                <img src={logo} alt="" width={48} height={48} style={{ display: 'block' }} />
              ) : (
                <span className={s.receiptLogoFallback}>{order.productName[0]}</span>
              )}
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
                  <div className={s.receiptHandle}>@{order.steamLogin}</div>
                  <div className={s.receiptSub}>Steam · verified</div>
                </>
              ) : (
                <div className={s.receiptHandle}>{order.productName}</div>
              )}
            </span>
          </div>
          <div className={s.receiptCredit}>
            <span className={s.creditEyebrow}>Credited</span>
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
            <dt className={s.statLabel}>Order ID</dt>
            <dd className={`${s.statValue} ${s.statMono}`}>
              {shortId}
              <button className={s.copyBtn} onClick={copyOrderId} aria-label="Copy order ID">
                {copiedId ? (
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="var(--pay-success)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                ) : (
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="8" y="8" width="12" height="12" rx="2"/><path d="M4 16V6a2 2 0 0 1 2-2h10"/>
                  </svg>
                )}
              </button>
            </dd>
          </div>
          <div className={s.stat}>
            <dt className={s.statLabel}>Delivered</dt>
            <dd className={s.statValue}>{deliveredDate}</dd>
          </div>
          <div className={s.stat}>
            <dt className={s.statLabel}>Delivery time</dt>
            <dd className={s.statValue}>
              {sec ? (
                <strong style={{ color: 'var(--pay-success-fg)' }}>{sec} sec</strong>
              ) : '—'}
            </dd>
          </div>
          <div className={s.stat}>
            <dt className={s.statLabel}>Status</dt>
            <dd className={s.statValue}>
              <span className={s.statusChip}>
                <span className={s.statusDot} />
                delivered
              </span>
            </dd>
          </div>
        </dl>

        {/* Actions */}
        <div className={s.actions}>
          <Link href="/top-up" className={s.btnPrimary}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 5v14M5 12h14"/>
            </svg>
            Top up again
          </Link>
          <Link href="/orders" className={s.btnGhost}>
            Go to Orders
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m9 6 6 6-6 6"/>
            </svg>
          </Link>
        </div>
      </section>

      {/* ===== TWO-COL ===== */}
      <div className={s.cols}>
        {/* Left: transaction details */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <section className={s.card}>
            <div className={s.cardHead}>
              <div>
                <div className={s.cardEyebrow}>order details</div>
                <div className={s.cardTitle}>Transaction</div>
              </div>
            </div>

            <div className={s.txRows}>
              <div className={s.txRow}>
                <span className={s.txLabel}>Service</span>
                <span className={`${s.txValue} ${s.txSvc}`}>
                  <span className={s.txSvcLogo}>
                    {logo ? (
                      <img src={logo} alt="" width={32} height={32} style={{ display: 'block' }} />
                    ) : null}
                  </span>
                  <span>
                    <span className={s.txSvcName}>{order.productName}</span>
                    {isSteam && order.steamLogin && (
                      <span className={`${s.txSvcSub}`}>@{order.steamLogin} · {order.currency} region</span>
                    )}
                  </span>
                </span>
              </div>
              <div className={s.txRow}>
                <span className={s.txLabel}>Order ID</span>
                <span className={`${s.txValue} ${s.txMono}`}>{shortId}</span>
              </div>
              <div className={s.txRow}>
                <span className={s.txLabel}>Payment method</span>
                <span className={s.txValue}>
                  <span className={s.methodRow}>
                    {order.paymentMethod === 'sbp' ? (
                      <>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M3 10h18M7 15h3M3 6h18v12H3z" />
                        </svg>
                        СБП
                      </>
                    ) : (
                      <>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h3"/>
                        </svg>
                        Card
                      </>
                    )}
                  </span>
                </span>
              </div>
              <div className={s.txRow}>
                <span className={s.txLabel}>Delivered</span>
                <span className={s.txValue}>{deliveredDate}</span>
              </div>
            </div>

            {/* Timeline */}
            <div className={s.timeline}>
              <div className={`${s.tlStep} ${s.tlStepDone}`}>
                <span className={s.tlDot}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12.5 10 17l9-9.5"/>
                  </svg>
                </span>
                <div>
                  <div className={s.tlTitle}>Payment received</div>
                  <div className={s.tlSub}>Confirmed via {order.paymentMethod === 'sbp' ? 'СБП' : 'card'}</div>
                </div>
              </div>
              <div className={`${s.tlStep} ${s.tlStepDone}`}>
                <span className={s.tlDot}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12.5 10 17l9-9.5"/>
                  </svg>
                </span>
                <div>
                  <div className={s.tlTitle}>Order processed</div>
                  <div className={s.tlSub}>{isSteam ? `${sign}${whole}.${frac} ${order.currency} sent to Steam` : `${order.productName} fulfilled`}</div>
                </div>
              </div>
              <div className={`${s.tlStep} ${s.tlStepActive}`}>
                <span className={s.tlDot}>
                  <span className={s.liveDot} />
                </span>
                <div>
                  <div className={s.tlTitle}>Delivered</div>
                  <div className={s.tlSub}>{deliveredDate}</div>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right: receipt + support */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <section className={s.card}>
            <div className={s.cardHead}>
              <div className={s.cardTitle}>Receipt</div>
              <span className={s.receiptNum}>{shortId}</span>
            </div>

            <div className={s.summaryItem}>
              <span className={s.summaryLogo}>
                {logo ? (
                  <img src={logo} alt="" width={40} height={40} style={{ display: 'block' }} />
                ) : null}
              </span>
              <div>
                <div className={s.summaryName}>{order.productName}</div>
                {isSteam && order.steamLogin && (
                  <div className={s.summaryAccount}>@{order.steamLogin} · {order.currency}</div>
                )}
              </div>
              <div className={s.summaryAmount}>{sign}{whole}.{frac}</div>
            </div>

            <div className={s.summaryLines}>
              <div className={s.summaryLine}>
                <span>Amount</span>
                <span className={s.summaryLineMono}>{sign}{whole}.{frac}</span>
              </div>
              <div className={s.summaryLine}>
                <span>Processing fee · {order.paymentMethod === 'sbp' ? '2.5%' : '3%'}</span>
                <span className={s.summaryLineMono}>
                  {sign}{((order.amount - order.userAmount)).toFixed(2)}
                </span>
              </div>
            </div>

            <div className={s.summaryTotal}>
              <span className={s.totalLabel}>Paid</span>
              <span className={s.totalAmount}>
                <span className={s.totalSign}>{sign}</span>
                <span className={s.totalWhole}>{Math.floor(order.amount)}</span>
                <span className={s.totalFrac}>.{String(Math.round((order.amount % 1) * 100)).padStart(2, '0')}</span>
                <span className={s.totalCcy}>{order.currency}</span>
              </span>
            </div>

            {isSteam && (
              <div className={s.summaryCredit}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12.5 10 17l9-9.5"/>
                </svg>
                <span><strong>{sign}{whole}.{frac} {order.currency}</strong> credited to Steam{order.steamLogin ? ` · @${order.steamLogin}` : ''}</span>
              </div>
            )}

            <div className={s.receiptActions}>
              <button className={s.receiptActionBtn} onClick={copyOrderId}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="8" y="8" width="12" height="12" rx="2"/><path d="M4 16V6a2 2 0 0 1 2-2h10"/>
                </svg>
                {copiedId ? 'Copied!' : 'Copy ID'}
              </button>
              <Link href="/orders" className={s.receiptActionBtn}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m9 6 6 6-6 6"/>
                </svg>
                Orders
              </Link>
            </div>

            <div className={s.summaryFoot}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 1 }}>
                <rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>
              </svg>
              <span>Issued by Full Focus Pay · {deliveredDate}</span>
            </div>
          </section>

          <section className={`${s.card} ${s.supportCard}`}>
            <div className={s.supportIcon}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12a9 9 0 0 1-9 9 9 9 0 0 1-9-9 9 9 0 0 1 18 0Z"/>
                <path d="M8 13a4 4 0 0 0 8 0"/><circle cx="9" cy="10" r="0.6" fill="currentColor"/><circle cx="15" cy="10" r="0.6" fill="currentColor"/>
              </svg>
            </div>
            <div className={s.supportBody}>
              <div className={s.supportTitle}>Anything not right?</div>
              <div className={s.supportSub}>We reply in &lt;4 min, 24/7.</div>
            </div>
            <a href="mailto:support@fullfocuspay.ru" className={s.supportLink}>
              Contact
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m9 6 6 6-6 6"/>
              </svg>
            </a>
          </section>
        </div>
      </div>
    </div>
  )
}
