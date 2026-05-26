import s from './loading.module.css'

export default function Loading() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--pay-bg-0)' }}>
      <div style={{ height: 64, borderBottom: '1px solid var(--pay-border-1)' }} />

      <main style={{ maxWidth: 860, margin: '0 auto', padding: '60px 40px 80px' }}>
        <div className={`${s.bone} ${s.boneTitle}`} style={{ marginBottom: 32 }} />

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className={s.card}>
              <div className={s.row}>
                <div className={`${s.bone} ${s.boneText}`} style={{ width: 140 }} />
                <div className={`${s.bone} ${s.boneBadge}`} />
              </div>
              <div className={s.row}>
                <div className={`${s.bone} ${s.boneText}`} style={{ width: 200 }} />
                <div className={`${s.bone} ${s.boneText}`} style={{ width: 80 }} />
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
