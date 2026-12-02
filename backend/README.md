# QuickGo - Backend

API REST en **.NET 10** con **PostgreSQL**. Organizada por capas:

```
backend/
|-- quickgo.Domain/          Entidades, enumeraciones y constantes (Roles). Sin dependencias.
|-- quickgo.Application/     Servicios, DTOs, validadores (FluentValidation) e interfaces de repositorio.
|-- quickgo.Infrastructure/  EF Core (DbContext, configuraciones, migraciones), repositorios, hash de contrasenas.
|-- quickgo.API/             Controllers, JWT, filtro por empresa, Program.cs.
|-- quickgo.Tests/           Pruebas xUnit (aislamiento entre empresas, roles, conductores).
|-- probar-todo.ps1          Prueba HTTP de punta a punta de todas las historias existentes.
|-- Dockerfile              Compila con el SDK .NET y ejecuta la API sobre Alpine.
|-- global.json              Fija la version del SDK (10.0.401).
\-- quickgo.slnx             Solucion.
```

## Requisitos

- Docker con Compose. En este equipo: Docker Desktop 4.49.0 con Hyper-V, sin WSL.
- El Dockerfile usa **.NET SDK 10.0.401** y **ASP.NET Core 10.0.15 sobre Alpine 3.24**. PostgreSQL es **16.16**.
- El SDK local solo se necesita para pruebas .NET o herramientas de desarrollo fuera de Docker.

## Puesta en marcha

Desde la raíz del repositorio:

```powershell
docker compose -f infra/docker-compose.yml up -d --build --wait
docker compose -f infra/docker-compose.yml ps
Invoke-RestMethod http://localhost:5010/health
```

Compose conecta la API al servicio `quickgo-postgres:5432` por la red interna y publica la API en `127.0.0.1:5010` y PostgreSQL en `127.0.0.1:5433`. El contenedor de PostgreSQL es reemplazable; el volumen conserva los datos.

Verificado con Docker Desktop 4.49.0 y Compose 2.40.3: API en Alpine 3.24.4 con ASP.NET Core 10.0.15 y usuario sin privilegios, PostgreSQL 16.16, tres migraciones aplicadas y `GET /health` con respuesta `200`. Se comprobó el login con JWE y que los endpoints devuelven `401` sin sesión, `403` sin permisos y `400 application/problem+json` ante datos inválidos.

La batería integral `backend/probar-todo.ps1` obtuvo **211 comprobaciones exitosas y 0 fallos** contra ambos contenedores. Cada ejecución conserva sus datos de prueba en la base local.

No necesitas `.env` para la demo. Si cambias credenciales, usa `infra/.env` (ignorado por Git) o variables de entorno. Las variables opcionales `Jwt__Key` y `Jwt__EncryptionKey` permiten sustituir la configuración de desarrollo. No uses los valores demo en producción.

Las migraciones están en `quickgo.Infrastructure/Data/Migrations`. El arranque en Docker las aplica y crea las cuentas demo por defecto. Para desactivar ambos pasos, establece `QUICKGO_MIGRAR_AL_INICIAR=false`.

El arranque de desarrollo también completa la ficha de `cond@quickgo.demo` si falta. Sin esa ficha, la cuenta puede iniciar sesión, pero no aparece al pujar ni al asignar envíos.

## Datos iniciales (seed)

Las migraciones incluyen: los **4 roles**, el catalogo de **tipos de vehiculo**, **Honduras** (`HND`) y las monedas **HNL** y **USD**.

**No** incluye departamentos ni ciudades. Para probar direcciones hay que insertarlos; el bloque SQL del paso 0 de `probar-todo.ps1` carga Francisco Morazan y Cortes, Tegucigalpa y San Pedro Sula.

Para probar **Mi viaje** con PostgreSQL y el esquema ya creados, inicia la API local
desde la raíz del repositorio en una sesión de PowerShell:

```powershell
$env:MigrarAlIniciar = 'false'
$env:SembrarDemo = 'true'
dotnet run --project backend/quickgo.API
```

En `Development`, el seed crea las cuentas demo y un envío para `cond@quickgo.demo`
con la unidad `DEMO01`. No vuelve a crear el envío ni reinicia su estado. Fuera
de `Development`, la opción se ignora. Para ejecutar la API local, configura
`ConnectionStrings:PostgresConnection` y `Jwt:Key` en el archivo ignorado
`quickgo.API/appsettings.Development.local.json` o mediante variables de entorno.

## Seguridad y multi-empresa

- Login con JWT. El token lleva los claims `userId`, `empresaId`, `rol` y `tipoEmpresa`.
- Ningun endpoint recibe `EmpresaId` en el cuerpo: sale del token. Si el cliente lo envia, se ignora.
- Las entidades con `EmpresaId` (`IEmpresaScoped`) tienen un **filtro global** en el `DbContext`: una empresa nunca ve ni modifica datos de otra (responde 404).
- Roles: `Admin`, `Despachador`, `Conductor` (empresas Transportista) y `Contratante` (empresas Contratante).
- Errores en formato `ProblemDetails`: 400 validacion, 401 sin token, 403 rol no permitido, 404 no encontrado/otra empresa, 409 conflicto.

