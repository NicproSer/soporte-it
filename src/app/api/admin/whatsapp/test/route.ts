import {NextResponse} from "next/server";
import {getSession} from "@/lib/auth";
import {gatewayRequest} from "@/lib/whatsapp/gateway";
import {whatsappNumber} from "@/lib/visit-management";
import {prisma} from "@/lib/prisma";
import {templates,validTemplate,renderSample} from "@/lib/whatsapp/templates";
export const maxDuration=30;
export async function POST(req:Request){
 const reply=(data:object,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store, private"}});
 const session=await getSession();
 if(!session)return reply({error:"No autorizado."},401);
 if(session.role!=="ADMIN"||req.headers.get("sec-fetch-site")!=="same-origin"||!req.headers.get("content-type")?.startsWith("application/json"))return reply({error:"No autorizado."},403);
 const body=await req.json().catch(()=>null);
 const number=typeof body?.number==="string"&&body.number.length<=40?whatsappNumber(body.number):null;
 if(!number||body?.consent!==true)return reply({error:"Número inválido o falta autorización del destinatario."},400);
 let message:string|undefined;
 if(body.templateKey!==undefined){
  const t=templates.find(t=>t.key===body.templateKey);
  if(!t)return reply({error:"Plantilla inválida."},400);
  const saved=await prisma.whatsAppTemplate.findUnique({where:{key:t.key}});
  const content=saved?.body??t.body;
  if(!validTemplate(content))return reply({error:"Plantilla inválida."},400);
  message="[PRUEBA - DATOS FICTICIOS]\n"+renderSample(content);
  if(message.length>1600)return reply({error:"Mensaje demasiado largo."},400);
 }
 const result=await gatewayRequest("test",number,message);
 if(result.ok)return reply({ok:true});
 const errors:Record<string,string>={NOT_CONNECTED:"WhatsApp no está conectado.",RATE_LIMIT:"Espera al menos 60 segundos entre pruebas.",NOT_REGISTERED:"El número no está registrado en WhatsApp.",INVALID_NUMBER:"Número inválido."};
 return reply({error:errors[result.error??""]??"No se pudo confirmar el envío. Revisa WhatsApp antes de repetirlo."},result.error==="RATE_LIMIT"?429:503);
}
