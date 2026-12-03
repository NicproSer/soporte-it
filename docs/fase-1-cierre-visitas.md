# F1.39–F1.45
Pruebas pendientes (no ejecutadas desde GitHub). Respaldar BD de pruebas, npm install, npx prisma validate, npx prisma db push, npx prisma generate, npm run build.
- Cerrar seis visitas confirmadas, una por resultado. RESOLVED, PARTIAL, NO_ANSWER, NO_ACCESS, FOLLOW_UP => COMPLETED; NOT_PERFORMED => CANCELLED.
- Verificar que ausencia/sin acceso no alteran estado del equipo y registran desplazamiento, no reparación. Cancelación no crea intervención. Comprobar equipo sin asociación y enlace opcional.
- Comprobar llegada/salida opcionales en pareja, rechazo de fechas invertidas/futuras; no cerrar visita realizada antes de fecha programada.
- Probar dos cierres simultáneos: solo uno debe persistir, una intervención; transacción requiere replica set.
- Probar sin sesión 401, técnico no asignado 403, administrador y técnico asignado autorizados.
- Cambiar resultado y comprobar asunto/cuerpo de vista previa y correo real, observaciones públicas escapadas y privadas ausentes. Resumen QR sigue sujeto a publicación administrativa.
- Comprobar contacto de sucursal del equipo ya asociado, fallback contacto de solicitud/cliente, desactivar correo, destinatario inválido.
- Simular fallo SMTP: cierre permanece, estado FAILED, reintento desde dashboard; comprobar SENT y EmailLog. Reintentos concurrentes no deben iniciar dos envíos simultáneos. Actualizar panel para ver estado.
- Regresión: recordatorio, aceptación, reprogramación, registro directo, cierre sin equipo, móvil y datos anteriores.
## Límites
SENT significa aceptación SMTP, no entrega en bandeja. No existe garantía exactamente una vez ante fallo ambiguo SMTP. SENDING interrumpido requiere revisión administrativa de EmailLog y recuperación manual; no se reintenta automáticamente para evitar duplicados. Destinatario queda fijado al cierre. Para equipo enlazado durante cierre se conserva destinatario original de solicitud. Horas reales opcionales para compatibilidad. Observaciones para cliente no publican automáticamente en QR. No se añadió auditoría general. No se fusiona main.
