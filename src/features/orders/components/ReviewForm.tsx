import { useId } from 'react'
import { Button } from '@/components/ui/Button'
import { failField } from '@/components/ui/failField'
import { useFieldError } from '@/components/ui/useFieldError'
import { useRegion } from '@/features/region/useRegion'

interface Props {
  title: string
  pending: boolean
  onSubmit: (rating: number, comment: string) => void
  onCancel: () => void
}

export function ReviewForm({ title, pending, onSubmit, onCancel }: Props) {
  const { t } = useRegion()
  const { props: checks, message } = useFieldError()
  const id = useId()

  return (
    <form
      aria-label={t('reviewOf', { title })}
      className="w-full space-y-4 rounded-2xl bg-surface p-5"
      onSubmit={(event) => {
        event.preventDefault()
        const form = event.currentTarget
        const data = new FormData(form)
        const comment = String(data.get('comment')).trim()
        if (comment) onSubmit(Number(data.get('rating')), comment)
        else failField(form, 'comment', t('invalid.missing'))
      }}
    >
      <div>
        <label htmlFor={`${id}-rating`} className="mb-1.5 block font-bold">
          {t('yourRating')}
        </label>
        <select
          id={`${id}-rating`}
          name="rating"
          defaultValue={5}
          className="h-11 rounded-lg border border-line bg-white px-3 hover:border-muted"
        >
          {[5, 4, 3, 2, 1].map((stars) => (
            <option key={stars} value={stars} aria-label={t('rated', { n: stars })}>
              {'★'.repeat(stars)}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor={`${id}-comment`} className="mb-1.5 block font-bold">
          {t('yourReview')}
        </label>
        <textarea
          id={`${id}-comment`}
          name="comment"
          required
          maxLength={1000}
          rows={3}
          className="w-full rounded-lg border border-line bg-white px-3.5 py-3 text-base hover:border-muted aria-invalid:border-2 aria-invalid:border-ink"
          {...checks}
        />
        {message}
      </div>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" loading={pending}>
          {t('submitReview')}
        </Button>
        <Button variant="secondary" disabled={pending} onClick={onCancel}>
          {t('cancel')}
        </Button>
      </div>
    </form>
  )
}
