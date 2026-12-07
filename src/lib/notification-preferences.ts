import {z} from "zod";
export const events=["NEW_REQUEST","PROPOSED","CONFIRMED","RESCHEDULE","REMINDER","CLOSURE"] as const;
export const labels=["Nueva solicitud","Propuesta de fecha","Confirmación","Reprogramación","Recordatorio","Cierre de servicio"];
export const channels=["email","whatsapp"] as const;
const mode=z.enum(["inherit","on","off"]);
export const settingsSchema=z.object({email:mode,whatsapp:mode,events:z.array(z.object({email:mode,whatsapp:mode}).strict()).length(events.length),consent:z.boolean()}).strict();
export type Settings=z.infer<typeof settingsSchema>;
export type Scope="global"|"customer"|"branch";
export function defaults(scope:Scope):Settings{return {email:scope==="global"?"on":"inherit",whatsapp:scope==="global"?"off":"inherit",events:events.map(()=>({email:scope==="global"?"on":"inherit",whatsapp:scope==="global"?"on":"inherit"})),consent:false};}
export function effective(chain:Settings[],consentValid:boolean,hasEmail:boolean,hasPhone:boolean){return events.map((_,i)=>Object.fromEntries(channels.map(c=>[c,chain.every(s=>s[c]!=="off"&&s.events[i][c]!=="off")&&(c==="email"?hasEmail:consentValid&&hasPhone)])) as Record<typeof channels[number],boolean>);}
