import {after,NextResponse} from "next/server";
import {z} from "zod";
import {getSession} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {sendTicketClosedEmail} from "@/lib/mail";
import {outcomes,closureCopy} from "@/lib/visit-outcomes";
import {canCloseVisit} from "@/lib/visit-management";
import {deliverClosure} from "@/lib/closure-delivery";
export const maxDuration=60;
const id=z.string().regex(/^[a-f0-9]{24}$/i);
const schema=z.object({visitId:id,completed:z.boolean().optional(),outcome:z.enum(outcomes).optional(),notes:z.string().trim().min(10).max(2000),interventionType:z.string().trim().max(80).optional(),equipmentId:id.nullish(),publicNotes:z.string().trim().max(2000).default(""),notify:z.boolean().default(false),serviceMode:z.enum(["ONSITE","REMOTE","TRAVEL_ONLY","CONTACT_ONLY","NONE"]).optional(),diagnosis:z.string().trim().max(2000).optional(),work:z.string().trim().max(2000).optional(),followUp:z.string().trim().max(2000).optional(),arrival:z.string().datetime().optional(),departure:z.string().datetime().optional()}).refine(v=>v.outcome!==undefined||v.completed!==undefined);
export async function POST(req:Request){
 const session=await getSession();
 if(!session)return NextResponse.json({error:"Inicia sesión."},{status:401});
 if(!["ADMIN","TECHNICIAN"].includes(session.role))return NextResponse.json({error:"No autorizado."},{status:403});
 const p=schema.safeParse(await req.json().catch(()=>null));
 if(!p.success)return NextResponse.json({error:"Revisa los datos del cierre."},{status:400});
 const v=p.data,outcome=v.outcome??(v.completed?"RESOLVED":"NOT_PERFORMED"),technical=["RESOLVED","PARTIAL","FOLLOW_UP"].includes(outcome);
 const mode=v.serviceMode??(technical?"ONSITE":outcome==="NOT_PERFORMED"?"NONE":"TRAVEL_ONLY");
 const performed=mode==="ONSITE"||mode==="REMOTE"||mode==="TRAVEL_ONLY";
 if(!(technical?["ONSITE","REMOTE"].includes(mode):outcome==="NOT_PERFORMED"?mode==="NONE":outcome==="NO_ACCESS"?mode==="TRAVEL_ONLY":["TRAVEL_ONLY","CONTACT_ONLY"].includes(mode)))return NextResponse.json({error:"Modalidad incompatible."},{status:400});
 if(v.serviceMode&&technical&&(!v.work||!v.arrival||!v.departure))return NextResponse.json({error:"Indica trabajo realizado y horarios reales."},{status:400});
 if(v.serviceMode&&["PARTIAL","FOLLOW_UP"].includes(outcome)&&!v.followUp)return NextResponse.json({error:"Indica acciones pendientes."},{status:400});
 if(technical&&(!v.interventionType||v.interventionType.length<3))return NextResponse.json({error:"Indica el tipo de servicio."},{status:400});
 if((v.arrival||v.departure)&&(!v.arrival||!v.departure||Date.parse(v.arrival)>Date.parse(v.departure)||Date.parse(v.departure)>Date.now()))return NextResponse.json({error:"Horarios inválidos."},{status:400});
 let stage="read-visit";
 try{
 const visit=await prisma.visitRequest.findUnique({where:{id:v.visitId},include:{equipment:{include:{branch:true,customer:true}}}});
 if(!visit)return NextResponse.json({error:"Solicitud no encontrada."},{status:404});
 if(session.role==="TECHNICIAN"&&visit.assignedToId!==session.sub)return NextResponse.json({error:"Visita no asignada."},{status:403});
 if(!canCloseVisit(visit.status))return NextResponse.json({error:"La visita no está confirmada o ya se cerró."},{status:409});

 stage="read-equipment";
 const eq=visit.equipment??(v.equipmentId?await prisma.equipment.findUnique({where:{id:v.equipmentId},include:{branch:true,customer:true}}):null);
 if(v.equipmentId&&(!eq||eq.id!==v.equipmentId))return NextResponse.json({error:"Equipo inválido."},{status:400});
 // Para tickets sin equipo, no usar el contacto de un equipo recién enlazado sin verificar pertenencia.
 const email=visit.equipment?.branch?.contactEmail||visit.contactEmail||visit.customerEmail||visit.equipment?.customer?.email||"";
 const recipient=z.string().email().safeParse(email).success?email:null;
 const notes=[closureCopy[outcome].label,v.notes,v.diagnosis&&"Diagnóstico: "+v.diagnosis,v.work&&"Trabajo: "+v.work,v.followUp&&"Pendientes: "+v.followUp].filter(Boolean).join("\n");
 stage="transaction";
 const claimed=await prisma.$transaction(async tx=>{
 stage="update-ticket";
 const result=await tx.visitRequest.updateMany({where:{id:visit.id,status:visit.status,updatedAt:visit.updatedAt,...(session.role==="TECHNICIAN"?{assignedToId:session.sub}:{})},data:{status:outcome==="NOT_PERFORMED"?"CANCELLED":"COMPLETED",outcome,serviceMode:mode,diagnosis:technical?v.diagnosis:null,workPerformed:technical?v.work:null,followUp:technical?v.followUp:null,assignedToId:visit.assignedToId??session.sub,assignedAt:visit.assignedAt??new Date(),closedById:session.sub,closedAt:new Date(),completionNotes:notes,closurePublicNotes:v.publicNotes,closureEmailTo:v.notify?recipient:null,closureEmailStatus:v.notify?(recipient?"PENDING":"NO_RECIPIENT"):"SKIPPED",arrivalAt:performed&&v.arrival?new Date(v.arrival):null,departureAt:performed&&v.departure?new Date(v.departure):null,...(eq?{equipmentId:eq.id}:{}),acceptToken:null,rejectToken:null,proposeToken:null,responseTokenHash:null,tokenExpiresAt:null}});
 if(!result.count)return false;
 stage="intervention";
 if(eq&&performed&&!(await tx.intervention.findFirst({where:{visitRequestId:visit.id}})))await tx.intervention.create({data:{equipmentId:eq.id,technicianId:session.sub,visitRequestId:visit.id,type:technical?v.interventionType!:"Visita sin atención",description:notes,performedAt:v.departure?new Date(v.departure):new Date()}});
 stage="equipment-status";
 if(eq&&technical)await tx.equipment.updateMany({where:{id:eq.id,status:{in:["ACTIVE","MAINTENANCE"]}},data:{status:outcome==="RESOLVED"?"ACTIVE":"MAINTENANCE"}});
 return true;
 });
 stage="transaction-complete";
 if(!claimed)return NextResponse.json({error:"La visita cambió. Actualiza el panel."},{status:409});
 stage="schedule-notification";
 after(async()=>{if(v.notify&&recipient)try{await deliverClosure(visit.id);}catch{console.error("[closure] delivery state error");}try{await sendTicketClosedEmail({id:visit.id,customerName:visit.customerName,completed:outcome==="RESOLVED",notes:closureCopy[outcome].label,closedByName:session.name,equipmentName:eq?.name});}catch{console.error("[closure] team notification failed");}});
 return NextResponse.json({ok:true,linked:!visit.equipment&&!!eq,hasEquipment:!!eq,notificationQueued:v.notify&&!!recipient});
 }catch(error){
 const e=error as {name?:string;code?:string;message?:string};
 const code=typeof e?.code==="string"&&/^P\d{4}$/.test(e.code)?e.code:undefined;
 const unknown=typeof e?.message==="string"?e.message.match(/Unknown argument `([A-Za-z][A-Za-z0-9_]*)`/)?.[1]:undefined;
 console.error("[ticket-close]",{stage,type:e?.name,code,unknownArgument:unknown});
 return NextResponse.json({error:"No se pudo cerrar el ticket."},{status:500});
 }
}
