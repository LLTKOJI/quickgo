import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'

interface ConfirmarDialogProps {
  open: boolean
  title: string
  children: ReactNode
  confirmLabel: string
  /** danger para acciones destructivas (cancelar, retirar); primary para adjudicar. */
  tone?: 'danger' | 'primary'
  loading?: boolean
  error?: string | null
  onConfirm: () => void
  onCancel: () => void
}



/** Confirmación modal con <dialog> nativo: atrapa el foco y se cierra con Esc. */
export function ConfirmarDialog({
  open,
  title,
  children,
  confirmLabel,
  tone = 'primary',
  loading = false,
  error,
  onConfirm,
  onCancel,
}: ConfirmarDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        if (!loading) onCancel()
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-card border border-linea bg-blanco p-0 text-asfalto shadow-xl backdrop:bg-asfalto/60"
    >
      <div className="flex flex-col gap-4 p-6">
        <h2 id={titleId} className="font-display text-h3">
          {title}
        </h2>
        <div className="flex flex-col gap-3 text-label text-asfalto-2">{children}</div>
        {error && <Alert tone="error">{error}</Alert>}
        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onCancel} disabled={loading}>
            Volver
          </Button>
          <Button
            variant={tone === 'danger' ? 'danger' : 'primary'}
            onClick={onConfirm}
            loading={loading}
            className={tone === 'danger' ? 'bg-alerta text-blanco hover:bg-alerta/90' : undefined}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  )
}
