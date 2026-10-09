# Alerta en Rutas

Monorepo con panel web Next.js, API tRPC, PostgreSQL/Prisma y un scaffold Expo para una futura app móvil. El primer flujo persistente es la gestión de organismos, usuarios y contactos del CRM.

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

Para eliminar también los datos persistidos de la base de datos:

```bash
docker compose down -v
```

## Desarrollo local

1. Instalar Node.js 22.13 o superior y pnpm 12.10.1. Los valores del proyecto están en `.mise.toml` y `package.json`.
2. Ejecutar `pnpm install` desde la raíz.
3. Copiar `.env.example` a `apps/web/.env.local` y `packages/db/.env`. Cambiar `AUTH_SECRET` y `SUPER_ADMIN_PASSWORD` por valores propios; usar la misma `DATABASE_URL` en ambos archivos.
4. Ejecutar `docker compose up -d db`, `pnpm db:generate`, `pnpm db:deploy` y `pnpm db:seed`.
5. Ejecutar `pnpm dev` y abrir `http://localhost:3000/login`.

La revisión estática se ejecuta con `pnpm lint` y `pnpm typecheck`.

El seed crea solo la cuenta indicada por `SUPER_ADMIN_EMAIL`; los organismos se crean desde el CRM. El alta de organismo incluye el perfil operativo y su primer usuario. Desde la ficha, `super_admin` puede editar el perfil y agregar otros usuarios. También puede suspender o reactivar el acceso de un organismo desde el directorio.

Las pantallas de incidentes, mapa y tareas aún usan datos ilustrativos y lo indican en la interfaz. Las decisiones de modelo y la lectura de los diagramas están en `data_proj/recomendacion_mvp.txt`.
