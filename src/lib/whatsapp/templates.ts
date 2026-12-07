export const templates = [
 {key:"NEW_REQUEST",label:"Nueva solicitud",body:"Hola, {nombre_contacto}. Recibimos su solicitud {ticket} para {equipo}. Le contactaremos para coordinar la atención."},
 {key:"PROPOSED",label:"Propuesta de fecha",body:"Hola, {nombre_contacto}. Proponemos atender {equipo} el {fecha} a las {hora}. Confirme su disponibilidad."},
 {key:"CONFIRMED",label:"Visita confirmada",body:"Hola, {nombre_contacto}. Su visita en {sucursal} está confirmada para el {fecha} a las {hora}. Técnico: {tecnico}."},
 {key:"RESCHEDULE",label:"Reprogramación",body:"Hola, {nombre_contacto}. Estamos coordinando una nueva fecha para su solicitud {ticket}."},
 {key:"REMINDER",label:"Recordatorio",body:"Hola, {nombre_contacto}. Le recordamos su visita en {sucursal} el {fecha} a las {hora}."},
 {key:"RESOLVED",label:"Servicio resuelto",body:"Hola, {nombre_contacto}. El servicio de {equipo} fue resuelto. Gracias por confiar en Soporte IT."},
 {key:"PARTIAL",label:"Servicio parcialmente resuelto",body:"Hola, {nombre_contacto}. El servicio de {equipo} fue resuelto parcialmente. Coordinaremos los pasos pendientes."},
 {key:"NO_ANSWER",label:"Cliente sin respuesta",body:"Hola, {nombre_contacto}. No logramos establecer contacto para atender la solicitud {ticket}. Contáctenos para coordinar."},
 {key:"NO_ACCESS",label:"Sin acceso al local",body:"Hola, {nombre_contacto}. No fue posible acceder a {sucursal} para atender su solicitud {ticket}."},
 {key:"FOLLOW_UP",label:"Requiere seguimiento",body:"Hola, {nombre_contacto}. El servicio de {equipo} requiere seguimiento. Le contactaremos para coordinar."},
 {key:"NOT_PERFORMED",label:"Servicio no realizado",body:"Hola, {nombre_contacto}. El servicio asociado a {ticket} no se realizó. Contáctenos si necesita otra atención."}
] as const;
const sampleDate=new Date("2026-12-07T14:00:00Z");
export const sample={nombre_contacto:"Carlos Pérez",cliente:"Inversiones ABC",sucursal:"Sucursal principal",equipo:"Computadora administrativa",fecha:new Intl.DateTimeFormat("es-VE",{timeZone:"America/Caracas",dateStyle:"short"}).format(sampleDate),hora:new Intl.DateTimeFormat("es-VE",{timeZone:"America/Caracas",timeStyle:"short"}).format(sampleDate),tecnico:"Pedro",ticket:"ST-00125"};
export function validTemplate(body:string){return body.trim().length>0&&body.length<=1000&&!/[{}]/.test(body.replace(/\{(\w+)\}/g,(m,k)=>Object.prototype.hasOwnProperty.call(sample,k)?"":m));}
export function renderSample(body:string){return body.replace(/\{(\w+)\}/g,(m,k)=>Object.prototype.hasOwnProperty.call(sample,k)?sample[k as keyof typeof sample]:m);}
