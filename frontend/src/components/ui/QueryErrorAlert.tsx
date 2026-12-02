import { Alert } from './Alert'

interface QueryErrorAlertProps {
  title: string
  message: string
  onRetry: () => void
  retrying: boolean
  className?: string
}

export function QueryErrorAlert({ title, message, onRetry, retrying, className }: QueryErrorAlertProps) {
  return (
    <Alert tone="error" title={title} className={className}>
      {message}{' '}
      <button type="button" className="underline disabled:opacity-60" disabled={retrying} onClick={onRetry}>
        Reintentar
      </button>
    </Alert>
  )
}
