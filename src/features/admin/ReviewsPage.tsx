import { Link, useSearchParams } from 'react-router'
import { Button } from '@/components/ui/Button'
import { Rating } from '@/components/ui/Rating'
import {
  moderateReview,
  REVIEW_STATUSES,
  reviewStatus,
  type ReviewStatus,
} from '@/features/products/reviews'
import { Badge, PageHeader } from './components/controls'
import { formatTime } from './orders'
import { useSaveStore, useStore } from './store'

const PAGE_SIZE = 20
const LABELS: Record<ReviewStatus, string> = {
  pending: 'Waiting',
  approved: 'Published',
  rejected: 'Hidden',
}

export function ReviewsPage() {
  const { products } = useStore()
  const save = useSaveStore()
  const [params, setParams] = useSearchParams()
  const status = REVIEW_STATUSES.find((it) => it === params.get('status')) ?? 'pending'

  const reviews = products
    .flatMap((product) => product.reviews.map((review) => ({ product, review })))
    .toSorted((a, b) => b.review.date.localeCompare(a.review.date))
  const count = (value: ReviewStatus) =>
    reviews.filter(({ review }) => reviewStatus(review) === value).length
  const found = reviews.filter(({ review }) => reviewStatus(review) === status)
  const pages = Math.max(1, Math.ceil(found.length / PAGE_SIZE))
  const page = Math.min(pages, Math.max(1, Math.trunc(Number(params.get('page'))) || 1))

  return (
    <>
      <PageHeader title="Reviews" />
      <div role="group" aria-label="Status" className="mb-4 flex flex-wrap gap-2">
        {REVIEW_STATUSES.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={value === status}
            onClick={() => setParams({ status: value })}
            className={`h-10 rounded-full border px-4 text-sm font-bold transition-colors ${
              value === status
                ? 'border-brand bg-brand text-white'
                : 'border-line bg-white hover:border-brand hover:text-brand'
            }`}
          >
            {LABELS[value]}: {count(value)}
          </button>
        ))}
      </div>
      <p className="mb-4 text-sm text-muted">
        Only shoppers who received a product can review it. Publishing or hiding a review sets the
        product’s rating to the average of its published reviews.
      </p>
      {found.length === 0 ? (
        <p className="rounded-2xl border border-line bg-white p-10 text-center text-muted">
          {status === 'pending' ? 'No reviews are waiting.' : 'No reviews here.'}
        </p>
      ) : (
        <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
          {found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map(({ product, review }) => (
            <li
              key={review.id}
              className="flex flex-wrap items-start gap-4 p-5 text-sm"
            >
              <div className="min-w-56 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Rating value={review.rating} />
                  <Link
                    to={`/admin/products/${product.id}`}
                    className="font-bold hover:text-brand hover:underline"
                  >
                    {product.title}
                  </Link>
                  {review.userId !== undefined && <Badge positive>Verified purchase</Badge>}
                </div>
                <p className="break-words">{review.comment}</p>
                <p className="text-muted">
                  {review.reviewerName}, {formatTime(review.date)}
                </p>
              </div>
              <div className="flex gap-2">
                {status !== 'approved' && (
                  <Button
                    loading={save.isSaving(`show ${review.id}`)}
                    disabled={save.isSaving(`hide ${review.id}`)}
                    onClick={() =>
                      save.mutate((store) => moderateReview(store, product.id, review.id, 'approved'), {
                        key: `show ${review.id}`,
                      })
                    }
                  >
                    Publish
                  </Button>
                )}
                {status !== 'rejected' && (
                  <Button
                    variant="secondary"
                    loading={save.isSaving(`hide ${review.id}`)}
                    disabled={save.isSaving(`show ${review.id}`)}
                    onClick={() =>
                      save.mutate((store) => moderateReview(store, product.id, review.id, 'rejected'), {
                        key: `hide ${review.id}`,
                      })
                    }
                  >
                    Hide
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {pages > 1 && (
        <div className="mt-4 flex items-center justify-between gap-4 text-sm">
          <p className="text-muted">
            Page {page} of {pages}
          </p>
          <div className="flex gap-3">
            <Button
              variant="secondary"
              disabled={page === 1}
              onClick={() => setParams({ status, page: String(page - 1) })}
            >
              Previous
            </Button>
            <Button
              variant="secondary"
              disabled={page === pages}
              onClick={() => setParams({ status, page: String(page + 1) })}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </>
  )
}
