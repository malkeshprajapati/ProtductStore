import { Skeleton, SkeletonField, SkeletonLine } from '@/components/ui/Skeleton'

const columns = 'grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]'

function SummarySkeleton({ field }: { field?: boolean }) {
  return (
    <div className="space-y-6 rounded-2xl bg-surface p-6">
      <SkeletonLine className="h-7" width="w-32" />
      <div className="space-y-3">
        <SkeletonLine width="w-full" />
        <SkeletonLine width="w-full" />
        <SkeletonLine className="h-10 border-t border-line pt-3" width="w-full" />
      </div>
      {field && <SkeletonField />}
      <Skeleton className="h-11 rounded-pill" />
    </div>
  )
}

export function CartSkeleton({ count }: { count: number }) {
  return (
    <div aria-hidden className={columns}>
      <ul className="divide-y divide-line border-y border-line">
        {Array.from({ length: count }, (_, index) => (
          <li key={index} className="flex gap-4 py-5 sm:gap-6">
            <Skeleton className="size-20 shrink-0 rounded-xl sm:size-28" />
            <div className="min-w-0 flex-1">
              <SkeletonLine className="h-6" width="w-2/3" />
              <SkeletonLine className="mt-1 h-5" width="w-24" />
              <div className="mt-3 flex h-11 items-center justify-between">
                <Skeleton className="h-11 w-32 rounded-pill" />
                <Skeleton className="h-4 w-16" />
              </div>
            </div>
          </li>
        ))}
      </ul>
      <SummarySkeleton field />
    </div>
  )
}

export function CheckoutSkeleton() {
  return (
    <div aria-hidden className={columns}>
      <div className="space-y-8">
        <Skeleton className="h-13 rounded-2xl" />
        <div className="space-y-5">
          <SkeletonLine className="h-7" width="w-40" />
          <SkeletonField />
          <div className="grid gap-5 sm:grid-cols-2">
            <SkeletonField />
            <SkeletonField />
          </div>
        </div>
        <div className="space-y-5">
          <SkeletonLine className="h-7" width="w-56" />
          <SkeletonField />
          <SkeletonField />
        </div>
      </div>
      <SummarySkeleton />
    </div>
  )
}

export function OrderListSkeleton() {
  return (
    <ul aria-hidden className="space-y-4">
      {[0, 1, 2].map((index) => (
        <li
          key={index}
          className="flex flex-wrap items-center gap-x-6 gap-y-4 rounded-2xl border border-line p-5"
        >
          <div className="min-w-40 flex-1">
            <SkeletonLine className="h-6" width="w-32" />
            <SkeletonLine className="mt-1 h-5" width="w-40" />
          </div>
          <Skeleton className="size-12" />
          <Skeleton className="h-6 w-20 rounded-pill" />
          <Skeleton className="h-4 w-16" />
        </li>
      ))}
    </ul>
  )
}

export function OrderSkeleton() {
  return (
    <div aria-hidden>
      <SkeletonLine className="h-10" width="w-56" />
      <SkeletonLine className="mt-1 mb-8 h-5" width="w-40" />
      <div className={columns}>
        <div className="space-y-6">
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-56 rounded-2xl" />
        </div>
        <div className="space-y-6">
          <Skeleton className="h-52 rounded-2xl" />
          <Skeleton className="h-44 rounded-2xl" />
        </div>
      </div>
    </div>
  )
}
