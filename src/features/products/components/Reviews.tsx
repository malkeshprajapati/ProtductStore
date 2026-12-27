import { Rating } from '@/components/ui/Rating'
import { formatDate } from '@/lib/format'
import type { Review } from '../api'

export function Reviews({ reviews }: { reviews: Review[] }) {
  return (
    <section className="mt-16">
      <h2 className="mb-6 text-2xl font-bold">Customer reviews</h2>
      {reviews.length === 0 ? (
        <p className="text-muted">No reviews yet.</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-3">
          {reviews.map((review, index) => (
            <li key={index} className="rounded-2xl border border-line p-5">
              <Rating value={review.rating} />
              <p className="mt-2 mb-4">{review.comment}</p>
              <p className="text-sm text-muted">
                <span className="font-bold text-ink">{review.reviewerName}</span>
                {' · '}
                <time dateTime={review.date}>{formatDate(review.date)}</time>
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
