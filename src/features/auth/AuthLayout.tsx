import { BadgePercent, Search, Star, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { LoadingRoute } from '@/components/layout/LoadingScreen'
import type { MessageKey } from '@/features/region/messages'
import { RegionSwitcher } from '@/features/region/RegionSwitcher'
import { useDocumentLanguage, useRegion } from '@/features/region/useRegion'
import { Logo } from '@/features/site/Logo'
import { lookOf } from '@/features/site/model'
import { PageTitle } from '@/features/site/PageTitle'
import { useBranding, useSite } from '@/features/site/useSite'

const BENEFITS: { icon: LucideIcon; text: MessageKey }[] = [
  { icon: Search, text: 'benefit.search' },
  { icon: BadgePercent, text: 'benefit.discount' },
  { icon: Star, text: 'benefit.reviews' },
]

/** The page around the login, registration and password forms. */
export function AuthLayout({
  title,
  help,
  children,
}: {
  title: string
  help: string
  children: ReactNode
}) {
  const { t } = useRegion()
  const { site, isPending } = useSite()
  const { loginImage } = lookOf(site)
  useDocumentLanguage()
  useBranding(site)

  if (isPending) return <LoadingRoute />

  return (
    <main className="grid min-h-dvh grid-cols-1 lg:grid-cols-2">
      <PageTitle>{title}</PageTitle>
      <div className="absolute end-2 top-4 sm:end-4">
        <RegionSwitcher />
      </div>
      <section className="relative hidden flex-col justify-between bg-linear-160 from-ink to-brand p-14 text-white lg:flex">
        {loginImage && (
          <>
            <img src={loginImage} alt="" className="absolute inset-0 size-full object-cover" />
            {/* Keeps the words readable on any picture. */}
            <span className="absolute inset-0 bg-linear-160 from-ink/85 to-ink/55" />
          </>
        )}
        <Link to="/" className="relative w-fit max-w-full outline-white">
          <Logo site={site} onDark className="text-2xl" />
        </Link>
        <p className="relative max-w-lg text-5xl leading-[1.1] font-bold text-balance xl:text-6xl">
          {site.tagline}
        </p>
        <ul className="relative space-y-4">
          {BENEFITS.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-4">
              <span className="grid size-11 place-items-center rounded-full bg-white/15">
                <Icon className="size-5" aria-hidden />
              </span>
              {t(text)}
            </li>
          ))}
        </ul>
      </section>

      <section className="grid grid-cols-1 place-items-center px-4 py-20 lg:py-12">
        <div className="w-full max-w-sm">
          <Link to="/" className="mb-10 block w-fit max-w-full text-brand lg:hidden">
            <Logo site={site} className="text-2xl" />
          </Link>
          <h1 className="text-4xl font-bold">{title}</h1>
          <p className="mt-2 mb-8 text-muted">{help}</p>
          {children}
        </div>
      </section>
    </main>
  )
}
