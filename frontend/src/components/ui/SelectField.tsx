import { forwardRef, useId, type ReactNode, type SelectHTMLAttributes } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/cn'

export interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string
  error?: string
  hint?: ReactNode
  mono?: boolean
  optional?: boolean
  placeholder?: string
}


export const SelectField = forwardRef<HTMLSelectElement, SelectFieldProps>(function SelectField(
  { label, error, hint, mono, optional, placeholder, className, id, children, ...props },
  ref,
) {
  const generatedId = useId()
  const selectId = id ?? generatedId
  const hintId = `${selectId}-hint`
  const errorId = `${selectId}-error`
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <label htmlFor={selectId} className="flex items-baseline justify-between text-label font-medium text-asfalto-2">
        <span>{label}</span>
        {optional && <span className="text-label font-normal text-asfalto-3">Opcional</span>}
      </label>
      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            'h-12 w-full appearance-none rounded-control border bg-blanco pl-4 pr-11 text-body text-asfalto',
            'transition-colors focus:outline-none focus-visible:outline-none focus:ring-2',
            'disabled:cursor-not-allowed disabled:bg-papel disabled:text-asfalto-3',
            error
              ? 'border-alerta focus:ring-alerta/25'
              : 'border-linea hover:border-asfalto-3 focus:border-asfalto-2 focus:ring-ambar/40',
            mono && 'font-mono',
          )}
          {...props}
        >
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {children}
        </select>
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute right-4 top-1/2 size-5 -translate-y-1/2 text-asfalto-3"
        />
      </div>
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
