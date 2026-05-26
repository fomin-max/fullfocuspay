import s from './loading.module.css'

export default function Loading() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--pay-bg-0)' }}>
      <div style={{ height: 64, borderBottom: '1px solid var(--pay-border-1)' }} />

      <main style={{ maxWidth: 1280, margin: '0 auto', padding: '32px 40px 80px' }}>
        {/* Breadcrumb + steps */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
          <div className={s.row}>
            <div className={`${s.bone} ${s.boneText}`} style={{ width: 56 }} />
            <div className={`${s.bone} ${s.boneText}`} style={{ width: 8 }} />
            <div className={`${s.bone} ${s.boneText}`} style={{ width: 80 }} />
            <div className={`${s.bone} ${s.boneText}`} style={{ width: 8 }} />
            <div className={`${s.bone} ${s.boneText}`} style={{ width: 120 }} />
          </div>
          <div className={s.row} style={{ gap: 20 }}>
            {[1, 2, 3].map((n) => (
              <div key={n} className={`${s.bone} ${s.boneText}`} style={{ width: 60 }} />
            ))}
          </div>
        </div>

        {/* Service header */}
        <div className={s.svcHeader}>
          <div className={`${s.bone} ${s.boneLogo}`} />
          <div className={s.boneMeta}>
            <div className={s.row}>
              <div className={`${s.bone} ${s.boneBadge}`} />
              <div className={`${s.bone} ${s.boneBadge}`} style={{ width: 48 }} />
            </div>
            <div className={`${s.bone} ${s.boneTitle}`} />
            <div className={s.row} style={{ gap: 12 }}>
              <div className={`${s.bone} ${s.boneBadge}`} style={{ width: 80 }} />
              <div className={`${s.bone} ${s.boneBadge}`} style={{ width: 72 }} />
            </div>
          </div>
          <div className={s.boneAside}>
            <div className={`${s.bone} ${s.boneSummaryLine}`} />
            <div className={`${s.bone} ${s.boneSummaryLine}`} style={{ width: '80%' }} />
            <div style={{ height: 1, background: 'var(--pay-border-1)', margin: '4px 0' }} />
            <div className={`${s.bone} ${s.boneSummaryLine}`} />
            <div className={`${s.bone} ${s.boneSummaryLine}`} style={{ width: '60%' }} />
          </div>
        </div>

        {/* Form area */}
        <div className={s.form}>
          <div className={s.formLeft}>
            {[1, 2].map((n) => (
              <div key={n} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div className={`${s.bone} ${s.boneLabel}`} />
                <div className={`${s.bone} ${s.boneInput}`} />
              </div>
            ))}
          </div>
          <div className={s.formRight}>
            {[100, 80, 60].map((w) => (
              <div key={w} className={`${s.bone} ${s.boneSummaryLine}`} style={{ width: `${w}%` }} />
            ))}
            <div style={{ height: 1, background: 'var(--pay-border-1)', margin: '4px 0' }} />
            <div className={`${s.bone} ${s.boneSummaryPrice}`} />
            <div className={`${s.bone} ${s.boneButton}`} />
          </div>
        </div>
      </main>
    </div>
  )
}
