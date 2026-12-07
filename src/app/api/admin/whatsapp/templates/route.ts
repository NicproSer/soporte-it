import {NextResponse} from "next/server";
import {getSession} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {templates,validTemplate} from "@/lib/whatsapp/templates";
const reply=(data:object,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store, private"}});
export async function GET(){
 if((await getSession())?.role!=="ADMIN")return reply({error:"No autorizado"},403);
 const rows=await prisma.whatsAppTemplate.findMany();
 return reply({templates:templates.map(t=>({...t,body:rows.find(r=>r.key===t.key)?.body??t.body,defaultBody:t.body}))});
}
export async function POST(req:Request){
 const session=await getSession();
 if(session?.role!=="ADMIN"||req.headers.get("sec-fetch-site")!=="same-origin"||!req.headers.get("content-type")?.startsWith("application/json"))return reply({error:"No autorizado"},403);
 const p=await req.json().catch(()=>null);
 const t=templates.find(t=>t.key===p?.key);
 if(!t||typeof p?.body!=="string"||!validTemplate(p.body))return reply({error:"Contenido o variables inválidos"},400);
 await prisma.whatsAppTemplate.upsert({where:{key:t.key},create:{key:t.key,body:p.body,updatedById:session.sub},update:{body:p.body,updatedById:session.sub}});
 return reply({ok:true});
}
