'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'

export function VisitTracker({ from, club }: { from: string; club?: string }) {
  const router = useRouter()

  useEffect(() => {
    fetch(`${API}/api/analytics/visit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, ...(club ? { club } : {}) }),
      credentials: 'include',
    }).catch(() => {})

    const url = new URL(window.location.href)
    url.searchParams.delete('from')
    url.searchParams.delete('club')
    router.replace(url.pathname + (url.search || ''), { scroll: false })
  }, [from, club])

  return null
}
