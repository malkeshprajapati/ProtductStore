import { Skeleton, SkeletonField, SkeletonLine } from '@/components/ui/Skeleton'

export function ProfileSkeleton() {
  return (
    <div aria-hidden>
      <div className="mb-8 flex items-center gap-5 rounded-3xl bg-line/60 p-6 sm:p-10">
        <Skeleton light className="size-20 shrink-0 rounded-full sm:size-24" />
        <div className="min-w-0 flex-1">
          <SkeletonLine light className="h-9 sm:h-10" width="w-56" />
          <SkeletonLine light className="mt-1 h-6" width="w-48" />
          <Skeleton light className="mt-4 h-11 w-32 rounded-full" />
        </div>
      </div>
      <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2">
        <div className="space-y-5 rounded-2xl border border-line p-6">
          <SkeletonLine className="h-7" width="w-40" />
          <SkeletonField />
          <SkeletonField />
          <Skeleton className="h-11 w-24 rounded-full" />
        </div>
        <div className="rounded-2xl border border-line p-6">
          <SkeletonLine className="mb-2 h-7" width="w-28" />
          <SkeletonLine className="mb-5 h-5" width="w-3/4" />
          <Skeleton className="h-11 w-32 rounded-full" />
        </div>
      </div>
    </div>
  )
}
