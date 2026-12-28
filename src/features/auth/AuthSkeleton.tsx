import { Skeleton, SkeletonField, SkeletonLine } from '@/components/ui/Skeleton'
import { HAS_DEMO } from '@/lib/env'

/** In the place of the login page and its like. */
export function AuthSkeleton() {
  return (
    <div aria-hidden className="grid min-h-dvh lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-line/60 p-14 lg:flex">
        <Skeleton light className="h-9 w-40" />
        <div>
          <SkeletonLine light className="h-15" width="w-4/5" />
          <SkeletonLine light className="h-15" width="w-3/5" />
        </div>
        <div className="space-y-4">
          {[0, 1, 2].map((index) => (
            <div key={index} className="flex items-center gap-4">
              <Skeleton light className="size-11 rounded-full" />
              <Skeleton light className="h-4 w-56" />
            </div>
          ))}
        </div>
      </div>
      <div className="grid place-items-center px-4 py-20 lg:py-12">
        <div className="w-full max-w-sm">
          <Skeleton className="mb-10 h-9 w-36 lg:hidden" />
          <SkeletonLine className="h-10" width="w-64" />
          <SkeletonLine className="mt-2 mb-8 h-6" width="w-72" />
          <div className="space-y-5">
            <SkeletonField />
            <SkeletonField />
            <Skeleton className="h-11 rounded-full" />
            {HAS_DEMO && <Skeleton className="h-11 rounded-full" />}
          </div>
          <SkeletonLine className="mt-6 h-5" width="w-full" />
        </div>
      </div>
    </div>
  )
}
