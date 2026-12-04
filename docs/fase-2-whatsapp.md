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
