import { NavbarServer as Navbar } from '@/components/layout/NavbarServer'
import { OrderSuccess } from '@/app/orders/[id]/OrderSuccess'

const MOCK_ORDER = {
  id: 'cmpcix18n0006yn5entqqae37',
  productName: 'Steam Wallet',
  productType: 'STEAM',
  status: 'completed',
  userAmount: 500,
  amount: 512.5,
  currency: 'RUB',
  paymentMethod: 'sbp',
  steamLogin: 'bukasha2',
  createdAt: new Date(Date.now() - 42000).toISOString(),
  updatedAt: new Date().toISOString(),
}

export default function TestSuccessPage() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--pay-bg-0)' }}>
      <Navbar />
      <main style={{ maxWidth: 1040, margin: '0 auto', padding: '48px 24px 80px' }}>
        <OrderSuccess order={MOCK_ORDER} />
      </main>
    </div>
  )
}
