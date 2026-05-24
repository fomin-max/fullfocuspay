'use client'
import { useState, useCallback, useRef, useEffect } from 'react'
import { useTranslations } from 'next-intl'
import s from './SteamQuickPay.module.css'

const LAST_STEAM_KEY = 'ffp_last_steam_login'

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'

const PRESETS = [
  { rub: 500,   label: '500 ₽' },
  { rub: 1000,  label: '1 000 ₽', popular: true },
  { rub: 2000,  label: '2 000 ₽' },
  { rub: 3000,  label: '3 000 ₽' },
  { rub: 5000,  label: '5 000 ₽' },
]

const DEFAULT_AMT = 1000

type VerifyState = 'idle' | 'checking' | 'found' | 'error'
type PromoState  = 'idle' | 'applying' | 'applied' | 'error'

interface Rate { net_amount: number; amount: number }
interface Props { isLoggedIn: boolean; userName?: string | null }

function Spinner({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={s.spinner}>
      <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
    </svg>
  )
}

function CheckIcon({ size = 16, color = 'var(--pay-success)' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 6 9 17l-5-5"/>
    </svg>
  )
}

function ErrorIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--pay-danger)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>
    </svg>
  )
}


export function SteamQuickPay({ isLoggedIn }: Props) {
  const t = useTranslations('steamQuickPay')

  // Account
  const [login, setLogin] = useState('')
  const [verifyState, setVerifyState] = useState<VerifyState>('idle')
  const [transactionId, setTransactionId] = useState<string | null>(null)
  const [prefillDismissed, setPrefillDismissed] = useState(false)
  const [prefillLogin, setPrefillLogin] = useState<string | null>(null)

  // Amount
  const [selectedPreset, setSelectedPreset] = useState<number | null>(DEFAULT_AMT)
  const [customAmt, setCustomAmt] = useState('')
  const [amountError, setAmountError] = useState(false)
  const [amount, setAmount] = useState<number>(DEFAULT_AMT)

  // Rate
  const [rate, setRate] = useState<Rate | null>(null)
  const [rateLoading, setRateLoading] = useState(false)

  // Promo
  const [showPromo, setShowPromo] = useState(false)
  const [promoCode, setPromoCode] = useState('')
  const [promoState, setPromoState] = useState<PromoState>('idle')
  const [promoDiscount, setPromoDiscount] = useState<number | null>(null)
  const [promoErrorMsg, setPromoErrorMsg] = useState('')

  // Pay
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const debounceRef  = useRef<ReturnType<typeof setTimeout> | null>(null)
  const checkingRef  = useRef(false)

  useEffect(() => () => { if (debounceRef.current) clearTimeout(debounceRef.current) }, [])

  // Load last used steam login: from /auth/me for logged-in users, localStorage as fallback
  useEffect(() => {
    if (isLoggedIn) {
      fetch(`${API}/api/auth/me`, { credentials: 'include' })
        .then(r => r.ok ? r.json() : null)
        .then(data => {
          const saved = data?.result?.user?.lastSteamLogin
          if (saved) setPrefillLogin(saved)
          else {
            try { const ls = localStorage.getItem(LAST_STEAM_KEY); if (ls) setPrefillLogin(ls) } catch {}
          }
        })
        .catch(() => {
          try { const ls = localStorage.getItem(LAST_STEAM_KEY); if (ls) setPrefillLogin(ls) } catch {}
        })
    } else {
      try { const ls = localStorage.getItem(LAST_STEAM_KEY); if (ls) setPrefillLogin(ls) } catch {}
    }
  }, [isLoggedIn]) // eslint-disable-line react-hooks/exhaustive-deps

  const fetchRate = useCallback(async (netAmount: number) => {
    setRateLoading(true)
    try {
      const res = await fetch(`${API}/api/orders/steam/rate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ netAmount, payType: 'sbp' }),
      })
      const data = await res.json()
      if (res.ok && data.result) setRate(data.result)
    } catch {}
    setRateLoading(false)
  }, [])

  useEffect(() => { fetchRate(DEFAULT_AMT) }, [fetchRate])

  const checkAccount = useCallback(async (value: string) => {
    const trimmed = value.trim()
    if (!trimmed || checkingRef.current) return
    checkingRef.current = true
    setVerifyState('checking')
    setTransactionId(null)
    try {
      const res = await fetch(`${API}/api/orders/steam/check`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ steamLogin: trimmed }),
      })
      const data = await res.json()
      if (res.ok && data.result?.transactionId) {
        setVerifyState('found')
        setTransactionId(data.result.transactionId)
      } else {
        setVerifyState('error')
      }
    } catch {
      setVerifyState('error')
    } finally {
      checkingRef.current = false
    }
  }, [])

  const resetPromo = () => {
    setShowPromo(false)
    setPromoCode('')
    setPromoState('idle')
    setPromoDiscount(null)
    setPromoErrorMsg('')
  }

  const selectPreset = (rub: number) => {
    setSelectedPreset(rub)
    setCustomAmt('')
    setAmountError(false)
    setAmount(rub)
    fetchRate(rub)
    if (promoState === 'applied') resetPromo()
  }

  const handleCustomAmt = (v: string) => {
    const cleaned = v.replace(/\D/g, '')
    setCustomAmt(cleaned)
    setSelectedPreset(null)
    if (!cleaned) { setAmountError(false); setRate(null); return }
    const n = Number(cleaned)
    if (n < 100 || n > 50000) { setAmountError(true); setRate(null); return }
    setAmountError(false)
    setAmount(n)
    fetchRate(n)
    if (promoState === 'applied') resetPromo()
  }

  const applyPromo = async () => {
    if (!promoCode.trim() || promoState === 'applying') return
    setPromoState('applying')
    setPromoErrorMsg('')
    try {
      const res = await fetch(`${API}/api/orders/steam/promo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: promoCode.trim(),
          ...(verifyState === 'found' && login.trim() ? { steamLogin: login.trim() } : {}),
        }),
      })
      const data = await res.json()
      if (res.ok && data.result?.discount) {
        // discount applies to fee only, not the Steam credit amount
        const fee = rate ? rate.amount - rate.net_amount : 0
        setPromoDiscount(Math.round(fee * data.result.discount / 100))
        setPromoState('applied')
      } else {
        const errorCode = data.error?.code
        setPromoErrorMsg(
          errorCode === 'PROMO_USED_STEAM' ? t('promoUsedOnAccount') : t('promoInvalid')
        )
        setPromoState('error')
      }
    } catch {
      setPromoErrorMsg(t('promoInvalid'))
      setPromoState('error')
    }
  }

  const handlePay = async () => {
    if (!transactionId || !rate || submitting || amountError) return
    setSubmitting(true)
    setSubmitError('')
    try {
      const res = await fetch(`${API}/api/orders/steam`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          steamLogin: login.trim(),
          netAmount: amount,
          transactionId,
          currency: 'RUB',
          payType: 'sbp',
          ...(promoState === 'applied' && { promoCode: promoCode.trim() }),
        }),
      })
      const data = await res.json()
      if (res.ok && data.result?.payUrl) {
        try { localStorage.setItem(LAST_STEAM_KEY, login.trim()) } catch {}
        window.location.href = data.result.payUrl
        return
      }
      setSubmitError(t('errorGeneric'))
    } catch {
      setSubmitError(t('errorNetwork'))
    }
    setSubmitting(false)
  }

  const canPay = verifyState === 'found' && rate !== null && !submitting && !amountError
  const promoReady = verifyState === 'found' && !amountError && (selectedPreset !== null || (!!customAmt && Number(customAmt) >= 100))

  useEffect(() => {
    if (!promoReady && showPromo) {
      setShowPromo(false)
      setPromoCode('')
      setPromoState('idle')
      setPromoDiscount(null)
      setPromoErrorMsg('')
    }
  }, [promoReady]) // eslint-disable-line react-hooks/exhaustive-deps

  const fmt = (n: number) => new Intl.NumberFormat('ru-RU').format(Math.round(n)) + ' ₽'
  const netAmt = rate?.net_amount ?? amount
  const payAmt = rate ? (rate.amount - (promoDiscount ?? 0)) : null

  return (
    <section className={s.qpay} aria-label={t('svcTitle')}>

      {/* ── LEFT ── */}
      <div className={s.main}>

        {/* Service identity */}
        <header className={s.svc}>
          <div className={s.svcLogo}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/services/steam.svg" alt="Steam" width={64} height={64} style={{ display: 'block', width: '100%', height: '100%' }} />
          </div>
          <div className={s.svcText}>
            <span className={s.eyebrow}>{t('eyebrow')}</span>
            <h2 className={s.svcTitle}>{t('svcTitle')}</h2>
            <div className={s.svcMeta}>
              <span className={s.eta}><span className={s.etaDot} />{t('etaMeta')}</span>
              <span className={s.metaDot} />
              <span>{t('fromMeta')}</span>
              {!isLoggedIn && <><span className={s.metaDot} /><span className={s.guestNote}>{t('guestNote')}</span></>}
            </div>
          </div>
        </header>

        {/* Steam account */}
        <div>
          <div className={s.label}>
            <span className={s.labelL}>{isLoggedIn ? t('accountLabel') : t('accountLabelStep')}</span>
            <span className={s.labelR}>{t('accountHint')}</span>
          </div>

          {/* Prefill chip — shown when there's a saved login and user hasn't dismissed it */}
          {prefillLogin && !prefillDismissed && verifyState === 'idle' && !login && (
            <div className={s.prefillChip}>
              <CheckIcon size={14} color="var(--pay-success)" />
              <span className={s.prefillHandle}>@{prefillLogin}</span>
              <button
                type="button"
                className={s.prefillUse}
                onClick={() => {
                  setLogin(prefillLogin)
                  setPrefillDismissed(true)
                  checkAccount(prefillLogin)
                }}
              >
                {t('usePrefill')}
              </button>
              <button
                type="button"
                className={s.prefillChange}
                onClick={() => setPrefillDismissed(true)}
                aria-label="Change account"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
              </button>
            </div>
          )}

          <div className={s.accRow}>
            <label className={[s.field, verifyState === 'found' ? s.fieldOk : '', verifyState === 'error' ? s.fieldErr : ''].join(' ')}>
              <input
                type="text"
                value={login}
                onChange={e => {
                  const filtered = e.target.value.replace(/[^A-Za-z0-9_\-]/g, '')
                  setLogin(filtered)
                  setVerifyState('idle')
                  setTransactionId(null)
                  if (debounceRef.current) clearTimeout(debounceRef.current)
                  if (filtered.trim().length >= 2) {
                    debounceRef.current = setTimeout(() => checkAccount(filtered), 700)
                  }
                }}
                onBlur={e => {
                  if (debounceRef.current) clearTimeout(debounceRef.current)
                  if (e.target.value.trim() && verifyState !== 'found') checkAccount(e.target.value)
                }}
                placeholder={t('accountPlaceholder')}
                autoComplete="off"
                spellCheck={false}
              />
              <span className={s.fieldIcon}>
                {verifyState === 'found' && <CheckIcon color="var(--pay-success)" />}
                {verifyState === 'error' && <ErrorIcon />}
              </span>
            </label>
            <button
              type="button"
              className={[s.verifyBtn, verifyState === 'found' ? s.verifyBtnDone : '', verifyState === 'checking' ? s.verifyBtnChecking : ''].join(' ')}
              onClick={() => checkAccount(login)}
              disabled={verifyState === 'checking' || !login.trim()}
            >
              {verifyState === 'checking' ? <Spinner /> : verifyState === 'found' ? t('verifiedBtn') : t('verifyBtn')}
            </button>
          </div>
          {verifyState === 'error' && (
            <div className={[s.statusRow, s.statusRowErr].join(' ')}>
              {t('statusNotFoundMsg')}
            </div>
          )}
        </div>

        {/* Amount presets */}
        <div>
          <div className={s.label}>
            <span className={s.labelL}>{isLoggedIn ? t('amountLabel') : t('amountLabelStep')}</span>
            <span className={s.labelR}>{t('rateHint')}</span>
          </div>
          <div className={s.amts} role="radiogroup" aria-label={t('amountLabel')}>
            {PRESETS.map(({ rub, label, popular }) => (
              <button
                key={rub}
                type="button"
                role="radio"
                aria-checked={selectedPreset === rub}
                className={[s.amt, selectedPreset === rub ? s.amtSelected : ''].join(' ')}
                onClick={() => selectPreset(rub)}
              >
                <span className={s.amtN}>{label}</span>
                <span className={s.amtSub}>RUB</span>
                {popular && <span className={s.amtFlag}>{t('popularFlag')}</span>}
              </button>
            ))}
          </div>
        </div>

        {/* Custom amount with min-max hint */}
        <div className={s.customRow}>
          <label className={[s.field, amountError ? s.fieldErr : ''].join(' ')}>
            <input
              type="text"
              inputMode="decimal"
              value={customAmt}
              onChange={e => handleCustomAmt(e.target.value)}
              placeholder={t('customAmountPlaceholder')}
              autoComplete="off"
            />
          </label>
          <div className={s.limits}>
            <span className={s.limitsLabel}>{t('minLabel')}</span>
            <span className={s.limitsMono}>{t('minValue')}</span>
          </div>
        </div>
        {amountError && <div className={s.amountErrorMsg}>{t('amountError')}</div>}
      </div>

      {/* ── RIGHT ── */}
      <aside className={s.side} aria-label="Summary">

        <div className={s.label}>
          <span className={s.labelL}>{isLoggedIn ? t('payLabel') : t('payLabelStep')}</span>
          <span className={s.labelR}><span className={s.mono}>{t('payMeta')}</span></span>
        </div>

        <span className={s.receiveLabel}>{t('receiveLabel')}</span>

        <div className={s.receiveAmtRow}>
          <span className={s.receiveWhole}>
            {rateLoading ? <Spinner size={32} /> : new Intl.NumberFormat('ru-RU').format(Math.round(netAmt))}
          </span>
          {!rateLoading && <span className={s.receiveSuffix}>₽</span>}
        </div>

        <div className={s.receiveNote}>
          <svg className={s.receiveNoteCheck} viewBox="0 0 24 24"><path d="M5 12.5 10 17l9-9.5"/></svg>
          <span>{t('creditedNote')}</span>
        </div>

        <div className={s.divider} />

        <div className={s.lines}>
          <div className={s.line}>
            <span>{t('lineAmount')}</span>
            <span className={s.lineMono}>{fmt(netAmt)}</span>
          </div>
          {rate && rate.amount !== rate.net_amount && (
            <div className={[s.line, s.lineDiscount].join(' ')}>
              <span>{t('lineFee')}</span>
              <span className={s.lineMono}>{fmt(rate.amount - rate.net_amount)}</span>
            </div>
          )}
          {promoState === 'applied' && promoDiscount && (
            <div className={[s.line, s.linePromo].join(' ')}>
              <span>{t('linePromo')} · <span className={s.promoCodeLabel}>{promoCode}</span></span>
              <span className={s.lineMono}>−{fmt(promoDiscount)}</span>
            </div>
          )}
          <div className={[s.line, s.lineTotal].join(' ')}>
            <span>{t('lineTotal')}</span>
            <span className={s.lineMono}>
              {rateLoading ? <Spinner /> : payAmt ? fmt(payAmt) : fmt(amount)}
            </span>
          </div>
        </div>

        {/* Promo code */}
        <div className={s.promoWrap} data-open={showPromo ? 'true' : undefined}>
          <button
            type="button"
            className={s.promoTrigger}
            onClick={() => promoReady && setShowPromo(v => !v)}
            disabled={!promoReady}
            title={!promoReady ? (verifyState !== 'found' ? t('promoHintAccount') : t('promoHintAmount')) : undefined}
          >
            <svg className={s.promoIco} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v2Z"/>
              <path d="M13 5v14"/>
            </svg>
            <span>{t('promoToggle')}</span>
            <svg className={s.promoChev} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m9 18 6-6-6-6"/>
            </svg>
          </button>
          <div className={s.promoExpand}>
            {promoState === 'applied' ? (
              <div className={s.promoApplied}>
                <span>
                  {t('promoApplied')} · <span className={s.promoCode}>{promoCode}</span>
                  {promoDiscount ? ` · −${fmt(promoDiscount)}` : ''}
                </span>
                <button type="button" className={s.promoRemove} onClick={() => { setPromoState('idle'); setPromoCode(''); setPromoDiscount(null) }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
                </button>
              </div>
            ) : (
              <>
                <label className={[s.promoInputRow, promoState === 'error' ? s.promoInputErr : ''].join(' ')}>
                  <input
                    type="text"
                    value={promoCode}
                    onChange={e => {
                      const filtered = e.target.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
                      setPromoCode(filtered)
                      setPromoState('idle')
                      setPromoDiscount(null)
                      setPromoErrorMsg('')
                    }}
                    placeholder={t('promoPlaceholder')}
                    autoComplete="off"
                    inputMode="text"
                    spellCheck={false}
                  />
                  <button type="button" className={s.promoApplyBtn} onClick={applyPromo} disabled={!promoCode.trim() || promoState === 'applying'}>
                    {promoState === 'applying' ? <Spinner size={12} /> : t('promoApply')}
                  </button>
                </label>
                {promoState === 'error' && <div className={s.promoError}>{promoErrorMsg}</div>}
              </>
            )}
          </div>
        </div>

        {!isLoggedIn && (
          <div className={s.emailField}>
            <span className={s.receiveLabel}>{t('emailLabel')}</span>
            <label className={s.emailInput}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>
              </svg>
              <input type="email" placeholder={t('emailPlaceholder')} autoComplete="email" />
            </label>
          </div>
        )}

        <div className={s.ctas}>
          <button type="button" className={s.ctaPrimary} onClick={handlePay} disabled={!canPay}>
            {submitting ? <Spinner /> : canPay && payAmt ? t('ctaPayAmount', { amount: fmt(payAmt) }) : t('ctaPay')}
          </button>
          <button type="button" className={s.ctaGhost} disabled>{t('ctaCard')}</button>
        </div>

        {submitError && <div className={s.submitError}>{submitError}</div>}

        <div className={s.trust}>
          <span>{t('trust1')}</span>
          <span className={s.trustDot} />
          <span>{t('trust2')}</span>
          <span className={s.trustDot} />
          <span>{t('trust3')}</span>
        </div>
      </aside>
    </section>
  )
}
