# Fase 2 — WhatsApp y notificaciones

## F2.01 — Arquitectura inicial
Estado: diseño inicial, sin conexión activa.
Mantener Next.js y MongoDB como aplicación principal. Separar el proveedor WhatsApp en un servicio Node persistente, con almacenamiento de sesión protegido, fuera de funciones serverless. El servicio no debe ser accesible públicamente sin autenticación. No almacenar sesiones en Git ni enviarlas al navegador.
El botón manual existente permanece disponible. El correo no depende de WhatsApp.

## Contrato previsto
Proveedor: consultar estado, iniciar conexión, obtener QR temporal, desconectar y enviar mensaje. Solo administradores pueden gestionar conexión. El backend debe autenticar llamadas al servicio, limitar tiempos de espera y no exponer tokens ni datos de sesión.
La cola futura guardará evento, destinatario normalizado, plantilla, estado, intentos, próxima ejecución y clave de idempotencia. Diferenciar aceptación por proveedor de entrega confirmada. No reintentar automáticamente resultados ambiguos sin reconciliación.
Respetar consentimiento, exclusión voluntaria y preferencias por sucursal. No enviar credenciales, BitLocker ni notas internas.

## Decisión de proveedor pendiente
Para un número propio con vinculación QR, evaluar una integración no oficial (whatsapp-web.js o Baileys) con riesgos de bloqueo, cambios de protocolo y desconexión. La API oficial es la alternativa recomendada para producción y tiene requisitos de alta, plantillas y políticas propias. No asumir que admite el mismo flujo QR.
No instalar dependencias ni iniciar sesión hasta definir el entorno persistente y proveedor.

## Secuencia
F2.02 conexión y configuración; F2.03 panel; F2.04 persistencia; F2.05 plantillas; F2.06 preferencias; F2.07 solicitudes; F2.08 confirmaciones y reprogramación; F2.09 recordatorios; F2.10 cierres; F2.11 historial; F2.12 cola y reintentos; F2.13 idempotencia; F2.14 pruebas y manual.
GPS aplazado. El cierre HTTP 500 requiere validación antes de conectar notificaciones automáticas a cierres.

## Base implementada
Panel /dashboard/whatsapp y GET /api/admin/whatsapp/status exclusivos de ADMIN. Estado sin caché. Variables privadas del servidor: WHATSAPP_ENABLED=false (predeterminado), WHATSAPP_GATEWAY_URL, WHATSAPP_GATEWAY_TOKEN (mínimo 32 caracteres; generar aleatoriamente). URL HTTPS obligatoria en producción; HTTP únicamente loopback en desarrollo. No seguir redirecciones. Timeout 5 segundos. El gateway deberá responder GET /status con JSON state DISCONNECTED, CONNECTING o CONNECTED y validar el bearer token. Aún no existe gateway, vinculación QR ni envío. No compartir token con navegador ni usar NEXT_PUBLIC_. Usar secretos distintos por entorno. No habilitar hasta disponer del servicio seguro.

## Vinculación experimental (Fase 2)
El administrador puede abrir WhatsApp en el dashboard, pulsar Vincular WhatsApp y escanear el QR desde Dispositivos vinculados del teléfono. El estado se actualiza cada tres segundos. Desvincular requiere confirmación. Si falla, revocar el dispositivo desde el teléfono. El servicio local requiere Node 22+, npm install y npm start en services/whatsapp; configurar el mismo token en ambos entornos, WHATSAPP_RESTORE=true en el servicio y WHATSAPP_ENABLED=true en Next.js. Mantener la carpeta .session privada. En producción usar un proxy HTTPS al servicio loopback. No hay envío de prueba ni automatizaciones todavía. Pruebas reales pendientes.

## Validación local reportada por el usuario
11/11 pruebas correctas: inicio Next.js, inicio gateway puerto 3100, estado, QR, vinculación, estado conectado, persistencia al reiniciar, desvinculación, acceso denegado a técnico, independencia de tickets y rechazo de token incorrecto. F2.01–F2.04 validadas en este alcance local. No constituye auditoría integral ni validación de producción. Pendientes envío de prueba, plantillas, preferencias, reconexión completa y despliegue seguro.

## Mensaje de prueba
Desde el panel WhatsApp, introducir un número propio o autorizado (Venezuela local o internacional con +), marcar autorización y confirmar. Mensaje fijo, solo ADMIN, token privado, origen mismo sitio, comprobación de registro en WhatsApp, un intento por minuto por proceso, sin reintentos automáticos. Aceptación no garantiza entrega. Ante resultado desconocido revisar el teléfono antes de repetir. Reiniciar ambos servicios tras actualizar. Pruebas pendientes; no hay automatizaciones. El límite no persiste al reiniciar el gateway.

## Validación local del envío de prueba
Resultados reportados por el usuario: 11/12 correctos, 0 fallos reportados. Formulario visible, recepción real, formatos nacional venezolano e internacional, rechazo de números inválidos y no registrados, autorización obligatoria, límite de 60 segundos, gestión de desconexión, restricción a ADMIN e independencia de tickets correctos. Pendiente cancelar desde SweetAlert2 y comprobar que no se envía el mensaje. Producción aún no validada.

## Editor de plantillas
11 eventos, 8 variables permitidas, máximo 1000 caracteres, vista previa con datos ficticios y fecha/hora Caracas. ADMIN puede guardar en WhatsAppTemplate (Prisma MongoDB), restaurar original y guardar, y seleccionar la versión guardada en Mensaje de prueba. Los mensajes de plantilla de prueba llevan [PRUEBA - DATOS FICTICIOS]. No usar datos privados en texto libre. Se registra último editor y fecha, no historial completo. Actualizar con npx prisma validate, npx prisma db push y npx prisma generate; reiniciar ambos servicios. No se activan automatizaciones. Pruebas pendientes; cancelación del envío anterior aún no confirmada.

## Validación local F2.05 — 2026-12-06
Usuario confirma 22/22 pruebas del editor correctas: 11 plantillas, selección, edición, 8 variables, vista previa, rechazo de variables desconocidas y texto vacío, límite de caracteres, guardado, persistencia al recargar y reiniciar, restauración, aviso de cambios sin guardar, selección y recepción de prueba, sustitución de variables, zona Caracas, identificación de prueba, restricción a ADMIN, mensaje fijo, cancelación SweetAlert2 y ausencia de envíos automáticos. La cancelación pendiente del bloque anterior queda validada (12/12). F2.05 validado localmente según pruebas reportadas. Producción y auditoría integral pendientes. Siguiente F2.06 preferencias por cliente/sucursal, consentimiento y canales.

## F2.06 Preferencias de notificación
Configuración global en WhatsApp; cliente y sucursal en Gestión de clientes. Seis eventos, correo/WhatsApp, permitir/bloquear/heredar. Todo bloqueo superior prevalece. Global WhatsApp bloqueado por defecto; consentimiento exclusivo de sucursal, vinculado al teléfono normalizado, requiere reconfirmación al guardar si activo. No se usa correo principal como sustituto del contacto de sucursal. Vista efectiva guardada por sucursal. Cada guardado crea revisión con actor y fecha; últimos diez visibles. No modifica correo actual ni habilita envíos automáticos. Requiere prisma validate, db push, generate y reinicio Next.js. Pruebas pendientes. Revisiones de entidades eliminadas se conservan como auditoría; no hay política de retención todavía.
