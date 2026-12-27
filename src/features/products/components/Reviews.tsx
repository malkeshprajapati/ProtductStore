import { Rating } from '@/components/ui/Rating'
import { formatDate } from '@/lib/format'
import type { Review } from '../api'

export function Reviews({ reviews }: { reviews: Review[] }) {
  return (
    <section id="reviews" className="mt-16 scroll-mt-32">
      <h2 className="mb-6 text-2xl font-bold">Customer reviews</h2>
      {reviews.length === 0 ? (
        <p className="text-muted">No reviews yet.</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-3">
          {reviews.map((review, index) => (
            <li key={index} className="flex flex-col rounded-2xl bg-surface p-6">
              <Rating value={review.rating} />
              <p className="mt-3 mb-6">{review.comment}</p>
              <div className="mt-auto flex items-center gap-3 text-sm">
                <span
                  aria-hidden
                  className="grid size-10 shrink-0 place-items-center rounded-full bg-brand font-bold text-white"
                >
                  {review.reviewerName.charAt(0)}
                </span>
                <p className="min-w-0">
                  <span className="block font-bold">{review.reviewerName}</span>
                  <time dateTime={review.date} className="text-muted">
                    {formatDate(review.date)}
                  </time>
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
