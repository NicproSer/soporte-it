import {NextResponse} from "next/server";
import {getSession} from "@/lib/auth";
import {whatsappStatus} from "@/lib/whatsapp/gateway";
export const dynamic="force-dynamic";
export async function GET(){
 const headers={"Cache-Control":"no-store, private"};
 const session=await getSession();
 if(!session)return NextResponse.json({error:"Inicia sesión."},{status:401,headers});
 if(session.role!=="ADMIN")return NextResponse.json({error:"No autorizado."},{status:403,headers});
 return NextResponse.json({state:await whatsappStatus()},{headers});
}
