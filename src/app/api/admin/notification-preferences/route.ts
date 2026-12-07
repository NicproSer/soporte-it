import {NextResponse} from "next/server";
import {getSession} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {whatsappNumber} from "@/lib/visit-management";
import {defaults,effective,settingsSchema,type Scope} from "@/lib/notification-preferences";
import type {Prisma} from "@prisma/client";
export const dynamic="force-dynamic";
const reply=(data:object,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store, private"}});
async function target(scope:string,id:string){
 if(scope==="global"&&id==="global")return {customerId:null,phone:null,email:null};
 if(!/^[a-f0-9]{24}$/i.test(id))return null;
 if(scope==="customer"){const c=await prisma.customer.findUnique({where:{id}});return c?{customerId:null,phone:c.phone,email:c.email}:null;}
 if(scope==="branch"){const b=await prisma.branch.findUnique({where:{id}});return b?{customerId:b.customerId,phone:b.contactPhone,email:b.contactEmail}:null;}
 return null;
}
async function latest(scope:Scope,targetId:string){
 const row=await prisma.notificationPreferenceRevision.findFirst({where:{scope,targetId},orderBy:[{createdAt:"desc"},{id:"desc"}]});
 return {settings:row?settingsSchema.parse(row.settings):defaults(scope),consentPhone:row?.consentPhone??null,updatedAt:row?.createdAt??null,actorId:row?.actorId??null};
}
export async function GET(req:Request){
 if((await getSession())?.role!=="ADMIN")return reply({error:"No autorizado"},403);
 const q=new URL(req.url).searchParams,scope=q.get("scope") as Scope,id=q.get("id")??"";
 const t=await target(scope,id);if(!t)return reply({error:"Destino inválido"},404);
 const current=await latest(scope,id),global=scope==="global"?current:await latest("global","global");
 const parent=t.customerId?await latest("customer",t.customerId):null;
 const phone=whatsappNumber(t.phone),consentValid=scope==="branch"&&current.settings.consent&&!!phone&&phone===current.consentPhone;
 const chain=scope==="global"?[current.settings]:[global.settings,...(parent?[parent.settings]:[]),current.settings];
 const history=await prisma.notificationPreferenceRevision.findMany({where:{scope,targetId:id},orderBy:[{createdAt:"desc"},{id:"desc"}],take:10,select:{actorId:true,createdAt:true,settings:true}});
 return reply({...current,consentValid,phone:t.phone,email:t.email,effective:effective(chain,consentValid,!!t.email,!!phone),history});
}
export async function POST(req:Request){
 const session=await getSession();
 if(session?.role!=="ADMIN"||req.headers.get("sec-fetch-site")!=="same-origin"||!req.headers.get("content-type")?.startsWith("application/json"))return reply({error:"No autorizado"},403);
 const p=await req.json().catch(()=>null);
 if(typeof p?.scope!=="string"||typeof p?.id!=="string")return reply({error:"Destino inválido"},400);
 const t=await target(p.scope,p.id);if(!t)return reply({error:"Destino inválido"},404);
 const parsed=settingsSchema.safeParse(p.settings);if(!parsed.success)return reply({error:"Preferencias inválidas"},400);
 const s=parsed.data;
 if(p.scope==="global"&&[s.email,s.whatsapp,...s.events.flatMap(e=>[e.email,e.whatsapp])].includes("inherit"))return reply({error:"La configuración global no puede heredar"},400);
 const phone=whatsappNumber(t.phone);
 if(s.consent&&(p.scope!=="branch"||!phone||p.confirmConsent!==true))return reply({error:"Confirma el consentimiento del teléfono actual"},400);
 await prisma.notificationPreferenceRevision.create({data:{scope:p.scope,targetId:p.id,settings:s as Prisma.InputJsonValue,consentPhone:s.consent?phone:null,actorId:session.sub}});
 return reply({ok:true});
}
