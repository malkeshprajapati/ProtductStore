import { Search, ShoppingCart } from 'lucide-react'
import { Logo } from '@/features/site/Logo'
import { brandStyle, lookOf, type Site } from '@/features/site/model'

/** A small picture of the store with these settings. */
export function BrandPreview({ site }: { site: Site }) {
  const { header, footer } = lookOf(site)
  const coloured = header === 'coloured'
  const search = (
    <span
      className={`flex h-8 min-w-0 flex-1 items-center rounded-pill border px-3 ${
        coloured ? 'border-transparent bg-white' : 'border-line bg-surface'
      }`}
    >
      <Search className="size-3.5 text-muted" />
    </span>
  )
  const logo = (
    <Logo site={site} onDark={coloured} className={`text-base ${coloured ? '' : 'text-brand'}`} />
  )
  return (
    <div
      aria-hidden
      style={brandStyle(site)}
      className="overflow-hidden rounded-lg border border-line font-sans text-ink"
    >
      <div
        className={`flex items-center gap-3 p-3 ${coloured ? 'bg-brand text-white' : 'border-b border-line'}`}
      >
        {header === 'centred' ? (
          <>
            {search}
            {logo}
          </>
        ) : (
          <>
            {logo}
            {search}
          </>
        )}
        <ShoppingCart className="ms-auto size-4.5 shrink-0" />
      </div>
      <div className="space-y-4 p-3">
        <div className="rounded-3xl bg-linear-120 from-ink to-brand p-4 text-white">
          <p className="text-lg font-bold">Banner</p>
          <span className="mt-3 inline-block rounded-pill bg-white px-4 py-1.5 text-xs font-bold text-brand">
            Button
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 text-xs">
          {['One product', 'Another'].map((name, at) => (
            <div key={name} className="overflow-hidden rounded-2xl border border-line">
              <div className="h-14 bg-surface p-2">
                {at === 0 && (
                  <span className="rounded-pill bg-brand px-2 py-0.5 font-bold text-white">
                    20% off
                  </span>
                )}
              </div>
              <div className="p-2.5">
                <p className="font-bold">{name}</p>
                <span className="mt-2 block rounded-pill bg-brand py-1.5 text-center font-bold text-white">
                  Add to cart
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div
        className={`p-3 text-xs ${
          footer === 'dark' ? 'bg-ink text-white' : 'border-t border-line bg-surface'
        } ${footer === 'simple' ? 'text-center' : ''}`}
      >
        <Logo
          site={site}
          onDark={footer === 'dark'}
          className={`text-sm ${footer === 'dark' ? '' : 'text-brand'} ${footer === 'simple' ? 'justify-center' : ''}`}
        />
        <p className={`mt-2 ${footer === 'dark' ? 'text-white/70' : 'text-muted'}`}>
          {site.tagline}
        </p>
      </div>
    </div>
  )
}
