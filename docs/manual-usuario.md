# Manual de usuario — Soporte IT

Versión inicial · Fase 1 / inicio de Fase 2

## 1. ¿Qué es Soporte IT?
Plataforma para identificar equipos mediante etiquetas QR, organizar clientes y sucursales, solicitar asistencia técnica y conservar el historial de servicios. Cada etiqueta identifica una ficha permanente.

## 2. Acceso y perfiles
- Cliente o visitante: escanea una etiqueta QR, consulta la información pública y solicita asistencia sin iniciar sesión.
- Técnico: inicia sesión, consulta las visitas asignadas y registra el trabajo realizado y los resultados.
- Administrador: gestiona usuarios, clientes, equipos, etiquetas, visitas y configuración de correo.
No compartas contraseñas. Si recibes una contraseña temporal, cámbiala cuando el sistema lo solicite.

## 3. Solicitar asistencia
1. Escanea el QR del equipo con la cámara del teléfono.
2. Abre el enlace y revisa que corresponda al equipo.
3. Selecciona la opción de solicitar visita.
4. Completa nombre de contacto, correo, teléfono, dirección, descripción del problema y horario preferido cuando corresponda.
5. Envía la solicitud. El horario preferido no equivale a una cita confirmada.
6. Revisa tu correo para aceptar, rechazar o solicitar otra fecha cuando recibas una propuesta.

## 4. Administrar clientes y equipos
En Clientes y dispositivos, registra el cliente, sus sucursales y los sitios de cada sucursal. El correo general del cliente y el correo de contacto de la sucursal pueden ser distintos. Mantén actualizados los datos de contacto.
En el panel de administrador, genera etiquetas QR y descarga el PDF para imprimir. Asigna cada etiqueta a su equipo mediante la ficha correspondiente. Registra nombre, categoría, marca, modelo, serial y ubicación según disponibilidad.
El dashboard muestra hasta tres solicitudes y tres equipos recientes; utiliza Gestión de visitas y Clientes y dispositivos para consultar más registros.

## 5. Gestionar visitas
En Gestión de visitas, revisa las solicitudes y su estado. El administrador puede asignar un técnico. El técnico trabaja con las solicitudes que tiene asignadas. Según el estado, puedes aceptar la fecha solicitada, proponer otra, contactar al cliente o cerrar el ticket.
El botón Hablar por WhatsApp aparece cuando existe un teléfono con formato válido. Abre una conversación con un mensaje preparado; debes revisarlo y enviarlo manualmente. Se prioriza el teléfono de la sucursal.

## 6. Cerrar un ticket
Abre Cerrar ticket y selecciona el resultado: resuelto, parcial, sin respuesta, sin acceso, requiere seguimiento o no realizado. Completa los campos que aparezcan según el resultado.
Para atención técnica, indica modalidad presencial o remota, horarios reales de Venezuela, tipo de servicio y trabajo realizado. Agrega diagnóstico y acciones pendientes cuando correspondan.
Si no hubo respuesta, indica si existió desplazamiento. Las observaciones internas no se envían al cliente; utiliza el campo de observaciones para el cliente para información que sí deba comunicarse.
Revisa la vista previa, elige si deseas notificar y confirma Guardar y cerrar. Si aparece un error, no asumas que el cierre se guardó: revisa el estado antes de repetir.
Cuando corresponde, el resultado se incorpora al historial del equipo asociado. También existe la opción de registrar una visita directa para trabajos realizados sin solicitud previa.

## 7. Historial y seguridad
La ficha QR muestra información pública limitada. El personal autorizado puede consultar información interna. Los resúmenes públicos deben evitar credenciales y datos privados.
Las credenciales y claves BitLocker son información restringida; su consulta o modificación requiere autorización y reautenticación. No las incluyas en correos, WhatsApp ni observaciones públicas.

