import { Check, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { failField } from '@/components/ui/failField'
import { direction, LANGUAGES, TRANSLATED } from '@/features/region/model'
import { FONT_IDS, FONTS, loadFont, type Look } from '@/features/site/look'
import {
  completeLink,
  contrastWithWhite,
  DEFAULT_SITE,
  isPicture,
  isSafeLink,
  LINKS_LIMIT,
  lookOf,
  MIN_CONTRAST,
  type Site,
  type SiteLink,
} from '@/features/site/model'
import { THEMES, type Theme } from '@/features/site/themes'
import { BrandPreview } from './components/BrandPreview'
import { Choices } from './components/Choices'
import { Checkbox, IconButton, PageHeader, Panel, TextArea } from './components/controls'
import { PictureField } from './components/PictureField'
import { UnsavedDialog } from './components/UnsavedDialog'
import { ICON, LOGIN, LOGO, SHARE } from './image'
import { useSaveStore, useStore } from './store'
import { useUnsavedGuard } from './useUnsavedGuard'

const PICTURES = ['darkLogo', 'icon', 'loginImage', 'shareImage'] as const

const COLOURS = [
  { field: 'colour', label: 'Main colour', help: 'Buttons, links and highlights.' },
  { field: 'darkColour', label: 'Dark colour', help: 'Text, footer and banner background.' },
] as const

export function BrandingPage() {
  const store = useStore()
  const save = useSaveStore()
  const { blocker, setDirty } = useUnsavedGuard()
  const [site, setSite] = useState(store.site ?? DEFAULT_SITE)
  const look = lookOf(site)

  // Each choice is written in its own font.
  useEffect(() => FONT_IDS.forEach((id) => void loadFont(id)), [])

  const edit = (change: Partial<Site>) => {
    setSite((current) => ({ ...current, ...change }))
    setDirty(true)
  }
  const editLook = (change: Partial<Look>) => {
    // From the latest, as a picture may finish loading after something else was changed.
    setSite((current) => ({ ...current, look: { ...lookOf(current), ...change } }))
    setDirty(true)
  }
  const applyTheme = ({ colour, darkColour, font, shape, header, footer }: Theme) =>
    edit({ colour, darkColour, look: { ...look, font, shape, header, footer } })
  // None is, once something it sets has been changed by hand.
  const isCurrent = ({ colour, darkColour, font, shape, header, footer }: Theme) =>
    site.colour.toLowerCase() === colour &&
    site.darkColour.toLowerCase() === darkColour &&
    look.font === font &&
    look.shape === shape &&
    look.header === header &&
    look.footer === footer
  const editLink = (at: number, change: Partial<SiteLink>) =>
    edit({ links: site.links.map((it, index) => (index === at ? { ...it, ...change } : it)) })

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

    for (const field of PICTURES) {
      if (!isPicture(look[field])) {
        return failField(form, `${field}.image`, 'Enter a full address that starts with https://.')
      }
    }
    if (!isPicture(site.logo)) {
      return failField(form, 'logo.image', 'Enter a full address that starts with https://.')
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
          <Panel title="Ready-made themes">
            <p className="text-sm text-muted">
              Sets the colours and style below. Your name, logos and texts stay as they are.
            </p>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {THEMES.map((theme) => (
                <li key={theme.name}>
                  <button
                    type="button"
                    aria-pressed={isCurrent(theme)}
                    onClick={() => applyTheme(theme)}
                    className="flex w-full items-center gap-3 rounded-lg border border-line p-3 text-start text-sm font-bold transition-colors hover:border-brand aria-pressed:border-brand aria-pressed:bg-brand-soft"
                  >
                    <span
                      aria-hidden
                      className="size-8 shrink-0 rounded-full"
                      style={{
                        background: `linear-gradient(135deg, ${theme.darkColour} 50%, ${theme.colour} 50%)`,
                      }}
                    />
                    {theme.name}
                    {isCurrent(theme) && (
                      <Check className="ms-auto size-4.5 shrink-0 text-brand" aria-hidden />
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title="Name and logos">
            <Field
              label="Store name"
              name="name"
              required
              maxLength={40}
              value={site.name}
              onChange={(event) => edit({ name: event.target.value })}
            />
            <PictureField
              label="Logo"
              name="logo"
              size={LOGO}
              shown="whole"
              help="A wide picture with a see-through background works best."
              value={site.logo}
              onChange={(logo) => edit({ logo, ...(!logo && { showName: true }) })}
            />
            {site.logo && (
              <Checkbox
                label="Show the name beside the logo"
                checked={site.showName}
                onChange={(event) => edit({ showName: event.target.checked })}
              />
            )}
            <PictureField
              label="Light logo"
              name="darkLogo"
              size={LOGO}
              shown="dark"
              help="For dark places, such as a dark footer. Without it, the logo is shown there on white."
              value={look.darkLogo}
              onChange={(darkLogo) => editLook({ darkLogo })}
            />
            <PictureField
              label="Icon"
              name="icon"
              size={ICON}
              shown="whole"
              help="For the browser tab and a phone’s home screen. A simple square picture works best. Without it, the logo is used."
              value={look.icon}
              onChange={(icon) => editLook({ icon })}
            />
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
          <Panel title="Style">
            <Choices
              label="Font"
              name="font"
              value={look.font}
              options={FONT_IDS.map((value) => ({
                value,
                label: FONTS[value].label,
                style: { fontFamily: FONTS[value].family },
              }))}
              onChange={(font) => editLook({ font })}
            />
            <Choices
              label="Corners of buttons and cards"
              name="shape"
              value={look.shape}
              options={[
                { value: 'round', label: 'Round' },
                { value: 'soft', label: 'Soft' },
                { value: 'square', label: 'Square' },
              ]}
              onChange={(shape) => editLook({ shape })}
            />
            <Choices
              label="Header"
              name="header"
              value={look.header}
              options={[
                { value: 'classic', label: 'Classic', help: 'White, logo at the side' },
                { value: 'centred', label: 'Centred', help: 'White, logo in the middle' },
                { value: 'coloured', label: 'Coloured', help: 'In your main colour' },
              ]}
              onChange={(header) => editLook({ header })}
            />
            <Choices
              label="Footer"
              name="footer"
              value={look.footer}
              options={[
                { value: 'dark', label: 'Dark', help: 'Columns on the dark colour' },
                { value: 'light', label: 'Light', help: 'Columns on pale grey' },
                { value: 'simple', label: 'Simple', help: 'Everything centred' },
              ]}
              onChange={(footer) => editLook({ footer })}
            />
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
          <Panel title="Login page">
            <PictureField
              name="loginImage"
              size={LOGIN}
              help="Shown beside the login form on computers. Without one, it has your store’s colours."
              value={look.loginImage}
              onChange={(loginImage) => editLook({ loginImage })}
            />
          </Panel>
          <Panel title="When a link is shared">
            <p className="text-sm text-muted">
              What WhatsApp, Facebook and others show with a link to your store. They may keep the
              old version for some days.
            </p>
            <Field
              label="Title"
              maxLength={70}
              placeholder={site.name}
              value={look.shareTitle}
              onChange={(event) => editLook({ shareTitle: event.target.value })}
            />
            <TextArea
              label="Text"
              rows={2}
              maxLength={160}
              placeholder={site.tagline}
              value={look.shareText}
              onChange={(event) => editLook({ shareText: event.target.value })}
            />
            <PictureField
              name="shareImage"
              size={SHARE}
              help="The edges are cut to twice as wide as it is high."
              value={look.shareImage}
              onChange={(shareImage) => editLook({ shareImage })}
            />
            <div aria-hidden className="max-w-sm overflow-hidden rounded-lg border border-line">
              {look.shareImage && (
                <img src={look.shareImage} alt="" className="aspect-[1200/630] w-full object-cover" />
              )}
              <div className="bg-surface p-3 text-sm">
                <p className="truncate font-bold">{look.shareTitle || site.name}</p>
                <p className="mt-1 line-clamp-2 text-muted">{look.shareText || site.tagline}</p>
              </div>
            </div>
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
            <BrandPreview site={site} />
          </Panel>
        </div>
      </div>
      <UnsavedDialog blocker={blocker} />
    </form>
  )
}
