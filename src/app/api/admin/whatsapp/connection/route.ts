import {NextResponse} from "next/server";
import {getSession} from "@/lib/auth";
import {gatewayRequest} from "@/lib/whatsapp/gateway";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"no-store, private"};
async function authorized(){return (await getSession())?.role==="ADMIN";}
export async function GET(){
 if(!await authorized())return NextResponse.json({error:"No autorizado."},{status:403,headers});
 const result=await gatewayRequest("qr");
 return NextResponse.json({qr:result.qr??null},{status:result.ok?200:503,headers});
}
export async function POST(req:Request){
 if(!await authorized())return NextResponse.json({error:"No autorizado."},{status:403,headers});
 if(req.headers.get("sec-fetch-site")!=="same-origin"||!req.headers.get("content-type")?.startsWith("application/json"))return NextResponse.json({error:"Origen inválido."},{status:403,headers});
 const body=await req.json().catch(()=>null);
 if(body?.action!=="connect"&&body?.action!=="disconnect")return NextResponse.json({error:"Acción inválida."},{status:400,headers});
 const result=await gatewayRequest(body.action);
 return NextResponse.json({ok:result.ok},{status:result.ok?200:503,headers});
}
