import s from './loading.module.css'

export default function Loading() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--pay-bg-0)' }}>
      <div style={{ height: 64, borderBottom: '1px solid var(--pay-border-1)' }} />

      <main style={{ maxWidth: 1280, margin: '0 auto', padding: '40px 40px 80px' }}>
        {/* Page header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className={`${s.bone} ${s.boneSub}`} style={{ width: 160 }} />
            <div className={`${s.bone} ${s.boneTitle}`} />
            <div className={`${s.bone} ${s.boneSub}`} />
          </div>
          <div className={`${s.bone} ${s.boneSub}`} style={{ width: 80 }} />
        </div>

        {/* Steam quick pay widget */}
        <div className={`${s.bone} ${s.boneWidget}`} style={{ marginBottom: 16 }} />

        {/* Stats strip */}
        <div className={`${s.bone} ${s.boneStats}`} style={{ marginBottom: 20 }} />

        {/* Two-column cards */}
        <div className={s.grid}>
          <div className={`${s.bone} ${s.boneCard}`} />
          <div className={`${s.bone} ${s.boneCard}`} />
        </div>
      </main>
    </div>
  )
}
