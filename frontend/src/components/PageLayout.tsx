import type { ReactNode } from 'react'

interface PageLayoutProps {
  title: string
  description: string
  actions?: ReactNode
  children: ReactNode
}

export function PageLayout({ title, description, actions, children }: PageLayoutProps) {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
          <p className="mt-1 max-w-prose text-muted">{description}</p>
        </div>
        {actions}
      </header>
      {children}
    </div>
  )
}
