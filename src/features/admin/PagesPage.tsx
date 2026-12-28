import { ArrowDown, ArrowUp, Plus } from 'lucide-react'
import { Link } from 'react-router'
import { ButtonLink } from '@/components/ui/Button'
import { DEFAULT_SITE, PAGES_LIMIT } from '@/features/site/model'
import { Badge, IconButton, PageHeader, Panel } from './components/controls'
import { PAGE_TEMPLATES } from './pageTemplates'
import { useSaveStore, useStore } from './store'

export function PagesPage() {
  const { pages } = useStore().site ?? DEFAULT_SITE
  const save = useSaveStore()
  const full = pages.length >= PAGES_LIMIT
  const unused = Object.entries(PAGE_TEMPLATES).filter(
    ([slug]) => !pages.some((page) => page.slug === slug),
  )

  const move = (slug: string, by: number) =>
    save.mutate(
      (store) => {
        const site = store.site ?? DEFAULT_SITE
        const next = [...site.pages]
        const from = next.findIndex((page) => page.slug === slug)
        const to = from + by
        if (from === -1 || to < 0 || to >= next.length) return store
        next.splice(to, 0, ...next.splice(from, 1))
        return { ...store, site: { ...site, pages: next } }
      },
      { key: `move ${slug} ${by}` },
    )

  return (
    <>
      <PageHeader title="Pages">
        {!full && (
          <ButtonLink to="/admin/pages/new">
            <Plus className="size-4" aria-hidden />
            Add page
          </ButtonLink>
        )}
      </PageHeader>
      <div className="space-y-6">
        <Panel title="Your pages">
          {pages.length === 0 ? (
            <p className="text-sm text-muted">
              There are none yet. Start from an outline below, or add an empty page.
            </p>
          ) : (
            <>
              <p className="text-sm text-muted">Visible pages are in the footer, in this order.</p>
              <ul className="divide-y divide-line">
                {pages.map(({ slug, title, visible }, index) => (
                  <li key={slug} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                    <Link
                      to={`/admin/pages/${encodeURIComponent(slug)}`}
                      className="min-w-0 flex-1 font-bold break-words hover:text-brand hover:underline"
                    >
                      {title}
                    </Link>
                    <Badge positive={visible}>{visible ? 'Visible' : 'Hidden'}</Badge>
                    <div className="flex">
                      <IconButton
                        label={`Move ${title} up`}
                        disabled={index === 0}
                        loading={save.isSaving(`move ${slug} -1`)}
                        onClick={() => move(slug, -1)}
                      >
                        <ArrowUp className="size-4.5" aria-hidden />
                      </IconButton>
                      <IconButton
                        label={`Move ${title} down`}
                        disabled={index === pages.length - 1}
                        loading={save.isSaving(`move ${slug} 1`)}
                        onClick={() => move(slug, 1)}
                      >
                        <ArrowDown className="size-4.5" aria-hidden />
                      </IconButton>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Panel>
        {!full && unused.length > 0 && (
          <Panel title="Start from an outline">
            <p className="text-sm text-muted">
              Each has headings to fill in. Nothing is shown to shoppers until you say so.
            </p>
            <ul className="flex flex-wrap gap-3">
              {unused.map(([slug, { title }]) => (
                <li key={slug}>
                  <ButtonLink variant="secondary" to={`/admin/pages/new?outline=${slug}`}>
                    {title}
                  </ButtonLink>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </div>
    </>
  )
}
