# F1.13–F1.26 — avance
## Configuración local
Usar base de pruebas con replica set MongoDB (transacciones). Respaldo previo. 
```sh
git switch fase-1-seguridad
git pull --ff-only origin fase-1-seguridad
npm install
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
Guardar el resultado exclusivamente en .env como EQUIPMENT_ENCRYPTION_KEY. No publicar ni perder la clave; respaldarla de forma segura. No regenerarla para datos ya cifrados.
```sh
npx prisma db push
npx prisma generate
npm run build
npm run dev
```
No aceptar pérdida de datos. npm install actualiza el lockfile local; revisar y versionar antes de desplegar.
## Pruebas
- Admin: desbloquear con contraseña correcta, guardar credenciales ficticias, ocultar, volver a abrir. Contraseña incorrecta 403; técnico 403; anónimo 401.
- Verificar EquipmentSecret.encrypted no contiene texto plano; CredentialAudit registra READ/WRITE sin secretos. Cambiar clave solo en base descartable debe impedir descifrado.
- BitLocker NO/UNKNOWN no admite clave; YES admite formato 8 grupos de 6 dígitos. Validación matemática completa pendiente.
- QR público muestra fechas de intervenciones y resúmenes aprobados, nunca descripción interna. Admin puede publicar o retirar resumen. Revisar manualmente textos antes de publicar.
- GPS: crear sitio seleccionando mapa o GPS, guardar, comprobar mapa en ficha autenticada. Visitante no recibe mapa ni coordenadas.
- Clientes: crear/editar en modal, comprobar éxito/error SweetAlert2. Confirmaciones anteriores siguen presentes.
## Pendientes
No se ha compilado ni ejecutado pruebas. Lockfile no actualizado desde conector. Formularios de sucursales/sitios y confirmaciones todavía no migrados a SweetAlert2; búsqueda de direcciones y navegación turn-by-turn pendientes. Mapas OSM públicos sujetos a política de uso; proveedor de teselas recibe solicitudes de mapas. Auditoría general, rotación de claves, limpieza de secretos huérfanos, revisión de resúmenes y caducidad automática del desbloqueo pendientes. No desplegar sin validar.
