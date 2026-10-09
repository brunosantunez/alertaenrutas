# Alerta en Rutas

Monorepo pnpm/Turborepo con Next.js, tRPC, Prisma/PostgreSQL y un scaffold Expo.

## Estructura actual

- `apps/web/app` - rutas Next.js para login, CRM, administración y pantallas operativas.
- `apps/web/src/components` - formularios y vistas persistentes del CRM.
- `apps/web/src/components/WorkspaceShell.tsx` - navegación por perfil; las vistas de incidentes, mapa y asignaciones usan datos persistentes.
- `packages/api/src` - procedimientos tRPC y controles de acceso.
- `packages/db/prisma` - esquema y migraciones PostgreSQL.
- `packages/shared/src` - perfiles, categorías y contratos compartidos.
- `apps/mobile` - scaffold Expo sin lógica de negocio, conservado vacío por decisión del usuario.
- `data_proj/recomendacion_mvp.txt` - decisiones del modelo y lectura de los diagramas originales.

El producto web se ejecuta desde `apps/web`; los diagramas y documentos de origen se conservan en `data_proj`.

## Comandos estáticos

- `pnpm lint` - revisión estática con oxlint.
- `pnpm typecheck` - verificación TypeScript de web y móvil.

Los pasos de instalación, migración y seed están en `README.md`.
