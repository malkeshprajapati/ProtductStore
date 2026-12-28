import { LoaderCircle } from 'lucide-react'
import type { ComponentProps } from 'react'
import { Link } from 'react-router'

const base =
  'inline-flex h-11 items-center justify-center gap-2 rounded-full px-6 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-60'
const variants = {
  primary: 'bg-brand text-white hover:bg-brand-dark',
  secondary: 'border border-line bg-white text-ink hover:border-brand hover:text-brand',
  inverse: 'bg-white text-brand hover:bg-brand-soft',
}

const spinners = { primary: 'text-white', secondary: 'text-brand', inverse: 'text-brand' }

interface VariantProps {
  variant?: keyof typeof variants
}

export function Button({
  variant = 'primary',
  type = 'button',
  className = '',
  loading = false,
  disabled,
  children,
  ...props
}: ComponentProps<'button'> & VariantProps & { loading?: boolean }) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      // The label stays, unseen, so that the button keeps its size and its name.
      className={`${base} ${variants[variant]} ${className} ${
        loading ? 'relative text-transparent! opacity-100!' : ''
      }`}
      {...props}
    >
      {children}
      {loading && (
        <LoaderCircle
          className={`absolute inset-0 m-auto size-5 animate-spin ${spinners[variant]}`}
          aria-hidden
        />
      )}
    </button>
  )
}

export function ButtonLink({
  variant = 'primary',
  className = '',
  ...props
}: ComponentProps<typeof Link> & VariantProps) {
  return <Link className={`${base} ${variants[variant]} ${className}`} {...props} />
}
