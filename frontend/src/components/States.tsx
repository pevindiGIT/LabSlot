import { CircleAlert, Inbox, Lock } from 'lucide-react'
import type { ReactNode } from 'react'
import type { LoadStatus } from '../lib/useApi'
import { Button } from './Button'

export function LoadingState() {
  return (
    <div role="status" className="space-y-3">
      <span className="sr-only">Loading</span>
      {['w-3/4', 'w-full', 'w-2/3'].map((width) => (
        <div key={width} aria-hidden="true" className={`h-10 rounded-lg bg-line/70 motion-safe:animate-pulse ${width}`} />
      ))}
    </div>
  )
}

interface MessageProps {
  title: string
  children: ReactNode
  action?: ReactNode
}

function Message({ icon: Icon, title, children, action }: MessageProps & { icon: typeof Inbox }) {
  return (
    <div className="flex flex-col items-center gap-2 py-8 text-center">
      <Icon aria-hidden="true" className="size-8 text-muted" />
      <p className="font-semibold">{title}</p>
      <p className="max-w-prose text-sm text-muted">{children}</p>
      {action}
    </div>
  )
}

export const EmptyState = (props: MessageProps) => <Message icon={Inbox} {...props} />

export const ForbiddenState = (props: MessageProps) => <Message icon={Lock} {...props} />

export function ErrorState({ onRetry, message }: { onRetry: () => void; message?: string }) {
  return (
    <div role="alert">
      <Message icon={CircleAlert} title="This did not load" action={<Button variant="secondary" onClick={onRetry}>Try again</Button>}>
        {message ?? 'Check your connection and try again.'}
      </Message>
    </div>
  )
}

interface AsyncContentProps {
  status: LoadStatus
  message?: string
  onRetry: () => void
  isEmpty: boolean
  empty: ReactNode
  children: ReactNode
}

/** Shows exactly one of loading, error, empty or content. */
export function AsyncContent({ status, message, onRetry, isEmpty, empty, children }: AsyncContentProps) {
  if (status === 'loading') return <LoadingState />
  if (status === 'error') return <ErrorState onRetry={onRetry} message={message} />
  return isEmpty ? empty : children
}
