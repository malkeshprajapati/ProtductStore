import { Globe } from 'lucide-react'
import { useId } from 'react'
import { countryName, isLanguage, LANGUAGES } from './model'
import { setPreference } from './preference'
import { useRegion } from './useRegion'

const select = 'h-12 w-full rounded-lg border border-line bg-white px-3.5 hover:border-muted'

/** Shows the current country and language, and opens a panel to change them. */
export function RegionSwitcher() {
  const { regions, country, language, t } = useRegion()
  const id = useId()

  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        className="flex h-11 items-center gap-2 rounded-pill px-2 text-sm sm:px-3 font-bold text-muted transition-colors hover:bg-surface hover:text-ink"
      >
        <Globe className="size-4.5" aria-hidden />
        <span className="sr-only">{t('region')}: </span>
        <span>
          {country.code}
          <span className="hidden lg:inline"> · {LANGUAGES[language]}</span>
        </span>
      </button>
      <div
        id={id}
        popover="auto"
        role="dialog"
        aria-label={t('region')}
        className="on-white m-auto w-[min(22rem,calc(100vw-2rem))] rounded-2xl p-6 text-start text-ink shadow-card backdrop:bg-ink/50"
      >
        <p className="mb-5 text-lg font-bold">{t('region')}</p>
        <label className="mb-4 block text-sm font-bold">
          <span className="mb-1.5 block">{t('country')}</span>
          <select
            value={country.code}
            onChange={(event) => setPreference({ country: event.target.value })}
            className={select}
          >
            {regions.countries
              .filter(({ enabled }) => enabled)
              .map(({ code, currency }) => (
                <option key={code} value={code}>
                  {countryName(code, language)} ({currency})
                </option>
              ))}
          </select>
        </label>
        <label className="block text-sm font-bold">
          <span className="mb-1.5 block">{t('language')}</span>
          <select
            value={language}
            onChange={({ target: { value } }) => {
              if (isLanguage(value)) setPreference({ language: value })
            }}
            className={select}
          >
            {regions.languages.map((code) => (
              <option key={code} value={code} lang={code}>
                {LANGUAGES[code]}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          popoverTarget={id}
          popoverTargetAction="hide"
          className="mt-6 h-11 w-full rounded-pill bg-brand text-sm font-bold text-white transition-colors hover:bg-brand-dark"
        >
          {t('done')}
        </button>
      </div>
    </>
  )
}