## 8. Notificaciones
El correo es el canal automatizado existente. El administrador puede consultar el estado de los envíos y reintentar cierres fallidos cuando el sistema lo permita. Un envío aceptado por SMTP no garantiza lectura.
WhatsApp automático está en desarrollo (Fase 2); por ahora utiliza el botón manual.

## 9. Problemas frecuentes
- QR incorrecto: verifica la etiqueta y consulta al administrador.
- No recibes correo: revisa spam y confirma el correo de contacto.
- No puedes cerrar una visita: verifica permisos, asignación y campos requeridos; comunica el error al administrador.
- Horario: introduce las horas según Venezuela.
- GPS y mapas: validación aplazada; utiliza dirección y referencias del sitio.

## 10. Estado del manual
Documento vivo. Las funciones descritas corresponden al código de la rama de desarrollo; su validación integral en el entorno del usuario sigue pendiente. Se actualizará con cada fase.

### Panel WhatsApp (Fase 2)
El administrador puede abrir Configurar en la tarjeta WhatsApp del dashboard para consultar el estado de la integración. En esta versión solo se consulta el estado; no permite vincular dispositivos ni enviar automáticamente.

## Vinculación experimental (Fase 2)
El administrador puede abrir WhatsApp en el dashboard, pulsar Vincular WhatsApp y escanear el QR desde Dispositivos vinculados del teléfono. El estado se actualiza cada tres segundos. Desvincular requiere confirmación. Si falla, revocar el dispositivo desde el teléfono. El servicio local requiere Node 22+, npm install y npm start en services/whatsapp; configurar el mismo token en ambos entornos, WHATSAPP_RESTORE=true en el servicio y WHATSAPP_ENABLED=true en Next.js. Mantener la carpeta .session privada. En producción usar un proxy HTTPS al servicio loopback. No hay envío de prueba ni automatizaciones todavía. Pruebas reales pendientes.

## Mensaje de prueba
Desde el panel WhatsApp, introducir un número propio o autorizado (Venezuela local o internacional con +), marcar autorización y confirmar. Mensaje fijo, solo ADMIN, token privado, origen mismo sitio, comprobación de registro en WhatsApp, un intento por minuto por proceso, sin reintentos automáticos. Aceptación no garantiza entrega. Ante resultado desconocido revisar el teléfono antes de repetir. Reiniciar ambos servicios tras actualizar. Pruebas pendientes; no hay automatizaciones. El límite no persiste al reiniciar el gateway.

## Editor de plantillas
11 eventos, 8 variables permitidas, máximo 1000 caracteres, vista previa con datos ficticios y fecha/hora Caracas. ADMIN puede guardar en WhatsAppTemplate (Prisma MongoDB), restaurar original y guardar, y seleccionar la versión guardada en Mensaje de prueba. Los mensajes de plantilla de prueba llevan [PRUEBA - DATOS FICTICIOS]. No usar datos privados en texto libre. Se registra último editor y fecha, no historial completo. Actualizar con npx prisma validate, npx prisma db push y npx prisma generate; reiniciar ambos servicios. No se activan automatizaciones. Pruebas pendientes; cancelación del envío anterior aún no confirmada.

## F2.06 Preferencias de notificación
Configuración global en WhatsApp; cliente y sucursal en Gestión de clientes. Seis eventos, correo/WhatsApp, permitir/bloquear/heredar. Todo bloqueo superior prevalece. Global WhatsApp bloqueado por defecto; consentimiento exclusivo de sucursal, vinculado al teléfono normalizado, requiere reconfirmación al guardar si activo. No se usa correo principal como sustituto del contacto de sucursal. Vista efectiva guardada por sucursal. Cada guardado crea revisión con actor y fecha; últimos diez visibles. No modifica correo actual ni habilita envíos automáticos. Requiere prisma validate, db push, generate y reinicio Next.js. Pruebas pendientes. Revisiones de entidades eliminadas se conservan como auditoría; no hay política de retención todavía.
