import "server-only";
export type WhatsAppState = "DISABLED" | "UNCONFIGURED" | "UNAVAILABLE" | "DISCONNECTED" | "CONNECTING" | "CONNECTED";
export async function gatewayRequest(action:"status"|"qr"|"connect"|"disconnect"|"test",number?:string,message?:string): Promise<{state?:WhatsAppState;qr?:string|null;ok:boolean;error?:string}> {
 if(process.env.WHATSAPP_ENABLED!=="true")return {state:"DISABLED",ok:false};
 const endpoint=process.env.WHATSAPP_GATEWAY_URL,token=process.env.WHATSAPP_GATEWAY_TOKEN;
 if(!endpoint||!token||token.length<32)return {state:"UNCONFIGURED",ok:false};
 try {
  const url=new URL(endpoint);
  const local=["localhost","127.0.0.1","[::1]"].includes(url.hostname);
  if(url.username||url.password||url.search||url.hash||!(url.protocol==="https:"||(process.env.NODE_ENV!=="production"&&local&&url.protocol==="http:")))return {state:"UNCONFIGURED",ok:false};
  const response=await fetch(new URL(action,url.href.replace(/\/$/,"")+"/"),{method:action==="connect"||action==="disconnect"||action==="test"?"POST":"GET",headers:{Authorization:"Bearer "+token,Accept:"application/json",...(action==="test"?{"Content-Type":"application/json"}:{})},...(action==="test"?{body:JSON.stringify({number,message})}:{}),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(action==="test"?25000:5000)});
  const data=await response.json();
  if(!response.ok)return {state:"UNAVAILABLE",ok:false,error:data?.error};
  if(action==="test")return {ok:data?.accepted===true,error:data?.accepted===true?undefined:"UNKNOWN_RESULT"};
  return {ok:true,state:["DISCONNECTED","CONNECTING","CONNECTED"].includes(data?.state)?data.state as WhatsAppState:undefined,qr:typeof data?.qr==="string"&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(data.qr)&&data.qr.length<200000?data.qr:null};
 }catch{return {state:"UNAVAILABLE",ok:false};}
}

export async function whatsappStatus():Promise<WhatsAppState>{return (await gatewayRequest("status")).state??"UNAVAILABLE";}
