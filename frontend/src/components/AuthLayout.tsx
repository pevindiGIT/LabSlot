import { useEffect, type ReactNode } from 'react'
import { ThemeToggle } from './ThemeToggle'

interface AuthLayoutProps {
  title: string
  description: string
  children: ReactNode
  footer: ReactNode
}

// Echoes the dashboard timeline.
const bars = ['ml-0 w-3/5', 'ml-[25%] w-1/2', 'ml-[50%] w-2/5', 'ml-[8%] w-1/3', 'ml-[40%] w-3/5']

export function AuthLayout({ title, description, children, footer }: AuthLayoutProps) {
  useEffect(() => {
    document.title = `${title} · LabSlot`
  }, [title])

  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <aside className="hidden flex-col justify-center gap-10 bg-brand p-12 text-on-brand lg:flex">
        <p className="max-w-md text-4xl leading-tight font-semibold">Book a bench, a lab or the instrument you need.</p>
        <div aria-hidden="true" className="max-w-md space-y-3">
          {bars.map((bar, index) => (
            <div key={bar} className={`h-6 rounded-md ${bar} ${index === 3 ? 'border-2 border-dashed border-current' : 'bg-current/30'}`} />
          ))}
        </div>
      </aside>
      <div className="flex flex-col p-4 sm:p-6">
        <header className="flex items-center gap-2.5">
          <img src="/favicon.svg" alt="" className="size-8" />
          <span className="text-lg font-semibold">LabSlot</span>
          <ThemeToggle className="ml-auto" />
        </header>
        <main className="m-auto w-full max-w-sm py-8">
          <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-2 text-muted">{description}</p>
          <div className="mt-6">{children}</div>
          <div className="mt-6 text-sm text-muted">{footer}</div>
        </main>
      </div>
    </div>
  )
}
