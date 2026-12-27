import type { ComponentProps } from 'react'
import { Link } from 'react-router'

const base =
  'inline-flex h-11 items-center justify-center gap-2 rounded-full px-6 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-60'
const variants = {
  primary: 'bg-brand text-white hover:bg-brand-dark',
  secondary: 'border border-line bg-white text-ink hover:border-brand hover:text-brand',
  inverse: 'bg-white text-brand hover:bg-brand-soft',
}

interface VariantProps {
  variant?: keyof typeof variants
}

export function Button({
  variant = 'primary',
  type = 'button',
  className = '',
  ...props
}: ComponentProps<'button'> & VariantProps) {
  return <button type={type} className={`${base} ${variants[variant]} ${className}`} {...props} />
}

export function ButtonLink({
  variant = 'primary',
  className = '',
  ...props
}: ComponentProps<typeof Link> & VariantProps) {
  return <Link className={`${base} ${variants[variant]} ${className}`} {...props} />
}
