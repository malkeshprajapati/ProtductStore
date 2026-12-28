import { Plus } from 'lucide-react'
import { Link } from 'react-router'
import { ButtonLink } from '@/components/ui/Button'
import type { Coupon } from '@/features/orders/model'
import { localDay } from '@/features/orders/pricing'
import { countryName } from '@/features/region/model'
import { formatPrice } from '@/lib/format'
import { Badge, PageHeader } from './components/controls'
import { useStore } from './store'

const benefit = ({ kind, value }: Coupon) =>
  kind === 'shipping' ? 'Free delivery' : kind === 'percent' ? `${value}% off` : `${formatPrice(value)} off`

function state({ enabled, startsOn, endsOn, limit }: Coupon, uses: number) {
  const today = localDay()
  if (!enabled) return 'Off'
  if (endsOn && today > endsOn) return 'Ended'
  if (limit !== null && uses >= limit) return 'Used up'
  return startsOn && today < startsOn ? 'Scheduled' : 'Active'
}

export function CouponsPage() {
  const { coupons } = useStore()
  return (
    <>
      <PageHeader title="Coupons">
        <ButtonLink to="/admin/coupons/new">
          <Plus className="size-4" aria-hidden />
          Add coupon
        </ButtonLink>
      </PageHeader>
      <div className="relative overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="stacked w-full sm:min-w-3xl text-left text-sm">
          <thead className="bg-brand text-white">
            <tr>
              {['Code', 'Benefit', 'Minimum spend', 'Countries', 'Used', 'Status'].map(
                (heading) => (
                  <th key={heading} scope="col" className="p-3.5">
                    {heading}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {coupons.map((coupon) => {
              const uses = coupon.used ?? 0
              const status = state(coupon, uses)
              return (
                <tr key={coupon.code} className="hover:bg-surface">
                  <td className="p-3.5">
                    <Link
                      to={`/admin/coupons/${encodeURIComponent(coupon.code)}`}
                      className="font-bold hover:text-brand hover:underline"
                    >
                      {coupon.code}
                    </Link>
                  </td>
                  <td data-label="Benefit" className="p-3.5">{benefit(coupon)}</td>
                  <td data-label="Minimum spend" className="p-3.5">
                    {coupon.minSpend > 0 ? formatPrice(coupon.minSpend) : 'None'}
                  </td>
                  <td data-label="Countries" className="p-3.5">
                    {coupon.countries.map((code) => countryName(code)).join(', ') || 'All'}
                  </td>
                  <td data-label="Used" className="p-3.5">
                    {uses}
                    {coupon.limit !== null && ` of ${coupon.limit}`}
                  </td>
                  <td data-label="Status" className="p-3.5">
                    <Badge positive={status === 'Active'}>{status}</Badge>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {coupons.length === 0 && <p className="p-10 text-center text-muted">No coupons yet.</p>}
      </div>
    </>
  )
}
