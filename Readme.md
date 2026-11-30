# QuickGo

Plataforma de **subastas inversas de transporte de carga** para Honduras. Una empresa *Contratante* publica una carga con un precio maximo y las empresas *Transportistas* pujan a la baja; al adjudicar se crea el envio en la empresa ganadora.

Cada empresa trabaja aislada de las demas (multi-empresa): el `empresaId` sale siempre del token JWT y ninguna consulta cruza datos entre empresas.

## Estructura del repositorio

```
quickgo/
|-- backend/        API en .NET 10 (arquitectura por capas) + pruebas  -> ver backend/README.md
|-- frontend/       SPA React + TypeScript + Vite                     -> ver frontend/README.md
|-- infra/          Docker Compose con API y PostgreSQL para desarrollo
|-- .gitignore      que NO se sube (bin, obj, .env, claves...)
\-- README.md       este archivo
```

## Tecnologias

| Capa | Tecnologia |
|---|---|
| API | .NET 10, ASP.NET Core (controllers), FluentValidation |
| Datos | PostgreSQL 16, Entity Framework Core 10 (migraciones) |
| Seguridad | JWT Bearer, hash PBKDF2, roles por endpoint |
| Docs de la API | OpenAPI + Scalar (solo en Development) |
| Frontend | React 19, TypeScript, Vite, React Router, Zod + React Hook Form, TanStack Query, Leaflet |
| Pruebas | xUnit + EF Core InMemory, script HTTP de punta a punta, Vitest + Testing Library |

## Inicio rapido

Para levantar el backend no necesitas instalar .NET ni PostgreSQL en Windows. Desde la raíz:

```powershell
docker compose -f infra/docker-compose.yml up -d --build --wait
```

El Compose inicia la API y PostgreSQL. El SDK 10.0.401 se usa dentro de la imagen de compilación y el contenedor final usa ASP.NET Core 10.0.15 sobre Alpine. El arranque se verificó en Docker Desktop 4.49.0 con Hyper-V: ambos servicios quedaron saludables y se aplicaron las tres migraciones de la base nueva.

```bash
# Frontend fuera de Docker, en otra terminal desde la raíz
cd frontend
pnpm install --frozen-lockfile
pnpm dev                        # http://localhost:5173
```

- API: <http://localhost:5010>
- Salud: <http://localhost:5010/health>
- Documentacion interactiva (solo Development): <http://localhost:5010/scalar/v1>
- Especificacion OpenAPI: <http://localhost:5010/openapi/v1.json>
- Frontend: <http://localhost:5173>

Las instrucciones completas, la lista de endpoints y como correr las pruebas estan en **[backend/README.md](backend/README.md)** y **[frontend/README.md](frontend/README.md)**.

## Pruebas

```bash
# Backend
cd backend
dotnet test quickgo.slnx
powershell -ExecutionPolicy Bypass -File .\probar-todo.ps1 # requiere API y PostgreSQL

# Frontend
cd ../frontend
pnpm run test
pnpm run build
```

La credencial demo del frontend es `admin@quickgo.demo` / `Demo1234!` (o `contratante@quickgo.demo`).

## Estado del proyecto

| Modulo | Historias | Estado |
|---|---|---|
| Identidad, seguridad y conductores | B1-01 ... B1-05 | Completo |
| Flota y documentos | B2-01, B2-02, B2-03 | Completo |
| Asignaciones vehiculo-conductor | B2-04 | Completo |
| Docker de la API | B2-05 | Dockerfile multietapa y arranque de API + PostgreSQL verificado |
| Catalogos, clientes, direcciones | B3-01, B3-02, B3-03 | Completo |
| Facturacion y pagos | B3-04 | Completo |
| CI/CD | B3-05 | Pendiente (excluido por ahora) |
| Envios, cotizaciones, seguimiento | B4-01 ... B4-05 | Completo |
| Subastas: publicar, cancelar, mis subastas, cierre | B5-01, B5-02 | Completo |
| Subastas: pujar, mejor oferta, retirar, ver pujas, adjudicar | B5-03, B5-04, B5-05 | Completo |
| Frontend | Fase 3 | En integración; falta verificar el flujo completo con la API y PostgreSQL |

El panel del conductor enlaza a la vista móvil [Mi viaje](frontend/README.md#uso), donde el conductor puede consultar e iniciar o completar su envío activo.

## Flujo de trabajo del equipo

- Una rama por historia: `feature/B#-##`, PR revisado por otro integrante y *squash* a `develop`/`main`.
- Todo endpoint toma la empresa del token; nunca del cuerpo de la peticion.
- Cada historia incluye al menos una prueba con dos empresas para comprobar el aislamiento.
- **Nunca** subas archivos `.env`, claves ni contrasenas: estan en el `.gitignore`. Sube solo los `*.env.example`.
