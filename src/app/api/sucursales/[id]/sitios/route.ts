import {NextResponse} from "next/server";
import {getSession} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {objectId} from "@/lib/validation";
import {siteSchema} from "@/lib/site-validation";
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){
 const session=await getSession();
 if(session?.role!=="ADMIN")return NextResponse.json({error:"No autorizado."},{status:session?403:401});
 const {id}=await params;
 if(!objectId.safeParse(id).success)return NextResponse.json({error:"Identificador inválido."},{status:400});
 const parsed=siteSchema.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return NextResponse.json({error:"Revisa el nombre, dirección y ambas coordenadas GPS."},{status:400});
 try{
 const existing=await prisma.branch.findUnique({where:{id},select:{id:true}});
 if(!existing)return NextResponse.json({error:"Registro no encontrado."},{status:404});
 const data={...parsed.data,directions:parsed.data.directions||null};
 const sitio=await prisma.site.create({data:{...data,branchId:id}});
 return NextResponse.json({sitio},{status:201});
 }catch{return NextResponse.json({error:"No se pudo guardar el sitio."},{status:500});}
}
