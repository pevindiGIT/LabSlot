import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { Button } from './Button'
import { Sidebar } from './Sidebar'
import { Toaster } from './Toaster'
import { TopNav } from './TopNav'

export function AppShell({ current, children }: { current: string; children: ReactNode }) {
  const menu = useRef<HTMLDialogElement>(null)
  const closeMenu = () => menu.current?.close()

  // An open modal would keep the page inert after the window grows past the mobile layout.
  useEffect(() => {
    const wide = window.matchMedia('(min-width: 48rem)')
    const close = () => menu.current?.close()
    wide.addEventListener('change', close)
    return () => wide.removeEventListener('change', close)
  }, [])

  return (
    <div className="min-h-svh md:pl-18 lg:pl-60">
      <aside className="fixed inset-y-0 left-0 hidden w-18 border-r border-line bg-surface md:block lg:w-60">
        <Sidebar current={current} compact />
      </aside>

      {/* A native modal dialog traps focus and closes on Escape. */}
      <dialog
        ref={menu}
        aria-label="Menu"
        onClick={(event) => event.target === event.currentTarget && closeMenu()}
        className="m-0 h-dvh max-h-none w-72 max-w-[85vw] border-r border-line bg-surface text-ink backdrop:bg-black/50 md:hidden"
      >
        <Button variant="ghost" className="absolute top-4 right-3 px-2.5" onClick={closeMenu} aria-label="Close menu">
          <X aria-hidden="true" className="size-5" />
        </Button>
        <Sidebar current={current} onNavigate={closeMenu} />
      </dialog>

      <TopNav onOpenMenu={() => menu.current?.showModal()} />
      <main>{children}</main>
      <Toaster />
    </div>
  )
}
