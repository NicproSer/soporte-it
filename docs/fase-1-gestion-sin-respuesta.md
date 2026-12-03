# F1.46–F1.55
Pruebas pendientes: respaldar BD de pruebas, prisma validate, db push, generate, npm run build.
- En dashboard principal y gestión de visitas comprobar WhatsApp y cierre para PENDING, PROPOSED, AWAITING_CONFIRMATION, RESCHEDULE_REQUESTED, CONFIRMED. No mostrar en estados terminales.
- Probar teléfono móvil venezolano 0412..., +58412..., 0058412..., número internacional explícito, inválido y vacío; fallback a teléfono de solicitud. El enlace abre WhatsApp, no verifica cuenta ni envía automáticamente.
- Cerrar con los seis resultados, incluyendo atención antes de fecha propuesta; validar horarios reales, diagnóstico/trabajo y seguimiento. NO_ANSWER sin desplazamiento no crea intervención; con desplazamiento sí. NO_ACCESS implica desplazamiento. NOT_PERFORMED cancela.
- Verificar correo y vista previa para cada resultado y modalidad; contacto de sucursal, observaciones privadas ausentes, reintento SMTP.
- Verificar mismo VisitRequest, COMPLETED para cierre salvo cancelación, una intervención si equipo asociado y atención/desplazamiento. No duplicar en cierres concurrentes. Técnico no asignado 403; visitante 401. Comprobar enlaces antiguos de respuesta.
- Verificar filtros de fecha Caracas, registro directo, QR, móvil y cierre sin equipo.
Límites: sin equipo asociado no hay historial de equipo; se conserva el ticket. WhatsApp valida formato, no existencia de cuenta. Registro directo existente se considera presencial. No se ejecutó build ni pruebas. MongoDB replica set requerido. No fusionar main.
