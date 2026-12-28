import type { ComponentProps } from 'react'
import { ProductCardSkeleton } from './ProductCard'

export function ProductGrid({ className = '', ...props }: ComponentProps<'ul'>) {
  return (
    <ul
      className={`grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 ${className}`}
      {...props}
    />
  )
}

export function ProductGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <ProductGrid aria-hidden>
      {Array.from({ length: count }, (_, index) => (
        <li key={index}>
          <ProductCardSkeleton />
        </li>
      ))}
    </ProductGrid>
  )
}
