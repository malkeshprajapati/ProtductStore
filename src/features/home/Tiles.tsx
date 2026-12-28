import { ICONS } from './icons'
import type { HomeItem } from './model'
import { SmartLink } from './SmartLink'

const COLUMNS = ['', '', 'sm:grid-cols-2', 'sm:grid-cols-3']

function SectionTitle({ children }: { children: string }) {
  return children && <h2 className="mb-6 text-2xl font-bold sm:text-3xl">{children}</h2>
}

/** Up to three pictures side by side, each leading somewhere. */
export function PromoTiles({ title, items }: { title: string; items: HomeItem[] }) {
  return (
    <section>
      <SectionTitle>{title}</SectionTitle>
      <ul className={`grid gap-4 lg:gap-5 ${COLUMNS[items.length] ?? ''}`}>
        {items.map(({ id, title: name, text, link, image }) => (
          <li
            key={id}
            className="group relative flex min-h-48 flex-col justify-end overflow-hidden rounded-2xl bg-linear-120 from-ink to-brand p-5 text-white sm:min-h-60"
          >
            {image && (
              <>
                <img
                  src={image}
                  alt=""
                  loading="lazy"
                  className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute inset-0 bg-linear-to-t from-ink/90 via-ink/50 to-ink/10" />
              </>
            )}
            <h3 className="relative text-xl font-bold break-words">
              {link ? (
                <SmartLink
                  to={link}
                  className="outline-white after:absolute after:-inset-5 group-hover:underline"
                >
                  {name}
                </SmartLink>
              ) : (
                name
              )}
            </h3>
            {text && <p className="pointer-events-none relative mt-1 text-sm break-words text-white/90">{text}</p>}
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Short reasons to buy here. */
export function Perks({ title, items }: { title: string; items: HomeItem[] }) {
  return (
    <section>
      <SectionTitle>{title}</SectionTitle>
      <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none">
        {items.map(({ id, title: name, text, icon }) => {
          const { icon: Icon } = ICONS[icon]
          return (
            <li key={id} className="flex items-start gap-4 rounded-2xl bg-surface p-4 sm:p-5">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
                <Icon className="size-5" aria-hidden />
              </span>
              <div className="min-w-0 self-center">
                <h3 className="font-bold break-words">{name}</h3>
                {text && <p className="mt-0.5 text-sm break-words text-muted">{text}</p>}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
