import type { StoreData, StoreProduct } from '@/features/store/model'
import type { Review } from './api'

export const REVIEW_STATUSES = ['pending', 'approved', 'rejected'] as const
export type ReviewStatus = (typeof REVIEW_STATUSES)[number]

/** Reviews that came with the catalogue have no status; they are published. */
export const reviewStatus = (review: Review): ReviewStatus => review.status ?? 'approved'

export const publishedReviews = (reviews: Review[]) =>
  reviews.filter((review) => reviewStatus(review) === 'approved')

/** The average of the published reviews, to two decimals. */
function averageRating(reviews: Review[]) {
  const published = publishedReviews(reviews)
  if (published.length === 0) return 0
  const sum = published.reduce((total, { rating }) => total + rating, 0)
  return Math.round((sum / published.length) * 100) / 100
}

/** The order that lets a shopper review a product: once, after receiving it. */
const reviewableOrder = (store: StoreData, product: StoreProduct, userId: string) =>
  product.reviews.some((review) => review.userId === userId)
    ? undefined
    : store.orders.find(
        (order) =>
          order.userId === userId &&
          order.status === 'delivered' &&
          order.lines.some(({ productId }) => productId === product.id),
      )

export const canReview = (store: StoreData, product: StoreProduct, userId: string) =>
  !!reviewableOrder(store, product, userId)

/** Adds a review, to be checked before anyone sees it. */
export const addReview = (
  store: StoreData,
  productId: number,
  review: Required<Pick<Review, 'rating' | 'comment' | 'reviewerName' | 'userId'>>,
): StoreData => ({
  ...store,
  products: store.products.map((product) => {
    const order = product.id === productId && reviewableOrder(store, product, review.userId)
    if (!order) return product
    const added: Review = {
      ...review,
      id: `${productId}_${review.userId}`,
      order: order.number,
      date: new Date().toISOString(),
      status: 'pending',
    }
    return { ...product, reviews: [...product.reviews, added] }
  }),
})

/** Publishes or hides a review. */
export const moderateReview = (
  store: StoreData,
  productId: number,
  id: string | undefined,
  status: ReviewStatus,
): StoreData => ({
  ...store,
  products: store.products.map((product) => {
    if (product.id !== productId) return product
    const reviews = product.reviews.map((it) => (it.id === id ? { ...it, status } : it))
    return { ...product, reviews, rating: averageRating(reviews) }
  }),
})
