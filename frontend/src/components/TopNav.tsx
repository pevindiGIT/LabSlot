import { LogOut, Menu } from 'lucide-react'
import { roleLabels, signOut, useUser } from '../lib/session'
import { Badge } from './Badge'
import { Button } from './Button'
import { ThemeToggle } from './ThemeToggle'

export function TopNav({ onOpenMenu }: { onOpenMenu: () => void }) {
  const user = useUser()
  const initials = user.fullName.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()

  return (
    <header className="sticky top-0 z-10 flex h-16 items-center gap-2 border-b border-line bg-surface px-3 sm:gap-3 sm:px-6">
      <Button variant="ghost" className="px-2.5 md:hidden" onClick={onOpenMenu} aria-label="Open menu">
        <Menu aria-hidden="true" className="size-5" />
      </Button>
      <Badge tone="warn">Sample data</Badge>
      <ThemeToggle className="ml-auto" />
      <a href="#/profile" className="flex min-w-0 items-center gap-2.5 rounded-lg">
        <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-brand text-sm font-semibold text-on-brand">
          {initials}
        </span>
        <span className="sr-only min-w-0 text-sm lg:not-sr-only">
          <span className="block max-w-48 truncate font-medium">{user.fullName}</span>
          <span className="block text-xs text-muted">{roleLabels[user.role]}</span>
        </span>
      </a>
      <Button variant="ghost" className="px-2.5" onClick={signOut} aria-label="Sign out">
        <LogOut aria-hidden="true" className="size-5" />
      </Button>
    </header>
  )
}
