import s from '../loading.module.css'

export default function Loading() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--pay-bg-0)' }}>
      <div style={{ height: 64, borderBottom: '1px solid var(--pay-border-1)' }} />

      <main style={{ maxWidth: 1040, margin: '0 auto', padding: '48px 24px 80px' }}>
        <div className={`${s.bone} ${s.boneTitle}`} style={{ marginBottom: 24 }} />
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
          padding: 32,
          borderRadius: 'var(--pay-radius-lg)',
          background: 'var(--pay-surface-1)',
          border: '1px solid var(--pay-border-1)',
        }}>
          {[100, 70, 85, 50].map((w, i) => (
            <div key={i} className={`${s.bone} ${s.boneText}`} style={{ width: `${w}%`, height: 16 }} />
          ))}
          <div style={{ height: 1, background: 'var(--pay-border-1)', margin: '8px 0' }} />
          <div className={`${s.bone} ${s.boneText}`} style={{ width: '40%', height: 32 }} />
        </div>
      </main>
    </div>
  )
}
