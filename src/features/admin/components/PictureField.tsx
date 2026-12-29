import { ImagePlus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { FormError } from '@/features/auth/FormError'
import { readImage, type PictureSize } from '../image'
import { UploadButton } from './controls'

const SHOWN = {
  cover: 'h-32 w-full max-w-sm bg-surface object-cover',
  whole: 'h-16 max-w-full bg-white object-contain p-2',
  dark: 'h-16 max-w-full bg-ink object-contain p-2',
}

/** A picture, uploaded or at an address. */
export function PictureField({
  name,
  help,
  size,
  value,
  onChange,
  label = 'Picture',
  shown = 'cover',
}: {
  name: string
  help: string
  size: PictureSize
  label?: string
  /** How it is shown here. */
  shown?: 'cover' | 'whole' | 'dark'
  value: string
  onChange: (value: string) => void
}) {
  const [failed, setFailed] = useState(false)
  const uploaded = value.startsWith('data:')

  return (
    <div className="space-y-3">
      <p className="text-sm font-bold">{label}</p>
      {value && (
        <img
          src={value}
          alt=""
          className={`rounded-lg border border-line ${SHOWN[shown]}`}
        />
      )}
      <div className="flex flex-wrap gap-3">
        <UploadButton
          accept="image/*"
          onFiles={async ([file]) => {
            setFailed(false)
            try {
              onChange(await readImage(file!, size))
            } catch {
              setFailed(true)
            }
          }}
        >
          <ImagePlus className="size-4" aria-hidden />
          {value ? 'Change' : 'Upload'} {label.toLowerCase()}
        </UploadButton>
        {value && (
          <Button variant="secondary" onClick={() => onChange('')}>
            Remove {label.toLowerCase()}
          </Button>
        )}
      </div>
      {failed && (
        <FormError>The picture could not be read. Use a PNG, JPEG or WebP file.</FormError>
      )}
      {!uploaded && (
        <Field
          label={label === 'Picture' ? 'Or its address' : `Or the ${label.toLowerCase()}’s address`}
          name={`${name}.image`}
          maxLength={1000}
          placeholder="https://"
          value={value}
          onChange={(event) => onChange(event.target.value.trim())}
        />
      )}
      <p className="text-sm text-muted">{help}</p>
    </div>
  )
}
