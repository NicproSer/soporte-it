export const outcomes = ["RESOLVED","PARTIAL","NO_ANSWER","NO_ACCESS","FOLLOW_UP","NOT_PERFORMED"] as const;
export type ClosureOutcome = typeof outcomes[number];
export const closureCopy:Record<ClosureOutcome,{label:string;subject:string;body:string}> = {
 RESOLVED:{label:"Servicio realizado satisfactoriamente",subject:"Servicio técnico completado",body:"La visita técnica se realizó y el problema reportado fue solucionado. La solicitud ha sido cerrada."},
 PARTIAL:{label:"Servicio realizado parcialmente",subject:"Resultado de visita técnica",body:"Se realizaron trabajos que solucionaron parcialmente el problema. La solicitud ha sido cerrada y se requiere atención adicional."},
 NO_ANSWER:{label:"Cliente ausente o no respondió",subject:"Visita técnica sin atención",body:"Nuestro personal técnico acudió a sus instalaciones, pero no obtuvo respuesta. La solicitud ha sido cerrada. Si requiere asistencia, puede solicitar una nueva visita."},
 NO_ACCESS:{label:"Sin acceso al establecimiento",subject:"Visita técnica sin acceso",body:"Nuestro personal técnico acudió a sus instalaciones, pero no pudo acceder al área o equipo. La solicitud ha sido cerrada. Será necesario coordinar una nueva visita."},
 FOLLOW_UP:{label:"Requiere seguimiento técnico",subject:"Seguimiento de servicio técnico",body:"Se realizó la visita y se determinó que se requiere atención adicional. La solicitud ha sido cerrada; deberá coordinarse otra intervención."},
 NOT_PERFORMED:{label:"Visita no realizada",subject:"Cancelación de visita técnica",body:"La visita programada no pudo realizarse. La solicitud ha sido cancelada."}
};
export function isClosureOutcome(v:string|null|undefined):v is ClosureOutcome{return outcomes.some(o=>o===v);}

export function closureMessage(outcome:ClosureOutcome,mode?:string|null){const copy=closureCopy[outcome];if(outcome==="NO_ANSWER"&&mode==="CONTACT_ONLY")return {...copy,subject:"Solicitud técnica sin respuesta",body:"Intentamos contactar con usted para coordinar la atención, pero no obtuvimos respuesta. La solicitud ha sido cerrada. Si requiere asistencia, puede solicitar una nueva visita."};if(mode==="REMOTE")return {...copy,body:copy.body.replace("La visita técnica se realizó","La atención técnica remota se realizó").replace("Se realizó la visita","Se realizó la atención remota")};return copy;}
