import type { ComponentProps } from 'react'
import { useFormStatus } from 'react-dom'
import { Button } from '@/components/ui/Button'

/** Sends the form it is in. Of several, only the one that was pressed shows that it is working. */
export function SubmitButton({ name, value, ...props }: ComponentProps<typeof Button>) {
  const { pending, data } = useFormStatus()
  const pressed = name ? data?.get(name) === value : !data?.has('demo') && !data?.has('test')
  return (
    <Button
      type="submit"
      name={name}
      value={value}
      // The others fill in the login themselves.
      formNoValidate={name !== undefined}
      disabled={pending}
      loading={pending && pressed}
      className="w-full"
      {...props}
    />
  )
}
