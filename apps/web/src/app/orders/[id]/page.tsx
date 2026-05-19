import { getTranslations } from 'next-intl/server'
import { NavbarServer as Navbar } from '@/components/layout/NavbarServer'
import { OrderStatus } from './OrderStatus'

export async function generateMetadata() {
  const t = await getTranslations('order')
  return { title: `${t('pageTitle')} — Full Focus Pay` }
}

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return (
    <div style={{ minHeight: '100vh', background: 'var(--pay-bg-0)' }}>
      <Navbar />
      <main style={{ maxWidth: 1040, margin: '0 auto', padding: '48px 24px 80px' }}>
        <OrderStatus orderId={id} />
      </main>
    </div>
  )
}
