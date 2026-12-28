import { BadgePercent, Search, ShoppingBag, Star, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { MessageKey } from '@/features/region/messages'
import { RegionSwitcher } from '@/features/region/RegionSwitcher'
import { useDocumentLanguage, useRegion } from '@/features/region/useRegion'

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
  useDocumentLanguage()

  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <title>{`${title} · Store`}</title>
      <div className="absolute end-4 top-4">
        <RegionSwitcher />
      </div>
      <section className="hidden flex-col justify-between bg-linear-160 from-ink to-brand p-14 text-white lg:flex">
        <Link to="/" className="flex w-fit items-center gap-2 text-2xl font-bold outline-white">
          <ShoppingBag className="size-7" aria-hidden />
          Store
        </Link>
        <p className="max-w-lg text-5xl leading-[1.1] font-bold text-balance xl:text-6xl">
          {t('tagline')}
        </p>
        <ul className="space-y-4">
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

      <section className="grid place-items-center px-4 py-20 lg:py-12">
        <div className="w-full max-w-sm">
          <Link
            to="/"
            className="mb-10 flex w-fit items-center gap-2 text-2xl font-bold text-brand lg:hidden"
          >
            <ShoppingBag className="size-7" aria-hidden />
            Store
          </Link>
          <h1 className="text-4xl font-bold">{title}</h1>
          <p className="mt-2 mb-8 text-muted">{help}</p>
          {children}
        </div>
      </section>
    </main>
  )
}
