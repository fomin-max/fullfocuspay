'use client'
import { useEffect, useRef, useState, useCallback } from 'react'
import { usePathname } from 'next/navigation'

export function NavigationProgress() {
  const pathname = usePathname()
  const barRef = useRef<HTMLDivElement>(null)
  const pendingRef = useRef(false)
  const prevPathRef = useRef(pathname)
  const [mounted, setMounted] = useState(false)

  // Imperatively animate — no JS intervals, pure CSS transitions
  const animateStart = useCallback(() => {
    const bar = barRef.current
    if (!bar) return
    bar.style.transition = 'none'
    bar.style.opacity = '1'
    bar.style.width = '0%'
    bar.getBoundingClientRect() // force reflow so transition fires
    bar.style.transition = 'width 9s cubic-bezier(0.04, 0.8, 0.08, 1)'
    bar.style.width = '75%'
  }, [])

  const animateFinish = useCallback(() => {
    const bar = barRef.current
    if (!bar) return
    // Freeze current animated position so finish transition starts from there
    const pct = (bar.getBoundingClientRect().width / window.innerWidth) * 100
    bar.style.transition = 'none'
    bar.style.width = `${pct}%`
    bar.getBoundingClientRect()
    bar.style.transition = 'width 0.18s ease'
    bar.style.width = '100%'
    setTimeout(() => {
      bar.style.transition = 'opacity 0.22s ease'
      bar.style.opacity = '0'
      setTimeout(() => {
        setMounted(false)
        pendingRef.current = false
      }, 240)
    }, 180)
  }, [])

  const start = useCallback(() => {
    if (pendingRef.current) return
    pendingRef.current = true
    setMounted(true)
  }, [])

  // After bar mounts, kick off animation
  useEffect(() => {
    if (mounted) animateStart()
  }, [mounted, animateStart])

  // Detect navigation completion
  useEffect(() => {
    if (pathname !== prevPathRef.current) {
      prevPathRef.current = pathname
      if (pendingRef.current) animateFinish()
    }
  }, [pathname, animateFinish])

  // Intercept link clicks
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const anchor = (e.target as Element).closest('a')
      if (!anchor) return
      const href = anchor.getAttribute('href')
      if (!href) return
      if (href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return
      if (anchor.target === '_blank') return
      if (href.startsWith('http') && !href.startsWith(window.location.origin)) return
      start()
    }
    document.addEventListener('click', handleClick, true)
    return () => document.removeEventListener('click', handleClick, true)
  }, [start])

  if (!mounted) return null

  return (
    <div
      ref={barRef}
      aria-hidden
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        height: 3,
        width: '0%',
        background: 'linear-gradient(90deg, var(--pay-brand) 0%, #a78bfa 100%)',
        boxShadow: '0 0 12px 2px var(--pay-brand), 0 0 4px 1px rgba(167,139,250,0.5)',
        zIndex: 9999,
        pointerEvents: 'none',
        borderRadius: '0 2px 2px 0',
        opacity: 0,
      }}
    />
  )
}
