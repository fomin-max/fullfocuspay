'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import s from './StipayWelcomeModal.module.css'

const STORAGE_KEY = 'stipay_welcome_seen'


function CheckSmall() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 6 9 17l-5-5"/>
    </svg>
  )
}

function StipayWelcomeModalInner() {
  const t = useTranslations('stipayModal')
  const searchParams = useSearchParams()
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (searchParams.get('from') !== 'stipay') return
    if (sessionStorage.getItem(STORAGE_KEY)) return
    setVisible(true)
  }, [searchParams])

  function close() {
    sessionStorage.setItem(STORAGE_KEY, '1')
    setVisible(false)
  }

  if (!visible) return null

  return (
    <div className={s.overlay} onClick={close}>
      <div className={s.modal} onClick={e => e.stopPropagation()}>
        <button className={s.closeBtn} onClick={close} aria-label="Close">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <path d="M18 6 6 18M6 6l12 12"/>
          </svg>
        </button>

        {/* Brand bridge: Stipay → Full Focus Pay */}
        <div className={s.bridge}>
          <div className={s.bridgeBrand}>
            <div className={s.bridgeMarkOld}>
              <span className={s.bridgeS}>S</span>
            </div>
            <span className={s.bridgeName}>Stipay</span>
          </div>
          <div className={s.bridgeArrow}>
            <svg width="40" height="14" viewBox="0 0 40 14" fill="none">
              <path d="M2 7h32" stroke="rgba(242,242,247,0.25)" strokeWidth="1.5" strokeDasharray="3 3"/>
              <path d="m30 2 6 5-6 5" stroke="rgba(242,242,247,0.5)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div className={s.bridgeBrand}>
            <img src="/assets/logo-pay-mark.svg" width={52} height={52} alt="Full Focus Pay" className={s.bridgeMarkNew} />
            <span className={s.bridgeName}>Full Focus Pay</span>
          </div>
        </div>

        {/* Eyebrow */}
        <div className={s.eyebrow}>
          <span className={s.pulse}/>
          {t('badge')}
        </div>

        <h2 className={s.title}>{t('title')}</h2>
        <p className={s.body}>{t('body')}</p>

        {/* Perks */}
        <ul className={s.perks}>
          {([t('perk1'), t('perk2'), t('perk3')] as string[]).map((perk, i) => (
            <li key={i} className={s.perk}>
              <span className={s.perkIco}><CheckSmall /></span>
              <span className={s.perkText}>{perk}</span>
            </li>
          ))}
        </ul>

        {/* Promo banner */}
        <div className={s.promoBanner}>
          <div className={s.promoBannerLeft}>
            <span className={s.promoLabel}>{t('promoLabel')}</span>
            <span className={s.promoCode}>STIPAY10</span>
          </div>
          <span className={s.promoNote}>−10%</span>
        </div>

        <div className={s.actions}>
          <a href="/" className={s.btnPrimary} onClick={close}>
            {t('cta')}
          </a>
          <button className={s.btnGhost} onClick={close}>
            {t('dismiss')}
          </button>
        </div>
      </div>
    </div>
  )
}

export function StipayWelcomeModal() {
  return (
    <Suspense>
      <StipayWelcomeModalInner />
    </Suspense>
  )
}
