import { ImagePlus, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { failField } from '@/components/ui/failField'
import { FormError } from '@/features/auth/FormError'
import { direction, LANGUAGES, TRANSLATED } from '@/features/region/model'
import { Logo } from '@/features/site/Logo'
import {
  brandStyle,
  completeLink,
  contrastWithWhite,
  DEFAULT_SITE,
  isSafeLink,
  LINKS_LIMIT,
  MIN_CONTRAST,
  type Site,
  type SiteLink,
} from '@/features/site/model'
import { Checkbox, IconButton, PageHeader, Panel, TextArea, UploadButton } from './components/controls'
import { UnsavedDialog } from './components/UnsavedDialog'
import { LOGO, readImage } from './image'
import { useSaveStore, useStore } from './store'
import { useUnsavedGuard } from './useUnsavedGuard'

const COLOURS = [
  { field: 'colour', label: 'Main colour', help: 'Buttons, links and highlights.' },
  { field: 'darkColour', label: 'Dark colour', help: 'Text, footer and banner background.' },
] as const

function Preview({ site }: { site: Site }) {
  return (
    <div
      aria-hidden
      style={brandStyle(site)}
      className="overflow-hidden rounded-xl border border-line text-ink"
    >
      <div className="flex items-center justify-between gap-4 p-4">
        <Logo site={site} className="text-xl text-brand" />
        <span className="shrink-0 rounded-full bg-brand px-4 py-2 text-sm font-bold text-white">
          Button
        </span>
      </div>
      <div className="bg-linear-120 from-ink to-brand px-4 py-6 font-bold text-white">Banner</div>
      <div className="flex items-center gap-3 p-4 text-sm">
        <span className="rounded-full bg-brand-soft px-3 py-1 font-bold text-brand">Label</span>
        Some text and <span className="font-bold text-brand">a link</span>
      </div>
      <div className="bg-ink p-4 text-white">
        <Logo site={site} onDark />
        <p className="mt-2 text-sm text-white/70">{site.tagline}</p>
      </div>
    </div>
  )
}

export function BrandingPage() {
  const store = useStore()
  const save = useSaveStore()
  const { blocker, setDirty } = useUnsavedGuard()
  const [site, setSite] = useState(store.site ?? DEFAULT_SITE)
  const [error, setError] = useState('')

  const edit = (change: Partial<Site>) => {
    setSite((current) => ({ ...current, ...change }))
    setDirty(true)
  }
  const editLink = (at: number, change: Partial<SiteLink>) =>
    edit({ links: site.links.map((it, index) => (index === at ? { ...it, ...change } : it)) })

  async function upload(file: File) {
    setError('')
    try {
      edit({ logo: await readImage(file, LOGO) })
    } catch {
      setError('The logo could not be read. Use a PNG, JPEG or WebP file.')
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const links = site.links
      .map(({ label, url }) => ({ label: label.trim(), url: completeLink(url.trim()) }))
      .filter(({ label, url }) => label || url)
    const name = site.name.trim()
    const pale = COLOURS.find(({ field }) => contrastWithWhite(site[field]) < MIN_CONTRAST)
    const wrong = links.find(({ label, url }) => !label || !isSafeLink(url))
    if (!name) return failField(form, 'name', 'Enter the store’s name.')
    if (pale) {
      return failField(form, pale.field, 'White text on this is hard to read. Choose a darker one.')
    }
    if (wrong) {
      const at = site.links.findIndex(
        (it) => it.label.trim() === wrong.label && completeLink(it.url.trim()) === wrong.url,
      )
      return wrong.label
        ? failField(form, `url${at}`, 'Enter a full address, such as https://example.com.')
        : failField(form, `label${at}`, 'Enter a name for the link.')
    }

    const next = { ...site, name, links }
    save.mutate(
      // Pages are edited elsewhere, perhaps since this form was opened.
      (latest) => ({
        ...latest,
        site: { ...next, pages: (latest.site ?? DEFAULT_SITE).pages },
      }),
      {
        onSuccess: () => {
          setSite(next)
          setDirty(false)
        },
      },
    )
  }

  return (
    <form onSubmit={submit}>
      <PageHeader title="Branding">
        <Button type="submit" loading={save.isPending}>
          Save branding
        </Button>
      </PageHeader>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="min-w-0 space-y-6">
          <Panel title="Name and logo">
            <Field
              label="Store name"
              name="name"
              required
              maxLength={40}
              value={site.name}
              onChange={(event) => edit({ name: event.target.value })}
            />
            <div className="flex flex-wrap items-center gap-3">
              <UploadButton accept="image/*" onFiles={([file]) => upload(file!)}>
                <ImagePlus className="size-4" aria-hidden />
                {site.logo ? 'Change logo' : 'Upload logo'}
              </UploadButton>
              {site.logo && (
                <Button variant="secondary" onClick={() => edit({ logo: '', showName: true })}>
                  Remove logo
                </Button>
              )}
            </div>
            {error && <FormError>{error}</FormError>}
            {site.logo ? (
              <Checkbox
                label="Show the name beside the logo"
                checked={site.showName}
                onChange={(event) => edit({ showName: event.target.checked })}
              />
            ) : (
              <p className="text-sm text-muted">
                A wide picture with a see-through background works best.
              </p>
            )}
          </Panel>
          <Panel title="Colours">
            <div className="grid gap-5 sm:grid-cols-2">
              {COLOURS.map(({ field, label, help }) => (
                <div key={field}>
                  <Field
                    label={label}
                    name={field}
                    type="color"
                    className="h-12 w-full cursor-pointer rounded-lg border border-line bg-white p-1.5"
                    value={site[field]}
                    onChange={(event) => edit({ [field]: event.target.value })}
                  />
                  <p className="mt-1.5 text-sm text-muted">{help}</p>
                </div>
              ))}
            </div>
            <Button
              variant="secondary"
              onClick={() =>
                edit({ colour: DEFAULT_SITE.colour, darkColour: DEFAULT_SITE.darkColour })
              }
            >
              <RotateCcw className="size-4" aria-hidden />
              Original colours
            </Button>
          </Panel>
          <Panel title="Tagline">
            <Field
              label="Under the logo in the footer, and on the login page"
              maxLength={120}
              value={site.tagline}
              onChange={(event) => edit({ tagline: event.target.value })}
            />
            {TRANSLATED.map((language) => (
              <Field
                key={language}
                label={`In ${LANGUAGES[language]}`}
                maxLength={120}
                lang={language}
                dir={direction(language)}
                value={site.taglineTranslations[language] ?? ''}
                onChange={(event) =>
                  edit({
                    taglineTranslations: {
                      ...site.taglineTranslations,
                      [language]: event.target.value,
                    },
                  })
                }
              />
            ))}
          </Panel>
          <Panel title="Contact details">
            <p className="text-sm text-muted">Shown in the footer. Leave out what you do not want.</p>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                label="Email"
                type="email"
                maxLength={100}
                value={site.email}
                onChange={(event) => edit({ email: event.target.value })}
              />
              <Field
                label="Phone"
                type="tel"
                maxLength={40}
                value={site.phone}
                onChange={(event) => edit({ phone: event.target.value })}
              />
            </div>
            <TextArea
              label="Address"
              rows={3}
              maxLength={300}
              value={site.address}
              onChange={(event) => edit({ address: event.target.value })}
            />
          </Panel>
          <Panel title="Footer links">
            <p className="text-sm text-muted">
              For social media and other websites. Your own pages are added by themselves.
            </p>
            {site.links.length > 0 && (
              <ul className="space-y-4">
                {site.links.map(({ label, url }, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-[1fr_2fr]">
                      <Field
                        label={`Name of link ${index + 1}`}
                        name={`label${index}`}
                        placeholder="Instagram"
                        maxLength={40}
                        value={label}
                        onChange={(event) => editLink(index, { label: event.target.value })}
                      />
                      <Field
                        label={`Address of link ${index + 1}`}
                        name={`url${index}`}
                        placeholder="https://instagram.com/yourstore"
                        maxLength={500}
                        value={url}
                        onChange={(event) => editLink(index, { url: event.target.value })}
                      />
                    </div>
                    <IconButton
                      label={`Remove link ${index + 1}`}
                      className="mt-7"
                      onClick={() => edit({ links: site.links.filter((_, at) => at !== index) })}
                    >
                      <Trash2 className="size-4.5" aria-hidden />
                    </IconButton>
                  </li>
                ))}
              </ul>
            )}
            <Button
              variant="secondary"
              disabled={site.links.length >= LINKS_LIMIT}
              onClick={() => edit({ links: [...site.links, { label: '', url: '' }] })}
            >
              <Plus className="size-4" aria-hidden />
              Add link
            </Button>
          </Panel>
        </div>
        <div className="min-w-0 lg:sticky lg:top-20">
          <Panel title="Preview">
            <Preview site={site} />
          </Panel>
        </div>
      </div>
      <UnsavedDialog blocker={blocker} />
    </form>
  )
}
