import { forwardRef, useId, type ReactNode, type TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export interface TextAreaFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string
  error?: string
  hint?: ReactNode
  optional?: boolean
}

/** Texto largo (descripciones, mensajes) con la misma anatomía que TextField. */
export const TextAreaField = forwardRef<HTMLTextAreaElement, TextAreaFieldProps>(function TextAreaField(
  { label, error, hint, optional, className, id, rows = 3, ...props },
  ref,
) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const hintId = `${inputId}-hint`
  const errorId = `${inputId}-error`
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <label htmlFor={inputId} className="flex items-baseline justify-between text-label font-medium text-asfalto-2">
        <span>{label}</span>
        {optional && <span className="text-label font-normal text-asfalto-3">Opcional</span>}
      </label>
      <textarea
        ref={ref}
        id={inputId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          'w-full resize-y rounded-control border bg-blanco px-4 py-3 text-body text-asfalto placeholder:text-asfalto-3',
          'transition-colors focus:outline-none focus-visible:outline-none focus:ring-2',
          error
            ? 'border-alerta focus:ring-alerta/25'
            : 'border-linea hover:border-asfalto-3 focus:border-asfalto-2 focus:ring-ambar/40',
        )}
        {...props}
      />
      {hint && !error && (
        <p id={hintId} className="text-label text-asfalto-3">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-label font-medium text-alerta">
          {error}
        </p>
      )}
    </div>
  )
})
