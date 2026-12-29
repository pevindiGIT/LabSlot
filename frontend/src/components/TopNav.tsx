import { Menu, Moon, Sun } from 'lucide-react'
import { user } from '../data/sample'
import { useTheme } from '../lib/useTheme'
import { Badge } from './Badge'
import { Button } from './Button'

export function TopNav({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { dark, toggle } = useTheme()
  const initials = user.fullName.split(' ').map((part) => part[0]).join('')
  const ThemeIcon = dark ? Sun : Moon

  return (
    <header className="sticky top-0 z-10 flex h-16 items-center gap-3 border-b border-line bg-surface px-4 sm:px-6">
      <Button variant="ghost" className="px-2.5 md:hidden" onClick={onOpenMenu} aria-label="Open menu">
        <Menu aria-hidden="true" className="size-5" />
      </Button>
      <Badge tone="warn">Preview with sample data</Badge>
      <Button variant="ghost" className="ml-auto px-2.5" onClick={toggle} aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}>
        <ThemeIcon aria-hidden="true" className="size-5" />
      </Button>
      <a href="#/profile" className="flex items-center gap-2.5 rounded-lg">
        <span aria-hidden="true" className="grid size-9 place-items-center rounded-full bg-brand text-sm font-semibold text-on-brand">
          {initials}
        </span>
        <span className="sr-only text-sm font-medium sm:not-sr-only">{user.fullName}</span>
      </a>
    </header>
  )
}
