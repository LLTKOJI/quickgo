import { render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { ConfirmarDialog } from '../components/ConfirmarDialog'

it('usa el título de cancelar aunque el diálogo de adjudicar siga montado', () => {
  const onConfirm = vi.fn()
  const onCancel = vi.fn()

  render(
    <>
      <ConfirmarDialog open={false} title="Adjudicar subasta" confirmLabel="Adjudicar" {...{ onConfirm, onCancel }}>
        Confirma la adjudicación.
      </ConfirmarDialog>
      <ConfirmarDialog open={false} title="¿Cancelar la subasta?" confirmLabel="Cancelar subasta" {...{ onConfirm, onCancel }}>
        Confirma la cancelación.
      </ConfirmarDialog>
    </>,
  )

  // El entorno DOM de Vitest no implementa showModal().
  screen.getByText('¿Cancelar la subasta?').closest('dialog')?.setAttribute('open', '')
  expect(screen.getByRole('dialog', { name: '¿Cancelar la subasta?' })).toBeVisible()
})
