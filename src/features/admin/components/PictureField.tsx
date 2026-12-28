import { ImagePlus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { FormError } from '@/features/auth/FormError'
import { readImage } from '../image'
import { UploadButton } from './controls'

/** A picture, uploaded or at an address. */
export function PictureField({
  name,
  help,
  size,
  value,
  onChange,
}: {
  name: string
  help: string
  size: { sizes: number[]; target: number }
  value: string
  onChange: (value: string) => void
}) {
  const [failed, setFailed] = useState(false)
  const uploaded = value.startsWith('data:')

  return (
    <div className="space-y-3">
      <p className="text-sm font-bold">Picture</p>
      {value && (
        <img
          src={value}
          alt=""
          className="h-32 w-full max-w-sm rounded-lg border border-line bg-surface object-cover"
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
          {value ? 'Change picture' : 'Upload picture'}
        </UploadButton>
        {value && (
          <Button variant="secondary" onClick={() => onChange('')}>
            Remove picture
          </Button>
        )}
      </div>
      {failed && (
        <FormError>The picture could not be read. Use a PNG, JPEG or WebP file.</FormError>
      )}
      {!uploaded && (
        <Field
          label="Or its address"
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
