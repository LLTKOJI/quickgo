# QuickGo · Frontend

Aplicación web de la fase 3 de QuickGo (UNAH): operación de envíos, flota, subastas inversas y facturación para empresas hondureñas.

## Requisitos

- Entorno verificado: Node.js **26.13.0** (no LTS) y pnpm **12.16.1**.
- El lockfile fija React **19.3.1**, TypeScript **6.0.3**, Vite **8.3.8** y Leaflet **1.9.4**.
- API .NET SDK **10.0.401** y PostgreSQL **16**. Consulta el [README del backend](../backend/README.md).

## Instalación y ejecución

Desde la raíz:

```powershell
cd frontend
pnpm install --frozen-lockfile
pnpm dev
```

Abre http://localhost:5173. El proxy de Vite pasa `/api` al backend en http://localhost:5010 de forma predeterminada; configura `QUICKGO_API_URL` si usas otro destino. No actives `VITE_API_MOCKS` para probar contra la API. Para desplegar la compilación, configura también el proxy de `/api` y el fallback de rutas de la SPA en el servidor.

## Uso

- **Transportista:** desde Envíos, registra un cliente y dos direcciones si no existen. Crea y asigna el envío a un conductor activo y a una unidad con seguro vigente. Inicia el recorrido para verlo en Seguimiento.
- **Contratante:** registra dos direcciones, publica una subasta y revisa las pujas. Para pujar desde otra empresa, usa un transportista con vehículo del tipo solicitado, seguro vigente y conductor activo.
- **Seguimiento:** selecciona un envío en curso o abre **Ver mapa** desde el detalle de un envío, incluso si ya se completó. Los reportes se ordenan del más reciente al más antiguo; el mapa muestra la última ubicación con coordenadas. El historial se actualiza cada dos minutos. Los puntos del servicio de demostración de Development se identifican como simulados. La línea del mapa no es una ruta por carretera.
- **Mi viaje (`/mi-viaje`):** solo para el rol Conductor de un transportista. Desde el panel o el menú, abre el envío en curso o la próxima asignación. Con un envío asignado, pulsa **Iniciar viaje**. Con uno en curso, pulsa **Reportar ubicación** y autoriza al navegador para enviar un único punto; no hay rastreo en segundo plano. Requiere HTTPS o localhost. Cuando llegues, pulsa **Completar entrega**.
- **Cancelar un envío:** desde el detalle, si tu rol y el estado del envío lo permiten, pulsa **Cancelar envío** y confirma en el diálogo. **Volver** y `Esc` lo cierran sin cambiar el envío.

## Estructura y flujo

- `src/app/`: rutas, permisos y configuración de consultas.
- `src/features/`: módulos por función.
- `src/components/` y `src/layouts/`: interfaz compartida.
- `src/lib/`: sesión, cliente HTTP y formato.

```mermaid
flowchart LR
  UI[Pantalla React] --> Q[TanStack Query]
  Q --> HTTP[Cliente HTTP con token]
  HTTP --> API[API .NET]
  API --> DB[(PostgreSQL)]
```

El modelo de datos está en el [backend](../backend/README.md).

## Pruebas

```powershell
pnpm run test
pnpm run build
```

Las pruebas automatizadas de frontend usan respuestas simuladas. El reporte, su lectura en el historial y el diálogo de cancelación también se probaron en navegador con Vite y la API local sobre PostgreSQL. Las coordenadas de esa prueba se simularon en el navegador; no se verificó un dispositivo GPS físico.
