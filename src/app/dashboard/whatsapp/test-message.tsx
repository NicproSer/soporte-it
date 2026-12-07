"use client";
import {useState,useRef} from "react";
import Swal from "sweetalert2";
import {templates} from "@/lib/whatsapp/templates";
export default function TestMessage(){
 const [number,setNumber]=useState(""),[consent,setConsent]=useState(false),[busy,setBusy]=useState(false);
 const lock=useRef(false);
 const [templateKey,setTemplateKey]=useState("");
 async function send(){
  if(lock.current||!consent||!number.trim())return;
  lock.current=true;setBusy(true);
  try{
   const confirmation=await Swal.fire({title:"¿Enviar mensaje de prueba?",text:"Destinatario: "+number,showCancelButton:true,confirmButtonText:"Enviar",cancelButtonText:"Cancelar"});
   if(!confirmation.isConfirmed)return;
   const r=await fetch("/api/admin/whatsapp/test",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({number,consent,...(templateKey?{templateKey}:{})})});
   const d=await r.json();
   if(!r.ok){await Swal.fire("Envío no confirmado",d.error||"Verifica la conexión.","error");return;}
   await Swal.fire("Mensaje aceptado","Comprueba la recepción en el teléfono destinatario.","success");
  }catch{await Swal.fire("Resultado desconocido","Revisa WhatsApp antes de repetir el envío.","warning");}
  finally{lock.current=false;setBusy(false);}
 }
 return <section className="card" style={{marginTop:18}}><h2 className="section-title">Mensaje de prueba</h2><div style={{display:"grid",gap:12,maxWidth:520}}><label>Tipo de mensaje<select value={templateKey} disabled={busy} onChange={e=>setTemplateKey(e.target.value)}><option value="">Mensaje fijo</option>{templates.map(t=><option key={t.key} value={t.key}>{t.label}</option>)}</select></label><label>Teléfono destinatario<input style={{display:"block",width:"100%",padding:10,border:"1px solid #cbd5e1",borderRadius:8}} type="tel" maxLength={40} value={number} disabled={busy} onChange={e=>setNumber(e.target.value)} placeholder="+58 412 1234567"/></label><div style={{background:"#dcf8c6",color:"#17352a",padding:14,borderRadius:10}}>{templateKey?"Se enviará la versión guardada de la plantilla con datos ficticios.":"Hola. Este es un mensaje de prueba de Soporte IT para verificar la conexión de WhatsApp. No requiere respuesta."}</div><label style={{display:"flex",gap:8,alignItems:"center"}}><input type="checkbox" checked={consent} disabled={busy} onChange={e=>setConsent(e.target.checked)}/> Es mi número o tengo autorización del destinatario.</label><button className="btn-ghost" disabled={busy||!consent||!number.trim()} onClick={()=>void send()}>{busy?"Procesando…":"Enviar mensaje de prueba"}</button><small>Requiere WhatsApp conectado. Máximo un intento por minuto.</small></div></section>;
}
