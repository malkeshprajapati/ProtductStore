import { Skeleton, SkeletonLine } from '@/components/ui/Skeleton'
import { ProductGridSkeleton } from './ProductGrid'
import { ShowcaseSkeleton } from './Showcase'

/** In the place of the home page, or of the list on its own. */
export function CatalogSkeleton({ home }: { home: boolean }) {
  return (
    <>
      {home && <ShowcaseSkeleton />}
      <div className={`mb-6 flex flex-wrap items-end justify-between gap-4 ${home ? 'mt-10' : ''}`}>
        <div>
          <SkeletonLine className="h-8 sm:h-9" width="w-48" />
          <SkeletonLine className="mt-1 h-5" width="w-24" />
        </div>
        <div className="flex w-full flex-wrap gap-3 sm:w-auto">
          <Skeleton className="h-11 flex-1 rounded-full sm:w-40 sm:flex-none" />
          <Skeleton className="h-11 flex-1 rounded-full sm:w-36 sm:flex-none" />
          <Skeleton className="h-11 w-full rounded-full sm:w-28" />
        </div>
      </div>
      <ProductGridSkeleton />
    </>
  )
}
