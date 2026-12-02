# Correctivos C01–C14
Rama fase-1-seguridad. No se modifica el esquema ni se eliminan registros. Pruebas manuales pendientes; no se ejecutó build desde el conector.
- C01–02: guardar resumen ficticio, recargar, abrir mismo QR en incógnito; comprobar texto público y ausencia de descripción interna. Verificar retirada y otro equipo (404).
- C03–04: desbloquear y guardar con contraseña administrativa en SweetAlert2; cancelar, probar contraseña incorrecta, ocultar y reabrir. Confirmar que los secretos quedan ocultos al reabrir. Revisar móvil.
- C05–09: crear sitio con mapa, clic, GPS en HTTPS/localhost, coordenadas manuales; editar sitio existente y comprobar que conserva ID y equipos. Probar 0,0, límites, pares incompletos, valores fuera de rango y limpiar ambas coordenadas. Vincular equipo al sitio en ficha y guardar; verificar mapa y enlace como ADMIN y TECHNICIAN. Si falla mapa, revisar consola y red de teselas.
- C10: abrir QR sin sesión; verificar ausencia de dirección privada, coordenadas, enlace y mapa también en respuesta HTML/RSC. Verificar PUT sitio sin sesión (401) y técnico (403).
- C11: abrir/cancelar/guardar formularios de cliente, sucursal y sitio; formularios React en modales, avisos SweetAlert2. Confirmaciones de cliente/sucursal siguen siendo modales React.
- C12: en base de pruebas, consultar colección CredentialAudit; tras lectura y escritura exitosas comprobar READ y WRITE, actorId, equipmentId, createdAt; no debe haber secretos.
- C13: con usuario de prueba y ventana nueva de 15 minutos, realizar 10 solicitudes de reautenticación y verificar que la siguiente devuelve 429 y Retry-After. No usar cuenta de producción.
- C14: revisar móvil, escritorio, teclado, contraste, desbordamiento y regresión de las 48 pruebas aprobadas.
## Instalación
git pull --ff-only origin fase-1-seguridad; npm install; npx prisma generate; npm run build; npm run dev.
Conservar EQUIPMENT_ENCRYPTION_KEY existente. No se requiere db push por estos correctivos si el esquema anterior ya está sincronizado.
## Límites
No se confirma aún causa del fallo público en incógnito ni de GPS local. Auditoría y rate limiting existentes requieren pruebas. No se implementa búsqueda de direcciones ni navegación guiada. No se certifica accesibilidad completa de modales React.
