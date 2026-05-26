import Link from 'next/link'

export default function NotFound() {
  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--pay-bg-0)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '40px 24px',
      textAlign: 'center',
    }}>
      <div style={{
        fontSize: 96,
        fontWeight: 800,
        letterSpacing: '-0.04em',
        lineHeight: 1,
        background: 'linear-gradient(135deg, var(--pay-brand) 0%, rgba(102,50,250,0.3) 100%)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        backgroundClip: 'text',
        marginBottom: 16,
      }}>
        404
      </div>

      <h1 style={{
        margin: '0 0 8px',
        fontSize: 22,
        fontWeight: 600,
        color: 'var(--pay-fg-1)',
        letterSpacing: '-0.01em',
      }}>
        Page not found
      </h1>

      <p style={{
        margin: '0 0 36px',
        fontSize: 14,
        color: 'var(--pay-fg-3)',
        maxWidth: 320,
        lineHeight: 1.6,
      }}>
        This page doesn't exist or has been moved. Head back to explore our services.
      </p>

      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
        <Link
          href="/"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '12px 24px',
            borderRadius: 'var(--pay-radius-md)',
            background: 'var(--pay-brand)',
            color: '#fff',
            fontWeight: 600,
            fontSize: 14,
            textDecoration: 'none',
            transition: 'background 0.15s',
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
            <polyline points="9 22 9 12 15 12 15 22"/>
          </svg>
          Home
        </Link>
        <Link
          href="/services"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '12px 24px',
            borderRadius: 'var(--pay-radius-md)',
            background: 'var(--pay-surface-1)',
            color: 'var(--pay-fg-2)',
            fontWeight: 500,
            fontSize: 14,
            textDecoration: 'none',
            border: '1px solid var(--pay-border-2)',
            transition: 'border-color 0.15s',
          }}
        >
          Browse services
        </Link>
      </div>
    </div>
  )
}
