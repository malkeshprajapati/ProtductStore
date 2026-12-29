import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useRegion } from '@/features/region/useRegion'
import { SmartLink } from '@/features/home/SmartLink'
import { Logo } from './Logo'
import type { FooterStyle } from './look'
import { isSafeLink, type Site } from './model'

const TONES = {
  dark: {
    part: 'bg-ink text-white',
    quiet: 'text-white/70',
    line: 'border-white/15',
    link: 'text-white/80 outline-white hover:text-white hover:underline',
  },
  light: {
    part: 'border-t border-line bg-surface text-ink',
    quiet: 'text-muted',
    line: 'border-line',
    link: 'text-muted hover:text-brand hover:underline',
  },
}

/** A link of the owner's: to a page of the store, or to another website. */
function OwnLink({ to, label, className }: { to: string; label: string; className: string }) {
  return (
    <SmartLink to={to} className={className}>
      <bdi>{label}</bdi>
    </SmartLink>
  )
}

function Column({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <h2 className="mb-4 text-sm font-bold">{title}</h2>
      <ul className="space-y-3 text-sm break-words">{children}</ul>
    </div>
  )
}

export function Footer({ site, style }: { site: Site; style: FooterStyle }) {
  const { t } = useRegion()
  const { tagline, email, phone, address, pages } = site
  const links = site.links.filter(({ label, url }) => label && isSafeLink(url))
  const { part, quiet, line, link } = TONES[style === 'dark' ? 'dark' : 'light']
  const year = new Date().getFullYear()

  if (style === 'simple') {
    const own = [
      ...pages.map(({ slug, title }) => ({ url: `/pages/${encodeURIComponent(slug)}`, label: title })),
      ...links,
      ...(email ? [{ url: `mailto:${email}`, label: email }] : []),
      ...(phone ? [{ url: `tel:${phone.replace(/[^+\d]/g, '')}`, label: phone }] : []),
    ]
    return (
      <footer className={`mt-16 px-4 py-10 text-center text-sm ${part}`}>
        <Logo site={site} className="justify-center text-xl text-brand" />
        {tagline && <p className={`mt-3 ${quiet}`}>{tagline}</p>}
        {own.length > 0 && (
          <ul className="mx-auto mt-6 flex max-w-3xl flex-wrap justify-center gap-x-6 gap-y-3">
            {own.map(({ url, label }, index) => (
              <li key={index}>
                <OwnLink to={url} label={label} className={link} />
              </li>
            ))}
          </ul>
        )}
        {address && (
          <p className={`mt-6 whitespace-pre-line ${quiet}`}>
            <bdi>{address}</bdi>
          </p>
        )}
        <p className={`mt-6 text-xs ${quiet}`}>
          © {year} <bdi>{site.name}</bdi>
        </p>
      </footer>
    )
  }

  return (
    <footer className={`mt-16 ${part}`}>
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-10 px-4 py-12 sm:px-6 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
        <div className="col-span-2 min-w-0 lg:col-span-1">
          <Logo
            site={site}
            onDark={style === 'dark'}
            className={`text-xl ${style === 'dark' ? '' : 'text-brand'}`}
          />
          {tagline && <p className={`mt-3 max-w-sm text-sm ${quiet}`}>{tagline}</p>}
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
                <OwnLink to={url} label={label} className={link} />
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
              <li className={`whitespace-pre-line ${quiet}`}>
                <bdi>{address}</bdi>
              </li>
            )}
          </Column>
        )}
      </div>
      <p className={`border-t px-4 py-5 text-xs sm:text-center ${line} ${quiet}`}>
        © {year} <bdi>{site.name}</bdi>
      </p>
    </footer>
  )
}
