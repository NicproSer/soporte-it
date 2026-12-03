import {after,NextResponse} from "next/server";
import {z} from "zod";
import {getSession} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {sendMail,sendTicketClosedEmail} from "@/lib/mail";
import {randomBytes} from "node:crypto";
const schema=z.object({equipmentId:z.string().regex(/^[a-f0-9]{24}$/i),requestId:z.string().regex(/^[a-f0-9]{24}$/i),type:z.string().trim().min(3).max(80),arrival:z.string().datetime(),departure:z.string().datetime(),issue:z.string().trim().min(3).max(2000),diagnosis:z.string().trim().max(2000),work:z.string().trim().min(3).max(2000),outcome:z.enum(["RESOLVED","PARTIAL","FOLLOW_UP","REPLACEMENT"]),followUp:z.string().trim().max(2000),notify:z.boolean()}).refine(v=>Date.parse(v.arrival)<=Date.parse(v.departure)&&Date.parse(v.departure)<=Date.now()&&(v.outcome==="RESOLVED"||v.followUp.length>0));
export async function POST(req:Request){
 const session=await getSession();
 if(!session)return NextResponse.json({error:"Inicia sesión."},{status:401});
 if(!["ADMIN","TECHNICIAN"].includes(session.role))return NextResponse.json({error:"No autorizado."},{status:403});
 const p=schema.safeParse(await req.json().catch(()=>null));
 if(!p.success)return NextResponse.json({error:"Revisa los campos, horarios y acciones pendientes."},{status:400});
 const v=p.data;
 try{
 const existing=await prisma.visitRequest.findUnique({where:{id:v.requestId}});
 if(existing)return existing.origin==="DIRECT"&&existing.closedById===session.sub&&existing.equipmentId===v.equipmentId?NextResponse.json({ok:true,id:existing.id}):NextResponse.json({error:"Identificador en uso."},{status:409});
 const eq=await prisma.equipment.findUnique({where:{id:v.equipmentId},include:{customer:true,branch:true,site:true,label:true}});
 if(!eq||eq.label.status==="RETIRED")return NextResponse.json({error:"Equipo no disponible."},{status:404});
 const email=eq.branch?.contactEmail||eq.customer?.email||eq.ownerEmail||"";
 const name=eq.customer?.name||eq.ownerName||eq.name;
 const notes=[v.diagnosis&&"Diagnóstico: "+v.diagnosis,"Trabajo: "+v.work,"Resultado: "+v.outcome,v.followUp&&"Pendientes: "+v.followUp].filter(Boolean).join("\n");
 await prisma.$transaction(async tx=>{
 await tx.visitRequest.create({data:{id:v.requestId,origin:"DIRECT",serviceMode:"ONSITE",status:"COMPLETED",equipmentId:eq.id,customerName:name,customerEmail:email,contactEmail:email||null,customerPhone:eq.branch?.contactPhone||eq.ownerPhone, address:eq.site?.address||eq.location||"Sin dirección registrada",issueDescription:v.issue,preferredDate:new Date(v.arrival),proposedDate:new Date(v.arrival),arrivalAt:new Date(v.arrival),departureAt:new Date(v.departure),diagnosis:v.diagnosis,workPerformed:v.work,outcome:v.outcome,followUp:v.followUp,assignedToId:session.sub,assignedAt:new Date(),closedById:session.sub,closedAt:new Date(v.departure),completionNotes:notes}});
 await tx.intervention.create({data:{equipmentId:eq.id,technicianId:session.sub,visitRequestId:v.requestId,type:v.type,description:notes,performedAt:new Date(v.departure)}});
 });
 after(async()=>{try{await sendTicketClosedEmail({id:v.requestId,customerName:name,completed:v.outcome==="RESOLVED",notes:"Visita directa registrada. Consulta el panel para ver los detalles.",closedByName:session.name,equipmentName:eq.name});}catch{console.error("[direct-visit] team notification failed");}if(v.notify&&email){try{await sendMail([email],"[Soporte IT] Visita técnica registrada","<p>Se ha registrado una visita técnica. Contacta con soporte para más información.</p>");}catch{console.error("[direct-visit] customer notification failed");}}});
 return NextResponse.json({ok:true,id:v.requestId,notificationQueued:v.notify&&Boolean(email)},{status:201});
 }catch(e){if((e as {code?:string}).code==="P2002")return NextResponse.json({error:"Registro concurrente. Reintenta para verificar."},{status:409});return NextResponse.json({error:"No se pudo registrar la visita."},{status:500});}
}
