import { ArrowUp, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { ICONS } from '@/features/home/icons'
import {
  ITEM_LIMITS,
  newItem,
  PERK_ICONS,
  type HomeItem,
  type ItemSection,
  type PerkIcon,
} from '@/features/home/model'
import { direction, LANGUAGES, TRANSLATED } from '@/features/region/model'
import { BANNER, TILE } from '../image'
import { IconButton, Panel, SelectField } from './controls'
import { LinkField } from './LinkField'
import { PictureField } from './PictureField'

type TextKey = 'title' | 'text' | 'button'
interface Kind {
  noun: string
  texts: { key: TextKey; label: string; max: number }[]
}

const heading = { key: 'title', label: 'Heading', max: 60 } as const
const KINDS: Record<ItemSection, Kind> = {
  slides: {
    noun: 'Banner',
    texts: [
      heading,
      { key: 'text', label: 'Text', max: 140 },
      { key: 'button', label: 'Words on the button', max: 30 },
    ],
  },
  promos: { noun: 'Tile', texts: [heading, { key: 'text', label: 'Text', max: 80 }] },
  perks: { noun: 'Reason', texts: [heading, { key: 'text', label: 'Text', max: 80 }] },
}

/** Edits the banners, tiles or reasons of a section. */
export function ItemsEditor({
  type,
  items,
  onChange,
}: {
  type: ItemSection
  items: HomeItem[]
  onChange: (items: HomeItem[]) => void
}) {
  const { noun, texts } = KINDS[type]
  const max = ITEM_LIMITS[type]

  return (
    <>
      {items.map((item, index) => {
        const name = `${noun} ${index + 1}`
        const edit = (change: Partial<HomeItem>) =>
          onChange(items.map((it) => (it.id === item.id ? { ...it, ...change } : it)))
        return (
          <div key={item.id} role="group" aria-label={name} className="relative">
            <div className="absolute top-3 right-3 flex">
              <IconButton
                label={`Move ${name} up`}
                disabled={index === 0}
                onClick={() => {
                  const next = [...items]
                  next.splice(index - 1, 0, ...next.splice(index, 1))
                  onChange(next)
                }}
              >
                <ArrowUp className="size-4.5" aria-hidden />
              </IconButton>
              <IconButton
                label={`Remove ${name}`}
                onClick={() => onChange(items.filter((it) => it.id !== item.id))}
              >
                <Trash2 className="size-4.5" aria-hidden />
              </IconButton>
            </div>
            <Panel title={name}>
              {type === 'perks' && (
                <SelectField
                  label="Icon"
                  value={item.icon}
                  onChange={(event) => edit({ icon: event.target.value as PerkIcon })}
                >
                  {PERK_ICONS.map((icon) => (
                    <option key={icon} value={icon}>
                      {ICONS[icon].label}
                    </option>
                  ))}
                </SelectField>
              )}
              {texts.map(({ key, label, max: length }) => (
                <Field
                  key={key}
                  label={label}
                  name={`${item.id}.${key}`}
                  required={key === 'title'}
                  maxLength={length}
                  value={item[key]}
                  onChange={(event) => edit({ [key]: event.target.value })}
                />
              ))}
              {type !== 'perks' && (
                <>
                  <LinkField
                    name={item.id}
                    value={item.link}
                    onChange={(link) => edit({ link })}
                  />
                  <PictureField
                    name={item.id}
                    size={type === 'slides' ? BANNER : TILE}
                    help={
                      type === 'slides'
                        ? 'A wide picture works best, with its subject on the right: the words are on the left. Without one, the banner has your store’s colours.'
                        : 'Without one, the tile has your store’s colours.'
                    }
                    value={item.image}
                    onChange={(image) => edit({ image })}
                  />
                </>
              )}
              <details>
                <summary className="w-fit cursor-pointer text-sm font-bold text-brand">
                  Translations
                </summary>
                <div className="mt-4 grid gap-5 sm:grid-cols-2">
                  {TRANSLATED.map((language) => (
                    <div key={language} className="space-y-4">
                      {texts.map(({ key, label, max: length }) => (
                        <Field
                          key={key}
                          label={`${label} in ${LANGUAGES[language]}`}
                          maxLength={length}
                          lang={language}
                          dir={direction(language)}
                          placeholder={item[key]}
                          value={item.translations[language]?.[key] ?? ''}
                          onChange={(event) =>
                            edit({
                              translations: {
                                ...item.translations,
                                [language]: {
                                  ...item.translations[language],
                                  [key]: event.target.value,
                                },
                              },
                            })
                          }
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </details>
            </Panel>
          </div>
        )
      })}
      <Button
        variant="secondary"
        disabled={items.length >= max}
        onClick={() => onChange([...items, newItem()])}
      >
        <Plus className="size-4" aria-hidden />
        {items.length >= max ? `Up to ${max}` : `Add ${noun.toLowerCase()}`}
      </Button>
    </>
  )
}
