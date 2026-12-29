const row = 'mx-auto flex max-w-7xl flex-wrap items-center gap-x-2 gap-y-3 px-4 py-3 sm:flex-nowrap sm:px-6'

/** How the logo, search and buttons are arranged. Shared by the header and its loading outline. */
export const headerRow = {
  classic: `${row} sm:gap-x-8`,
  // The logo comes first in the page, and is moved between the others where there is room.
  centred: `${row} sm:gap-x-8 lg:grid lg:grid-cols-[minmax(0,1fr)_auto_minmax(max-content,1fr)] lg:[&>:nth-child(1)]:order-2 lg:[&>:nth-child(1)]:me-0 lg:[&>:nth-child(2)]:order-1 lg:[&>:nth-child(2)]:max-w-md lg:[&>:nth-child(3)]:order-3`,
}
