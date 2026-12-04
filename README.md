# Alerta en Rutas

Monorepo con panel web Next.js, API tRPC, PostgreSQL/Prisma y un scaffold Expo para una futura app móvil. El CRM y las alertas viales son persistentes.

## Docker Compose

Desde la raíz del proyecto, construir e iniciar la aplicación y la base de datos:

```bash
docker compose up --build -d --wait
```

Abrir `http://localhost:3000/login`. Para consultar el estado y los registros:

```bash
docker compose ps
docker compose logs -f web
docker compose logs -f migrate
```

Detener los servicios conservando los datos de PostgreSQL:

```bash
docker compose down
```

Para eliminar también los datos persistidos de la base de datos y las fotos:

```bash
docker compose down -v
```

### Respaldo local

Con `db` y `web` en ejecución, desde PowerShell crear un respaldo nuevo de PostgreSQL y las fotos. El script detiene brevemente `web` para mantener ambos datos consistentes y lo vuelve a iniciar:

```powershell
.\scripts\backup-local.ps1 -Destination .\local-backups\respaldo-2026-10-09
```

Para restaurar, consultar primero el nombre real del proyecto con `docker compose config --format json`. El script verifica los hashes, crea un respaldo de seguridad de los datos actuales y exige el nombre exacto del proyecto y `-ConfirmReplace`. Si falla la restauración, `web` permanece detenido para evitar escribir sobre datos incompletos:

```powershell
docker compose config --format json
.\scripts\restore-local.ps1 -BackupDirectory .\local-backups\respaldo-2026-10-09 -ProjectName alerta_en_rutas -ConfirmReplace
docker compose ps
```

Sustituir `-ProjectName` por el valor `name` mostrado por Compose. Los respaldos en `local-backups/` quedan fuera de Git; copiarlos a otra unidad si deben sobrevivir a la pérdida de la máquina.

## Desarrollo local

1. Instalar Node.js 22.13 o superior y pnpm 12.10.1. Los valores del proyecto están en `.mise.toml` y `package.json`.
2. Ejecutar `pnpm install` desde la raíz.
3. Copiar `.env.example` a `apps/web/.env.local` y `packages/db/.env`. Cambiar `AUTH_SECRET` y `SUPER_ADMIN_PASSWORD` por valores propios; usar la misma `DATABASE_URL` en ambos archivos.
4. Ejecutar `docker compose up -d db`, `pnpm db:generate`, `pnpm db:deploy` y `pnpm db:seed`.
5. Ejecutar `pnpm dev` y abrir `http://localhost:3000/login`.

La revisión estática se ejecuta con `pnpm lint` y `pnpm typecheck`.

## Mejoras futuras

- Incorporar un workflow de CI que ejecute lint, verificación de tipos y pruebas en cada cambio.
- Completar pruebas automatizadas de reglas de negocio y medir su cobertura.
- Evaluar una versión móvil cuando el flujo web esté estabilizado.
- Publicar una instancia de demostración con datos ficticios y acceso controlado.

El seed crea la cuenta indicada por `SUPER_ADMIN_EMAIL` y los seis tipos iniciales de incidente. `super_admin` crea primero una ficha de cliente en el CRM, con datos institucionales, distrito principal y responsable CRM; queda en borrador y sin acceso. La ficha también admite personas humanas y prospectos comerciales. Un cliente o contacto no obtiene credenciales por el hecho de registrarse en el CRM. Para una institución operativa, `super_admin` puede asignar después el perfil, agregar el primer usuario y configurar la cobertura distrital antes de activar su acceso. El CRM permite agregar y editar contactos, registrar interacciones, gestionar oportunidades con monto, probabilidad y cierre estimado, y tareas de seguimiento vinculables a una alerta.

Antes de crear clientes o recibir reportes, `super_admin` debe crear los distritos desde Administración. El distrito principal de la ficha identifica la sede; la cobertura territorial se configura por separado para derivar alertas. Las alertas se registran con tipo, distrito, ubicación, ruta y kilómetro opcionales, gravedad y fotos; el historial conserva asignaciones y cambios de estado. La derivación y el acceso operativo exigen un organismo asignado con perfil compatible y cobertura del distrito. Los ciudadanos crean su cuenta en `/registro`, completan nombre, apellido, DNI, teléfono, sexo, fecha de nacimiento y residencia en `/mi-perfil`, reportan desde `/reportar` y siguen únicamente sus alertas en `/mis-reportes`.

En `/alertas`, `super_admin` revisa la bandeja ordenada por gravedad y antigüedad. Puede derivar un reporte o cerrarlo como descartado o duplicado con un motivo público; el duplicado debe señalar su reporte original. Las notas internas del historial no se muestran al ciudadano. Un usuario operativo debe tomar la asignación antes de avanzar el estado. `/mapa` muestra las coordenadas reales sobre OpenStreetMap; las teselas requieren conexión a Internet. Registro, login, reportes y carga de fotos tienen límites horarios persistidos en PostgreSQL.

Las fotos se guardan en el volumen Docker `incident_photos`, separado de `postgres_data`. En desarrollo sin Docker, `INCIDENT_UPLOAD_DIR` señala el directorio local de fotos. La app Expo sigue vacía en esta etapa. Las decisiones de modelo y la lectura de los diagramas están en `data_proj/recomendacion_mvp.txt`; el checklist de esta implementación está en `data_proj/checklist_implementacion.txt`.
