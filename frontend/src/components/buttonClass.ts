const variants = {
  primary: 'bg-brand text-on-brand hover:opacity-90',
  secondary: 'border border-control bg-surface text-ink hover:bg-page',
  ghost: 'text-muted hover:bg-line/60 hover:text-ink',
}

export type ButtonVariant = keyof typeof variants

/** Also used to style links that look like buttons. */
export function buttonClass(variant: ButtonVariant = 'primary', className = '') {
  return `inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`
}
