# Fase 1 — Bloque 2

## Alcance
Permisos compartidos para clientes, edición de sucursales y fichas QR. Validación Zod de clientes, sucursales editadas e identificadores de fichas. QR público sin contacto, dirección, GPS ni historial interno; solicitud pública permanece disponible. El correo en segundo plano se reporta como programado, no enviado.

## Base de datos
Nuevo modelo RateLimitBucket, sin cambios a campos existentes. Usar una base de pruebas y respaldo antes de sincronizar:
```sh
git switch fase-1-seguridad
git pull --ff-only origin fase-1-seguridad
npm install
npx prisma db push
npx prisma generate
npm run build
npm run dev
```
No aceptar pérdida de datos. Revisar cualquier advertencia de Prisma.

## Pruebas
- Administrador: crear/editar cliente válido; correo inválido debe devolver 400.
- Técnico: consultar clientes y editar equipo; POST clientes debe devolver 403.
- Sin sesión: POST ficha y GET clientes deben devolver 401.
- QR público: no mostrar datos de contacto, GPS, dirección ni historial; permitir solicitar visita con datos propios.
- QR autenticado: conservar edición, GPS e historial.
- Ficha: enviar identificador inválido o sucursal ajena al cliente; esperar 400.
- En base de pruebas, enviar 11 solicitudes válidas estructuralmente al mismo equipo dentro de la misma ventana de 15 minutos. Usar el mismo correo para evitar crear múltiples visitas. Primera solicitud 200, duplicados 409, intento 11 devuelve 429 con Retry-After. Deshabilitar correo real o usar buzón de pruebas.
- Verificar que una solicitud válida en otro equipo no queda bloqueada por ese contador.

## Limitaciones
No se ha ejecutado build ni pruebas desde el conector. Cobertura parcial de APIs; pendientes login, otras rutas públicas, creación de sucursales/sitios, permisos por recurso y concurrencia de duplicados. El límite por equipo puede afectar a usuarios legítimos si alguien agota su cuota. Ventanas fijas permiten ráfagas en sus límites. Los contadores vencidos requieren limpieza periódica; el índice expiresAt no es TTL. Configurar limpieza o TTL antes de producción. La privacidad del QR cambia el prellenado público. No hay merge a main.
