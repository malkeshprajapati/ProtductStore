import { useLocation, useNavigate } from 'react-router'
import { readFilters, writeFilters } from '../filters'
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
          { pathname: '/', search: writeFilters({ ...filters, q, category: '' }).toString() },
          // Refining a search replaces the history entry instead of adding one per pause.
          { replace: filters.q !== '' },
        )
      }
    />
  )
}
