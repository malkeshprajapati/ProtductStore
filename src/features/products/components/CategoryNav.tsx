import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router'
import { useRegion } from '@/features/region/useRegion'
import { categoriesQuery } from '../api'
import { categoryPath } from '../categories'
import { readFilters } from '../filters'

/** Every category in one swipeable row. */
export function CategoryNav() {
  const { key: region, language, t } = useRegion()
  const { data: categories = [] } = useQuery(categoriesQuery(region))
  const { pathname, search } = useLocation()
  const { category, q } = readFilters(new URLSearchParams(search))

  const list = useRef<HTMLUListElement>(null)

  // Bring the current category into view; it may be far along the row.
  useEffect(() => {
    const row = list.current
    const current = row?.querySelector<HTMLElement>('[aria-current]')
    if (!row || !current) return
    const offset = current.getBoundingClientRect().left - row.getBoundingClientRect().left
    row.scrollLeft += offset - (row.clientWidth - current.clientWidth) / 2
  }, [category, pathname, categories.length, language])

  const links = [
    { to: '/', label: t('all'), active: !category && !q },
    ...categories.map(({ slug, name }) => ({
      to: categoryPath(slug),
      label: name,
      active: category === slug,
    })),
  ]

  return (
    <nav aria-label={t('categories')} className="border-t border-line">
      <ul
        ref={list}
        className="mx-auto flex h-11 max-w-7xl gap-6 overflow-x-auto ltr:mask-r-from-92% rtl:mask-l-from-92% ps-4 pe-9 [scrollbar-width:none] sm:px-6"
      >
        {links.map(({ to, label, active }) => {
          const current = pathname === '/' && active
          return (
            <li key={to} className="shrink-0">
              <Link
                to={to}
                aria-current={current ? 'page' : undefined}
                className={`flex h-full items-center border-b-2 text-sm whitespace-nowrap -outline-offset-2 transition-colors ${
                  current
                    ? 'border-brand font-bold text-brand'
                    : 'border-transparent text-muted hover:text-brand'
                }`}
              >
                {label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
