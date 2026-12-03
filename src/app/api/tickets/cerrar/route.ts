import {after,NextResponse} from "next/server";
import {z} from "zod";
import {getSession} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {sendTicketClosedEmail} from "@/lib/mail";
import {outcomes,closureCopy} from "@/lib/visit-outcomes";
import {deliverClosure} from "@/lib/closure-delivery";
export const maxDuration=60;
const id=z.string().regex(/^[a-f0-9]{24}$/i);
const schema=z.object({visitId:id,completed:z.boolean().optional(),outcome:z.enum(outcomes).optional(),notes:z.string().trim().min(10).max(2000),interventionType:z.string().trim().max(80).optional(),equipmentId:id.nullish(),publicNotes:z.string().trim().max(2000).default(""),notify:z.boolean().default(false),arrival:z.string().datetime().optional(),departure:z.string().datetime().optional()}).refine(v=>v.outcome!==undefined||v.completed!==undefined);
export async function POST(req:Request){
 const session=await getSession();
 if(!session)return NextResponse.json({error:"Inicia sesión."},{status:401});
 if(!["ADMIN","TECHNICIAN"].includes(session.role))return NextResponse.json({error:"No autorizado."},{status:403});
 const p=schema.safeParse(await req.json().catch(()=>null));
 if(!p.success)return NextResponse.json({error:"Revisa los datos del cierre."},{status:400});
 const v=p.data,outcome=v.outcome??(v.completed?"RESOLVED":"NOT_PERFORMED"),performed=outcome!=="NOT_PERFORMED",technical=["RESOLVED","PARTIAL","FOLLOW_UP"].includes(outcome);
 if(technical&&(!v.interventionType||v.interventionType.length<3))return NextResponse.json({error:"Indica el tipo de servicio."},{status:400});
 if((v.arrival||v.departure)&&(!v.arrival||!v.departure||Date.parse(v.arrival)>Date.parse(v.departure)||Date.parse(v.departure)>Date.now()))return NextResponse.json({error:"Horarios inválidos."},{status:400});
 try{
 const visit=await prisma.visitRequest.findUnique({where:{id:v.visitId},include:{equipment:{include:{branch:true,customer:true}}}});
 if(!visit)return NextResponse.json({error:"Solicitud no encontrada."},{status:404});
 if(session.role==="TECHNICIAN"&&visit.assignedToId!==session.sub)return NextResponse.json({error:"Visita no asignada."},{status:403});
 if(visit.status!=="CONFIRMED")return NextResponse.json({error:"La visita no está confirmada o ya se cerró."},{status:409});
 const scheduled=visit.proposedDate??visit.preferredDate;
 if(performed&&scheduled&&scheduled>new Date())return NextResponse.json({error:"La fecha programada aún no ha llegado."},{status:409});
 const eq=visit.equipment??(v.equipmentId?await prisma.equipment.findUnique({where:{id:v.equipmentId},include:{branch:true,customer:true}}):null);
 if(v.equipmentId&&(!eq||eq.id!==v.equipmentId))return NextResponse.json({error:"Equipo inválido."},{status:400});
 // Para tickets sin equipo, no usar el contacto de un equipo recién enlazado sin verificar pertenencia.
 const email=visit.equipment?.branch?.contactEmail||visit.contactEmail||visit.customerEmail||visit.equipment?.customer?.email||"";
 const recipient=z.string().email().safeParse(email).success?email:null;
 const notes=closureCopy[outcome].label+": "+v.notes;
 const claimed=await prisma.$transaction(async tx=>{
 const result=await tx.visitRequest.updateMany({where:{id:visit.id,status:"CONFIRMED",updatedAt:visit.updatedAt,...(session.role==="TECHNICIAN"?{assignedToId:session.sub}:{})},data:{status:performed?"COMPLETED":"CANCELLED",outcome,closedById:session.sub,closedAt:new Date(),completionNotes:notes,closurePublicNotes:v.publicNotes,closureEmailTo:v.notify?recipient:null,closureEmailStatus:v.notify?(recipient?"PENDING":"NO_RECIPIENT"):"SKIPPED",arrivalAt:performed&&v.arrival?new Date(v.arrival):null,departureAt:performed&&v.departure?new Date(v.departure):null,...(eq?{equipmentId:eq.id}:{}),acceptToken:null,rejectToken:null,proposeToken:null,responseTokenHash:null,tokenExpiresAt:null}});
 if(!result.count)return false;
 if(eq&&performed&&!(await tx.intervention.findFirst({where:{visitRequestId:visit.id}})))await tx.intervention.create({data:{equipmentId:eq.id,technicianId:session.sub,visitRequestId:visit.id,type:technical?v.interventionType!:"Visita sin atención",description:notes,performedAt:v.departure?new Date(v.departure):new Date()}});
 if(eq&&technical)await tx.equipment.updateMany({where:{id:eq.id,status:{in:["ACTIVE","MAINTENANCE"]}},data:{status:outcome==="RESOLVED"?"ACTIVE":"MAINTENANCE"}});
 return true;
 });
 if(!claimed)return NextResponse.json({error:"La visita cambió. Actualiza el panel."},{status:409});
 after(async()=>{if(v.notify&&recipient)try{await deliverClosure(visit.id);}catch{console.error("[closure] delivery state error");}try{await sendTicketClosedEmail({id:visit.id,customerName:visit.customerName,completed:outcome==="RESOLVED",notes:closureCopy[outcome].label,closedByName:session.name,equipmentName:eq?.name});}catch{console.error("[closure] team notification failed");}});
 return NextResponse.json({ok:true,linked:!visit.equipment&&!!eq,hasEquipment:!!eq,notificationQueued:v.notify&&!!recipient});
 }catch{return NextResponse.json({error:"No se pudo cerrar el ticket."},{status:500});}
}
