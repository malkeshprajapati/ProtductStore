import { ExternalLink, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { Notice } from '@/components/ui/Notice'
import { failField } from '@/components/ui/failField'
import { FormError } from '@/features/auth/FormError'
import { direction, LANGUAGES, TRANSLATED } from '@/features/region/model'
import { DEFAULT_SITE, hasBlanks, PAGES_LIMIT, type SitePage } from '@/features/site/model'
import { RichText } from '@/features/site/RichText'
import { slugify, type StoreData } from '@/features/store/model'
import { STORE_URL } from '@/lib/env'
import { Checkbox, PageHeader, Panel, TextArea } from './components/controls'
import { Dialog } from './components/Dialog'
import { UnsavedDialog } from './components/UnsavedDialog'
import { PAGE_TEMPLATES } from './pageTemplates'
import { useSaveStore, useStore } from './store'
import { useUnsavedGuard } from './useUnsavedGuard'

const BODY_LIMIT = 10_000

const withPages = (store: StoreData, change: (pages: SitePage[]) => SitePage[]): StoreData => {
  const site = store.site ?? DEFAULT_SITE
  return { ...store, site: { ...site, pages: change(site.pages) } }
}

/** `page` is the one being edited; without it the form creates one, starting from an outline. */
function Editor({ page, outline }: { page?: SitePage; outline?: string }) {
  const { pages } = useStore().site ?? DEFAULT_SITE
  const save = useSaveStore()
  const navigate = useNavigate()
  const { blocker, setDirty } = useUnsavedGuard()
  const start = page ?? (outline ? PAGE_TEMPLATES[outline] : undefined) ?? { title: '', body: '' }
  const full = !page && pages.length >= PAGES_LIMIT
  const [body, setBody] = useState(start.body)
  const [deleting, setDeleting] = useState(false)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const text = (name: string) => String(data.get(name) ?? '').trim()
    const title = text('title')
    const slug = page?.slug ?? outline ?? slugify(title)
    const next: SitePage = {
      slug,
      title,
      body: body.trim(),
      visible: data.has('visible'),
      translations: Object.fromEntries(
        TRANSLATED.map((language) => [
          language,
          { title: text(`title.${language}`), body: text(`body.${language}`) },
        ]),
      ),
    }
    if (!slug) return failField(form, 'title', 'Enter a title with letters or numbers.')
    if (!page && (slug === 'new' || pages.some((it) => it.slug === slug))) {
      return failField(form, 'title', 'There is already a page with this title. Choose another.')
    }
    if (next.visible) {
      if (!next.body) return failField(form, 'body', 'Write something before showing the page.')
      const unfinished = [
        ['title', title],
        ['body', next.body],
        ...TRANSLATED.map((it) => [`body.${it}`, text(`body.${it}`)]),
      ].find(([, value]) => hasBlanks(value!))
      if (unfinished) {
        return failField(
          form,
          unfinished[0]!,
          'Replace the parts in [brackets] before showing the page, or save it hidden.',
        )
      }
    }

    save.mutate(
      (store) =>
        withPages(store, (all) =>
          all.some((it) => it.slug === slug)
            ? all.map((it) => (it.slug === slug ? next : it))
            : [...all, next],
        ),
      {
        key: 'form',
        onSuccess: () => {
          setDirty(false)
          void navigate('/admin/pages')
        },
      },
    )
  }

  return (
    <form onSubmit={submit} onChange={() => setDirty(true)}>
      <PageHeader title={page ? page.title : 'New page'}>
        {page?.visible && STORE_URL && (
          <a
            href={`${STORE_URL.replace(/\/+$/, '')}/pages/${encodeURIComponent(page.slug)}`}
            target="_blank"
            className="inline-flex h-11 items-center gap-2 px-3 text-sm font-bold text-brand hover:underline"
          >
            View page
            <ExternalLink className="size-4" aria-hidden />
          </a>
        )}
        {page && (
          <Button variant="secondary" onClick={() => setDeleting(true)}>
            <Trash2 className="size-4" aria-hidden />
            Delete
          </Button>
        )}
        <Button type="submit" loading={save.isSaving('form')} disabled={full}>
          Save page
        </Button>
      </PageHeader>
      {full && (
        <div className="mb-6">
          <FormError>{`A store can have ${PAGES_LIMIT} pages. Delete one first.`}</FormError>
        </div>
      )}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <Panel title="Page">
          <Field
            label="Title"
            name="title"
            required
            maxLength={80}
            defaultValue={start.title}
          />
          <TextArea
            label="Text"
            name="body"
            rows={18}
            maxLength={BODY_LIMIT}
            value={body}
            onChange={(event) => setBody(event.target.value)}
          />
          <ul className="space-y-1 text-sm text-muted">
            <li>
              <code>## Heading</code> starts a section, and <code>- Item</code> a list.
            </li>
            <li>
              <code>**bold**</code> and <code>[a link](https://example.com)</code> work in any line.
            </li>
            <li>Leave an empty line between paragraphs.</li>
          </ul>
          <Checkbox
            label="Show in the store"
            name="visible"
            defaultChecked={page?.visible ?? false}
          />
        </Panel>
        <Panel title="Preview">
          {body.trim() ? (
            <RichText text={body} />
          ) : (
            <p className="text-sm text-muted">What you write appears here.</p>
          )}
        </Panel>
        {TRANSLATED.map((language) => (
          <Panel key={language} title={LANGUAGES[language]}>
            <Field
              label={`Title in ${LANGUAGES[language]}`}
              name={`title.${language}`}
              maxLength={80}
              lang={language}
              dir={direction(language)}
              placeholder={start.title}
              defaultValue={page?.translations?.[language]?.title}
            />
            <TextArea
              label={`Text in ${LANGUAGES[language]}`}
              name={`body.${language}`}
              rows={8}
              maxLength={BODY_LIMIT}
              lang={language}
              dir={direction(language)}
              placeholder="Empty shows the English text."
              defaultValue={page?.translations?.[language]?.body}
            />
          </Panel>
        ))}
      </div>
      {deleting && page && (
        <Dialog
          title={`Delete ${page.title}?`}
          confirmLabel="Delete"
          pending={save.isSaving('delete')}
          onClose={() => setDeleting(false)}
          onConfirm={() => {
            save.mutate(
              (store) => withPages(store, (all) => all.filter(({ slug }) => slug !== page.slug)),
              {
                key: 'delete',
                leave: () => {
                  setDirty(false)
                  return navigate('/admin/pages')
                },
                onSettled: () => setDeleting(false),
              },
            )
          }}
        >
          Its text is lost, and links to it stop working. To take it out of the store for now, hide it
          instead.
        </Dialog>
      )}
      <UnsavedDialog blocker={blocker} />
    </form>
  )
}

export function PageEditorPage() {
  const { slug } = useParams()
  const outline = useSearchParams()[0].get('outline') ?? ''
  const { pages } = useStore().site ?? DEFAULT_SITE
  if (slug === undefined) {
    return (
      <Editor
        key={`new ${outline}`}
        outline={Object.hasOwn(PAGE_TEMPLATES, outline) ? outline : undefined}
      />
    )
  }
  const page = pages.find((it) => it.slug === slug)
  return page ? (
    <Editor key={slug} page={page} />
  ) : (
    <Notice title="Page not found" action={<ButtonLink to="/admin/pages">All pages</ButtonLink>}>
      It may have been deleted.
    </Notice>
  )
}
