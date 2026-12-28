import { CircleAlert } from 'lucide-react'
import { useId, useState, type InvalidEvent } from 'react'
import { translate } from '@/features/region/messages'
import { isLanguage } from '@/features/region/model'

type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement

/** What to do about a value the browser does not accept, in the language of the page. */
function explain(control: Control) {
  const { validity, validationMessage } = control
  const { lang } = document.documentElement
  const language = isLanguage(lang) ? lang : 'en'
  const t = (...[key, params]: [Parameters<typeof translate>[2], Record<string, number>?]) =>
    translate(language, language, key, params)

  if (validity.customError) return validationMessage
  if (validity.badInput) return t('invalid.number')
  if (validity.valueMissing) return t(control.tagName === 'SELECT' ? 'invalid.choose' : 'invalid.missing')
  if (validity.typeMismatch && control.type === 'email') return t('invalid.email')
  if (validity.patternMismatch && control.title) return control.title
  if (control instanceof HTMLInputElement) {
    if (validity.rangeUnderflow) return t('invalid.min', { n: Number(control.min) })
    if (validity.rangeOverflow) return t('invalid.max', { n: Number(control.max) })
    if (validity.stepMismatch && Number(control.step || 1) === 1) return t('invalid.whole')
  }
  if (validity.tooShort && 'minLength' in control) {
    return t('invalid.short', { n: control.minLength })
  }
  return validationMessage
}

/**
 * Says what is wrong with a form field right below it, in place of the browser's own bubble, and
 * takes the user to the first such field. Use `failField` for what only the app can check.
 */
export function useFieldError() {
  const id = useId()
  const [error, setError] = useState('')

  return {
    props: {
      'aria-invalid': error ? true : undefined,
      'aria-describedby': error ? id : undefined,
      onInvalid: (event: InvalidEvent<Control>) => {
        event.preventDefault()
        const control = event.currentTarget
        setError(explain(control))
        const all = [...(control.form?.elements ?? [control])] as Control[]
        if (all.find((it) => it.validity?.valid === false) !== control) return
        control.focus({ preventScroll: true })
        control.scrollIntoView?.({ block: 'center' })
      },
      onInput: (event: { currentTarget: Control }) => {
        event.currentTarget.setCustomValidity('')
        setError('')
      },
    },
    message: error && (
      <p id={id} role="alert" className="mt-1.5 flex gap-1.5 text-sm font-bold">
        <CircleAlert className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
        {error}
      </p>
    ),
  }
}