### Modo Dev (solo `ASPNETCORE_ENVIRONMENT=Development`)

Permite probar sin login enviando los headers `X-Empresa-Id`, `X-User-Id`, `X-Rol` y opcionalmente `X-Tipo-Empresa`. Ejemplos en `quickgo.API/quickgo.API.http`. En cualquier otro entorno estos headers se ignoran.

## Endpoints

Rutas bajo `/api`. "Todos" = cualquier usuario autenticado.

### Identidad (B1)

| Metodo y ruta | Roles |
|---|---|
| `POST /empresas/registro` | publico |
| `POST /auth/login` | publico |
| `GET /catalogos/roles` | Admin |
| `POST /usuarios`, `GET /usuarios`, `PUT /usuarios/{id}`, `PATCH /usuarios/{id}/desactivar` | Admin |
| `POST /conductores`, `PUT /conductores/{id}` | Admin, Despachador |
| `GET /conductores`, `GET /conductores/{id}` | Admin, Despachador, Conductor (solo el suyo) |
| `GET /conductores/{id}/asignaciones` | Admin, Despachador, Conductor (solo las suyas) |
| `GET /conductores/licencias-por-vencer?dias=30` | Admin, Despachador |

### Flota (B2)

| Metodo y ruta | Roles |
|---|---|
| `GET /catalogos/tipos-vehiculo` | Admin, Despachador, Conductor |
| `GET /vehiculos`, `GET /vehiculos/{id}` | Admin, Despachador, Conductor |
| `POST /vehiculos`, `PUT /vehiculos/{id}` | Admin, Despachador |
| `PATCH /vehiculos/{id}/baja` | Admin |
| `POST /vehiculos/{id}/documentos` | Admin |
| `GET /vehiculos/{id}/documentos` | Admin, Despachador |
| `GET /documentos/por-vencer?dias=30` | Admin, Despachador |
| `POST /asignaciones` | Admin, Despachador |
| `PATCH /asignaciones/{id}/finalizar` | Admin, Despachador, Conductor |
| `GET /vehiculos/{id}/asignaciones` | Admin, Despachador, Conductor (solo las suyas) |

### Catalogos, clientes, direcciones y facturacion (B3)

| Metodo y ruta | Roles |
|---|---|
| `GET /catalogos/paises`, `/departamentos?paisId`, `/ciudades?departamentoId`, `/monedas` | Todos |
| `POST /clientes`, `GET /clientes?buscar=`, `PUT /clientes/{id}` | Admin, Despachador |
| `POST /direcciones`, `GET /direcciones?clienteId=`, `PUT /direcciones/{id}` | Admin, Despachador, Contratante |
| `POST /facturas` | Admin |
| `GET /facturas?estado=`, `GET /facturas/{id}` | Admin, Despachador |
| `POST /facturas/{id}/pagos` | Admin |

### Envios, cotizaciones y seguimiento (B4)

| Metodo y ruta | Roles |
|---|---|
| `POST /envios` | Admin, Despachador |
| `GET /envios`, `GET /envios/{id}` | Admin, Despachador, Conductor (el conductor solo ve los suyos) |
| `PUT /envios/{id}` | Admin, Despachador |
| `PATCH /envios/{id}/cancelar` | Admin, Despachador |
| `PATCH /envios/{id}/asignar` | Admin, Despachador |
| `PATCH /envios/{id}/estado` | Admin, Despachador, Conductor |
| `POST /envios/{id}/cotizaciones` | Admin, Despachador |
| `GET /envios/{id}/cotizaciones` | Admin, Despachador, Conductor |
| `PATCH /envios/{id}/cotizaciones/{cotizacionId}/aceptar` | Admin, Despachador |
| `POST /envios/{id}/seguimiento` | Conductor |
| `GET /envios/{id}/seguimiento`, `GET /envios/{id}/seguimiento/ultimo` | Admin, Despachador, Conductor |

Reglas clave: solo se edita un envio `Pendiente`; asignar requiere vehiculo/conductor de la empresa y seguro vigente; el conductor solo marca `EnCurso`/`Completado` en sus envios; seguimiento solo en envios `EnCurso`.

### Subastas (B5)

| Metodo y ruta | Roles |
|---|---|
| `POST /subastas`, `GET /subastas/mias?estado=`, `GET /subastas/{id}`, `PATCH /subastas/{id}/cancelar` | Contratante (dueno) |
| `GET /subastas/abiertas?tipoVehiculoId=` | Admin, Despachador |
| `POST /subastas/{id}/pujas` | Admin, Despachador |
| `GET /subastas/{id}/mejor-oferta` | Admin, Despachador, Contratante |
| `DELETE /subastas/{id}/pujas/mia` | Admin, Despachador |
| `GET /subastas/{id}/pujas` | Contratante (dueno) |
| `PATCH /subastas/{id}/adjudicar` | Contratante (dueno) |

