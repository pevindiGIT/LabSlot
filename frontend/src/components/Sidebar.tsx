import { pagesFor } from '../navigation'
import { useUser } from '../lib/session'

interface SidebarProps {
  current: string
  /** Shows icons only until the large breakpoint. */
  compact?: boolean
  onNavigate?: () => void
}

export function Sidebar({ current, compact = false, onNavigate }: SidebarProps) {
  const { role } = useUser()
  const labelClass = compact ? 'sr-only lg:not-sr-only' : ''
  return (
    <div className="flex h-full flex-col gap-6 p-3">
      <div className="flex items-center gap-2.5 px-2 py-2">
        <img src="/favicon.svg" alt="" className="size-8" />
        <span className={`text-lg font-semibold ${labelClass}`}>LabSlot</span>
      </div>
      <nav aria-label="Main">
        <ul className="space-y-1">
          {pagesFor(role).map(({ path, label, icon: Icon }) => (
            <li key={path}>
              <a
                href={`#/${path}`}
                onClick={onNavigate}
                title={compact ? label : undefined}
                aria-current={path === current ? 'page' : undefined}
                className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted hover:bg-line/60 hover:text-ink aria-[current=page]:bg-brand/12 aria-[current=page]:text-brand"
              >
                <Icon aria-hidden="true" className="size-5 shrink-0" />
                <span className={labelClass}>{label}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
