import { ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router'
import { ButtonLink } from '@/components/ui/Button'
import { PageHeader } from '@/components/ui/PageHeader'
import { ConductorForm } from './ConductorForm'

export function ConductorNuevoPage() {
  const navigate = useNavigate()

  return (
    <>
      <ButtonLink to="/conductores" variant="ghost" className="w-fit">
        <ArrowLeft aria-hidden className="size-4" /> Conductores
      </ButtonLink>
      <PageHeader
        eyebrow="Flota y equipo"
        title="Registrar conductor"
        description="Registra sus datos y licencia. Solo los conductores internos tienen cuenta de acceso."
      />
      <ConductorForm
        onCancel={() => void navigate('/conductores')}
        onSaved={(conductor) => void navigate(`/conductores/${conductor.id}`, { replace: true, state: { creado: true } })}
      />
    </>
  )
}