El cierre automatico **no usa temporizador**: al consultar/listar subastas abiertas, `SubastaCierreService` pasa a `Vencida` las que ya superaron `fechaCierre` y marca sus pujas activas como `Perdedora`. La adjudicacion es transaccional: crea/reusa cliente y copia direcciones en la empresa ganadora, crea el envio `Pendiente`, marca la puja ganadora/perdedoras y la subasta como `Adjudicada`.

### Contactos de empresa

| Metodo y ruta | Roles |
|---|---|
| `GET /contactos?activo=` | Admin o Contratante de empresa cliente |
| `POST /contactos`, `PUT /contactos/{id}`, `PATCH /contactos/{id}/desactivar` | Admin o Contratante de empresa cliente |

Los contactos pertenecen a la empresa del token. Los registros de otras empresas no son visibles ni editables.

### Salud

`GET /health` es público. Devuelve `200 {"status":"Healthy"}` si EF Core puede conectarse a PostgreSQL, o `503` si la conexión falla. Render y Docker usan esa misma ruta para comprobar la disponibilidad de la API.

#### Arranque en frío en Render

1. `render.yaml` usa el plan `free`. [Render documenta](https://render.com/docs/free#spinning-down-on-idle) que suspende el servicio después de 15 minutos sin tráfico entrante y que la siguiente solicitud puede tardar alrededor de un minuto mientras arranca la instancia.
2. `render.yaml` también activa `QUICKGO_MIGRAR_AL_INICIAR=true`. `MigracionesHostedService` espera a `MigrateAsync` antes de que la API empiece a atender peticiones. Esto inicializa EF Core, abre una conexión y comprueba las migraciones incluso si el esquema ya está al día. Los servicios de datos demo y seguimiento automático solo arrancan en `Development`.
3. El login consulta al usuario por el índice único de correo y carga su rol y empresa en la misma consulta. Verifica la contraseña con PBKDF2 y genera el token localmente. La consulta es de solo lectura y usa `AsNoTracking`; la observación del código no permite atribuir una duración a cada etapa del primer login.
4. Si PostgreSQL está alojado en Neon con [Scale to Zero](https://neon.com/docs/introduction/scale-to-zero) y su cómputo está suspendido, la primera conexión también lo reactiva. La configuración de `DATABASE_URL` queda fuera del repositorio, por lo que esa contribución no se pudo confirmar.

Con autorización del responsable, se puede comprobar la API con un `GET` directo, sin credenciales. Sustituye el dominio por el de la instancia:

```powershell
curl.exe --silent --show-error --max-time 90 --write-out "`nHTTP %{http_code}; primer byte %{time_starttransfer}s; total %{time_total}s`n" https://tu-api.onrender.com/health
```

Para observar un posible arranque en frío, haz una lectura tras más de 15 minutos sin tráfico entrante y repítela inmediatamente. Compara los tiempos con los logs de arranque y migraciones de Render. La sonda incluye la disponibilidad de PostgreSQL y la primera solicitud despierta la instancia, por lo que estas lecturas no aíslan el tiempo de la API del de la base.

Si se autoriza un [monitor externo de disponibilidad](https://render.com/docs/uptime-best-practices#set-up-an-external-monitoring-probe), configúralo con `GET /health` y respuesta esperada `200`. Las consultas frecuentes cuentan como tráfico entrante, consumen horas de instancia y también comprueban la conexión a PostgreSQL.

## Pruebas

```bash
dotnet test                       # pruebas xUnit con EF Core InMemory (no necesitan Docker)
```

Prueba de punta a punta contra la API real (PowerShell, con la API y Postgres corriendo):

```powershell
cd backend
powershell -ExecutionPolicy Bypass -File .\probar-todo.ps1
# Con el compose de infra/ o defaults distintos:
powershell -ExecutionPolicy Bypass -File .\probar-todo.ps1 -Contenedor quickgo-pg -Usuario postgres -Db quickgo -Base http://localhost:5010
```

- Cada ejecucion crea empresas con datos unicos, asi que se puede repetir sin limpiar la base.
- `-SinEsperaCierre` omite la espera de ~50 s de la prueba de cierre automatico.
- El script inserta catalogos usando `wsl docker exec ... psql`. Si Docker corre nativo en Windows, quita `wsl` en la funcion `Psql`.
- Cubre B1, B2 (excepto B2-05), B3, B4 y B5 (excepto B3-05/B2-05). El conteo exacto de PASS puede variar levemente con ajustes del script; al final debe reportar `FAIL: 0`.

## Migraciones

```bash
cd backend
dotnet ef migrations add NombreCambio --project quickgo.Infrastructure --startup-project quickgo.API --output-dir Data/Migrations
```

Un cambio de columnas se avisa al equipo y se sube en un PR aparte.

## Pendiente en el backend

- B2-05: Dockerfile de la API y `docker-compose` completo (API + PostgreSQL). (excluido por ahora)
- B3-05: GitHub Actions (CI/CD). (excluido por ahora)
