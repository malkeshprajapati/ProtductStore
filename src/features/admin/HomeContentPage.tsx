import { ArrowDown, ArrowUp, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import {
  ADDED_SECTIONS,
  SECTION_NAMES,
  SECTIONS_LIMIT,
  sectionName,
  sectionsOf,
  sectionState,
  withSections,
  type AddedSection,
  type HomeSection,
} from '@/features/home/model'
import { Badge, Checkbox, IconButton, PageHeader, Panel } from './components/controls'
import { UnsavedDialog } from './components/UnsavedDialog'
import { useSaveStore, useStore } from './store'
import { useUnsavedGuard } from './useUnsavedGuard'

const ABOUT: Record<AddedSection, string> = {
  slides: 'Large banners that take turns, each with a picture, words and a button.',
  products: 'Such as new arrivals or gifts under $20. Chosen by you, or kept up to date by a rule.',
  promos: 'Up to three pictures side by side, each leading to a category, a page or a website.',
  perks: 'Short reasons with an icon, such as fast delivery and easy returns.',
}

function Announcement() {
  const { announcement } = useStore().home
  const save = useSaveStore()
  const { blocker, setDirty } = useUnsavedGuard()
  const [enabled, setEnabled] = useState(announcement.enabled)

  return (
    <form
      onChange={() => setDirty(true)}
      onSubmit={(event) => {
        event.preventDefault()
        const text = String(new FormData(event.currentTarget).get('text')).trim()
        save.mutate(
          (store) => ({ ...store, home: { ...store.home, announcement: { enabled, text } } }),
          { key: 'announcement', onSuccess: () => setDirty(false) },
        )
      }}
    >
      <Panel title="Announcement bar">
        <Checkbox
          label="Show at the top of every page"
          checked={enabled}
          onChange={(event) => setEnabled(event.target.checked)}
        />
        <Field
          label="Message"
          name="text"
          required={enabled}
          maxLength={140}
          defaultValue={announcement.text}
        />
        <Button type="submit" variant="secondary" loading={save.isSaving('announcement')}>
          Save announcement
        </Button>
      </Panel>
      <UnsavedDialog blocker={blocker} />
    </form>
  )
}

/** Arranges the sections of the home page. Each is edited on a page of its own. */
export function HomeContentPage() {
  const { home } = useStore()
  const save = useSaveStore()
  const sections = sectionsOf(home)
  const full = sections.length >= SECTIONS_LIMIT

  const change = (key: string, edit: (sections: HomeSection[]) => HomeSection[]) =>
    save.mutate((store) => ({ ...store, home: withSections(store.home, edit) }), { key })

  const move = (id: string, by: -1 | 1) =>
    change(`move ${id} ${by}`, (all) => {
      const from = all.findIndex((it) => it.id === id)
      const to = from + by
      if (from < 0 || to < 0 || to >= all.length) return all
      const next = [...all]
      next.splice(to, 0, ...next.splice(from, 1))
      return next
    })

  return (
    <>
      <PageHeader title="Home page" />
      <div className="space-y-6">
        <Announcement />
        <Panel title="Sections">
          <p className="text-sm text-muted">
            Shoppers see these in this order, followed by all products. Open one to change it.
          </p>
          <ul className="divide-y divide-line">
            {sections.map((section, index) => {
              const { id, visible } = section
              const name = sectionName(section)
              const state = sectionState(section)
              const saving = save.isSaving(`show ${id}`)
              return (
                <li key={id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
                  <Link
                    to={`/admin/home/${id}`}
                    className="min-w-0 flex-1 font-bold break-words hover:text-brand hover:underline max-sm:basis-full"
                  >
                    {name}
                  </Link>
                  {(state === 'Scheduled' || state === 'Ended') && <Badge>{state}</Badge>}
                  <Checkbox
                    label="Visible"
                    aria-label={`Show ${name}`}
                    // Shows what was chosen while it is being saved.
                    checked={visible !== saving}
                    disabled={saving}
                    onChange={(event) => {
                      const { checked } = event.target
                      change(`show ${id}`, (all) =>
                        all.map((it) => (it.id === id ? { ...it, visible: checked } : it)),
                      )
                    }}
                  />
                  <div className="flex max-sm:-mr-2.5 max-sm:ml-auto">
                    <IconButton
                      label={`Move ${name} up`}
                      disabled={index === 0}
                      loading={save.isSaving(`move ${id} -1`)}
                      onClick={() => move(id, -1)}
                    >
                      <ArrowUp className="size-4.5" aria-hidden />
                    </IconButton>
                    <IconButton
                      label={`Move ${name} down`}
                      disabled={index === sections.length - 1}
                      loading={save.isSaving(`move ${id} 1`)}
                      onClick={() => move(id, 1)}
                    >
                      <ArrowDown className="size-4.5" aria-hidden />
                    </IconButton>
                  </div>
                </li>
              )
            })}
          </ul>
        </Panel>
        <Panel title="Add a section">
          {full ? (
            <p className="text-sm text-muted">
              The home page can have {SECTIONS_LIMIT} sections. Delete one to add another.
            </p>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2">
              {ADDED_SECTIONS.map((type) => (
                <li key={type} className="flex flex-col rounded-xl border border-line p-4">
                  <h3 className="font-bold">{SECTION_NAMES[type]}</h3>
                  <p className="mt-1 mb-4 text-sm text-muted">{ABOUT[type]}</p>
                  <ButtonLink
                    variant="secondary"
                    to={`/admin/home/new?type=${type}`}
                    aria-label={`Add ${SECTION_NAMES[type]}`}
                    className="mt-auto w-fit"
                  >
                    <Plus className="size-4" aria-hidden />
                    Add
                  </ButtonLink>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  )
}
