import { Button } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'
import { Skeleton } from '@/components/ui/Skeleton'
import { useRegion } from '@/features/region/useRegion'

/** Stands in for orders that are loading or did not load. */
export function OrdersFallback({ failed, retry }: { failed: boolean; retry: () => void }) {
  const { t } = useRegion()
  return failed ? (
    <Notice
      title={t('ordersFailed')}
      action={<Button onClick={retry}>{t('tryAgain')}</Button>}
    >
      {t('checkConnection')}
    </Notice>
  ) : (
    <div role="status" aria-label={t('loadingOrders')}>
      <Skeleton className="h-80" />
    </div>
  )
}
