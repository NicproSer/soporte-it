import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { objectId } from "@/lib/validation";
export async function POST(request:Request,{params}:{params:Promise<{uid:string}>}){
 const session=await getSession();
 if(session?.role!=="ADMIN") return NextResponse.json({error:"No autorizado."},{status:session?403:401});
 const parsed=z.object({id:objectId,publicSummary:z.string().trim().max(2000)}).safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return NextResponse.json({error:"Datos inválidos."},{status:400});
 const {uid}=await params;
 const label=await prisma.label.findUnique({where:{uid},select:{status:true,equipment:{select:{id:true}}}});
 if(!label?.equipment||label.status==="RETIRED")return NextResponse.json({error:"Equipo no disponible."},{status:404});
 const result=await prisma.intervention.updateMany({where:{id:parsed.data.id,equipmentId:label.equipment.id},data:{publicSummary:parsed.data.publicSummary||null}});
 return NextResponse.json({ok:!!result.count},{status:result.count?200:404});
}
