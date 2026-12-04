import "server-only";
export type WhatsAppState = "DISABLED" | "UNCONFIGURED" | "UNAVAILABLE" | "DISCONNECTED" | "CONNECTING" | "CONNECTED";
export async function whatsappStatus(): Promise<WhatsAppState> {
 if(process.env.WHATSAPP_ENABLED!=="true")return "DISABLED";
 const endpoint=process.env.WHATSAPP_GATEWAY_URL,token=process.env.WHATSAPP_GATEWAY_TOKEN;
 if(!endpoint||!token||token.length<32)return "UNCONFIGURED";
 try {
  const url=new URL(endpoint);
  const local=["localhost","127.0.0.1","[::1]"].includes(url.hostname);
  if(url.username||url.password||url.search||url.hash||!(url.protocol==="https:"||(process.env.NODE_ENV!=="production"&&local&&url.protocol==="http:")))return "UNCONFIGURED";
  const response=await fetch(new URL("status",url.href.replace(/\/$/,"")+"/"),{headers:{Authorization:"Bearer "+token,Accept:"application/json"},cache:"no-store",redirect:"error",signal:AbortSignal.timeout(5000)});
  if(!response.ok)return "UNAVAILABLE";
  const data=await response.json();
  return ["DISCONNECTED","CONNECTING","CONNECTED"].includes(data?.state)?data.state as WhatsAppState:"UNAVAILABLE";
 }catch{return "UNAVAILABLE";}
}
