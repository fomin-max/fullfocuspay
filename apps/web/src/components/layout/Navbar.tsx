'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState, useRef, useEffect } from 'react'
import { useTranslations, useLocale } from 'next-intl'
import { LocaleSwitcher } from './LocaleSwitcher'
import s from './Navbar.module.css'

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'

type AuthUser = { id: string; email: string; name: string | null }

function LogoWordmark() {
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
      <svg width="26" height="26" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style={{ flexShrink: 0 }}>
        <path d="M50 0H14C6.268 0 0 6.268 0 14V50C0 57.732 6.268 64 14 64H50C57.732 64 64 57.732 64 50V14C64 6.268 57.732 0 50 0Z" fill="url(#nb_bg)"/>
        <path d="M18 18L30 32.5L18 47" stroke="url(#nb_l1)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M33 18L45 32.5L33 47" stroke="url(#nb_l2)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
        <defs>
          <linearGradient id="nb_bg" x1="32" y1="0" x2="32" y2="64" gradientUnits="userSpaceOnUse">
            <stop stopColor="#863BFF"/>
            <stop offset="0.471" stopColor="#6B2FCC"/>
            <stop offset="1" stopColor="#381176"/>
          </linearGradient>
          <linearGradient id="nb_l1" x1="24" y1="18" x2="24" y2="47" gradientUnits="userSpaceOnUse">
            <stop stopColor="#F2F2F7"/>
            <stop offset="1" stopColor="#D5D5FF"/>
          </linearGradient>
          <linearGradient id="nb_l2" x1="39" y1="18" x2="39" y2="47" gradientUnits="userSpaceOnUse">
            <stop stopColor="#00FFB6"/>
            <stop offset="1" stopColor="#71FCD4"/>
          </linearGradient>
        </defs>
      </svg>
      <span style={{ fontFamily: 'Manrope, system-ui, sans-serif', fontSize: '15px', fontWeight: 800, letterSpacing: '-0.3px', color: '#F2F2F7' }} aria-label="Full Focus Pay">
        fullfocuspay
      </span>
    </span>
  )
}

export function Navbar({ user }: { user?: AuthUser | null }) {
  const t = useTranslations('nav')
  const locale = useLocale()
  const pathname = usePathname()
  const router = useRouter()
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const NAV_LINKS = [
    { href: '/', label: t('dashboard') },
    { href: '/services', label: t('services') },
    { href: '/orders', label: t('orders') },
    { href: '/help', label: t('help') },
  ]

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [mobileOpen])

  async function handleLogout() {
    await fetch(`${API}/api/auth/logout`, { method: 'POST', credentials: 'include' })
    router.refresh()
  }

  const userInitial = user ? (user.name?.[0] ?? user.email[0]).toUpperCase() : null

  return (
    <>
      <header className={s.nav}>
        {/* Brand */}
        <Link href="/" className={s.brand}>
          <LogoWordmark />
        </Link>

        {/* Nav links (desktop) */}
        <nav className={s.navLinks}>
          {NAV_LINKS.map(({ href, label }) => {
            const active = href === '/' ? pathname === '/' : pathname.startsWith(href)
            return (
              <Link key={href} href={href} className={`${s.navLink} ${active ? s.navLinkActive : ''}`}>
                {label}
              </Link>
            )
          })}
        </nav>

        <div className={s.spacer} />

        {/* Search (hidden ≤900px) */}
        <div className={s.searchWrap}>
          <span className={s.searchIcon}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
          </span>
          <input
            className={s.searchInput}
            placeholder={t('search')}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                const q = (e.target as HTMLInputElement).value.trim()
                if (q) window.location.href = `/services?q=${encodeURIComponent(q)}`
              }
            }}
          />
        </div>

        <LocaleSwitcher locale={locale} />

        {/* Account */}
        {user ? (
          <div className={s.accountBtn} ref={dropdownRef} onClick={() => setDropdownOpen((v) => !v)}>
            <div className={s.accountAvatar}>{userInitial}</div>
            <span className={s.accountName}>{user.name ?? user.email.split('@')[0]}</span>
            <span className={`${s.chevron} ${dropdownOpen ? s.chevronOpen : ''}`}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="m6 9 6 6 6-6"/>
              </svg>
            </span>
            {dropdownOpen && (
              <div className={s.dropdown} onClick={(e) => e.stopPropagation()}>
                <Link href="/orders" className={s.dropdownItem} onClick={() => setDropdownOpen(false)}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect width="6" height="4" x="9" y="3" rx="1"/></svg>
                  {t('myOrders')}
                </Link>
                <Link href="/help" className={s.dropdownItem} onClick={() => setDropdownOpen(false)}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></svg>
                  {t('helpSupport')}
                </Link>
                <div className={s.dropdownDivider} />
                <button className={`${s.dropdownItem} ${s.dropdownDanger}`} onClick={handleLogout}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                  {t('signOut')}
                </button>
              </div>
            )}
          </div>
        ) : (
          <Link href="/login" className={s.loginBtn}>
            {t('signIn')}
          </Link>
        )}

        {/* Hamburger (mobile only) */}
        <button className={s.burger} onClick={() => setMobileOpen((v) => !v)} aria-label="Menu">
          {mobileOpen ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6 6 18M6 6l12 12"/>
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/>
            </svg>
          )}
        </button>
      </header>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className={s.mobileMenu}>
          <div className={s.mobileScrim} onClick={() => setMobileOpen(false)} />
          <div className={s.mobilePanel}>
            {NAV_LINKS.map(({ href, label }) => {
              const active = href === '/' ? pathname === '/' : pathname.startsWith(href)
              return (
                <Link key={href} href={href} className={`${s.mobileLink} ${active ? s.mobileLinkActive : ''}`}>
                  {label}
                </Link>
              )
            })}
            <div className={s.mobileSearchWrap}>
              <span className={s.mobileSearchIcon}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
                </svg>
              </span>
              <input
                className={s.mobileSearchInput}
                placeholder={t('search')}
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const q = (e.target as HTMLInputElement).value.trim()
                    if (q) window.location.href = `/services?q=${encodeURIComponent(q)}`
                  }
                }}
              />
            </div>
          </div>
        </div>
      )}
    </>
  )
}
