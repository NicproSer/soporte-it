import {after,NextResponse} from "next/server";
import {getSession} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {deliverClosure} from "@/lib/closure-delivery";
import {z} from "zod";
export const maxDuration=60;
export async function POST(req:Request){
 const s=await getSession();if(!s)return NextResponse.json({error:"Inicia sesión."},{status:401});
 if(!["ADMIN","TECHNICIAN"].includes(s.role))return NextResponse.json({error:"No autorizado."},{status:403});
 const p=z.object({visitId:z.string().regex(/^[a-f0-9]{24}$/i)}).safeParse(await req.json().catch(()=>null));if(!p.success)return NextResponse.json({error:"Datos inválidos."},{status:400});
 const v=await prisma.visitRequest.findUnique({where:{id:p.data.visitId}});if(!v)return NextResponse.json({error:"No encontrado."},{status:404});
 if(s.role==="TECHNICIAN"&&v.assignedToId!==s.sub)return NextResponse.json({error:"No autorizado."},{status:403});
 if(!["FAILED","PENDING"].includes(v.closureEmailStatus??"")||!v.closureEmailTo)return NextResponse.json({error:"No hay correo pendiente de reintento."},{status:409});
 after(async()=>{try{await deliverClosure(v.id);}catch{console.error("[closure] retry failed");}});
 return NextResponse.json({ok:true,queued:true});
}
