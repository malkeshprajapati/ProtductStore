import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useRegion } from '@/features/region/useRegion'
import { Logo } from './Logo'
import { isSafeLink, type Site } from './model'

const link = 'text-white/80 outline-white hover:text-white hover:underline'

function Column({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <h2 className="mb-4 text-sm font-bold">{title}</h2>
      <ul className="space-y-3 text-sm break-words">{children}</ul>
    </div>
  )
}

export function Footer({ site }: { site: Site }) {
  const { t } = useRegion()
  const { tagline, email, phone, address, pages } = site
  const links = site.links.filter(({ label, url }) => label && isSafeLink(url))

  return (
    <footer className="mt-16 bg-ink text-white">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-10 px-4 py-12 sm:px-6 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
        <div className="col-span-2 min-w-0 lg:col-span-1">
          <Logo site={site} onDark className="text-xl" />
          {tagline && <p className="mt-3 max-w-sm text-sm text-white/70">{tagline}</p>}
        </div>
        <Column title={t('footerShop')}>
          {[
            ['/', t('allProducts')],
            ['/?sort=rating#products', t('topRated')],
            ['/#deals', t('topDeals')],
            ['/orders', t('orders')],
            ['/wishlist', t('wishlist')],
            ['/profile', t('profile')],
          ].map(([to, label]) => (
            <li key={to}>
              <Link to={to!} className={link}>
                {label}
              </Link>
            </li>
          ))}
        </Column>
        {(pages.length > 0 || links.length > 0) && (
          <Column title={t('information')}>
            {pages.map(({ slug, title }) => (
              <li key={slug}>
                <Link to={`/pages/${encodeURIComponent(slug)}`} className={link}>
                  <bdi>{title}</bdi>
                </Link>
              </li>
            ))}
            {links.map(({ label, url }, index) => (
              <li key={index}>
                {url.startsWith('/') ? (
                  <Link to={url} className={link}>
                    <bdi>{label}</bdi>
                  </Link>
                ) : (
                  <a href={url} rel="noopener" className={link}>
                    <bdi>{label}</bdi>
                  </a>
                )}
              </li>
            ))}
          </Column>
        )}
        {(email || phone || address) && (
          <Column title={t('contactUs')}>
            {email && (
              <li>
                <a href={`mailto:${email}`} className={link}>
                  <bdi>{email}</bdi>
                </a>
              </li>
            )}
            {phone && (
              <li>
                <a href={`tel:${phone.replace(/[^+\d]/g, '')}`} className={link}>
                  <bdi dir="ltr">{phone}</bdi>
                </a>
              </li>
            )}
            {address && (
              <li className="whitespace-pre-line text-white/80">
                <bdi>{address}</bdi>
              </li>
            )}
          </Column>
        )}
      </div>
      <p className="border-t border-white/15 px-4 py-5 text-xs sm:text-center text-white/70">
        © {new Date().getFullYear()} <bdi>{site.name}</bdi>
      </p>
    </footer>
  )
}
