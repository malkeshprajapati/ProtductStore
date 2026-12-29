import { Skeleton, SkeletonLine } from '@/components/ui/Skeleton'

/** In the place of a product's page. */
export function ProductSkeleton() {
  return (
    <div aria-hidden>
      <SkeletonLine className="mb-6 h-5" width="w-64" />
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
        <Skeleton className="aspect-square rounded-3xl" />
        <div>
          <SkeletonLine className="mb-2 h-5" width="w-28" />
          <div className="flex items-start justify-between gap-4">
            <SkeletonLine className="h-10 flex-1" width="w-3/4" />
            <Skeleton className="size-10 shrink-0 rounded-full" />
          </div>
          <SkeletonLine className="mt-4 h-5" width="w-44" />
          <div className="my-6 border-y border-line pt-6 pb-9">
            <SkeletonLine className="h-10" width="w-40" />
            <SkeletonLine className="mt-2 h-5" width="w-28" />
            <SkeletonLine className="mt-2 h-5" width="w-72" />
            <SkeletonLine className="mt-1 h-5" width="w-60" />
            <SkeletonLine className="mt-4 h-5" width="w-36" />
            <div className="mt-6 flex gap-3">
              <Skeleton className="h-11 w-35 rounded-pill" />
              <Skeleton className="h-11 flex-1 rounded-pill sm:w-44 sm:flex-none" />
            </div>
          </div>
          <SkeletonLine className="h-6.5" width="w-full" />
          <SkeletonLine className="h-6.5" width="w-full" />
          <SkeletonLine className="h-6.5" width="w-2/3" />
          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            <Skeleton className="h-20 rounded-2xl sm:h-27" />
            <Skeleton className="h-20 rounded-2xl sm:h-27" />
            <Skeleton className="h-20 rounded-2xl sm:h-27" />
          </div>
        </div>
      </div>
    </div>
  )
}
