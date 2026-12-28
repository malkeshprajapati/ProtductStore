import type { ReactNode } from 'react'
import { Button } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'
import { Loading } from '@/components/ui/Skeleton'
import { useRegion } from '@/features/region/useRegion'

/** Stands in for orders that are loading or did not load. */
export function OrdersFallback({
  failed,
  retry,
  children,
}: {
  failed: boolean
  retry: () => void
  /** The outline of what is loading. */
  children: ReactNode
}) {
  const { t } = useRegion()
  return failed ? (
    <Notice
      title={t('ordersFailed')}
      action={<Button onClick={retry}>{t('tryAgain')}</Button>}
    >
      {t('checkConnection')}
    </Notice>
  ) : (
    <Loading label={t('loadingOrders')}>
      {children}
    </Loading>
  )
}
