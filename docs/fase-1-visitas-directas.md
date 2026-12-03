# F1.27–F1.38
Cambios aditivos: campos opcionales en VisitRequest. No borrar registros. Respaldar BD de pruebas, ejecutar npm install, npx prisma validate, npx prisma db push, npx prisma generate, npm run build.
## Pruebas pendientes
1. Solicitar visita futura con hora; aceptar desde dashboard sin propuesta; comprobar CONFIRMED, fecha exacta, actor, asignación y correo.
2. Proponer otra fecha y verificar aceptar/rechazar/reprogramar del cliente. Técnico asignado puede proponer y aceptar; otro técnico recibe 403. Sin sesión 401.
3. Repetir aceptación: 409; comprobar que enlaces antiguos no funcionan. Probar fechas pasadas y solicitudes sin fecha.
4. Registrar visita directa desde dashboard y QR autenticado; comprobar una VisitRequest COMPLETED con origin DIRECT y una Intervention enlazada. Reintentar mismo requestId: no duplicar. Probar doble envío concurrente.
5. Verificar diagnóstico, trabajo, llegada, salida, resultado y seguimiento; rechazar salida futura, anterior a llegada, equipo inválido o retirado, seguimiento vacío cuando corresponde.
6. Confirmar que técnico ve sus registros; admin todos; visitante no ve formulario ni detalles privados. Publicar resumen mediante editor administrativo existente.
7. Probar correo opcional a sucursal, fallback cliente/propietario y ausencia de correo; comprobar EmailLog y SMTP. La respuesta indica encolado, no entrega.
8. Revisar móvil, teclado, cancelación, estilos y regresión del cierre existente, GPS, credenciales y solicitudes.
## Decisiones y límites
Una visita realizada se registra COMPLETED aunque la reparación requiera seguimiento; outcome distingue resultado. No se cambia enum existente. Se reutiliza auditoría de actores/fechas de VisitRequest; no hay AuditLog general. Registro directo requiere MongoDB replica set para transacción. No se modifica cierre antiguo. Selector usa API equipos existente (límite 300 antes de filtrar). Resumen público se redacta después desde historial; no se publica diagnóstico automáticamente. No se añadió botón independiente en listado clientes. No se ejecutó build ni pruebas desde GitHub. No se fusiona main.
