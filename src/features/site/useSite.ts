import { queryOptions, useQuery } from '@tanstack/react-query'
import { useLayoutEffect, useMemo } from 'react'
import { translate } from '@/features/region/messages'
import type { Language } from '@/features/region/model'
import { useRegion } from '@/features/region/useRegion'
import { readCatalogue } from '@/features/store/db'
import { lastLook } from './lastLook'
import { loadFont } from './look'
import { brandStyle, DEFAULT_SITE, localizePage, lookOf, type Site } from './model'

function localizeSite(site: Site, language: Language): Site {
  const builtIn = site.tagline === DEFAULT_SITE.tagline && translate(language, language, 'tagline')
  return {
    ...site,
    tagline: site.taglineTranslations[language] || builtIn || site.tagline,
    pages: site.pages.filter(({ visible }) => visible).map((page) => localizePage(page, language)),
  }
}

const siteQuery = queryOptions({
  // Under "products" because it is saved with them, and refreshes with them.
  queryKey: ['products', 'site'],
  queryFn: async () => {
    const site = (await readCatalogue())?.site ?? DEFAULT_SITE
    // First, so that the text does not change its shape while someone reads it.
    await loadFont(lookOf(site).font)
    return site
  },
  staleTime: Infinity,
})

/** The store's name, look, footer and visible pages, in the shopper's language. */
export function useSite() {
  const { language } = useRegion()
  const { data = DEFAULT_SITE, isPending } = useQuery(siteQuery)
  // Translated here, so that changing the language does not load the page again.
  const site = useMemo(() => localizeSite(data, language), [data, language])
  return { site, isPending }
}

/** Gives the page the store's colours, font, corners and icon for as long as the caller is shown. */
export function useBranding(site: Site) {
  useLayoutEffect(() => {
    const root = document.documentElement
    const style = Object.entries(brandStyle(site))
    for (const [name, value] of style) root.style.setProperty(name, value)

    const { icon: picture, shape, header, shareText } = lookOf(site)
    const last = lastLook.get()
    if (last.shape !== shape || last.header !== header) lastLook.set({ shape, header })

    const description = document.querySelector('meta[name=description]')
    description?.setAttribute('content', shareText || site.tagline)
    const theme = document.querySelector('meta[name=theme-color]')
    const icon = document.querySelector('link[rel=icon]')
    const touch = document.querySelector('link[rel=apple-touch-icon]')
    const before = [theme?.getAttribute('content'), icon?.getAttribute('href')] as const
    theme?.setAttribute('content', site.colour)
    if (picture || site.logo) {
      icon?.setAttribute('href', picture || site.logo)
      touch?.setAttribute('href', picture || site.logo)
      icon?.removeAttribute('type')
    }
    return () => {
      for (const [name] of style) root.style.removeProperty(name)
      if (before[0]) theme?.setAttribute('content', before[0])
      if (before[1]) icon?.setAttribute('href', before[1])
    }
  }, [site])
}
