const http=require("node:http");
const {timingSafeEqual,createHash}=require("node:crypto");
const {Client,LocalAuth}=require("whatsapp-web.js");
const QRCode=require("qrcode");
const token=process.env.WHATSAPP_GATEWAY_TOKEN;
if(!token||token.length<32)throw Error("Missing gateway token");
const hash=s=>createHash("sha256").update(s).digest();
const expected=hash("Bearer "+token);
let client=null,state="DISCONNECTED",qr=null,expires=0,busy=false,lastAction=0;
let lastTest=0,testBusy=false;
const testMessage="Hola. Este es un mensaje de prueba de Soporte IT para verificar la conexión de WhatsApp. No requiere respuesta.";
function clearQR(){qr=null;expires=0;}
function start(){
 if(client||busy)return false;
 busy=true;state="CONNECTING";clearQR();
 const c=new Client({authStrategy:new LocalAuth({dataPath:".session"}),puppeteer:{headless:true}});
 client=c;
 c.on("qr",async value=>{if(client!==c)return;clearQR();try{const image=await QRCode.toDataURL(value);if(client===c&&state==="CONNECTING"){qr=image;expires=Date.now()+45000;}}catch{}});
 c.on("authenticated",()=>{if(client===c)clearQR();});
 c.on("ready",()=>{if(client===c){state="CONNECTED";clearQR();}});
 const failed=()=>{if(client!==c)return;state="DISCONNECTED";clearQR();busy=true;Promise.resolve(c.destroy()).catch(()=>{}).finally(()=>{if(client===c)client=null;busy=false;});};
 c.on("auth_failure",failed);c.on("disconnected",failed);
 c.initialize().catch(failed).finally(()=>{if(client===c&&state!=="DISCONNECTED")busy=false;});
 return true;
}
async function stop(){
 if(busy||testBusy)return false;
 if(!client)return false;
 busy=true;const c=client;clearQR();
 try{await c.logout();return true;}catch{return false;}finally{await c.destroy().catch(()=>{});client=null;state="DISCONNECTED";busy=false;}
}
const server=http.createServer(async(req,res)=>{
 const send=(status,data)=>{res.writeHead(status,{"Content-Type":"application/json","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});res.end(JSON.stringify(data));};
 if(!timingSafeEqual(hash(req.headers.authorization||""),expected))return send(401,{error:"Unauthorized"});
 if(req.method==="GET"&&req.url==="/status")return send(200,{state});
 if(req.method==="GET"&&req.url==="/qr")return send(200,{qr:state==="CONNECTING"&&Date.now()<expires?qr:null});
 if(req.method==="POST"&&req.url==="/test"){
  if(!client||state!=="CONNECTED"||busy)return send(409,{error:"NOT_CONNECTED"});
  if(testBusy||Date.now()-lastTest<60000)return send(429,{error:"RATE_LIMIT"});
  testBusy=true;lastTest=Date.now();
  try{
   let raw="";
   for await(const chunk of req){raw+=chunk.toString();if(raw.length>8192)return send(413,{error:"INVALID_NUMBER"});}
   let body;try{body=JSON.parse(raw);}catch{return send(400,{error:"INVALID_NUMBER"});}
   if(typeof body?.number!=="string"||!/^[1-9]\d{7,14}$/.test(body.number))return send(400,{error:"INVALID_NUMBER"});
   if(body.message!==undefined&&(typeof body.message!=="string"||body.message.length>1600||!body.message.startsWith("[PRUEBA - DATOS FICTICIOS]")))return send(400,{error:"INVALID_MESSAGE"});
   const c=client;
   const id=await c.getNumberId(body.number);
   if(!id)return send(422,{error:"NOT_REGISTERED"});
   if(client!==c||state!=="CONNECTED")return send(409,{error:"NOT_CONNECTED"});
   const message=await c.sendMessage(id._serialized,body.message??testMessage);
   return send(200,{accepted:!!message?.id});
  }catch{return send(502,{error:"UNKNOWN_RESULT"});}finally{testBusy=false;}
 }
 if(req.method==="POST"&&["/connect","/disconnect"].includes(req.url)){
  if(Date.now()-lastAction<5000)return send(429,{error:"Wait"});
  lastAction=Date.now();
  try{const ok=req.url==="/connect"?start():await stop();return send(ok?200:409,{state});}catch{return send(503,{error:"Unavailable"});}
 }
 return send(404,{error:"Not found"});
});
server.requestTimeout=10000;server.headersTimeout=5000;
server.listen(Number(process.env.PORT||3100),"127.0.0.1",()=>console.log("WhatsApp gateway listening on loopback"));
if(process.env.WHATSAPP_RESTORE==="true")start();
for(const signal of ["SIGINT","SIGTERM"])process.once(signal,async()=>{server.close();if(client)await client.destroy().catch(()=>{});process.exit(0);});
