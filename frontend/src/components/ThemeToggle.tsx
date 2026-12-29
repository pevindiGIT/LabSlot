import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../lib/useTheme'
import { Button } from './Button'

export function ThemeToggle({ className = '' }: { className?: string }) {
  const { dark, toggle } = useTheme()
  const Icon = dark ? Sun : Moon
  return (
    <Button variant="ghost" className={`px-2.5 ${className}`} onClick={toggle} aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}>
      <Icon aria-hidden="true" className="size-5" />
    </Button>
  )
}
