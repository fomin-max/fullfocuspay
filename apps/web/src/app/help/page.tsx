import { getTranslations } from 'next-intl/server'
import { NavbarServer as Navbar } from '@/components/layout/NavbarServer'
import s from './Help.module.css'

export async function generateMetadata() {
  const t = await getTranslations('help')
  return { title: `${t('pageTitle')} — Full Focus Pay` }
}

export default async function HelpPage() {
  const t = await getTranslations('help')
  const faqs = t.raw('faqs') as { q: string; a: string }[]

  return (
    <div style={{ minHeight: '100vh', background: 'var(--pay-bg-0)' }}>
      <Navbar />
      <main className={s.main}>

        <div className={s.header}>
          <h1 className={s.title}>{t('title')}</h1>
          <p className={s.subtitle}>{t('subtitle')}</p>
        </div>

        {/* Contact card */}
        <div className={s.contact}>
          <div className={s.contactGlow} />
          <div className={s.contactText}>
            <p className={s.contactTitle}>{t('contactTitle')}</p>
            <p className={s.contactSub}>{t('contactSub')}</p>
          </div>
          <a href="mailto:info@fullfocusclub.ru" className={s.contactBtn}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="20" height="16" x="2" y="4" rx="2"/>
              <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
            </svg>
            {t('contactBtn')}
          </a>
        </div>

        {/* FAQ */}
        <h2 className={s.faqTitle}>{t('faqTitle')}</h2>
        <div className={s.faqList}>
          {faqs.map((item, i) => (
            <details key={i} className={s.faqItem}>
              <summary className={s.faqQ}>
                {item.q}
                <svg className={s.faqChevron} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m6 9 6 6 6-6"/>
                </svg>
              </summary>
              <p className={s.faqA}>{item.a}</p>
            </details>
          ))}
        </div>

      </main>
    </div>
  )
}
