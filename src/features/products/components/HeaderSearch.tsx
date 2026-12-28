import { useLocation, useNavigate } from 'react-router'
import { NO_REFINEMENTS, readFilters, writeFilters } from '../filters'
import { SearchBox } from './SearchBox'

/** Site-wide search. Results always open in the catalogue. */
export function HeaderSearch() {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const filters = readFilters(new URLSearchParams(pathname === '/' ? search : ''))

  return (
    <SearchBox
      value={filters.q}
      onSearch={(q) =>
        void navigate(
          {
            pathname: '/',
            // What narrowed the last search may hide everything in this one.
            search: writeFilters({ ...filters, ...NO_REFINEMENTS, q, category: '' }).toString(),
          },
          // Refining a search replaces the history entry instead of adding one per pause.
          { replace: filters.q !== '' },
        )
      }
    />
  )
}
